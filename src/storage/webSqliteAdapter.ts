/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The browser database adapter: saves the herd in a local SQLite file held in browser storage, with the same tables as the phone app's database.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Unencrypted local SQLite browser adapter (`sql.js` WebAssembly + IndexedDB persistence) using the
 * same relational tables as native `expo-sqlite`; stores the raw `.sqlite` bytes in IndexedDB for
 * offline persistence and 1-click download/import on Google Drive / OneDrive / SyncThing. Wiring:
 * `docs/WIRING_GUIDE.md` §2 — the composition root builds it and passes the native store as
 * `backingStore`.
 */

import type { Database, SqlJsStatic } from 'sql.js';
import {
  validateSqliteFileHeader,
} from '../domain/inputSanitization';
import {
  WorkspaceSnapshot,
  buildEmptyShellSnapshot,
} from '../domain/models';
import {
  getTierStoragePolicy,
} from '../domain/deviceCapability';
import { isMemoryLikeError, logDiagnosticEvent } from './crashLogger';
import { detectCurrentDeviceCapability } from './deviceCapabilityDetector';
import {
  getCurrentTabId,
  readWipeTombstoneId,
  withCrossTabLock,
} from './localSyncChannels';
import {
  detectReturningUserWipedStorage,
  dumpIndexedDbDatabaseToOpfs,
  dumpRawRecordsToOpfsRecoveryBackup,
  isVersionError,
  readPriorUseSentinel,
  saveOpfsVaultBackup,
  type WipedStorageRecoveryContext,
} from './opfsStorage';
import {
  stripPhotoDataUrlsFromSnapshot,
} from './photoHydration';
import type { IStorageAdapter } from '@engine/storage/index';
import { SnapshotLoadOptions, StorageAdapter } from './storageAdapter';
// The one database owner. It is in the boot closure on purpose: the first paint reads the saved
// database through it, so it is declared in `scripts/chunk-budget.json` rather than lazy-loaded.
import {
  clearStaleDatabaseSwapFile,
  openDatabaseStore,
  readDatabaseBytes,
  readDatabaseImageEpoch,
} from './databaseStore';
import {
  DB_WRITE_LOCK_NAME,
  IDB_DB_NAME,
  IDB_FALLBACK_SNAPSHOT_KEY,
  IDB_PRIMARY_KEY,
  IDB_WRITE_EPOCH_KEY,
  idbGet,
  idbSet,
} from './sqliteIdbPersistence';
import {
  getSafeIndexedDb,
  isIndexedDbBlockedError,
} from './storageProbes';
import {
  isQuotaExceededError,
  reportStorageWriteFailure,
} from './storageProtection';

export { purgeStaleBrowserCaches } from './browserCachePurge';

import { createSqlJsStatic } from './webSqliteRuntime';
import {
  SQLITE_SCHEMA_VERSION,
  applySchemaMigrations,
  readSqliteUserVersion,
} from './webSqliteSchema';
import {
  reportNewerDatabaseInOpenTab,
  reportObservedDatabaseUserVersion,
} from './databaseChange';
import { WebSqliteAdapterRawBytes } from './webSqliteAdapter/rawBytes';
import { repairSchemaAndLog } from './webSqliteAdapter/shared';

export class WebSqliteAdapter extends WebSqliteAdapterRawBytes implements StorageAdapter {
  protected SQL: SqlJsStatic | null = null;
  protected db: Database | null = null;
  protected fallbackSnapshot: WorkspaceSnapshot | null = null;
  protected lastRollingSaveMs = 0;
  protected wipedRecoveryContext: WipedStorageRecoveryContext | null = null;
  protected corruptionRecoveryNotice: string | null = null;
  protected newerSchemaNotice: string | null = null;
  protected loadedEpoch = 0;
  protected ephemeralMode = false;
  /**
   * The lightweight snapshot the fallback mirror was last written from, and
   * the database object it belongs to (batch 11). An entity save patches this
   * copy instead of re-reading every table to rebuild the mirror; any path
   * that replaces the database object invalidates it by identity.
   */
  protected mirrorSnapshotCache: WorkspaceSnapshot | null = null;
  protected mirrorCacheDb: Database | null = null;
  /** Wipe tombstone this tab booted with; a different one at save time means another tab erased. */
  protected readonly wipeTombstoneIdAtBoot = readWipeTombstoneId();

