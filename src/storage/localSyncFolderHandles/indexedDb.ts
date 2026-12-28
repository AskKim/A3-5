/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Opens the sync IndexedDB and saves checkpoints and outbox operations in it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The IndexedDB helpers moved verbatim out of `src/storage/localSyncFolderHandles.ts` (R10(a));
 * the barrel re-exports the public functions at the same path.
 */

import { SyncOperation } from '../../domain/syncOutbox';
import { emitAsyncErrorToast, logDiagnosticEvent } from '../crashLogger';
import {
  getSafeIndexedDb,
  getSafeLocalStorage,
  trackActiveIdbConnection,
  isVersionError,
  triggerIndexedDbOpfsDump,
} from '../storageProbes';
import { runTrackedTx } from '@engine/storage/trackedTransaction';
import {
  SYNC_IDB_NAME,
  SYNC_IDB_VERSION,
  STORE_OUTBOX,
  STORE_CONFLICTS,
  STORE_HANDLES,
  STORE_CHECKPOINTS,
  MAX_SYNC_OUTBOX_OPERATIONS,
  SYNC_IDB_TIMEOUT_MS,
  SYNC_TX_ABORTED,
  SYNC_OUTBOX_LOCK_NAME,
  LOGICAL_COUNTER_LS_KEY,
  reportSyncWriteFailure,
  withCrossTabLock,
} from './shared';
import { SyncCheckpointRecord } from './types';
import { getOrCreateLocalDeviceId } from './deviceId';
import { getExportedSyncCounter, selectExportedOperationsToTrim } from './syncPassphraseAndCounters';

async function openSyncIdb(): Promise<IDBDatabase> {
  const dbName = SYNC_IDB_NAME;
  return new Promise((resolve, reject) => {
    const idb = getSafeIndexedDb();
    if (!idb) {
      reject(
        new Error(
          'This browser cannot keep sync data here. Try another browser, or keep exporting backups.'
        )
      );
      return;
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message: `Corrective action: Sync outbox IndexedDB open timed out after ${SYNC_IDB_TIMEOUT_MS}ms — bypassing sync channel I/O`,
      });
      reject(new Error('Sync IndexedDB open timeout'));
    }, SYNC_IDB_TIMEOUT_MS);

    const rejectSyncFolderDb = (err: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err instanceof Error ? err : new Error(String(err ?? 'Sync IndexedDB error')));
    };

    try {
      const req = idb.open(dbName, SYNC_IDB_VERSION);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_OUTBOX)) {
            db.createObjectStore(STORE_OUTBOX, { keyPath: 'op_id' });
          }
          if (!db.objectStoreNames.contains(STORE_CONFLICTS)) {
            db.createObjectStore(STORE_CONFLICTS, { keyPath: 'conflict_id' });
          }
          if (!db.objectStoreNames.contains(STORE_HANDLES)) {
            db.createObjectStore(STORE_HANDLES, { keyPath: 'key' });
          }
          if (!db.objectStoreNames.contains(STORE_CHECKPOINTS)) {
            db.createObjectStore(STORE_CHECKPOINTS, { keyPath: 'taskId' });
          }
        } catch (upgradeErr) {
          // Recorded via triggerIndexedDbOpfsDump and finishReject.
          triggerIndexedDbOpfsDump(
            dbName,
            'Sync outbox IndexedDB schema upgrade failed'
          );
          rejectSyncFolderDb(upgradeErr);
        }
      };
      req.onblocked = () => {
        logDiagnosticEvent({
          level: 'warn',
          category: 'storage',
          message: 'Corrective action: Sync outbox IndexedDB upgrade blocked by another tab — skipping sync write',
        });
      };
      req.onsuccess = () => {
        if (settled) {
          try {
            req.result.close();
          } catch {
            // Ignore
          }
          return;
        }
        settled = true;
        clearTimeout(timer);
        resolve(req.result);
      };
      req.onerror = () => {
        const err = req.error;
        if (isVersionError(err)) {
          triggerIndexedDbOpfsDump(dbName, 'Sync outbox IndexedDB VersionError');
        }
        rejectSyncFolderDb(err);
      };
    } catch (err) {
      // Propagates IDB open failure via finishReject.
      rejectSyncFolderDb(err);
    }
  });
}

