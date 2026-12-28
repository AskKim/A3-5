/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Saves the diagnostic log in the browser database, trims old entries, reads and clears it, and falls back when storage is full.
 * PART 2 — FOR AI / DEVELOPERS: IndexedDB open, persist, retention prune, read, clear and quota-loss fallback for diagnostics.
 */

import type { DiagnosticLogEntry } from './shared';
import {
  LOG_IDB_NAME,
  LOG_STORE_NAME,
  MAX_IDB_ENTRIES,
  RETENTION_PRUNE_EVERY_N_WRITES,
  RING_STORAGE_KEY,
  SESSION_ID,
  getCurrentRoute,
  getCutoffTimestampMs,
} from './shared';
import { generateUuid } from '../../domain/models';
import {
  getSafeIndexedDb,
  getSafeLocalStorage,
  isQuotaExceededError,
  trackActiveIdbConnection,
  isVersionError,
  triggerIndexedDbOpfsDump,
} from '../storageProbes';
import { runTrackedTx } from '@engine/storage/trackedTransaction';
import { reportLoggerSelfFailure } from './selfReport';
import { captureMemorySample } from './memory';
import { sanitizeLogString } from './sanitize';
import {
  clearEmergencySessionTrace,
  normalizeStoredDiagnosticEntry,
  readEmergencySessionTrace,
  readRingBuffer,
  writeRingBufferSync,
} from './ringBuffer';
import { clearInMemoryDebugEntries, getInMemoryDebugEntries } from './eventBus';
import { notifySubscribers } from './eventBus';
import { getDiagnosticConfig } from './config';

let quotaHistoryLossNoted = false;
let retentionPruneInFlight = false;
let retentionSweepInFlight = false;
let writesSinceRetentionPrune = 0;

function openLogsIdb(): Promise<IDBDatabase> {
  return openLogsIdbNamed(LOG_IDB_NAME);
}

function openLogsIdbNamed(dbName: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const idb = getSafeIndexedDb();
    if (!idb) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error('Diagnostics IndexedDB open timeout'));
    }, 6000);

    try {
      const req = idb.open(dbName, 1);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(LOG_STORE_NAME)) {
            const store = db.createObjectStore(LOG_STORE_NAME, { keyPath: 'id' });
            store.createIndex('timestampMs', 'timestampMs', { unique: false });
          }
        } catch (upgradeErr) {
          // Recorded via triggerIndexedDbOpfsDump and finishReject.
          triggerIndexedDbOpfsDump(
            dbName,
            'Diagnostics IndexedDB schema upgrade failed'
          );
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            reject(upgradeErr);
          }
        }
      };
      req.onblocked = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(new Error('Diagnostics IndexedDB open blocked'));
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
          triggerIndexedDbOpfsDump(dbName, 'Diagnostics IndexedDB VersionError');
        }
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err);
      };
    } catch (err) {
      // Propagates IDB open error via finishReject when not already settled.
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    }
  });
}

/**
 * Names a lost diagnostic entry in the crash log the keeper can read when a full browser store
 * blocks the IndexedDB history write. The synchronous ring buffer is the readable fallback, so
 * one plain line lands in Developer -> Diagnostic & Crash Logs. Written once per session and
 * never routed through `logDiagnosticEvent`, which would re-enter the failing write.
 */
function noteQuotaHistoryLoss(entry: DiagnosticLogEntry): void {
  if (quotaHistoryLossNoted) return;
  quotaHistoryLossNoted = true;
  const subject = sanitizeLogString(entry.message, 120);
  writeRingBufferSync({
    id: generateUuid(),
    timestampIso: new Date().toISOString(),
    timestampMs: Date.now(),
    sessionId: SESSION_ID,
    level: 'error',
    category: 'storage',
    route: getCurrentRoute(),
    message: `Could not save the error log entry for "${subject}" because browser storage is full. Free some space, or export a backup first.`,
    memory: captureMemorySample(),
  });
  notifySubscribers();
}

