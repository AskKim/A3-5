/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The device-to-device channels for syncing without any cloud account.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Zero-Cloud Local & Peer-to-Peer Sync Channels (`src/storage/localSyncChannels.ts`).
 *
 * Implements:
 * - Persistent unique `device_id` and monotonic `logical_counter`
 * - IndexedDB `sync_outbox` (append-only operations) and `sync_conflicts` review log
 * - Option A (SyncThing): Export `delta_<device_id>.json` and import/merge peer `delta_*.json` files
 * - Option B (Browser File System Access API): Pick a local sync folder (`showDirectoryPicker`) to
 *   automatically read peer delta files and write local `delta_<device_id>.json`
 * - Option C (Native Web Share API): `navigator.share()` with direct download fallback
 */

import { createCrossTabCommitBus, CrossTabCommitEvent } from '@engine/storage/crossTabSync';
import { generateUuid } from '../domain/models';
import { SyncConflictEntry, SyncOperation } from '../domain/syncOutbox';
import { registerFreezeLifecycleListener } from './backgroundFreezeCoordinator';
import { logDiagnosticEvent } from './crashLogger';
import { getSafeIndexedDb, getSafeLocalStorage } from './storageProbes';
import { scopeStorageKey } from './storageNamespace';
import {
  clearStorageFullKnown,
  getAdjustedNowIsoUtc,
  isQuotaExceededError,
  reportStorageWriteFailure,
} from './storageProtection';

import {
  createReadFailureReporter,
  LOGICAL_COUNTER_LS_KEY,
  STORE_CHECKPOINTS,
  STORE_CONFLICTS,
  STORE_OUTBOX,
  SYNC_OUTBOX_LOCK_NAME,
  SyncCheckpointRecord,
  withCrossTabLock,
  withSyncIdb,
} from './localSyncFolderHandles';

export {
  withCrossTabLock,
  setBackupSyncHandleForTest,
  getOrCreateLocalDeviceId,
  saveSyncCheckpointToIdb,
  clearSyncCheckpointFromIdb,
  appendSyncOperationsToIdb,
  queueSyncOperations,
  EncryptedSyncPassphraseError,
  getExportedSyncCounter,
  recordExportedSyncOperations,
  selectExportedOperationsToTrim,
  buildDeltaFilePayload,
  safeDeltaDeviceSegment,
  utf8ByteLength,
  parseDeltaFileJson,
  parseDeltaFileTextAsync,
  supportsDirectoryPicker,
  queryDirectoryHandleReadPermission,
  saveNamedDirectoryHandleToIdb,
  loadNamedDirectoryHandleFromIdb,
  deleteNamedDirectoryHandleFromIdb,
  getPersistedBackupSyncStatus,
  configureBackupSyncFolder,
  reauthorizeBackupSyncFolder,
  disconnectBackupSyncFolder,
  pushBackupPayloadToSyncFolder,
  resumePersistedDirectorySyncIfGranted,
  syncWithPickedDirectory,
  shareOrDownloadFile,
} from './localSyncFolderHandles';
export type {
  SyncCheckpointRecord,
  BackupSyncStatus,
  SyncWritableFileStreamLike,
  SyncFileHandleLike,
  SyncDirectoryHandleLike,
  StoredHandleRecord,
} from './localSyncFolderHandles';

/** Review-log rows kept; older conflicts are dropped once the log is full. */
const MAX_SYNC_CONFLICT_ENTRIES = 200;
/** Review rows returned to a caller: the retention cap is also the read cap, so a legacy store cannot hand back an unbounded list. */
const MAX_SYNC_CONFLICT_REVIEW_ROWS = MAX_SYNC_CONFLICT_ENTRIES;
export const LOGICAL_COUNTER_LOCK_NAME = scopeStorageKey('pedigree_logical_counter_v1');
import { runTrackedTx } from '@engine/storage/trackedTransaction';