  constructor(
    protected readonly tabId: string = getCurrentTabId(),
    protected readonly backingStore?: IStorageAdapter
  ) {
    super();
  }

  /** Closes the SQLite handle; the adapter must be re-initialized before further reads. */
  close(): void {
    try {
      this.db?.close();
    } catch {
      // Ignore close error on an already-closed handle.
    }
    this.db = null;
  }

  get engineName(): string {
    if (this.backingStore) {
      return this.db
        ? `Local SQLite (WASM + ${this.backingStore.name})`
        : `Local Store (${this.backingStore.name})`;
    }
    if (this.ephemeralMode) {
      return this.db
        ? 'Local SQLite (Ephemeral Session)'
        : 'Ephemeral In-Memory Store (Private/Restricted Mode)';
    }
    return this.db ? 'Local SQLite (WASM + IndexedDB)' : 'Local IndexedDB Store';
  }

  isEphemeralMode(): boolean {
    return this.ephemeralMode;
  }

  getWipedRecoveryContext(): WipedStorageRecoveryContext | null {
    return this.wipedRecoveryContext;
  }

  getCorruptionRecoveryNotice(): string | null {
    return this.corruptionRecoveryNotice;
  }

  /**
   * Set when the local database was last written by a newer build. Boot still opens it — refusing to
   * start would leave no way to export — but writing from an older build can drop the columns the
   * newer one added, so the user is told before they keep editing.
   */
  getNewerSchemaNotice(): string | null {
    return this.newerSchemaNotice;
  }

  getLoadedEpoch(): number {
    return this.loadedEpoch;
  }

  async initialize(options?: SnapshotLoadOptions): Promise<WorkspaceSnapshot> {
    try {
      return await this.withDbWriteLock(() => this.initializeLocked(options));
    } catch (error) {
      // Restricted browsers (private mode / lockdown) refuse the Web Locks request outright
      // while storage is blocked too; boot still falls back to an ephemeral session there, as
      // before the engine bump. A held lock (timeout/abort) stays fail-closed.
      const lockFailure = error as { name?: unknown; reason?: unknown } | null;
      if (lockFailure?.name === 'CrossTabLockError' && lockFailure.reason === 'request-failed') {
        return this.withDbWriteLock(() => this.initializeLocked(options), {
          allowUnlockedFallback: true,
        });
      }
      throw error;
    }
  }

  protected withDbWriteLock<T>(
    task: () => Promise<T>,
    options?: { allowUnlockedFallback?: boolean }
  ): Promise<T> {
    return withCrossTabLock(DB_WRITE_LOCK_NAME, task, {
      // Ephemeral sessions keep records only in memory, so there is no shared store to guard;
      // they opt into the unlocked fallback when a restricted browser refuses Web Locks.
      allowUnlockedFallback: this.ephemeralMode || options?.allowUnlockedFallback === true,
    });
  }