export async function persistEntryToIdb(entry: DiagnosticLogEntry): Promise<void> {
  if (!getSafeIndexedDb()) return;
  let db: IDBDatabase | null = null;
  let untrackDb: (() => void) | null = null;
  try {
    const openedDb = await openLogsIdb();
    db = openedDb;
    untrackDb = trackActiveIdbConnection(openedDb);
    await runTrackedTx<void>(
      openedDb,
      LOG_STORE_NAME,
      'readwrite',
      (tx) => {
        tx.objectStore(LOG_STORE_NAME).put(entry);
      },
      undefined,
      {
        settleOnFailure: (error) => {
          if (isQuotaExceededError(error)) noteQuotaHistoryLoss(entry);
          reportLoggerSelfFailure('Diagnostic entry could not be persisted to IndexedDB', error);
        },
      }
    );
    scheduleRetentionPrune();
  } catch (err) {
    // The ring buffer already holds critical entries synchronously, but a verbose-only entry is
    // now lost without a word — say so instead of swallowing the failure.
    if (isQuotaExceededError(err)) noteQuotaHistoryLoss(entry);
    reportLoggerSelfFailure('Diagnostic entry could not be persisted to IndexedDB', err);
  } finally {
    untrackDb?.();
    db?.close();
  }
}

/**
 * Re-applies the retention window and entry cap while the app keeps running.
 *
 * `installGlobalCrashHandlers` prunes at boot and `updateDiagnosticConfig` prunes when the window
 * changes, but neither runs again during a long session — so before this, a store that grew past
 * the cap while the app stayed open was only trimmed on the next restart. Counting verbose-store
 * writes bounds the cost of the prune (which reads every entry) while keeping the store within
 * `RETENTION_PRUNE_EVERY_N_WRITES - 1` entries of the cap. An in-flight prune suppresses a second
 * one rather than queueing it.
 */
function scheduleRetentionPrune(): void {
  writesSinceRetentionPrune += 1;
  if (retentionPruneInFlight || writesSinceRetentionPrune < RETENTION_PRUNE_EVERY_N_WRITES) {
    return;
  }
  writesSinceRetentionPrune = 0;
  retentionPruneInFlight = true;
  void pruneExpiredDiagnosticLogs().finally(() => {
    retentionPruneInFlight = false;
  });
}

export function scheduleRetentionSweep(): void {
  if (retentionSweepInFlight) return;
  retentionSweepInFlight = true;
  void pruneExpiredDiagnosticLogs().finally(() => {
    retentionSweepInFlight = false;
  });
}

/** Enforces the retention window and entry cap. */
export async function pruneExpiredDiagnosticLogs(): Promise<void> {
  const cfg = getDiagnosticConfig();
  const cutoff = getCutoffTimestampMs(cfg.retentionDays);

  const ls = getSafeLocalStorage();
  if (ls) {
    try {
      const ring = readRingBuffer().filter((e) => e.timestampMs >= cutoff);
      ls.setItem(RING_STORAGE_KEY, JSON.stringify(ring));
    } catch {
      // Ignore
    }
  }

  if (!getSafeIndexedDb()) return;
  let db: IDBDatabase | null = null;
  let untrackDb: (() => void) | null = null;
  try {
    const openedDb = await openLogsIdb();
    db = openedDb;
    untrackDb = trackActiveIdbConnection(openedDb);
    await runTrackedTx<void>(
      openedDb,
      LOG_STORE_NAME,
      'readwrite',
      (tx) => {
        const store = tx.objectStore(LOG_STORE_NAME);
        // Walk the timestamp index and delete as we go: `getAll()` materialised every stored row,
        // stacks included, just to drop a few of them.
        const byTimestamp = store.index('timestampMs');
        const expired = byTimestamp.openCursor();
        expired.onsuccess = () => {
          const cursor = expired.result;
          if (cursor) {
            if (Number(cursor.key) < cutoff) cursor.delete();
            cursor.continue();
            return;
          }
          // Then hold the entry cap from the newest end, so one long session cannot outgrow it
          // between launches.
          let seen = 0;
          const newestFirst = byTimestamp.openCursor(null, 'prev');
          newestFirst.onsuccess = () => {
            const capCursor = newestFirst.result;
            if (!capCursor) return;
            seen += 1;
            if (seen > MAX_IDB_ENTRIES) capCursor.delete();
            capCursor.continue();
          };
        };
      },
      undefined,
      {
        settleOnFailure: (error) => reportLoggerSelfFailure('Diagnostic log pruning failed', error),
      }
    );
  } catch (err) {
    // Pruning is best-effort, but a prune that never runs is how the store outgrows its cap.
    reportLoggerSelfFailure('Diagnostic log pruning failed', err);
  } finally {
    untrackDb?.();
    db?.close();
  }
}