export { runTrackedTx };

// Deployment-scoped: preview and live share one origin, and a commit (or wipe) in one must
// never reload a tab of the other (audit #1 findings 5 and 6).
export const TAB_SYNC_CHANNEL_NAME = scopeStorageKey('pedigree_tab_sync_v1');
export const DB_WRITE_EPOCH_LS_KEY = scopeStorageKey('pedigree.dbWriteEpoch.v1');

const CURRENT_TAB_ID = `tab-${generateUuid()}`;

const pedigreeTabCommitBus = createCrossTabCommitBus({
  channelName: TAB_SYNC_CHANNEL_NAME,
  storageKey: DB_WRITE_EPOCH_LS_KEY,
  defaultTabId: CURRENT_TAB_ID,
  getNowIso: getAdjustedNowIsoUtc,
  registerVisibilityReconnect: (onVisible) =>
    registerFreezeLifecycleListener({
      id: `tab-sync-sub-${generateUuid()}`,
      onVisible,
    }),
});

export function getCurrentTabId(): string {
  return CURRENT_TAB_ID;
}


export type CrossTabDbCommitEvent = CrossTabCommitEvent;

export function publishCrossTabDbCommit(params: {
  epoch: number;
  writerTabId?: string;
  reason?: string;
}): CrossTabDbCommitEvent {
  return pedigreeTabCommitBus.publish(params);
}

export function subscribeCrossTabDbCommits(
  onRemoteCommit: (event: CrossTabDbCommitEvent) => void,
  options?: { selfTabId?: string }
): () => void {
  return pedigreeTabCommitBus.subscribe(onRemoteCommit, options);
}

/**
 * Factory-wipe tombstone (audit #1 finding 6). When one tab erases everything, other open tabs
 * must not save the erased herd back: the erasing tab leaves this deployment-scoped marker and
 * shouts a factory-wipe commit on the bus above; other tabs reload to first-run, and a tab that
 * missed the shout is refused at its next save. The marker is the one key a wipe leaves behind:
 * a tab records the id it booted with, and only a different id blocks it, so the fresh install
 * after a wipe saves normally.
 */
export const WIPE_TOMBSTONE_STORAGE_KEY = scopeStorageKey('pedigree.wipeTombstone.v1');

/** Sends this tab to the deployment's landing path, where a wiped install shows first-run. */
export function reloadAfterFactoryWipe(): void {
  if (typeof window === 'undefined') return;
  try {
    window.location.replace(import.meta.env.BASE_URL || '/');
  } catch {
    // Navigation refused: plain reload still lands on first-run.
    window.location.reload();
  }
}

/** The current tombstone id, or null when this deployment has never been wiped here. */
export function readWipeTombstoneId(): string | null {
  try {
    return getSafeLocalStorage()?.getItem(WIPE_TOMBSTONE_STORAGE_KEY) || null;
  } catch {
    // Unreadable storage reads as no tombstone; the broadcast still stops other tabs.
    return null;
  }
}

/**
 * Leaves the tombstone and tells the other tabs. Called before anything is deleted, so a tab
 * that is about to save is stopped first and the deletes are not racing a resurrection.
 */
export function writeWipeTombstone(): string {
  const id = `${Date.now()}-${Math.random()}`;
  try {
    getSafeLocalStorage()?.setItem(WIPE_TOMBSTONE_STORAGE_KEY, id);
  } catch {
    // A storage area that refuses the marker still gets the broadcast below.
  }
  // The cross-tab commit bus carries the shout (BroadcastChannel + storage event, deployment
  // -scoped, self-filtered). A timestamp epoch outranks every real write epoch, so no tab's
  // dedup can drop it; the tombstone key above is what a tab that missed it is stopped by.
  publishCrossTabDbCommit({ epoch: Date.now(), reason: 'factory-wipe' });
  // The bus wrote its epoch key to shout; the tombstone is the only key a wipe leaves behind.
  try {
    getSafeLocalStorage()?.removeItem(DB_WRITE_EPOCH_LS_KEY);
  } catch {
    // A refused removal leaves a harmless epoch marker, never herd data.
  }
  return id;
}

