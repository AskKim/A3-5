/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Runs the local database inside the browser, using the same tables as the phone versions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Unencrypted Local SQLite Browser Adapter (`sql.js` WebAssembly + IndexedDB Persistence).
 *
 * Uses standard relational SQLite tables identical to what `expo-sqlite` executes on
 * native Android and iOS, and saves the unencrypted `.sqlite` binary file inside the
 * browser's local IndexedDB so users have 100% offline persistence AND 1-click access
 * to download or import the raw `.sqlite` file for Google Drive / OneDrive / SyncThing.
 *
 * Wiring: docs/WIRING_GUIDE.md § 2 — the adapter is built by the composition root and takes the native
 * store as `backingStore`.
 */

import type { Database, SqlJsStatic } from 'sql.js';
import {
  validateSqliteFileHeader,
} from '../domain/inputSanitization';
import {
  checkSqliteBackupSeal,
  sealSqliteBackupBytes,
  SQLITE_BACKUP_SEAL_MISMATCH_ERROR,
  stripSqliteBackupSeal,
} from '../domain/backupIntegrity';
import {
  Animal,
  WorkspaceSnapshot,
  buildEmptyShellSnapshot,
} from '../domain/models';
import {
  getSnapshotThumbnailBudgetCharsForTier,
  getTierStoragePolicy,
} from '../domain/deviceCapability';
import { isMemoryLikeError, logDiagnosticEvent } from './crashLogger';
import { detectCurrentDeviceCapability } from './deviceCapabilityDetector';
import {
  assertNoFactoryWipeSince,
  getCurrentTabId,
  publishCrossTabDbCommit,
  readWipeTombstoneId,
  withCrossTabLock,
} from './localSyncChannels';

import {
  detectReturningUserWipedStorage,
  dumpIndexedDbDatabaseToOpfs,
  dumpRawRecordsToOpfsRecoveryBackup,
  isVersionError,
  markPriorUseSentinelFromSnapshot,
  readPriorUseSentinel,
  RawStoreBatch,
  saveOpfsVaultBackup,
  WipedStorageRecoveryContext,
} from './opfsStorage';
import { purgeOpfsTmp } from './opfsTempStream';
import {
  DEFAULT_SNAPSHOT_THUMBNAIL_BUDGET_CHARS,
  capSnapshotThumbnails,
  stripPhotoDataUrlsFromSnapshot,
} from './photoHydration';
import { hasStorageOperation } from '@engine/storage/storageAdapter.interface';
import type { IStorageAdapter } from '@engine/storage/index';
import { SnapshotLoadOptions, StorageAdapter } from './storageAdapter';
// The one database owner. It is in the boot closure on purpose: the first paint reads the saved
// database through it, so it is declared in `scripts/chunk-budget.json` rather than lazy-loaded.
import {
  clearDatabaseBytes,
  clearStaleDatabaseSwapFile,
  openDatabaseStore,
  readDatabaseBytes,
  readDatabaseImageEpoch,
  writeDatabaseBytes,
} from './databaseStore';
import {
  DB_WRITE_LOCK_NAME,
  executeIdbWriteWithQuotaRecovery,
  IDB_DB_NAME,
  IDB_FALLBACK_SNAPSHOT_KEY,
  IDB_PRIMARY_KEY,
  IDB_WRITE_EPOCH_KEY,
  idbDelete,
  idbGet,
  idbSet,
  idbSetAtomic,
  type PersistedWriteEpochMeta,
} from './sqliteIdbPersistence';
import {
  upsertAnimalPhotoRow,
  upsertAnimalReservationRow,
  upsertAnimalRow,
  upsertBreedingRow,
  upsertCageRow,
  upsertCareLogRow,
  upsertClientContactRow,
  upsertFeedAllocationRow,
  upsertFeedBatchRow,
  upsertJournalEntryRow,
  upsertJudgeAssignmentRow,
  upsertJudgeClubRow,
  upsertJudgeExpenseRow,
  upsertLedgerEntryRow,
  upsertMileageLogRow,
  upsertProcessingLogRow,
  upsertSettingsRow,
  upsertShowRow,
  upsertSpeciesRow,
  upsertTaskRow,
  upsertWaitlistEntryRow,
  upsertWoolHarvestRow,
  upsertYouthProjectBookRow,
} from './sqliteRowWriters';
import {
  assertSnapshotWriteRowLimits,
  mapAnimalRow,
  queryObjectBatchesFromDb,
  queryObjectsFromDb,
  readSnapshotFromDatabase,
  type SnapshotReadContext,
  type SnapshotReaderDeps,
} from './sqliteSnapshotReaders';
import {
  runSqliteTransaction,
} from './sqliteMutationHelpers';
import {
  getSafeIndexedDb,
  isIndexedDbBlockedError,
} from './storageProbes';
import {
  getAdjustedNowIsoUtc,
  isQuotaExceededError,
  listRollingSnapshotBackups,
  loadRollingSnapshotBackup,
  reportStorageWriteFailure,
  saveRollingSnapshotBackup,
} from './storageProtection';

export {
  executeIdbWriteWithQuotaRecovery,
  IDB_WRITE_EPOCH_KEY,
  type PersistedWriteEpochMeta,
};
export { purgeStaleBrowserCaches } from './browserCachePurge';

import { WebSqliteEntityWrites } from './webSqliteEntityWrites';
import { recordDatabaseBytesWritten } from './writeAccounting';
import { createSqlJsStatic } from './webSqliteRuntime';
import {
  loadAnimalPhotoDataUrlFromDb,
  loadAnimalPhotoDataUrlsBatchFromDb,
  loadFeedBatchTagPhotoDataUrlFromDb,
  loadFeedBatchTagPhotoDataUrlsBatchFromDb,
  loadLedgerEntryReceiptPhotoDataUrlFromDb,
  loadLedgerEntryReceiptPhotoDataUrlsBatchFromDb,
} from './webSqlitePhotoReads';
import {
  SQLITE_SCHEMA_VERSION,
  applySchemaMigrations,
  assertDatabaseIsAppBackup,
  assertDatabaseNotFromFuture,
  readSqliteUserVersion,
} from './webSqliteSchema';

import {
  NEWER_DATABASE_RELOAD_SENTENCE,
  reportNewerDatabaseInOpenTab,
  reportObservedDatabaseUserVersion,
} from './databaseChange';

export {
  SQLITE_SCHEMA_ALTER_COLUMNS,
  SQLITE_SCHEMA_VERSION,
  applySchemaMigrations,
  readSqliteUserVersion,
  type SqliteSchemaAlterColumn,
} from './webSqliteSchema';

const SQLITE_WASM_UNAVAILABLE_MESSAGE = 'SQLite WebAssembly engine is not available in this browser.';