/** Reads stored diagnostic entries, newest first. */
export async function listDiagnosticLogs(): Promise<DiagnosticLogEntry[]> {
  const cfg = getDiagnosticConfig();
  const cutoff = getCutoffTimestampMs(cfg.retentionDays);
  const ring = readRingBuffer();
  const byId = new Map<string, DiagnosticLogEntry>();
  for (const e of ring) {
    if (e.timestampMs >= cutoff) byId.set(e.id, e);
  }

  if (getSafeIndexedDb()) {
    let db: IDBDatabase | null = null;
    let untrackDb: (() => void) | null = null;
    try {
      const openedDb = await openLogsIdb();
      db = openedDb;
      untrackDb = trackActiveIdbConnection(openedDb);
      const idbItems = await runTrackedTx<DiagnosticLogEntry[]>(
        openedDb,
        LOG_STORE_NAME,
        'readonly',
        (tx, resolve) => {
          const collected: DiagnosticLogEntry[] = [];
          // Same index walk as the prune: newest first, stopping at the entry cap, so the read never
          // materialises more rows than the store is allowed to hold.
          const req = tx
            .objectStore(LOG_STORE_NAME)
            .index('timestampMs')
            .openCursor(null, 'prev');
          req.onsuccess = () => {
            const cursor = req.result;
            if (!cursor || collected.length >= MAX_IDB_ENTRIES) {
              resolve(collected);
              return;
            }
            collected.push(cursor.value as DiagnosticLogEntry);
            cursor.continue();
          };
          req.onerror = () => {
            reportLoggerSelfFailure(
              'Diagnostic history could not be read from IndexedDB',
              req.error
            );
            resolve(collected);
          };
        },
        undefined,
        {
          settleOnFailure: (error) => {
            reportLoggerSelfFailure('Diagnostic history could not be read from IndexedDB', error);
            return [];
          },
        }
      );
      for (const e of idbItems) {
        const clean = normalizeStoredDiagnosticEntry(e);
        if (clean && clean.timestampMs >= cutoff) {
          byId.set(clean.id, clean);
        }
      }
    } catch (err) {
      // The ring buffer still answers, so the caller gets its entries — but the verbose history
      // silently just got shorter, and that is exactly the kind of loss a diagnostics screen must
      // be able to attribute.
      reportLoggerSelfFailure('Diagnostic history could not be read from IndexedDB', err);
    } finally {
      untrackDb?.();
      db?.close();
    }
  }

  for (const e of getInMemoryDebugEntries()) {
    if (e.timestampMs >= cutoff && !byId.has(e.id)) {
      byId.set(e.id, e);
    }
  }

  for (const e of readEmergencySessionTrace()) {
    const clean = normalizeStoredDiagnosticEntry(e);
    if (clean && clean.timestampMs >= cutoff && !byId.has(clean.id)) {
      byId.set(clean.id, clean);
    }
  }

  return Array.from(byId.values()).sort((a, b) => b.timestampMs - a.timestampMs);
}

/** Deletes every stored diagnostic entry. */
export async function clearAllDiagnosticLogs(): Promise<void> {
  clearInMemoryDebugEntries();
  clearEmergencySessionTrace();
  const ls = getSafeLocalStorage();
  if (ls) {
    try {
      ls.removeItem(RING_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  if (getSafeIndexedDb()) {
    let db: IDBDatabase | null = null;
    let untrackDb: (() => void) | null = null;
    try {
      const openedDb = await openLogsIdb();
      db = openedDb;
      untrackDb = trackActiveIdbConnection(openedDb);
      await runTrackedTx<void>(
        openedDb,
        LOG_STORE_NAME,
        'readwrite',
        (tx) => {
          tx.objectStore(LOG_STORE_NAME).clear();
        },
        undefined,
        {
          settleOnFailure: (error) =>
            reportLoggerSelfFailure('Diagnostic history could not be cleared', error),
        }
      );
    } catch (err) {
      // The screen clears and re-reads, so a failed clear looks like entries that came back from
      // nowhere unless the failure itself is reported.
      reportLoggerSelfFailure('Diagnostic history could not be cleared', err);
    } finally {
      untrackDb?.();
      db?.close();
    }
  }
  notifySubscribers();
}