/**
 * Refuses a save from a tab that booted before a wipe. `seenId` is the tombstone id recorded
 * when the tab's adapter was created; a different current id means the data this tab holds was
 * erased in another tab, so saving would resurrect it.
 */
export function assertNoFactoryWipeSince(seenId: string | null): void {
  const current = readWipeTombstoneId();
  if (!current || current === seenId) return;
  reloadAfterFactoryWipe();
  throw new Error('Not saved: erased in another tab.');
}


/**
 * Highest logical counter this tab has handed out. The exported watermark is the highest counter a
 * written delta carried, and `selectExportedOperationsToTrim` treats every local operation at or
 * below it as already exported — so counters must never go backwards. They did: a refused
 * localStorage write (quota, or a storage policy that allows reads but not writes) falls back to
 * `Date.now()`, and the next successful write resumes from the small stored value, handing out a
 * counter far below the timestamp a delta has already recorded. This keeps the sequence monotonic.
 */
let lastIssuedLogicalCounter = 0;

/**
 * Serializes a store mutation across tabs so every `allocateNextLogicalCounter()` call inside it
 * reads and writes the shared counter under the logical-counter lock, never racing another tab.
 */
export function runWithLogicalCounterLock<T>(task: () => Promise<T>): Promise<T> {
  return withCrossTabLock(LOGICAL_COUNTER_LOCK_NAME, task);
}

export function allocateNextLogicalCounter(): number {
  const ls = getSafeLocalStorage();
  let candidate: number;
  if (!ls) {
    candidate = Date.now();
  } else {
    try {
      const curr = Number(ls.getItem(LOGICAL_COUNTER_LS_KEY) || '0') || 0;
      candidate = curr + 1;
      ls.setItem(LOGICAL_COUNTER_LS_KEY, String(candidate));
    } catch (err) {
      // Capability probe: blocked localStorage falls back to wall-clock counter.
      if (isQuotaExceededError(err)) reportStorageWriteFailure('save count', err);
      candidate = Date.now();
    }
  }
  const next = Math.max(candidate, lastIssuedLogicalCounter + 1);
  lastIssuedLogicalCounter = next;
  return next;
}


export async function loadSyncCheckpointFromIdb(
  taskId: string
): Promise<SyncCheckpointRecord | null> {
  if (!getSafeIndexedDb()) return null;
  // A failed read is not "no checkpoint": re-sending or skipping a delta silently is the loss this
  // reports. `req.onerror` and `tx.onabort` can both fire for one read, so say it once.
  const reportReadFailure = createReadFailureReporter();
  try {
    return await withSyncIdb(
      (db) =>
        runTrackedTx<SyncCheckpointRecord | null>(db, STORE_CHECKPOINTS, 'readonly', (tx, resolve) => {
          const req = tx.objectStore(STORE_CHECKPOINTS).get(taskId);
          req.onsuccess = () => {
            resolve((req.result as SyncCheckpointRecord) || null);
          };
          req.onerror = () => {
            reportReadFailure('Sync checkpoint could not be read; resuming from a fresh delta position', req.error);
            resolve(null);
          };
        }, 'Transaction aborted', {
          settleOnFailure: (error, phase) => {
            reportReadFailure(
              phase === 'abort'
                ? 'Sync checkpoint transaction aborted; resuming from a fresh delta position'
                : 'Sync checkpoint could not be read; resuming from a fresh delta position',
              error
            );
            return null;
          },
        })
    );
  } catch (error) {
    reportReadFailure('Sync checkpoint store could not be opened', error);
    return null;
  }
}


