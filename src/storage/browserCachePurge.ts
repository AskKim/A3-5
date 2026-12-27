/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Clears stale app caches and the fallback copy, without deleting the herd database.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Standalone browser cache cleanup shared by the maintenance port and the SQLite adapter
 * (`src/storage/browserCachePurge.ts`). It holds no adapter code so the boot port does not keep a
 * boot edge into the whole SQLite adapter.
 */

import { runTrackedTx } from '@engine/storage/trackedTransaction';
import { closeTrackedDb, getSafeIndexedDb, trackActiveIdbConnection } from './storageProbes';
import { clearDeploymentWorkerAndCaches, scopeStorageKey } from './storageNamespace';

export const IDB_DB_NAME = scopeStorageKey('pedigree_local_db');
export const IDB_STORE_NAME = 'sqlite_files';
export const IDB_FALLBACK_SNAPSHOT_KEY = 'pedigree_fallback_json';

async function openSqliteIdb(): Promise<IDBDatabase> {
  const dbName = IDB_DB_NAME;
  return new Promise((resolve, reject) => {
    const idb = getSafeIndexedDb();
    if (!idb) {
      reject(new Error('IndexedDB is unavailable in this browser context.'));
      return;
    }
    const req = idb.open(dbName, 1);
    req.onupgradeneeded = () => {
      try {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
          db.createObjectStore(IDB_STORE_NAME);
        }
      } catch (upgradeErr) {
        // The open request cannot settle another way: reject the caller's promise with the upgrade error.
        reject(upgradeErr);
      }
    };
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed.'));
    req.onsuccess = () => resolve(req.result);
  });
}

async function idbDelete(key: string): Promise<void> {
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
 * Purges this deployment's stale PWA CacheStorage assets and service worker, plus the fallback
 * snapshot cache, without deleting the user's primary IndexedDB herd database or diagnostic
 * logs. Scoped to this deployment's base path (audit #1 finding 5): a sibling deployment on the
 * same origin keeps its worker, its precache, and its entries in shared-name caches.
 */
export async function purgeStaleBrowserCaches(): Promise<{
  cachesCleared: number;
  serviceWorkersUnregistered: number;
}> {
  try {
    await idbDelete(IDB_FALLBACK_SNAPSHOT_KEY);
  } catch {
    // Ignore IDB fallback delete failure
  }

  const [cachesCleared, serviceWorkersUnregistered] = await clearDeploymentWorkerAndCaches(true, true);
  return { cachesCleared, serviceWorkersUnregistered };
}