export async function withSyncIdb<T>(
  run: (db: IDBDatabase) => Promise<T>
): Promise<T> {
  const db = await openSyncIdb();
  const untrackDb = trackActiveIdbConnection(db);
  let closed = false;
  const safeClose = () => {
    if (closed) return;
    closed = true;
    untrackDb();
    try {
      db.close();
    } catch {
      // Ignore close error
    }
  };
  try {
    return await run(db);
  } finally {
    safeClose();
  }
}

export async function saveSyncCheckpointToIdb(
  checkpoint: SyncCheckpointRecord
): Promise<void> {
  if (!getSafeIndexedDb()) return;
  try {
    await withSyncIdb(
      (db) =>
        runTrackedTx<void>(db, STORE_CHECKPOINTS, 'readwrite', (tx) => {
          tx.objectStore(STORE_CHECKPOINTS).put(checkpoint);
        }, 'Sync checkpoint aborted')
    );
  } catch (err) {
    reportSyncWriteFailure(err);
    // Non-blocking safeguard
  }
}
export async function clearSyncCheckpointFromIdb(taskId: string): Promise<void> {
  if (!getSafeIndexedDb()) return;
  try {
    await withSyncIdb(
      (db) =>
        runTrackedTx<void>(db, STORE_CHECKPOINTS, 'readwrite', (tx) => {
          tx.objectStore(STORE_CHECKPOINTS).delete(taskId);
        }, SYNC_TX_ABORTED, { settleOnFailure: () => undefined })
    );
  } catch {
    // Ignore
  }
}