  protected async initializeLocked(options?: SnapshotLoadOptions): Promise<WorkspaceSnapshot> {
    this.wipedRecoveryContext = null;
            this.corruptionRecoveryNotice = null;
        this.newerSchemaNotice = null;
    this.ephemeralMode = false;
    let hadPrimarySqliteBytes = false;
    let primaryHeaderValid = false;
    let primarySqliteCorruptedError: string | null = null;
    const finalizeSnapshot = (snap: WorkspaceSnapshot): WorkspaceSnapshot =>
      options?.lightweightPhotos
        ? stripPhotoDataUrlsFromSnapshot(snap, this.getSnapshotThumbnailBudgetChars())
        : snap;

    // No automatic path may seed a herd. Every empty, missing, ephemeral or recovered database
    // starts as the empty shell (preset species, no records) so sample herds appear only when the
    // keeper asks for them in Getting Started, or when an explicit reset asks for them back with
    // `initialSeed: 'sample'`. `allowSeedFresh` keeps its recovery meaning (skip the wiped-storage
    // pause) and stays empty, as the recovery row's copy now says out loud.
    const seedMode: 'sample' | 'empty' = options?.initialSeed ?? 'empty';
    // Dynamic on purpose: the sample builder is a separate chunk, so neither it nor its data graph
    // joins the SQLite adapter chunk (and no static edge runs back into the wiring layer).
    const buildSeedSnapshot = async (): Promise<WorkspaceSnapshot> => {
      if (seedMode === 'empty') return buildEmptyShellSnapshot();
      const { buildSampleSeedSnapshot } = await import('./sampleSeedSnapshot');
      return buildSampleSeedSnapshot();
    };

    const tryDetectWipedStorage = async (): Promise<WorkspaceSnapshot | null> => {
      if (this.ephemeralMode || !getSafeIndexedDb() || options?.allowSeedFresh) return null;
      const wiped = await detectReturningUserWipedStorage().catch(() => null);
      if (wiped && wiped.detected) {
        this.wipedRecoveryContext = wiped;
        logDiagnosticEvent({
          level: 'warn',
          category: 'storage',
          message: `Paused auto-seed: prior-use evidence (${wiped.reason})`,
        });
        return finalizeSnapshot(buildEmptyShellSnapshot());
      }
      return null;
    };

    try {
      if (!this.backingStore && !getSafeIndexedDb()) {
        this.SQL = await createSqlJsStatic();
        this.ephemeralMode = true;
        this.db = new this.SQL.Database();
        applySchemaMigrations(this.db);
        const seeded = await buildSeedSnapshot();
        await this.replaceSnapshotLocked(seeded, 'initializeEphemeralEmptyShell');
        logDiagnosticEvent({
          level: 'warn',
          category: 'storage',
          message:
            'IndexedDB unavailable; using ephemeral SQLite session',
        });
        return finalizeSnapshot(seeded);
      }

      const sqlPromise = createSqlJsStatic();
      const storeReadPromise = (async () => {
        if (this.backingStore) {
          await this.backingStore.initialize();
          const [bytesVal, epochVal] = await Promise.all([
            this.backingStore
              .getItem(IDB_PRIMARY_KEY)
              .then((val) => (val instanceof Uint8Array ? val : undefined)),
            this.readPersistedWriteEpoch(),
          ]);
          return { savedBytes: bytesVal, epochMeta: epochVal };
        }
        // The one owner decides the lane and runs the one-time migration before the first read.
        await openDatabaseStore().catch(() => null);
        const [bytesVal, epochVal] = await Promise.all([
          readDatabaseBytes(),
          this.readPersistedWriteEpoch(),
        ]);
        return { savedBytes: bytesVal ?? undefined, epochMeta: epochVal };
      })();

      const [sqlRuntime, { savedBytes, epochMeta }] = await Promise.all([
        sqlPromise,
        storeReadPromise,
      ]);
      this.SQL = sqlRuntime;
      const imageEpoch = readDatabaseImageEpoch(savedBytes);
      if (imageEpoch > epochMeta.epoch) {
        epochMeta.epoch = imageEpoch;
        await (this.backingStore?.setItem(
          IDB_WRITE_EPOCH_KEY,
          JSON.stringify(epochMeta)
        ) ?? idbSet(IDB_WRITE_EPOCH_KEY, epochMeta)).catch(() => {});
      }
      this.loadedEpoch = epochMeta.epoch;
      if (savedBytes && savedBytes.byteLength > 0) {
        hadPrimarySqliteBytes = true;
        // Magic-valid but torn/migration-failing primaries may hold the newest herd and are
        // preserved by recovery below; only magic-invalid junk may be rebuilt over. The
        // header check itself refuses torn files, so this is read before it throws.
        primaryHeaderValid =
          savedBytes.byteLength >= 16 &&
          new TextDecoder().decode(savedBytes.slice(0, 15)) === 'SQLite format 3';
        const headerCheck = validateSqliteFileHeader(savedBytes, IDB_PRIMARY_KEY);
        if (!headerCheck.ok) {
          primarySqliteCorruptedError = headerCheck.error;
          logDiagnosticEvent({
            level: 'warn',
            category: 'storage',
            message: `Rejected corrupted SQLite header (${headerCheck.error})`,
          });
          throw new Error(headerCheck.error);
        }
        this.db = new this.SQL.Database(savedBytes);

        const prevSchemaVer = readSqliteUserVersion(this.db);
        reportObservedDatabaseUserVersion(prevSchemaVer, SQLITE_SCHEMA_VERSION);
        if (prevSchemaVer > SQLITE_SCHEMA_VERSION) {
          reportNewerDatabaseInOpenTab(prevSchemaVer, SQLITE_SCHEMA_VERSION);
          this.newerSchemaNotice = `This device's database was written by a newer version of the app (SQLite schema v${prevSchemaVer}; this build reads up to v${SQLITE_SCHEMA_VERSION}). Update the app before editing records — saving from this older build can discard fields the newer one added.`;
          logDiagnosticEvent({
            level: 'warn',
            category: 'storage',
            message: `Newer build DB (schema v${prevSchemaVer}; reads up to v${SQLITE_SCHEMA_VERSION})`,
          });
        }
        if (prevSchemaVer < SQLITE_SCHEMA_VERSION) {
          try {
            const preSnap = this.loadSnapshotUnlocked({ lightweightPhotos: true });
            if (preSnap.animals.length > 0) {
              await saveOpfsVaultBackup(preSnap, {
                kind: 'pre_upgrade',
                from: prevSchemaVer,
                img: savedBytes,
                note: `Automatic pre-upgrade snapshot (SQLite schema v${prevSchemaVer} → v${SQLITE_SCHEMA_VERSION})`,
              });
            }
          } catch (err) {
            // Non-blocking pre-upgrade snapshot
            if (isQuotaExceededError(err)) reportStorageWriteFailure('save', err);
          }
        }

        try {
          applySchemaMigrations(this.db);
          repairSchemaAndLog(this.db);
        } catch (migErr) {
          let salvagedSnapshot: WorkspaceSnapshot | null = null;
          try {
            salvagedSnapshot = this.loadSnapshotUnlocked({ lightweightPhotos: true });
          } catch {
            // Snapshot read failed: the streamed raw-store dump below is the rescue
          }
          await dumpRawRecordsToOpfsRecoveryBackup({
            sourceDbName: IDB_DB_NAME,
            reason: migErr instanceof Error ? migErr.message : 'SQLite schema migration failure',
            ...(salvagedSnapshot ? { salvagedSnapshot } : {}),
            ...(salvagedSnapshot ? {} : { storeBatches: this.streamSalvageStoreBatches() }),
          }).catch(() => { /* Best-effort recovery dump: the migration error is rethrown. */ });
          throw migErr;
        }

        const snap = this.loadSnapshotUnlocked(options);
        if (!this.backingStore) {
          await clearStaleDatabaseSwapFile();
        }
        if (snap.speciesProfiles.length === 0 && snap.animals.length === 0) {
          const recovered = await this.findRecoveredBackupSnapshot(options?.skipRecoveryRestore);
          if (recovered) {
            await this.replaceSnapshotLocked(recovered.snapshot, 'initializeRecoverEmptySqlite');
            logDiagnosticEvent({
              level: 'warn',
              category: 'storage',
              message: `Recovered ${recovered.snapshot.animals.length} animals from ${recovered.source} (empty SQLite store)`,
            });
            return finalizeSnapshot(recovered.snapshot);
          }
          const wipedShell = await tryDetectWipedStorage();
          if (wipedShell) {
            return wipedShell;
          }
          const seeded = await buildSeedSnapshot();
          await this.replaceSnapshotLocked(seeded, 'initializeEmptyShell');
          logDiagnosticEvent({
            level: 'info',
            category: 'storage',
            message: `Empty SQLite store initialized as ${seedMode === 'sample' ? 'sample starter herds' : 'an empty workspace'} (${seeded.animals.length} animals)`,          });
          return finalizeSnapshot(seeded);
        }
        await idbGet<WorkspaceSnapshot>(IDB_FALLBACK_SNAPSHOT_KEY)
          .then(
            (existing) =>
              existing &&
              this.writeFallbackMirror(
                snap,
                getTierStoragePolicy(detectCurrentDeviceCapability().tier)
              )
          )
          .catch(() => 0);
        return snap;
      } else {
        const recovered = await this.findRecoveredBackupSnapshot(options?.skipRecoveryRestore);
        this.db = new this.SQL.Database();
        applySchemaMigrations(this.db);
        if (recovered) {
          await this.replaceSnapshotLocked(recovered.snapshot, 'initializeRecoverMissingSqlite');
          logDiagnosticEvent({
            level: 'warn',
            category: 'storage',
            message: `Restored ${recovered.snapshot.animals.length} animals from ${recovered.source} (missing SQLite blob)`,
          });
          return finalizeSnapshot(recovered.snapshot);
        }
        const wipedShell = await tryDetectWipedStorage();
        if (wipedShell) {
          this.loadedEpoch = epochMeta.epoch;
          return wipedShell;
        }
        const seeded = await buildSeedSnapshot();
        await this.replaceSnapshotLocked(seeded, 'initializeFreshEmptyShell');
        return finalizeSnapshot(seeded);
      }
    } catch (err) {
      if (!this.backingStore && (!getSafeIndexedDb() || isIndexedDbBlockedError(err))) {
        this.ephemeralMode = true;
      }
      if (hadPrimarySqliteBytes && !this.ephemeralMode && !primarySqliteCorruptedError) {
        primarySqliteCorruptedError = err instanceof Error ? err.message : String(err);
      }

      console.warn('WASM SQLite fallback to IndexedDB JSON / Ephemeral Session:', err);
      logDiagnosticEvent({
        level: this.ephemeralMode ? 'warn' : 'error',
        category: isQuotaExceededError(err) ? 'storage' : isMemoryLikeError(err) ? 'memory' : 'storage',
        message: this.ephemeralMode
          ? 'Storage restricted; using ephemeral session'
          : 'SQLite load failed; trying fallback/rolling recovery',
        error: err,
      });

      if (isVersionError(err)) {
        await dumpIndexedDbDatabaseToOpfs(IDB_DB_NAME, 'Primary SQLite IndexedDB VersionError').catch(
          () => { /* Best-effort dump: the original open error is already reported. */ }
        );
      }

      if (this.ephemeralMode) {
        const seeded = await buildSeedSnapshot();
        if (this.SQL) {
          const rebuilt = await this.tryRestoreIntoFreshSqliteDbLocked(seeded);
          if (rebuilt) {
            return finalizeSnapshot(seeded);
          }
        }
        this.fallbackSnapshot = seeded;
        this.loadedEpoch = Math.max(this.loadedEpoch, 1);
        return finalizeSnapshot(seeded);
      }

      const recovered = await this.findRecoveredBackupSnapshot(options?.skipRecoveryRestore);
      if (recovered) {
        // A valid-header primary that failed migration/read may still hold the newest herd:
        // rebuilding over it from an older mirror would destroy that copy. Serve the mirror
        // from memory and leave the primary file untouched for a later repair or restore.
        // Only a header-invalid (unreadable junk) primary is rebuilt over.
        const preservePrimary = hadPrimarySqliteBytes && primaryHeaderValid;
        let rebuiltSqlite = false;
        if (preservePrimary) {
          try {
            this.db?.close();
          } catch {
            // The unopened primary handle is being dropped either way.
          }
          this.db = null;
          this.fallbackSnapshot = recovered.snapshot;
          this.loadedEpoch = (await this.readPersistedWriteEpoch()).epoch;
        } else {
          rebuiltSqlite = await this.tryRestoreIntoFreshSqliteDbLocked(recovered.snapshot);
          if (!rebuiltSqlite) {
            this.fallbackSnapshot = recovered.snapshot;
            this.loadedEpoch = (await this.readPersistedWriteEpoch()).epoch;
          }
        }
        if (primarySqliteCorruptedError) {
          this.corruptionRecoveryNotice = preservePrimary
            ? `The main database could not be read, so the app used a saved copy and left it untouched. Download a backup.`
            : `The main database could not be read, so the app used a saved copy. Review edits and download a backup.`;
        }
        logDiagnosticEvent({
          level: 'warn',
          category: 'storage',
          message: `Auto-recovered ${recovered.snapshot.animals.length} animals from ${recovered.source}`,
        });
        return finalizeSnapshot(recovered.snapshot);
      }

      const dropFailedDbHandle = () => {
        if (this.db) {
          try { this.db.close(); } catch { /* dropped either way */ }
          this.db = null;
        }
      };
      const wipedShell = await tryDetectWipedStorage();
      if (wipedShell) {
        dropFailedDbHandle();
        const currentWiped = this.getWipedRecoveryContext();
        if (primarySqliteCorruptedError && currentWiped) {
          this.wipedRecoveryContext = {
            ...currentWiped,
            corruptionError: primarySqliteCorruptedError,
          };
        }
        this.loadedEpoch = (await this.readPersistedWriteEpoch()).epoch;
        return wipedShell;
      }

      if (primarySqliteCorruptedError && !options?.allowSeedFresh) {
        this.wipedRecoveryContext = {
          detected: true,
          reason: 'corrupted_sqlite',
          sentinel: readPriorUseSentinel(),
          latestOpfsBackup: null,
          opfsBackupsCount: 0,
          opfsColdCount: 0,
          rollingBackupsCount: 0,
          corruptionError: primarySqliteCorruptedError,
        };
        dropFailedDbHandle();
        this.loadedEpoch = (await this.readPersistedWriteEpoch()).epoch;
        logDiagnosticEvent({
          level: 'error',
          category: 'storage',
          message: `Paused auto-seed after SQLite corruption (${primarySqliteCorruptedError}); no mirror`,
        });
        return finalizeSnapshot(buildEmptyShellSnapshot());
      }

      dropFailedDbHandle();
      const seeded = await buildSeedSnapshot();
      this.fallbackSnapshot = seeded;
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message: `Stores unavailable; initialized ${seedMode === 'sample' ? 'sample starter snapshot' : 'an empty workspace'} (${seeded.animals.length} animals)`,      });
      try {
        await this.persistToDiskLocked(seeded, 'initializeFallbackEmptyShell');
      } catch (err) {
        // Keep in-memory fallback even if quota is full.
        if (isQuotaExceededError(err)) reportStorageWriteFailure('save', err);
      }
      return finalizeSnapshot(seeded);
    }
  }

  protected async withLockedWrite(
    reason: string,
    mutate: () => void,
    mirrorSnapshot?: WorkspaceSnapshot,
    mirrorPatch?: (snapshot: WorkspaceSnapshot) => void
  ): Promise<void> {
    return this.withDbWriteLock(async () => {
      const synced = await this.syncFromPersistedStorageIfStaleLocked();
      this.assertDatabaseNotNewerForWrite();
      mutate();
      // A caller that already holds the post-write snapshot saves the rolling mirror from it
      // instead of re-reading every table. If another tab had just written, the passed copy may
      // be stale, so fall back to the fresh database read. A mirror patch is only as fresh as
      // the cache it patches, so a sync drops it too (the replaced database object would
      // invalidate the cache anyway; naming it here keeps the rule in one place).
      await this.persistToDiskLocked(
        synced ? undefined : mirrorSnapshot,
        reason,
        synced ? undefined : mirrorPatch
      );
    });
  }

  /**
   * Reloads the in-memory database from the disk image after a refused save
   * (batch 11). The failed write was put back before it reported, so disk
   * holds the pre-save herd. Ephemeral sessions have no disk copy — memory
   * is the only herd there, so it is kept and the error still surfaces. If
   * the disk image cannot be read back, the mutated handle is dropped: a
   * later save must never commit the refused write.
   */
  protected async restoreDbFromDisk(): Promise<void> {
    if (this.ephemeralMode || !this.db) return;
    try {
      const bytes = this.backingStore
        ? await this.backingStore
            .getItem(IDB_PRIMARY_KEY)
            .then((val) => (val instanceof Uint8Array ? val : null))
        : await readDatabaseBytes().catch(() => null);
      if (!bytes || bytes.byteLength === 0 || !validateSqliteFileHeader(bytes).ok) {
        throw new Error('disk image unreadable after refused save');
      }
      const SQL = this.SQL ?? (await createSqlJsStatic());
      this.SQL = SQL;
      const restored = new SQL.Database(bytes);
      try {
        this.db.close();
      } catch {
        // Ignore close error on the refused write's in-memory database
      }
      this.db = restored;
      this.mirrorSnapshotCache = null;
      this.mirrorCacheDb = null;
    } catch (restoreErr) {
      try { this.db.close(); } catch { /* dropped either way */ }
      this.db = null;
      this.mirrorSnapshotCache = null;
      this.mirrorCacheDb = null;
      logDiagnosticEvent({
        level: 'error',
        category: 'storage',
        message: 'Failed to put the in-memory database back after a refused save',
        error: restoreErr,
      });
    }
  }
}