/** Tables the migration-failure rescue streams out, in this order, when no snapshot can be read. */
const SALVAGE_TABLE_NAMES = ['animals', 'species_profiles'] as const;

const purgePrimaryQuotaCaches = async (): Promise<void> => {
  await purgeOpfsTmp().catch(() => null);
};

/** A newer copy exists in another tab; this session must reload before it writes. */
const NEWER_COPY_IN_ANOTHER_TAB_SENTENCE =
  'A newer copy of your records was saved in another tab but could not be read here. Reload this tab before editing.';

/** Marks an error whose own sentence the keeper should read instead of the generic save line. */
function keeperMessageError(message: string): Error {
  const error = new Error(message);
  (error as Error & { keeperMessage?: boolean }).keeperMessage = true;
  return error;
}


export class WebSqliteAdapter extends WebSqliteEntityWrites implements StorageAdapter {
  private SQL: SqlJsStatic | null = null;
  protected db: Database | null = null;
  protected fallbackSnapshot: WorkspaceSnapshot | null = null;
  private lastRollingSaveMs = 0;
  private wipedRecoveryContext: WipedStorageRecoveryContext | null = null;
  private corruptionRecoveryNotice: string | null = null;
  private newerSchemaNotice: string | null = null;
  private loadedEpoch = 0;
  private ephemeralMode = false;
  /**
   * The lightweight snapshot the fallback mirror was last written from, and
   * the database object it belongs to (batch 11). An entity save patches this
   * copy instead of re-reading every table to rebuild the mirror; any path
   * that replaces the database object invalidates it by identity.
   */
  private mirrorSnapshotCache: WorkspaceSnapshot | null = null;
  private mirrorCacheDb: Database | null = null;
  /** Wipe tombstone this tab booted with; a different one at save time means another tab erased. */
  private readonly wipeTombstoneIdAtBoot = readWipeTombstoneId();

