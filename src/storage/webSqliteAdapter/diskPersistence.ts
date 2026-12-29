/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Saves the local database file to browser storage, with a fallback snapshot and a rolling backup in case a save is cut short.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Disk save seam for `WebSqliteAdapter`: `persistToDiskLocked` raises the write epoch in the SQLite header, writes and reads back the bytes, and refreshes the stripped JSON fallback mirror and rolling backup under the write lock.
 */

import type { Database } from 'sql.js';
import { validateSqliteFileHeader } from '../../domain/inputSanitization';
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  getSnapshotThumbnailBudgetCharsForTier,
  getTierStoragePolicy,
} from '../../domain/deviceCapability';
import { hasStorageOperation } from '@engine/storage/storageAdapter.interface';
import { isMemoryLikeError, logDiagnosticEvent } from '../crashLogger';
import { detectCurrentDeviceCapability } from '../deviceCapabilityDetector';
import { assertNoFactoryWipeSince, publishCrossTabDbCommit } from '../localSyncChannels';
import { markPriorUseSentinelFromSnapshot, type RawStoreBatch } from '../opfsStorage';
import { purgeOpfsTmp } from '../opfsTempStream';
import {
  DEFAULT_SNAPSHOT_THUMBNAIL_BUDGET_CHARS,
  stripPhotoDataUrlsFromSnapshot,
} from '../photoHydration';
import { writeDatabaseBytes } from '../databaseStore';
import {
  IDB_FALLBACK_SNAPSHOT_KEY,
  IDB_PRIMARY_KEY,
  IDB_WRITE_EPOCH_KEY,
  idbSet,
  idbSetAtomic,
  type PersistedWriteEpochMeta,
} from '../sqliteIdbPersistence';
import {
  assertSnapshotWriteRowLimits,
  queryObjectBatchesFromDb,
  queryObjectsFromDb,
} from '../sqliteSnapshotReaders';
import { getSafeIndexedDb, isIndexedDbBlockedError } from '../storageProbes';
import {
  getAdjustedNowIsoUtc,
  isQuotaExceededError,
  reportStorageWriteFailure,
  saveRollingSnapshotBackup,
} from '../storageProtection';
import { recordDatabaseBytesWritten } from '../writeAccounting';
import { SALVAGE_TABLE_NAMES } from '../webSqliteSchema';
import {
  NEWER_COPY_IN_ANOTHER_TAB_SENTENCE,
  keeperMessageError,
} from './shared';
import { WebSqliteAdapterRecoverySync } from './recoverySync';

const purgePrimaryQuotaCaches = async (): Promise<void> => {
  await purgeOpfsTmp().catch(() => null);
};

export abstract class WebSqliteAdapterDiskPersistence extends WebSqliteAdapterRecoverySync {
  /**
   * Writes the JSON fallback mirror with stripped photo payloads. Every device tier dehydrates the
   * mirror this way (`verify:memory` enforces it); callers treat a write failure as non-fatal.
   */
  protected writeFallbackMirror(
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

  protected async persistToDiskLocked(
    preloadedSnapshot?: WorkspaceSnapshot,
    reason?: string,
    mirrorPatch?: (snapshot: WorkspaceSnapshot) => void
  ): Promise<void> {
    if (this.backingStore?.isFollower?.()) return;
    // Another tab erased this deployment after this tab booted: saving would resurrect it.
    assertNoFactoryWipeSince(this.wipeTombstoneIdAtBoot);
    // A session that booted ephemeral has no disk copy: the save lands in its in-memory store.
    if (this.ephemeralMode) {
      this.loadedEpoch = this.loadedEpoch + 1;
      publishCrossTabDbCommit({
        epoch: this.loadedEpoch,
        writerTabId: this.tabId,
        reason,
      });
      return;
    }
    // A persistent session whose storage disappeared cannot land this save; never pretend it did.
    if (!this.backingStore && !getSafeIndexedDb()) {
      throw keeperMessageError(
        'Browser storage is unavailable. This change was not saved; restore site storage or export a backup before closing this tab.'
      );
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
        if (reason?.startsWith('initialize')) {
          // Startup cannot open storage; finish in the disclosed ephemeral session instead of failing boot.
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
          level: 'warn',
          category: 'storage',
          message: 'IndexedDB write blocked by browser privacy/lockdown policy; save was not persisted',
          error: err,
        });
        throw keeperMessageError(
          'Browser storage is blocked. This change was not saved; allow site storage or export a backup before closing this tab.'
        );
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
  protected getSnapshotThumbnailBudgetChars(): number {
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
  protected async *streamSalvageStoreBatches(): AsyncGenerator<RawStoreBatch, void, void> {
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

  protected safeParseJson<T>(raw: unknown, fallback: T, contextLabel: string): T {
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
}
