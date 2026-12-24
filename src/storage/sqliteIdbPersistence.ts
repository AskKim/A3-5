/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Saves the in-browser database into browser storage, and recovers when the space runs low.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * IndexedDB Persistence, Quota Recovery & Browser Cache Cleanup for WebSqliteAdapter
 * (`src/storage/sqliteIdbPersistence.ts`).
 */

import { isQuotaExceededError } from '@engine/storage/browserProbes';
import { logDiagnosticEvent } from './crashLogger';
import { dumpIndexedDbDatabaseToOpfs, isVersionError } from './opfsStorage';
import {
  getSafeIndexedDb,
  closeTrackedDb,
  trackActiveIdbConnection,
} from './storageProbes';
import { runTrackedTx } from '@engine/storage/trackedTransaction';
import { scopeStorageKey } from './storageNamespace';

export const IDB_DB_NAME = scopeStorageKey('pedigree_local_db');
export const IDB_STORE_NAME = 'sqlite_files';
export const IDB_PRIMARY_KEY = 'pedigree_master.sqlite';
export const IDB_FALLBACK_SNAPSHOT_KEY = 'pedigree_fallback_json';
export const IDB_WRITE_EPOCH_KEY = 'pedigree_write_epoch';
export const DB_WRITE_LOCK_NAME = scopeStorageKey('pedigree_db_write_v1');

export interface PersistedWriteEpochMeta {
  epoch: number;
  writerTabId: string;
  updatedAtIso: string;
}

const IDB_OPEN_TIMEOUT_MS = 8000;

async function openSqliteIdb(): Promise<IDBDatabase> {
  const dbName = IDB_DB_NAME;
  return new Promise((resolve, reject) => {
    const idb = getSafeIndexedDb();
    if (!idb) {
      reject(new Error('IndexedDB is unavailable in this browser context.'));
      return;
    }
    let settled = false;
    const resolveLegacyDb = (cb: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cb();
    };
    const closeLateConnection = (db: IDBDatabase) => {
      try {
        db.close();
      } catch {
        // Ignore close error on a connection that opened after the timeout.
      }
    };
    const timer = setTimeout(() => {
      resolveLegacyDb(() => {
        logDiagnosticEvent({
          level: 'warn',
          category: 'storage',
          message:
            'Corrective action: Primary IndexedDB open timed out after 8s — falling back to non-destructive recovery',
        });
        reject(new Error('Timed out opening local IndexedDB storage.'));
      });
    }, IDB_OPEN_TIMEOUT_MS);

    try {
      const req = idb.open(dbName, 1);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
            db.createObjectStore(IDB_STORE_NAME);
          }
        } catch (upgradeErr) {
          // Dumps DB to OPFS and rejects caller promise.
          void dumpIndexedDbDatabaseToOpfs(
            dbName,
            'Primary IndexedDB schema upgrade failed'
          ).catch(() => { /* Best-effort recovery dump: the upgrade error goes to the caller. */ });
          resolveLegacyDb(() => reject(upgradeErr));
        }
      };
      req.onblocked = () => {
        logDiagnosticEvent({
          level: 'warn',
          category: 'storage',
          message:
            'Corrective action: Primary IndexedDB connection blocked by another tab or worker',
        });
      };
      req.onsuccess = () => {
        if (settled) {
          // The open timed out, but the browser completed it later: close the dangling connection.
          closeLateConnection(req.result);
          return;
        }
        resolveLegacyDb(() => resolve(req.result));
      };
      req.onerror = () => {
        const err = req.error || new Error('IndexedDB open failed.');
        if (isVersionError(err)) {
          void dumpIndexedDbDatabaseToOpfs(
            dbName,
            'Primary IndexedDB VersionError on open'
          ).catch(() => { /* Best-effort recovery dump: the open error is rejected to the caller. */ });
        }
        resolveLegacyDb(() => reject(err));
      };
    } catch (err) {
      // Propagates IDB open error via resolveLegacyDb(reject).
      resolveLegacyDb(() => reject(err));
    }
  });
}

export async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openSqliteIdb();
  trackActiveIdbConnection(db);
  try {
    return await runTrackedTx<T | undefined>(
      db,
      IDB_STORE_NAME,
      'readonly',
      (tx, resolve, reject) => {
        const req = tx.objectStore(IDB_STORE_NAME).get(key);
        req.onsuccess = () => resolve(req.result as T | undefined);
        req.onerror = () => reject(req.error);
      },
      'IndexedDB read transaction aborted.'
    );
  } finally {
    closeTrackedDb(db);
  }
}

export async function idbSet<T>(
  key: string,
  value: T,
  onPurgeTemp?: () => Promise<void>
): Promise<void> {
  return idbSetAtomic([{ key, value }], onPurgeTemp);
}