export async function loadAllSyncOperationsFromIdb(): Promise<SyncOperation[]> {
  if (!getSafeIndexedDb()) return [];
  try {
    return await withSyncIdb(
      (db) =>
        runTrackedTx<SyncOperation[]>(db, STORE_OUTBOX, 'readonly', (tx, resolve, reject) => {
            // Cursor, not `getAll()`: the result array the caller needs is the only one built, so the
            // read costs one row at a time on top of the capped outbox instead of a second full copy.
            const ops: SyncOperation[] = [];
            const req = tx.objectStore(STORE_OUTBOX).openCursor();
            req.onsuccess = () => {
              const cursor = req.result;
              if (cursor) {
                ops.push(cursor.value as SyncOperation);
                cursor.continue();
                return;
              }
              resolve(ops);
            };
            req.onerror = () => {
              reject(req.error);
            };
        }, 'Sync outbox read aborted')
    );
  } catch {
    // Absence is the answer: unreadable sync op log returns empty.
    return [];
  }
}

export async function replaceSyncOperationsInIdb(ops: SyncOperation[]): Promise<void> {
  if (!getSafeIndexedDb()) return;
  await withCrossTabLock(SYNC_OUTBOX_LOCK_NAME, async () => {
    try {
      await withSyncIdb(
        (db) =>
          runTrackedTx<void>(db, STORE_OUTBOX, 'readwrite', (tx) => {
              const store = tx.objectStore(STORE_OUTBOX);
              store.clear();
              for (const op of ops) store.put(op);
          }, 'Sync outbox replace aborted')
      );
      clearStorageFullKnown();
    } catch (err) {
      // Ignore
      if (isQuotaExceededError(err)) reportStorageWriteFailure('save sync', err);
    }
  });
}

export async function appendSyncConflictsToIdb(
  conflicts: SyncConflictEntry[],
  options?: { maxEntries?: number }
): Promise<void> {
  const maxEntries = options?.maxEntries ?? MAX_SYNC_CONFLICT_ENTRIES;
  if (conflicts.length === 0 || !getSafeIndexedDb()) return;
  await withCrossTabLock(SYNC_OUTBOX_LOCK_NAME, async () => {
  try {
    await withSyncIdb(
      (db) =>
        runTrackedTx<void>(db, STORE_CONFLICTS, 'readwrite', (tx) => {
            const store = tx.objectStore(STORE_CONFLICTS);
            for (const c of conflicts) store.put(c);
            // Conflicts are a review record, not user data: keep the newest window so a device that
            // syncs for months does not carry every historical conflict forever. The walk keeps only
            // keys and timestamps, so trimming never holds the payloads it deletes.
            const trimReq = store.openCursor();
            const oldestFirst: { conflictId: string; detectedAt: string; resolved: boolean }[] = [];
            trimReq.onsuccess = () => {
              const cursor = trimReq.result;
              if (cursor) {
                const row = cursor.value as SyncConflictEntry;
                if (row?.conflict_id) {
                  oldestFirst.push({
                    conflictId: row.conflict_id,
                    detectedAt: String(row.detected_at || ''),
                    resolved: row.resolved === true,
                  });
                }
                cursor.continue();
                return;
              }
              if (oldestFirst.length <= maxEntries) return;
              // Unresolved conflicts are never evicted (Helium 6.3): trim resolved rows only,
              // oldest first, even if unresolved alone exceed the cap.
              const unresolved = oldestFirst.filter((r) => !r.resolved).length;
              if (unresolved > maxEntries) {
                logDiagnosticEvent({ level: 'warn', category: 'storage', message: `${unresolved} unresolved sync conflicts past the ${maxEntries} cap; keeping all.` });
              }
              const resolvedOldest = oldestFirst.filter((r) => r.resolved).sort((a, b) => (a.detectedAt < b.detectedAt ? -1 : a.detectedAt > b.detectedAt ? 1 : 0));
              for (const row of resolvedOldest.slice(0, oldestFirst.length - maxEntries)) {
                store.delete(row.conflictId);
              }
            };
        }, 'Sync conflicts write aborted')
    );
    clearStorageFullKnown();
  } catch (err) {
    // Ignore
    if (isQuotaExceededError(err)) reportStorageWriteFailure('save log', err);
  }
  });
}