  constructor(
    private readonly tabId: string = getCurrentTabId(),
    private readonly backingStore?: IStorageAdapter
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

  private async readPersistedWriteEpoch(): Promise<PersistedWriteEpochMeta> {
    if (this.backingStore) {
      try {
        const raw = await this.backingStore.getItem(IDB_WRITE_EPOCH_KEY);
        if (typeof raw === 'string' && raw.trim()) {
          const meta = JSON.parse(raw) as Partial<PersistedWriteEpochMeta>;
          const epoch = Number(meta?.epoch);
          if (meta && Number.isFinite(epoch) && epoch > 0) {
            return {
              epoch,
              writerTabId: typeof meta.writerTabId === 'string' ? meta.writerTabId : '',
              updatedAtIso: typeof meta.updatedAtIso === 'string' ? meta.updatedAtIso : '',
            };
          }
        }
      } catch {
        // Ignore read failure; treat as epoch 0
      }
      return { epoch: 0, writerTabId: '', updatedAtIso: '' };
    }
    if (this.ephemeralMode || !getSafeIndexedDb()) {
      return { epoch: 0, writerTabId: '', updatedAtIso: '' };
    }
    try {
      const meta = await idbGet<Partial<PersistedWriteEpochMeta>>(IDB_WRITE_EPOCH_KEY);
      const epoch = Number(meta?.epoch);
      if (meta && Number.isFinite(epoch) && epoch > 0) {
        return {
          epoch,
          writerTabId: typeof meta.writerTabId === 'string' ? meta.writerTabId : '',
          updatedAtIso: typeof meta.updatedAtIso === 'string' ? meta.updatedAtIso : '',
        };
      }
    } catch {
      // Ignore read failure; treat as epoch 0
    }
    return { epoch: 0, writerTabId: '', updatedAtIso: '' };
  }

  /**
   * Reloads `this.db` or `this.fallbackSnapshot` from IndexedDB if another tab has committed
   * a higher write epoch. MUST only be called while holding `DB_WRITE_LOCK_NAME` (or during
   * initialization under lock).
   */
  private async syncFromPersistedStorageIfStaleLocked(): Promise<boolean> {
    if (this.backingStore) {
      return false;
    }
    if (this.ephemeralMode || !getSafeIndexedDb()) {
      return false;
    }
    const persisted = await this.readPersistedWriteEpoch();
    if (persisted.epoch <= this.loadedEpoch) {
      return false;
    }

    if (this.SQL) {
      const savedBytes = await readDatabaseBytes().catch(() => null);
      if (savedBytes && savedBytes.byteLength > 0) {
        const headerCheck = validateSqliteFileHeader(savedBytes, IDB_PRIMARY_KEY);
        if (headerCheck.ok) {
          const reloadedDb = new this.SQL.Database(savedBytes);
          try {
            const reloadedVersion = readSqliteUserVersion(reloadedDb);
            reportObservedDatabaseUserVersion(reloadedVersion, SQLITE_SCHEMA_VERSION);
            if (reloadedVersion > SQLITE_SCHEMA_VERSION) {
              reportNewerDatabaseInOpenTab(reloadedVersion, SQLITE_SCHEMA_VERSION);
            } else if (reloadedVersion < SQLITE_SCHEMA_VERSION) {
              applySchemaMigrations(reloadedDb);
            }
          } catch (reloadErr) {
            try { reloadedDb.close(); } catch { /* dropped either way */ }
            throw reloadErr;
          }
          if (this.db) {
            try {
              this.db.close();
            } catch {
              // Ignore close error on superseded DB
            }
          }
          this.db = reloadedDb;
          this.fallbackSnapshot = null;
          this.loadedEpoch = persisted.epoch;
          return true;
        }
      }
    }

    const savedFallback = await idbGet<WorkspaceSnapshot>(IDB_FALLBACK_SNAPSHOT_KEY).catch(
      () => undefined
    );
    if (
      savedFallback &&
      typeof savedFallback === 'object' &&
      Array.isArray(savedFallback.animals) &&
      Array.isArray(savedFallback.speciesProfiles)
    ) {
      if (this.db) {
        try {
          this.db.close();
        } catch {
          // Ignore close error
        }
        this.db = null;
      }
      this.fallbackSnapshot = savedFallback;
      this.loadedEpoch = persisted.epoch;
      return true;
    }

    // Another tab committed a newer copy we cannot read. Advancing the epoch
    // here would arm the next save to overwrite that newer herd with this
    // tab's stale one, so refuse instead and let the caller surface it.
    throw keeperMessageError(NEWER_COPY_IN_ANOTHER_TAB_SENTENCE);
  }

  async syncFromPersistedStorageIfStale(): Promise<boolean> {
    if (this.backingStore || this.ephemeralMode || !getSafeIndexedDb()) {
      return false;
    }
    const persisted = await this.readPersistedWriteEpoch();
    if (persisted.epoch <= this.loadedEpoch) {
      return false;
    }
    return this.withDbWriteLock(() => this.syncFromPersistedStorageIfStaleLocked());
  }

  private async findRecoveredBackupSnapshot(
    skipRecoveryRestore = false
  ): Promise<{
    snapshot: WorkspaceSnapshot;
    source: string;
  } | null> {
    if (skipRecoveryRestore) return null;
    if (this.ephemeralMode || (!this.backingStore && !getSafeIndexedDb())) {
      return null;
    }
    let saved: WorkspaceSnapshot | undefined;
    if (this.backingStore) {
      const raw = await this.backingStore.getItem(IDB_FALLBACK_SNAPSHOT_KEY).catch(() => null);
      if (typeof raw === 'string' && raw.trim()) {
        try {
          saved = JSON.parse(raw) as WorkspaceSnapshot;
        } catch {
          // A corrupt fallback JSON is discarded; the primary database path still loads.
          saved = undefined;
        }
      }
    } else {
      saved = await idbGet<WorkspaceSnapshot>(IDB_FALLBACK_SNAPSHOT_KEY).catch(() => undefined);
    }
    if (
      saved &&
      typeof saved === 'object' &&
      Array.isArray(saved.animals) &&
      Array.isArray(saved.speciesProfiles) &&
      (saved.animals.length > 0 || saved.speciesProfiles.length > 0)
    ) {
      return {
        snapshot: saved,
        source: this.backingStore
          ? `${this.backingStore.name} JSON fallback mirror`
          : 'IndexedDB JSON fallback mirror',
      };
    }

    // Audit probe (development builds only): a session flag makes the rolling backups count as
    // "not restorable" so the wiped-storage decision runs and its `seed-` rule can be observed in
    // the running app. `import.meta.env.DEV` is false in every release build, so the branch is dead
    // code there and no keeper can reach it.
    let skipRollingRestore = false;
    if (import.meta.env.DEV) {
      try {
        skipRollingRestore =
          globalThis.sessionStorage?.getItem('pedigree.audit.skipRollingRestore') === '1';
      } catch {
        // A browser that refuses sessionStorage has no probe set, which is the normal state.
      }
    }
    try {
      const rollingList = skipRollingRestore ? [] : await listRollingSnapshotBackups();
      for (const item of rollingList) {
        const recovered = await loadRollingSnapshotBackup(item.key);
        if (
          recovered &&
          (recovered.animals.length > 0 || recovered.speciesProfiles.length > 0)
        ) {
          return {
            snapshot: recovered,
            source: `rolling backup "${item.key}" (${item.savedAtIso})`,
          };
        }
      }
    } catch (rollingErr) {
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message: 'Rolling backup scan failed',
        error: rollingErr,
      });
    }
    return null;
  }

  private async tryRestoreIntoFreshSqliteDbLocked(snapshot: WorkspaceSnapshot): Promise<boolean> {
    if (!this.SQL) return false;
    let freshDb: Database | null = null;
    try {
      freshDb = new this.SQL.Database();
      applySchemaMigrations(freshDb);
      if (this.db) {
        try {
          this.db.close();
        } catch {
          // Ignore close failure on previous handle
        }
      }
      this.db = freshDb;
      this.fallbackSnapshot = null;
      await this.replaceSnapshotLocked(snapshot, 'restoreFreshSqliteDb');
      return true;
    } catch (rebuildErr) {
      if ((rebuildErr as { primaryCommitted?: unknown } | null)?.primaryCommitted === true) {
        // The rebuilt image is on disk; keep its handle instead of falling back to stale JSON.
        return true;
      }
      if (freshDb) {
        try { freshDb.close(); } catch { /* dropped either way */ }
      }
      this.db = null;
      this.fallbackSnapshot = snapshot;
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message:
          'Fresh SQLite rebuild failed; using IndexedDB JSON mode',
        error: rebuildErr,
      });
      return false;
    }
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

  private withDbWriteLock<T>(
    task: () => Promise<T>,
    options?: { allowUnlockedFallback?: boolean }
  ): Promise<T> {
    return withCrossTabLock(DB_WRITE_LOCK_NAME, task, {
      // Ephemeral sessions keep records only in memory, so there is no shared store to guard;
      // they opt into the unlocked fallback when a restricted browser refuses Web Locks.
      allowUnlockedFallback: this.ephemeralMode || options?.allowUnlockedFallback === true,
    });
  }

  private async initializeLocked(options?: SnapshotLoadOptions): Promise<WorkspaceSnapshot> {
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

      // Parallelize SQLite WASM download/compile with IndexedDB / native backing-store reads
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

        // Automated pre-upgrade OPFS snapshot before migrating older schema versions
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

  /**
   * Writes the JSON fallback mirror with stripped photo payloads. Every device tier dehydrates the
   * mirror this way (`verify:memory` enforces it); callers treat a write failure as non-fatal.
   */
  private writeFallbackMirror(
    snapshot: WorkspaceSnapshot,
    policy: ReturnType<typeof getTierStoragePolicy>
  ): Promise<void> {
    const mirror = stripPhotoDataUrlsFromSnapshot(snapshot, policy.snapshotThumbnailBudgetChars);
    return this.backingStore
      ? this.backingStore.setItem(IDB_FALLBACK_SNAPSHOT_KEY, JSON.stringify(mirror))
      : idbSet(IDB_FALLBACK_SNAPSHOT_KEY, mirror, purgePrimaryQuotaCaches);
  }

  private prepareSqliteBytesForWrite(db: Database, epoch: number): Uint8Array {
    assertSnapshotWriteRowLimits(db);
    db.run(`PRAGMA application_id = ${epoch};`);
    const bytes = db.export();
    const fileCheck = validateSqliteFileHeader(bytes, IDB_PRIMARY_KEY);
    if (!fileCheck.ok) throw new Error(fileCheck.error);
    return bytes;
  }

  private async persistToDiskLocked(
    preloadedSnapshot?: WorkspaceSnapshot,
    reason?: string,
    mirrorPatch?: (snapshot: WorkspaceSnapshot) => void
  ): Promise<void> {
    if (this.backingStore?.isFollower?.()) return;
    // Another tab erased this deployment after this tab booted: saving would resurrect it.
    assertNoFactoryWipeSince(this.wipeTombstoneIdAtBoot);
    if (this.ephemeralMode || (!this.backingStore && !getSafeIndexedDb())) {
      this.ephemeralMode = true;
      this.loadedEpoch = this.loadedEpoch + 1;
      publishCrossTabDbCommit({
        epoch: this.loadedEpoch,
        writerTabId: this.tabId,
        reason,
      });
      return;
    }

    const persisted = await this.readPersistedWriteEpoch();
    // A whole-image write must not replace a newer copy saved by another tab. Without Web Locks
    // two tabs can pass their pre-save sync before either writes; this second check at the one
    // persistence seam makes the later writer refuse instead of dropping the other tab's rows.
    if (this.loadedEpoch > 0 && persisted.epoch > this.loadedEpoch) {
      throw keeperMessageError(NEWER_COPY_IN_ANOTHER_TAB_SENTENCE);
    }
    const nextEpoch = Math.max(persisted.epoch, this.loadedEpoch) + 1;
    const epochMeta: PersistedWriteEpochMeta = {
      epoch: nextEpoch,
      writerTabId: this.tabId,
      updatedAtIso: getAdjustedNowIsoUtc(),
    };
    // Refuse a write that would leave a workspace the next open cannot read, before any disk write.
    // The epoch goes into the image header so a crash before the marker write still reloads it.
    const sqliteBytes = this.db ? this.prepareSqliteBytesForWrite(this.db, nextEpoch) : null;
    if (sqliteBytes) recordDatabaseBytesWritten(sqliteBytes.byteLength);

    // The primary image is already verified on disk when the epoch-meta write runs. A marker
    // failure is still reported to the keeper as a partial save, and the committed memory state
    // is kept so the next save cannot roll the new herd back.
    let primaryCommitted = false;
    const writeEpochMeta = async (write: () => Promise<void>) => {
      try {
        await write();
      } catch (epochErr) {
        if (!primaryCommitted) throw epochErr;
        logDiagnosticEvent({
          level: 'warn',
          category: 'storage',
          message: 'Records saved; the cross-tab write marker could not be updated',
          error: epochErr,
        });
        const markerErr = new Error(
          'Records saved; the cross-tab write marker could not be updated'
        );
        (markerErr as Error & { primaryCommitted?: boolean; cause?: unknown }).primaryCommitted = true;
        (markerErr as Error & { cause?: unknown }).cause = epochErr;
        throw markerErr;
      }
    };
    try {
      if (this.backingStore) {
        if (sqliteBytes) {
          await this.backingStore.setItem(IDB_PRIMARY_KEY, sqliteBytes);
          primaryCommitted = true;
          await writeEpochMeta(() =>
            this.backingStore!.setItem(IDB_WRITE_EPOCH_KEY, JSON.stringify(epochMeta))
          );
        } else if (this.fallbackSnapshot) {
          await this.backingStore.setItem(
            IDB_FALLBACK_SNAPSHOT_KEY,
            JSON.stringify(this.fallbackSnapshot)
          );
          primaryCommitted = true;
          await writeEpochMeta(() =>
            this.backingStore!.setItem(IDB_WRITE_EPOCH_KEY, JSON.stringify(epochMeta))
          );
        }
        if (hasStorageOperation(this.backingStore, 'flush')) {
          await this.backingStore.flush?.();
        }
      } else if (sqliteBytes) {
        // The one save path: it writes, reads the file back, compares, and only then reports saved.
        // A save that does not hold throws, and the caller names the failure on screen.
        await writeDatabaseBytes(sqliteBytes, reason ?? 'persistToDisk');
        primaryCommitted = true;
        await writeEpochMeta(() =>
          idbSetAtomic([{ key: IDB_WRITE_EPOCH_KEY, value: epochMeta }], purgePrimaryQuotaCaches)
        );
      } else if (this.fallbackSnapshot) {
        await idbSetAtomic(
          [
            { key: IDB_FALLBACK_SNAPSHOT_KEY, value: this.fallbackSnapshot },
            { key: IDB_WRITE_EPOCH_KEY, value: epochMeta },
          ],
          purgePrimaryQuotaCaches
        );
      }
      this.loadedEpoch = nextEpoch;
      publishCrossTabDbCommit({
        epoch: nextEpoch,
        writerTabId: this.tabId,
        reason,
      });
    } catch (err) {
      if ((err as { primaryCommitted?: unknown } | null)?.primaryCommitted === true) {
        this.mirrorSnapshotCache = null;
        this.mirrorCacheDb = null;
        throw err;
      }
      if (!this.backingStore && !isQuotaExceededError(err) && isIndexedDbBlockedError(err)) {
        this.ephemeralMode = true;
        this.loadedEpoch = nextEpoch;
        logDiagnosticEvent({
          level: 'warn',
          category: 'storage',
          message:
            'IndexedDB write blocked by browser privacy/lockdown policy — degrading cleanly to ephemeral in-memory session mode',
          error: err,
        });
        publishCrossTabDbCommit({
          epoch: nextEpoch,
          writerTabId: this.tabId,
          reason,
        });
        return;
      }
      logDiagnosticEvent({
        level: 'error',
        category: isQuotaExceededError(err) ? 'storage' : isMemoryLikeError(err) ? 'memory' : 'storage',
        message: isQuotaExceededError(err)
          ? 'IndexedDB storage quota exceeded while saving database'
          : 'Failed writing local database to IndexedDB',
        error: err,
      });
      throw err;
    }

    // Refresh the JSON fallback mirror on every committed save, so the copy a missing or cut-short
    // primary recovers from matches the latest committed save. Await it before the save returns;
    // an early tab close then recovers this save, not an older copy. The rolling backup keeps its
    // slower interval and still skips empty snapshots.
    const nowMs = Date.now();
    try {
      const policy = getTierStoragePolicy(detectCurrentDeviceCapability().tier);
      // Mirror source, cheapest first: the caller's post-write snapshot, a
      // patch of the cached mirror copy, or a full table re-read. The patch
      // is the entity write's own fallback branch, so the mirror holds the
      // same rows the database does; the cache is re-stripped below so a
      // patched-in full photo payload never lingers in memory.
      let snap = preloadedSnapshot;
      if (!snap && mirrorPatch && this.db && this.mirrorSnapshotCache && this.mirrorCacheDb === this.db) {
        snap = { ...this.mirrorSnapshotCache };
        mirrorPatch(snap);
      }
      snap ??= this.loadSnapshotUnlocked({ lightweightPhotos: true });
      if (this.db) {
        this.mirrorSnapshotCache = stripPhotoDataUrlsFromSnapshot(
          snap,
          policy.snapshotThumbnailBudgetChars
        );
        this.mirrorCacheDb = this.db;
      }
      // Skip empty snapshots so a 0-animal shell never shadows a valid rolling recovery point.
      if (this.db && snap.animals.length > 0) {
        await this.writeFallbackMirror(snap, policy);
      }
      if (snap.animals.length > 0 && nowMs - this.lastRollingSaveMs > policy.rollingMirrorIntervalMs) {
        this.lastRollingSaveMs = nowMs;
        markPriorUseSentinelFromSnapshot(snap);
        void saveRollingSnapshotBackup(snap, {
          maxRollingBackups: policy.rollingIdbCap,
          dehydratePhotos: policy.dehydrateMirrorPhotos,
        }).catch(() => { /* Non-fatal background rolling backup: the mirror save already runs. */ });
      }
    } catch (err) {
      // Non-fatal background mirror error
      if (isQuotaExceededError(err)) reportStorageWriteFailure('save', err);
    }
  }

  /**
   * The total photo-preview memory this device tier may hold in a snapshot.
   *
   * The tier policy is the only place the number is decided; this only resolves it and falls back
   * to the strictest tier when the runtime cannot answer (a worker without DOM globals).
   */
  private getSnapshotThumbnailBudgetChars(): number {
    try {
      return getSnapshotThumbnailBudgetCharsForTier(detectCurrentDeviceCapability().tier);
    } catch {
      // Detection cannot throw meaningfully; the strictest tier's budget is the safe answer.
      return DEFAULT_SNAPSHOT_THUMBNAIL_BUDGET_CHARS;
    }
  }

  private queryObjects(sql: string): Record<string, unknown>[] {
    if (!this.db) return [];
    return queryObjectsFromDb(this.db, sql, 'live');
  }

  /**
   * Streams the salvage tables in bounded batches for the migration-failure rescue, so the dump
   * writes each batch as it arrives instead of holding every row of both tables in memory.
   */
  private async *streamSalvageStoreBatches(): AsyncGenerator<RawStoreBatch, void, void> {
    if (!this.db) return;
    // Every app table, not just animals/species, or the rescue is a partial herd.
    let tableNames: string[] = [...SALVAGE_TABLE_NAMES];
    try {
      const found = this.queryObjects(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
      ).map((row) => String(row.name || '')).filter(Boolean);
      if (found.length) tableNames = found;
    } catch {
      // Fallback tables above are still salvaged.
    }
    for (const tableName of tableNames) {
      try {
        for (const rows of queryObjectBatchesFromDb(
          this.db,
          `SELECT * FROM "${tableName.replace(/"/g, '""')}"`
        )) {
          yield { storeName: tableName, rows };
        }
      } catch {
        // One unreadable table must not stop the rescue of the rest.
      }
    }
  }

  private safeParseJson<T>(raw: unknown, fallback: T, contextLabel: string): T {
    if (raw === null || raw === undefined || raw === '') return fallback;
    try {
      const parsed = JSON.parse(String(raw));
      return parsed === null || parsed === undefined ? fallback : (parsed as T);
    } catch (err) {
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message: `Auto-recovered malformed JSON in ${contextLabel}`,
        error: err,
      });
      return fallback;
    }
  }

  private loadSnapshotUnlocked(
    options?: SnapshotLoadOptions,
    context: SnapshotReadContext = 'live'
  ): WorkspaceSnapshot {
    if (!this.db) {
      const base = this.fallbackSnapshot ?? buildEmptyShellSnapshot();
      return options?.lightweightPhotos
        ? stripPhotoDataUrlsFromSnapshot(base, this.getSnapshotThumbnailBudgetChars())
        : base;
    }
    const snap = readSnapshotFromDatabase(this.db, options, this.snapshotReaderDeps(), context);
    // The reader returns one preview per photo; the snapshot may only keep what this tier's total
    // preview budget affords, or a 400-head herd still holds every thumbnail for the whole session.
    return options?.lightweightPhotos
      ? capSnapshotThumbnails(snap, this.getSnapshotThumbnailBudgetChars())
      : snap;
  }

  async loadSnapshot(options?: SnapshotLoadOptions): Promise<WorkspaceSnapshot> {
    if (!this.db && !this.fallbackSnapshot) {
      this.fallbackSnapshot = buildEmptyShellSnapshot();
    }
    const persisted = await this.readPersistedWriteEpoch();
    if (persisted.epoch > this.loadedEpoch) {
      return this.withDbWriteLock(async () => {
        await this.syncFromPersistedStorageIfStaleLocked();
        return this.loadSnapshotUnlocked(options);
      });
    }
    return this.loadSnapshotUnlocked(options);
  }

  async loadAnimalPhotoDataUrl(photoId: string): Promise<string | null> {
    if (!photoId) return null;
    await this.syncFromPersistedStorageIfStale();
    return loadAnimalPhotoDataUrlFromDb(this.db, this.fallbackSnapshot, photoId);
  }

  async loadAnimalPhotoDataUrlsBatch(photoIds?: string[]): Promise<Record<string, string>> {
    await this.syncFromPersistedStorageIfStale();
    return loadAnimalPhotoDataUrlsBatchFromDb(this.db, this.fallbackSnapshot, photoIds);
  }

  async loadFeedBatchTagPhotoDataUrl(batchId: string): Promise<string | null> {
    await this.syncFromPersistedStorageIfStale();
    return loadFeedBatchTagPhotoDataUrlFromDb(this.db, this.fallbackSnapshot, batchId);
  }

  async loadFeedBatchTagPhotoDataUrlsBatch(batchIds?: string[]): Promise<Record<string, string>> {
    await this.syncFromPersistedStorageIfStale();
    return loadFeedBatchTagPhotoDataUrlsBatchFromDb(this.db, this.fallbackSnapshot, batchIds);
  }

  async loadLedgerEntryReceiptPhotoDataUrl(entryId: string): Promise<string | null> {
    await this.syncFromPersistedStorageIfStale();
    return loadLedgerEntryReceiptPhotoDataUrlFromDb(this.db, this.fallbackSnapshot, entryId);
  }

  async loadLedgerEntryReceiptPhotoDataUrlsBatch(
    entryIds?: string[]
  ): Promise<Record<string, string>> {
    await this.syncFromPersistedStorageIfStale();
    return loadLedgerEntryReceiptPhotoDataUrlsBatchFromDb(this.db, this.fallbackSnapshot, entryIds);
  }

  async queryPedigreeNeighborhood(rootIds: string[], maxDepth: number): Promise<Animal[]> {
    const cleanRoots = Array.from(new Set(rootIds.filter((id) => typeof id === 'string' && id.trim().length > 0)));
    if (cleanRoots.length === 0) return [];
    const boundedDepth = Math.min(8, Math.max(0, Math.floor(maxDepth)));
    await this.syncFromPersistedStorageIfStale();

    const MAX_RECORDS = 512;
    const collected: Animal[] = [];
    const visited = new Set<string>();
    let frontier = cleanRoots;

    if (!this.db) {
      const byId = new Map<string, Animal>();
      for (const a of this.fallbackSnapshot?.animals ?? []) {
        byId.set(a.id, a);
      }
      for (let depth = 0; depth <= boundedDepth && frontier.length > 0 && collected.length < MAX_RECORDS; depth++) {
        const nextFrontier: string[] = [];
        for (const id of frontier) {
          if (visited.has(id) || collected.length >= MAX_RECORDS) continue;
          visited.add(id);
          const found = byId.get(id);
          if (!found) continue;
          collected.push(found);
          if (depth < boundedDepth) {
            if (found.sireId && !visited.has(found.sireId)) nextFrontier.push(found.sireId);
            if (found.damId && !visited.has(found.damId)) nextFrontier.push(found.damId);
          }
        }
        frontier = nextFrontier;
      }
      return collected;
    }

    for (let depth = 0; depth <= boundedDepth && frontier.length > 0 && collected.length < MAX_RECORDS; depth++) {
      const batchToFetch: string[] = [];
      for (const id of frontier) {
        if (!visited.has(id)) {
          visited.add(id);
          batchToFetch.push(id);
        }
      }
      if (batchToFetch.length === 0) break;

      const nextFrontier: string[] = [];
      for (let i = 0; i < batchToFetch.length; i += 64) {
        if (collected.length >= MAX_RECORDS) break;
        const chunk = batchToFetch.slice(i, i + 64);
        const placeholders = chunk.map(() => '?').join(', ');
        const stmt = this.db.prepare(
          `SELECT * FROM animals WHERE id IN (${placeholders})`
        );
        try {
          stmt.bind(chunk);
          while (stmt.step()) {
            if (collected.length >= MAX_RECORDS) break;
            const animal = mapAnimalRow(stmt.getAsObject(), (raw, fallback, label) =>
              this.safeParseJson(raw, fallback, label)
            );
            collected.push(animal);
            if (depth < boundedDepth) {
              if (animal.sireId && !visited.has(animal.sireId)) nextFrontier.push(animal.sireId);
              if (animal.damId && !visited.has(animal.damId)) nextFrontier.push(animal.damId);
            }
          }
        } finally {
          stmt.free();
        }
      }
      frontier = nextFrontier;
    }

    return collected;
  }

  async queryPedigreeBranchAncestorsExist(
    animalIds: string[]
  ): Promise<Record<string, boolean>> {
    const out: Record<string, boolean> = {};
    const cleanIds = Array.from(new Set(animalIds.filter((id) => typeof id === 'string' && id.trim().length > 0)));
    if (cleanIds.length === 0) return out;
    await this.syncFromPersistedStorageIfStale();

    if (!this.db) {
      const byId = new Map<string, Animal>();
      for (const a of this.fallbackSnapshot?.animals ?? []) {
        byId.set(a.id, a);
      }
      for (const id of cleanIds) {
        const a = byId.get(id);
        if (!a) {
          out[id] = false;
          continue;
        }
        out[id] = Boolean(
          (a.sireId && byId.has(a.sireId)) ||
            (a.damId && byId.has(a.damId)) ||
            a.offloadedColdKey
        );
      }
      return out;
    }

    const parentRefs: Array<{ id: string; sireId: string; damId: string; archivedKey: string }> = [];
    const candidateParentIds = new Set<string>();

    for (let i = 0; i < cleanIds.length; i += 64) {
      const chunk = cleanIds.slice(i, i + 64);
      const placeholders = chunk.map(() => '?').join(', ');
      const stmt = this.db.prepare(
        `SELECT id, sire_id, dam_id, offloaded_cold_key FROM animals WHERE id IN (${placeholders})`
      );
      try {
        stmt.bind(chunk);
        while (stmt.step()) {
          const r = stmt.getAsObject() as {
            id?: unknown;
            sire_id?: unknown;
            dam_id?: unknown;
            offloaded_cold_key?: unknown;
          };
          const id = String(r.id || '');
          const sireId = String(r.sire_id || '');
          const damId = String(r.dam_id || '');
          const archivedKey = String(r.offloaded_cold_key || '');
          if (id) {
            parentRefs.push({ id, sireId, damId, archivedKey });
            if (sireId) candidateParentIds.add(sireId);
            if (damId) candidateParentIds.add(damId);
          }
        }
      } finally {
        stmt.free();
      }
    }

    const existingParents = new Set<string>();
    const parentIdArr = Array.from(candidateParentIds);
    for (let i = 0; i < parentIdArr.length; i += 64) {
      const chunk = parentIdArr.slice(i, i + 64);
      const placeholders = chunk.map(() => '?').join(', ');
      const stmt = this.db.prepare(
        `SELECT id FROM animals WHERE id IN (${placeholders})`
      );
      try {
        stmt.bind(chunk);
        while (stmt.step()) {
          const r = stmt.getAsObject() as { id?: unknown };
          const pid = String(r.id || '');
          if (pid) existingParents.add(pid);
        }
      } finally {
        stmt.free();
      }
    }

    for (const ref of parentRefs) {
      out[ref.id] = Boolean(
        (ref.sireId && existingParents.has(ref.sireId)) ||
          (ref.damId && existingParents.has(ref.damId)) ||
          ref.archivedKey
      );
    }
    return out;
  }

  async replaceSnapshot(snapshot: WorkspaceSnapshot): Promise<void> {
    return this.withDbWriteLock(async () => {
      this.assertDatabaseNotNewerForWrite();
      await this.replaceSnapshotLocked(snapshot, 'replaceSnapshot');
    });
  }

  private async replaceSnapshotLocked(
    snapshot: WorkspaceSnapshot,
    reason = 'replaceSnapshot'
  ): Promise<void> {
    if (!this.db) {
      const previousFallback = this.fallbackSnapshot;
      const existingById = new Map<string, string>();
      for (const prev of this.fallbackSnapshot?.animalPhotos ?? []) {
        if (prev.dataUrl) existingById.set(prev.id, prev.dataUrl);
      }
      const nextPhotos = (snapshot.animalPhotos ?? []).map((p) =>
        p.dataUrl ? p : { ...p, dataUrl: existingById.get(p.id) || p.thumbnailDataUrl || '' }
      );
      const nextSnap: WorkspaceSnapshot = { ...snapshot, animalPhotos: nextPhotos };
      this.fallbackSnapshot = nextSnap;
      try {
        await this.persistToDiskLocked(nextSnap, reason);
      } catch (err) {
        if ((err as { primaryCommitted?: unknown } | null)?.primaryCommitted !== true) {
          this.fallbackSnapshot = previousFallback;
        }
        throw err;
      }
      return;
    }

    const photos = snapshot.animalPhotos ?? [];
    const hasDehydratedPhoto = photos.some((p) => !p.dataUrl);
    const incomingPhotoIds = new Set(photos.map((p) => p.id));

    const db = this.db;
    let nextDb: Database | null = null;
    try {
      nextDb = new this.SQL!.Database(db.export());
      this.replaceSnapshotRows(nextDb, snapshot, photos, incomingPhotoIds);
      this.db = nextDb;
      await this.persistToDiskLocked(hasDehydratedPhoto ? undefined : snapshot, reason);
      try {
        db.close();
      } catch {
        // The old in-memory image is no longer used.
      }
    } catch (err) {
      if ((err as { primaryCommitted?: unknown } | null)?.primaryCommitted === true) {
        // The replacement is already on disk; keep nextDb as this tab's live database.
        try {
          db.close();
        } catch {
          // Ignore close error on the superseded database.
        }
        throw err;
      }
      // Keep the pre-replacement database if the disk write is refused.
      this.db = db;
      try {
        nextDb?.close();
      } catch {
        // Ignore close error on the rejected snapshot database.
      }
      throw err;
    }
  }

  private replaceSnapshotRows(
    db: Database,
    snapshot: WorkspaceSnapshot,
    photos: WorkspaceSnapshot['animalPhotos'],
    incomingPhotoIds: Set<string>
  ): void {
    runSqliteTransaction(db, (txDb) => {
      txDb.run('DELETE FROM workspace_settings;');
      txDb.run('DELETE FROM species_profiles;');
      txDb.run('DELETE FROM animals;');
      // Keep rows the incoming snapshot still names: upsertAnimalPhotoRow reads each matched
      // row's stored data_url inside this transaction, so a dehydrated photo keeps its full-res
      // payload without first loading the whole photo table into a map.
      const stalePhotoIds: string[] = [];
      const photoIdStmt = txDb.prepare('SELECT id FROM animal_photos');
      try {
        while (photoIdStmt.step()) {
          const id = String((photoIdStmt.getAsObject() as { id?: unknown }).id || '');
          if (id && !incomingPhotoIds.has(id)) stalePhotoIds.push(id);
        }
      } finally {
        photoIdStmt.free();
      }
      if (stalePhotoIds.length > 0) {
        const deletePhotoStmt = txDb.prepare('DELETE FROM animal_photos WHERE id = ?');
        try {
          for (const id of stalePhotoIds) {
            deletePhotoStmt.bind([id]);
            deletePhotoStmt.step();
            deletePhotoStmt.reset();
          }
        } finally {
          deletePhotoStmt.free();
        }
      }
      txDb.run('DELETE FROM cages;');
      txDb.run('DELETE FROM breedings;');
      txDb.run('DELETE FROM workspace_tasks;');
      txDb.run('DELETE FROM care_logs;');
      txDb.run('DELETE FROM shows;');
      txDb.run('DELETE FROM feed_batches;');
      txDb.run('DELETE FROM feed_allocations;');
      txDb.run('DELETE FROM ledger_entries;');
      txDb.run('DELETE FROM processing_logs;');
      txDb.run('DELETE FROM youth_project_books;');
      txDb.run('DELETE FROM client_contacts;');
      txDb.run('DELETE FROM waitlist_entries;');
      txDb.run('DELETE FROM animal_reservations;');
      txDb.run('DELETE FROM wool_harvests;');
      txDb.run('DELETE FROM mileage_logs;');
      txDb.run('DELETE FROM journal_entries;');
      txDb.run('DELETE FROM judge_clubs;');
      txDb.run('DELETE FROM judge_assignments;');
      txDb.run('DELETE FROM judge_expenses;');

      upsertSettingsRow(txDb, snapshot.settings);
      for (const sp of snapshot.speciesProfiles) upsertSpeciesRow(txDb, sp);
      for (const a of snapshot.animals) upsertAnimalRow(txDb, a);
      for (const p of photos) {
        upsertAnimalPhotoRow(txDb, p);
        // The old replace deleted every photo row first, so a blank incoming preview always won;
        // upsertAnimalPhotoRow would otherwise keep the stored preview for a blank incoming one.
        if (!p.thumbnailDataUrl) {
          txDb.run('UPDATE animal_photos SET thumbnail_data_url = ? WHERE id = ?', ['', p.id]);
        }
      }
      for (const c of snapshot.cages) upsertCageRow(txDb, c);
      for (const b of snapshot.breedings) upsertBreedingRow(txDb, b);
      for (const t of snapshot.tasks) upsertTaskRow(txDb, t);
      for (const l of snapshot.careLogs) upsertCareLogRow(txDb, l);
      for (const s of snapshot.shows) upsertShowRow(txDb, s);
      for (const fb of snapshot.feedBatches ?? []) upsertFeedBatchRow(txDb, fb);
      for (const fa of snapshot.feedAllocations ?? []) upsertFeedAllocationRow(txDb, fa);
      for (const le of snapshot.ledgerEntries ?? []) upsertLedgerEntryRow(txDb, le);
      for (const pl of snapshot.processingLogs ?? []) upsertProcessingLogRow(txDb, pl);
      for (const yp of snapshot.youthProjectBooks ?? []) upsertYouthProjectBookRow(txDb, yp);
      for (const cc of snapshot.clientContacts ?? []) upsertClientContactRow(txDb, cc);
      for (const wl of snapshot.waitlistEntries ?? []) upsertWaitlistEntryRow(txDb, wl);
      for (const ar of snapshot.animalReservations ?? []) upsertAnimalReservationRow(txDb, ar);
      for (const wh of snapshot.woolHarvests ?? []) upsertWoolHarvestRow(txDb, wh);
      for (const ml of snapshot.mileageLogs ?? []) upsertMileageLogRow(txDb, ml);
      for (const je of snapshot.journalEntries ?? []) upsertJournalEntryRow(txDb, je);
      for (const jc of snapshot.judgeClubs ?? []) upsertJudgeClubRow(txDb, jc);
      for (const ja of snapshot.judgeAssignments ?? []) upsertJudgeAssignmentRow(txDb, ja);
      for (const jx of snapshot.judgeExpenses ?? []) upsertJudgeExpenseRow(txDb, jx);
    });
  }

  private snapshotReaderDeps(): SnapshotReaderDeps {
    return {
      safeParseJson: (raw, fallback, label) => this.safeParseJson(raw, fallback, label),
    };
  }

  /**
   * Refuses a write when the open database was stamped by a build newer than this one. The tab was
   * already open when the other copy migrated, so this is also where the reload notice is raised.
   */
  private assertDatabaseNotNewerForWrite(): void {
    if (!this.db) return;
    const version = readSqliteUserVersion(this.db);
    if (version <= SQLITE_SCHEMA_VERSION) return;
    reportNewerDatabaseInOpenTab(version, SQLITE_SCHEMA_VERSION);
    throw new Error(NEWER_DATABASE_RELOAD_SENTENCE);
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


  /**
   * Deletes the JSON fallback mirror: a second whole-workspace copy, photo text included, that the
   * next write regenerates. The primary database and the rolling vault are not touched. Used by the
   * Storage Stress page's Clear, which otherwise freed the rows but not their bytes.
   */
  async releaseDuplicateMirror(): Promise<void> {
    await idbDelete(IDB_FALLBACK_SNAPSHOT_KEY);
  }

  async exportRawSqliteBytes(): Promise<Uint8Array | null> {
    return this.withDbWriteLock(async () => {
      await this.syncFromPersistedStorageIfStaleLocked();
      if (!this.db) return null;
      return sealSqliteBackupBytes(this.db.export());
    });
  }

  async inspectRawSqliteBytes(
    bytes: Uint8Array,
    options?: SnapshotLoadOptions
  ): Promise<WorkspaceSnapshot> {
    const headerCheck = validateSqliteFileHeader(bytes);
    if (!headerCheck.ok) {
      throw new Error(headerCheck.error);
    }
    if (checkSqliteBackupSeal(bytes) === 'mismatch') {
      throw new Error(SQLITE_BACKUP_SEAL_MISMATCH_ERROR);
    }
    const readableBytes = stripSqliteBackupSeal(bytes);
    if (!this.SQL) {
      this.SQL = await createSqlJsStatic();
    }
    if (!this.SQL) {
      throw new Error(SQLITE_WASM_UNAVAILABLE_MESSAGE);
    }
    const tempDb = new this.SQL.Database(readableBytes);
    try {
      assertDatabaseNotFromFuture(tempDb);
      assertDatabaseIsAppBackup(tempDb);
      applySchemaMigrations(tempDb);
      const inspected = readSnapshotFromDatabase(tempDb, options, this.snapshotReaderDeps());
      // The pre-import preview is a lightweight snapshot like any other: the restore screen must
      // not materialise one preview per photo of a 500-photo database it has not accepted yet.
      return options?.lightweightPhotos
        ? capSnapshotThumbnails(inspected, this.getSnapshotThumbnailBudgetChars())
        : inspected;
    } finally {
      try {
        tempDb.close();
      } catch {
        // Ignore close error on inspection database
      }
    }
  }

  async importRawSqliteBytes(
    bytes: Uint8Array,
    options?: SnapshotLoadOptions
  ): Promise<WorkspaceSnapshot> {
    return this.withDbWriteLock(async () => {
      if (!this.SQL) {
        this.SQL = await createSqlJsStatic();
      }
      if (!this.SQL) {
        throw new Error(SQLITE_WASM_UNAVAILABLE_MESSAGE);
      }
      const headerCheck = validateSqliteFileHeader(bytes);
      if (!headerCheck.ok) {
        throw new Error(headerCheck.error);
      }
      if (checkSqliteBackupSeal(bytes) === 'mismatch') {
        throw new Error(SQLITE_BACKUP_SEAL_MISMATCH_ERROR);
      }
      const readableBytes = stripSqliteBackupSeal(bytes);
      const importedDb = new this.SQL.Database(readableBytes);
      try {
        assertDatabaseNotFromFuture(importedDb);
        assertDatabaseIsAppBackup(importedDb);
      } catch (guardErr) {
        try {
          importedDb.close();
        } catch {
          // Ignore close error on the rejected database
        }
        throw guardErr;
      }
      try {
        applySchemaMigrations(importedDb);
      } catch (migErr) {
        try { importedDb.close(); } catch { /* dropped either way */ }
        throw migErr;
      }
      // The import's working copy is the instance until its write holds. A write that fails puts the
      // keeper's own database back, so no later save can commit the file they were told did not load.
      const previousDb = this.db;
      const previousFallback = this.fallbackSnapshot;
      this.db = importedDb;
      this.fallbackSnapshot = null;
      try {
        // The imported workspace is read before its image is written: only an image this app can
        // read back may become the saved store, so a read that throws cannot leave the keeper's
        // herd replaced by half an import.
        const importedSnapshot = this.loadSnapshotUnlocked(options, 'snapshot');
        await this.persistToDiskLocked(undefined, 'importRawSqliteBytes');
        if (previousDb) {
          try {
            previousDb.close();
          } catch {
            // Ignore close error on superseded DB
          }
        }
        return importedSnapshot;
      } catch (err) {
        if ((err as { primaryCommitted?: unknown } | null)?.primaryCommitted === true) {
          if (previousDb) {
            try {
              previousDb.close();
            } catch {
              // Ignore close error on the superseded DB
            }
          }
        } else {
          this.db = previousDb;
          this.fallbackSnapshot = previousFallback;
          try {
            importedDb.close();
          } catch {
            // Ignore close error on the rejected import
          }
        }
        throw err;
      }
    });
  }

  async resetConnection(options?: SnapshotLoadOptions): Promise<WorkspaceSnapshot> {
    return this.withDbWriteLock(async () => {
      if (this.db) {
        try {
          this.db.close();
        } catch {
          // Ignore close error on already-closed WASM DB
        }
        this.db = null;
      }
      this.SQL = null;
      this.fallbackSnapshot = null;
      this.loadedEpoch = 0;
      this.ephemeralMode = false;
      if (getSafeIndexedDb()) {
        try {
          await idbDelete(IDB_FALLBACK_SNAPSHOT_KEY);
        } catch {
          // Ignore fallback delete failure
        }
      }
      return this.initializeLocked(options);
    });
  }

  async rebuildCleanDatabase(options?: SnapshotLoadOptions): Promise<WorkspaceSnapshot> {
    return this.withDbWriteLock(async () => {
      if (this.db) {
        try {
          this.db.close();
        } catch {
          // Ignore close error
        }
        this.db = null;
      }
      this.SQL = null;
      this.fallbackSnapshot = null;
      this.loadedEpoch = 0;
      this.ephemeralMode = false;
      if (getSafeIndexedDb()) {
        try {
          // `/db` only, and only because a reset asked: the store never touches another namespace.
          await clearDatabaseBytes('rebuildCleanDatabase');
          await idbDelete(IDB_FALLBACK_SNAPSHOT_KEY);
        } catch (err) {
          if (!isIndexedDbBlockedError(err)) {
            throw err;
          }
        }
      }
      // A reset is explicit, so it must not re-enter the wiped-storage pause; it still starts empty
      // unless the caller asked for the sample herds back with `initialSeed: 'sample'`.
      return this.initializeLocked({
        ...options,
        allowSeedFresh: options?.allowSeedFresh ?? true,
        skipRecoveryRestore: true,
      });
    });
  }
}