export async function executeIdbWriteWithQuotaRecovery(
  writeOnce: () => Promise<void>,
  purgeCaches: () => Promise<void>
): Promise<{ retriedAfterQuotaPurge: boolean }> {
  try {
    await writeOnce();
    return { retriedAfterQuotaPurge: false };
  } catch (err) {
    if (!isQuotaExceededError(err)) {
      throw err;
    }
    try {
      await purgeCaches();
    } catch {
      // Best-effort cleanup before single retry
    }
    try {
      await writeOnce();
      return { retriedAfterQuotaPurge: true };
    } catch (retryErr) {
      if (isQuotaExceededError(retryErr)) {
        throw new Error(
          'Browser storage quota reached (QuotaExceededError). Export a backup and clear older photos or install to Home Screen to elevate storage.'
        );
      }
      throw retryErr;
    }
  }
}

async function idbWriteEntriesOnce(
  entries: Array<{ key: string; value: unknown }>
): Promise<void> {
  let db: IDBDatabase | null = null;
  let untrackDb: (() => void) | null = null;
  try {
    const openedDb = await openSqliteIdb();
    db = openedDb;
    untrackDb = trackActiveIdbConnection(openedDb);
    await runTrackedTx<void>(
      openedDb,
      IDB_STORE_NAME,
      'readwrite',
      (tx) => {
        const store = tx.objectStore(IDB_STORE_NAME);
        for (const entry of entries) {
          store.put(entry.value, entry.key);
        }
      },
      'IndexedDB write transaction aborted.'
    );
  } finally {
    untrackDb?.();
    try {
      db?.close();
    } catch {
      // Ignore close error
    }
  }
}

export async function idbSetAtomic(
  entries: Array<{ key: string; value: unknown }>,
  onPurgeTemp?: () => Promise<void>
): Promise<void> {
  if (entries.length === 0) return;
  const isPrimaryWrite = entries.some((e) => e.key === IDB_PRIMARY_KEY);
  const includesFallbackWrite = entries.some((e) => e.key === IDB_FALLBACK_SNAPSHOT_KEY);

  const result = await executeIdbWriteWithQuotaRecovery(
    () => idbWriteEntriesOnce(entries),
    async () => {
      if (onPurgeTemp) {
        await onPurgeTemp().catch(() => undefined);
      }
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message:
          'Corrective action: QuotaExceededError on IndexedDB write — purged OPFS /tmp caches before retrying once.',
      });
    }
  );

  if (result.retriedAfterQuotaPurge) {
    // The fallback mirror is only redundant once the primary write has committed; deleting it
    // before the retry would leave neither copy if that retry failed too.
    if (isPrimaryWrite && !includesFallbackWrite) {
      await idbDelete(IDB_FALLBACK_SNAPSHOT_KEY).catch(() => undefined);
    }
    logDiagnosticEvent({
      level: 'info',
      category: 'storage',
      message: 'IndexedDB write succeeded after quota purge',
    });
  }
}

export async function idbDelete(key: string): Promise<void> {
  if (!getSafeIndexedDb()) return;
  const db = await openSqliteIdb();
  trackActiveIdbConnection(db);
  try {
    await runTrackedTx<void>(
      db,
      IDB_STORE_NAME,
      'readwrite',
      (tx) => {
        tx.objectStore(IDB_STORE_NAME).delete(key);
      },
      'IndexedDB delete transaction aborted.'
    );
  } finally {
    closeTrackedDb(db);
  }
}

/**
 * Purges stale PWA CacheStorage assets, Service Worker registrations, and fallback snapshot caches
 * without deleting the user's primary IndexedDB herd database or diagnostic logs.
 */
export async function purgeStaleBrowserCaches(): Promise<{
  cachesCleared: number;
  serviceWorkersUnregistered: number;
}> {
  let cachesCleared = 0;
  let serviceWorkersUnregistered = 0;

  try {
    await idbDelete(IDB_FALLBACK_SNAPSHOT_KEY);
  } catch {
    // Ignore IDB fallback delete failure
  }

  if (typeof caches !== 'undefined') {
    try {
      const cacheNames = await caches.keys();
      for (const name of cacheNames) {
        const deleted = await caches.delete(name);
        if (deleted) cachesCleared++;
      }
    } catch {
      // Ignore CacheStorage error
    }
  }

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      for (const reg of regs) {
        const unregistered = await reg.unregister();
        if (unregistered) serviceWorkersUnregistered++;
      }
    } catch {
      // Ignore ServiceWorker unregister failure
    }
  }

  return { cachesCleared, serviceWorkersUnregistered };
}