export async function loadAllSyncConflictsFromIdb(): Promise<SyncConflictEntry[]> {
  if (!getSafeIndexedDb()) return [];
  try {
    return await withSyncIdb(
      (db) =>
        runTrackedTx<SyncConflictEntry[]>(db, STORE_CONFLICTS, 'readonly', (tx, resolve, reject) => {
            // Newest-first review list, bounded while it is built: each row replaces the oldest held
            // one once the cap is reached, so a legacy store cannot hand back an unbounded array.
            const newest: SyncConflictEntry[] = [];
            const req = tx.objectStore(STORE_CONFLICTS).openCursor();
            req.onsuccess = () => {
              const cursor = req.result;
              if (cursor) {
                const row = cursor.value as SyncConflictEntry;
                if (row && typeof row.detected_at === 'string') {
                  newest.push(row);
                  if (newest.length > MAX_SYNC_CONFLICT_REVIEW_ROWS) {
                    // Cap resolved history only; unresolved rows always reach the keeper.
                    let oldestIndex = -1;
                    for (let i = 0; i < newest.length; i += 1) {
                      if (newest[i].resolved === true && (oldestIndex < 0 || newest[i].detected_at < newest[oldestIndex].detected_at)) oldestIndex = i;
                    }
                    if (oldestIndex >= 0) newest.splice(oldestIndex, 1);
                  }
                }
                cursor.continue();
                return;
              }
              resolve(newest.sort((a, b) => (a.detected_at > b.detected_at ? -1 : a.detected_at < b.detected_at ? 1 : 0)));
            };
            req.onerror = () => {
              reject(req.error);
            };
        }, 'Sync conflicts read aborted')
    );
  } catch {
    // Absence is the answer: unreadable sync conflicts return empty.
    return [];
  }
}

export async function saveSyncConflictInIdb(conflict: SyncConflictEntry): Promise<void> {
  await appendSyncConflictsToIdb([conflict]);
}

/** Delete review-log rows by id. Best effort: the log is history, not source of truth. */
export async function deleteSyncConflictsFromIdb(
  conflictIds: readonly string[]
): Promise<void> {
  if (conflictIds.length === 0 || !getSafeIndexedDb()) return;
  await withCrossTabLock(SYNC_OUTBOX_LOCK_NAME, async () => {
    try {
      await withSyncIdb(
        (db) =>
          runTrackedTx<void>(db, STORE_CONFLICTS, 'readwrite', (tx) => {
              const store = tx.objectStore(STORE_CONFLICTS);
              for (const conflictId of conflictIds) store.delete(conflictId);
          }, 'Sync conflict delete aborted')
      );
    } catch {
      // Nothing to recover: the next load simply re-reads what survived.
    }
  });
}

export async function clearAllSyncStateInIdb(): Promise<void> {
  if (!getSafeIndexedDb()) return;
  await withCrossTabLock(SYNC_OUTBOX_LOCK_NAME, async () => {
    try {
      await withSyncIdb(
        (db) =>
          runTrackedTx<void>(db, [STORE_OUTBOX, STORE_CONFLICTS, STORE_CHECKPOINTS], 'readwrite', (tx) => {
              tx.objectStore(STORE_OUTBOX).clear();
              tx.objectStore(STORE_CONFLICTS).clear();
              if (db.objectStoreNames.contains(STORE_CHECKPOINTS)) {
                tx.objectStore(STORE_CHECKPOINTS).clear();
              }
          }, 'Sync state clear aborted')
      );
    } catch {
      // Ignore
    }
  });
}

