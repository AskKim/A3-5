/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps open tabs in step with the newest saved copy, and finds a backup copy to restore when the database is missing or damaged.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Recovery and sync seam for `WebSqliteAdapter`: persisted write-epoch reads, stale-tab reload under the write lock, fallback and rolling backup discovery, and restore into a fresh SQLite database.
 */

import type { Database, SqlJsStatic } from 'sql.js';
import { validateSqliteFileHeader } from '../../domain/inputSanitization';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { IStorageAdapter } from '@engine/storage/index';
import type { SnapshotLoadOptions } from '../storageAdapter';
import type { SnapshotReadContext, SnapshotReaderDeps } from '../sqliteSnapshotReaders';
import type { WipedStorageRecoveryContext } from '../opfsStorage';
import { reportNewerDatabaseInOpenTab, reportObservedDatabaseUserVersion } from '../databaseChange';
import { readDatabaseBytes } from '../databaseStore';
import { logDiagnosticEvent } from '../crashLogger';
import {
  IDB_FALLBACK_SNAPSHOT_KEY,
  IDB_PRIMARY_KEY,
  IDB_WRITE_EPOCH_KEY,
  idbGet,
  type PersistedWriteEpochMeta,
} from '../sqliteIdbPersistence';
import { listRollingSnapshotBackups, loadRollingSnapshotBackup } from '../storageProtection';
import { getSafeIndexedDb } from '../storageProbes';
import { WebSqliteEntityWrites } from '../webSqliteEntityWrites';
import {
  SQLITE_SCHEMA_VERSION,
  applySchemaMigrations,
  readSqliteUserVersion,
} from '../webSqliteSchema';
import {
  NEWER_COPY_IN_ANOTHER_TAB_SENTENCE,
  keeperMessageError,
  repairSchemaAndLog,
} from './shared';

export abstract class WebSqliteAdapterRecoverySync extends WebSqliteEntityWrites {
  protected abstract SQL: SqlJsStatic | null;
  protected abstract lastRollingSaveMs: number;
  protected abstract wipedRecoveryContext: WipedStorageRecoveryContext | null;
  protected abstract corruptionRecoveryNotice: string | null;
  protected abstract newerSchemaNotice: string | null;
  protected abstract loadedEpoch: number;
  protected abstract ephemeralMode: boolean;
  protected abstract mirrorSnapshotCache: WorkspaceSnapshot | null;
  protected abstract mirrorCacheDb: Database | null;
  protected abstract readonly wipeTombstoneIdAtBoot: string | null;
  protected abstract readonly tabId: string;
  protected abstract readonly backingStore?: IStorageAdapter;
  protected abstract withDbWriteLock<T>(
    task: () => Promise<T>,
    options?: { allowUnlockedFallback?: boolean }
  ): Promise<T>;
  protected abstract initializeLocked(options?: SnapshotLoadOptions): Promise<WorkspaceSnapshot>;
  protected abstract replaceSnapshotLocked(snapshot: WorkspaceSnapshot, reason?: string): Promise<void>;
  protected abstract loadSnapshotUnlocked(
    options?: SnapshotLoadOptions,
    context?: SnapshotReadContext
  ): WorkspaceSnapshot;
  protected abstract snapshotReaderDeps(): SnapshotReaderDeps;

  protected async readPersistedWriteEpoch(): Promise<PersistedWriteEpochMeta> {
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
  protected async syncFromPersistedStorageIfStaleLocked(): Promise<boolean> {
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
            } else {
              if (reloadedVersion < SQLITE_SCHEMA_VERSION) applySchemaMigrations(reloadedDb);
              repairSchemaAndLog(reloadedDb);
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

  protected async findRecoveredBackupSnapshot(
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

    try {
      const rollingList = await listRollingSnapshotBackups();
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

  protected async tryRestoreIntoFreshSqliteDbLocked(snapshot: WorkspaceSnapshot): Promise<boolean> {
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
}