export async function appendSyncOperationsToIdb(
  ops: SyncOperation[],
  options?: { maxOperations?: number }
): Promise<SyncOperation[]> {
  const maxOperations = options?.maxOperations ?? MAX_SYNC_OUTBOX_OPERATIONS;
  if (ops.length === 0 || !getSafeIndexedDb()) return ops;
  return withCrossTabLock(SYNC_OUTBOX_LOCK_NAME, async () => {
    try {
      return await withSyncIdb(
        (db) => {
          let writtenOps: SyncOperation[] = ops;
          return runTrackedTx<SyncOperation[]>(db, STORE_OUTBOX, 'readwrite', (tx) => {
              const store = tx.objectStore(STORE_OUTBOX);

              if (typeof store.getAll === 'function') {
                const existingReq = store.getAll();

                existingReq.onsuccess = () => {
                  const existing = (existingReq.result as SyncOperation[]) || [];
                  const overflow = existing.length + ops.length - maxOperations;
                  if (overflow > 0) {
                    const localDeviceId = getOrCreateLocalDeviceId();
                    const trimmable = selectExportedOperationsToTrim({
                      existing,
                      overflow,
                      localDeviceId,
                      exportedUpTo: getExportedSyncCounter(localDeviceId),
                    });
                    for (const op of trimmable) {
                      if (op?.op_id) store.delete(op.op_id);
                    }
                    const keptUnexported = overflow - trimmable.length;
                    if (keptUnexported > 0) {
                      // Nothing could be trimmed because no delta file has carried the work: the
                      // outbox is no longer draining, which the user has to see, not just discover in
                      // a log. The toast is deduped by signature, so repeated appends do not stack.
                      emitAsyncErrorToast({
                        title: 'Sync Outbox Is Full',
                        detail: `${existing.length + ops.length} pending changes exceed the ${maxOperations}-change outbox, and ${keptUnexported} have not been written to a delta file yet, so nothing was trimmed. Open Sync and export a delta to drain it.`,
                        severity: 'warning',
                        sticky: true,
                        category: 'lifecycle',
                        canOpenDiagnostics: true,
                      });
                    }
                    logDiagnosticEvent({
                      level: 'warn',
                      category: 'lifecycle',
                      message:
                        keptUnexported > 0
                          ? `Sync outbox is over its ${maxOperations}-operation cap; dropped ${trimmable.length} already-exported operations and kept ${keptUnexported} that no delta file has carried yet.`
                          : `Sync outbox reached its ${maxOperations}-operation cap; dropped ${trimmable.length} already-exported operations.`,
                      details: {
                        droppedOperations: trimmable.length,
                        keptUnexportedOperations: keptUnexported,
                      },
                    });
                  }
                  const usedByDevice = new Map<string, Set<number>>();
                  const maxByDevice = new Map<string, number>();

                  for (const ex of existing) {
                    if (!ex || typeof ex.device_id !== 'string') continue;
                    let used = usedByDevice.get(ex.device_id);
                    if (!used) {
                      used = new Set<number>();
                      usedByDevice.set(ex.device_id, used);
                    }
                    if (typeof ex.logical_counter === 'number' && Number.isFinite(ex.logical_counter)) {
                      used.add(ex.logical_counter);
                      const prevMax = maxByDevice.get(ex.device_id) || 0;
                      if (ex.logical_counter > prevMax) {
                        maxByDevice.set(ex.device_id, ex.logical_counter);
                      }
                    }
                  }

                  const ls = getSafeLocalStorage();
                  writtenOps = ops.map((op) => {
                    let used = usedByDevice.get(op.device_id);
                    if (!used) {
                      used = new Set<number>();
                      usedByDevice.set(op.device_id, used);
                    }
                    let counter = op.logical_counter;
                    const currentMax = maxByDevice.get(op.device_id) || 0;
                    if (used.has(counter)) {
                      let lsMax = 0;
                      try {
                        lsMax = ls ? Number(ls.getItem(LOGICAL_COUNTER_LS_KEY) || '0') || 0 : 0;
                      } catch {
                        // Capability probe: blocked localStorage treats counter max as 0.
                        lsMax = 0;
                      }
                      counter = Math.max(currentMax, lsMax) + 1;
                      try {
                        ls?.setItem(LOGICAL_COUNTER_LS_KEY, String(counter));
                      } catch (err) {
                        reportSyncWriteFailure(err);
                        // Non-fatal
                      }
                    }
                    used.add(counter);
                    if (counter > currentMax) {
                      maxByDevice.set(op.device_id, counter);
                    }
                    const normalizedOp = counter === op.logical_counter ? op : { ...op, logical_counter: counter };
                    store.put(normalizedOp);
                    return normalizedOp;
                  });
                };

                existingReq.onerror = () => {
                  for (const op of ops) store.put(op);
                };
              } else {
                for (const op of ops) store.put(op);
              }
          }, 'Sync outbox write aborted', { valueAtComplete: () => writtenOps });
        }
      );
    } catch (err) {
      const failure = err instanceof Error ? err : new Error(String(err));
      logDiagnosticEvent({
        level: 'error',
        category: 'storage',
        message:
          'Sync outbox write failed — the operations were not queued and will not reach a peer until a later edit re-queues them',
        error: failure,
      });
      throw failure;
    }
  });
}

/**
 * Append ops to the durable outbox and report whether the transaction committed.
 *
 * The caller must not extend its in-memory queue or tell the user "saved" on `ok: false`; the
 * diagnostic is already logged, and `error` is the signal to surface.
 */
export async function queueSyncOperations(
  ops: SyncOperation[],
  options?: { maxOperations?: number }
): Promise<{ ok: true; writtenOps: SyncOperation[] } | { ok: false; writtenOps: []; error: Error }> {
  try {
    const writtenOps = await appendSyncOperationsToIdb(ops, options);
    return { ok: true, writtenOps };
  } catch (err) {
    // Returned { ok: false, error } surfaces op append failure to caller.
    return { ok: false, writtenOps: [], error: err instanceof Error ? err : new Error(String(err)) };
  }
}
