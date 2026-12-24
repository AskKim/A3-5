/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Throws away everything this app keeps in this browser. Not a tidy "clear my
 * preferences" — the whole box: the database, its fallback copies, photos, the cold store, logs,
 * backups, caches and the cached app build. It works even when the database will not open, because
 * it talks to the raw browser stores instead of asking the app's own storage code.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The factory wipe (`src/storage/factoryWipe.ts`).
 *
 * Why raw: the unstable case is the reason this exists. A database that is slow, refuses to open or
 * answers with an error must not be able to refuse the clean-up either, so nothing here goes through
 * `WebSqliteAdapter`, `databaseStore` or `crashLogStore`. It reaches the stores directly:
 *
 * 1. Releases the app's own open IndexedDB connections and broadcast channels first; an open
 *    connection is what makes `deleteDatabase` sit in `blocked` for ever.
 * 2. Deletes every IndexedDB database on this origin, discovered through
 *    `indexedDB.databases()` when the browser reports it, plus every known app name passed in.
 *    Each delete is bounded by a timeout and reported, never assumed.
 * 3. Unregisters every service worker and deletes every Cache Storage entry, so the cached build
 *    goes with the data.
 * 4. Empties `localStorage` and `sessionStorage`, key by key first and then `clear()`.
 * 5. Removes every entry in the Origin Private File System root, which is where `/db`, `/backups`,
 *    `/cold` and `/tmp` live.
 *
 * One report, one call. A store that refuses is named in `failures`, so a caller can say the app was
 * not reset instead of reloading into a half-wiped origin.
 */

import {
  getSafeIndexedDb,
  getSafeLocalStorage,
  getSafeSessionStorage,
  releaseOpenBroadcastChannels,
  releaseOpenIdbResources,
} from './storageProbes';
import { getOpfsRoot, releaseActiveOpfsHandles } from './opfsTempStream';
import { RACE_RETRY_DELAY_MS } from '@utils/timingConstants';
import { scopeStorageKey } from './storageNamespace';

/** Every database name this app has ever opened, after the deploy-path prefix is applied. */
export const FACTORY_WIPE_DATABASE_NAMES = [
  'pedigree_local_db',
  'pedigree_diagnostics_v1',
  'pedigree_ideas_v1',
  'pedigree_sync_v1',
  'pedigree_rolling_backups',
] as const;

/** What one wipe did, and what it could not do. */
export interface FactoryWipeReport {
  readonly databasesDeleted: readonly string[];
  readonly databasesStillPresent: readonly string[];
  readonly localStorageKeysRemoved: number;
  readonly sessionStorageKeysRemoved: number;
  readonly cachesDeleted: number;
  readonly serviceWorkersUnregistered: number;
  readonly opfsEntriesRemoved: number;
  readonly opfsEntriesStillPresent: readonly string[];
  readonly idbConnectionsClosed: number;
  /** One plain sentence per store that refused. Empty means the wipe is complete. */
  readonly failures: readonly string[];
}

/** How long one database delete may take before it is called a refusal. */
const DATABASE_DELETE_TIMEOUT_MS = 10_000;

/** The minimal shape of an OPFS directory handle this module needs. */
interface WipeDirectoryHandle {
  entries: () => AsyncIterable<[string, unknown]>;
  getDirectoryHandle: (name: string, options?: { create?: boolean }) => Promise<unknown>;
  getFileHandle: (name: string, options?: { create?: boolean }) => Promise<unknown>;
  removeEntry: (name: string, options?: { recursive?: boolean }) => Promise<void>;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Deletes one IndexedDB database and reports whether it went.
 *
 * `blocked` is not a failure by itself: another tab may hold the connection and the delete still
 * lands when that tab closes. The timeout is the judge, so a browser that never answers cannot hang
 * the wipe.
 */
function deleteOneDatabase(idb: IDBFactory, name: string): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    let settled = false;
    const resolveFactoryWipe = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(ok);
    };
    const timer = setTimeout(() => resolveFactoryWipe(false), DATABASE_DELETE_TIMEOUT_MS);
    let request: IDBOpenDBRequest;
    try {
      request = idb.deleteDatabase(name);
    } catch {
      // A factory that throws on the call itself is a refusal this report must carry.
      resolveFactoryWipe(false);
      return;
    }
    request.onsuccess = () => resolveFactoryWipe(true);
    request.onerror = () => resolveFactoryWipe(false);
    request.onblocked = () => {
      // Another tab holds it open: wait for the timeout rather than reporting a false success.
    };
  });
}

/** Every database name the browser is willing to report, plus the names this app is known to use. */
async function listDatabaseNames(idb: IDBFactory): Promise<string[]> {
  const names = new Set<string>(FACTORY_WIPE_DATABASE_NAMES.map((name) => scopeStorageKey(name)));
  const withDatabases = idb as IDBFactory & {
    databases?: () => Promise<Array<{ name?: string }>>;
  };
  if (typeof withDatabases.databases === 'function') {
    try {
      const listed = await withDatabases.databases();
      for (const entry of listed) {
        if (typeof entry?.name === 'string' && entry.name) names.add(entry.name);
      }
    } catch {
      // A browser that offers `databases()` and then refuses it still gets the known names below.
    }
  }
  return Array.from(names);
}

/** Empties one Web Storage area and returns how many keys it removed. */
function clearStorageArea(storage: Storage | null): number {
  if (!storage) return 0;
  let removed = 0;
  try {
    const keys: string[] = [];
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key !== null) keys.push(key);
    }
    for (const key of keys) {
      try {
        storage.removeItem(key);
        removed += 1;
      } catch {
        // One stubborn key is counted by the final `clear()` below, or reported by the caller's check.
      }
    }
    storage.clear();
  } catch {
    // A blocked storage area is left to the caller's post-wipe check, which names it.
  }
  return removed;
}

/**
 * Unregisters every service worker, then deletes every cache.
 *
 * The order matters: a live worker can write its precache back after it is deleted, so it is
 * unregistered first.
 */
async function clearWorkerAndCaches(): Promise<{
  cachesDeleted: number;
  serviceWorkersUnregistered: number;
  failures: string[];
}> {
  const failures: string[] = [];
  let serviceWorkersUnregistered = 0;
  let cachesDeleted = 0;

  const container = typeof navigator === 'undefined' ? null : navigator;
  if (container && 'serviceWorker' in container && container.serviceWorker) {
    try {
      const registrations = await container.serviceWorker.getRegistrations();
      for (const registration of registrations) {
        try {
          if (await registration.unregister()) serviceWorkersUnregistered += 1;
        } catch (error) {
          // Named in the report's failure list: the caller must not say the app was reset.
          failures.push(`A service worker would not unregister (${messageOf(error)}).`);
        }
      }
    } catch (error) {
      // Named in the report's failure list: an unread worker list is not a clean origin.
      failures.push(`The service worker list could not be read (${messageOf(error)}).`);
    }
  }

  if (typeof caches !== 'undefined' && caches) {
    try {
      for (const name of await caches.keys()) {
        try {
          if (await caches.delete(name)) cachesDeleted += 1;
        } catch (error) {
          // Named in the report's failure list: a cache that survives is a store that survives.
          failures.push(`The cache "${name}" would not delete (${messageOf(error)}).`);
        }
      }
    } catch (error) {
      // Named in the report's failure list: an unread cache list is not a clean origin.
      failures.push(`The browser caches could not be listed (${messageOf(error)}).`);
    }
  }

  return { cachesDeleted, serviceWorkersUnregistered, failures };
}

/** Reads the names sitting in one OPFS directory. */
async function listDirectoryNames(dir: WipeDirectoryHandle): Promise<string[]> {
  const names: string[] = [];
  try {
    for await (const [name] of dir.entries()) names.push(name);
  } catch {
    // A directory that cannot be listed is reported by the caller's post-wipe check.
  }
  return names;
}

/**
 * Removes one OPFS entry, whole.
 *
 * A browser that refuses the recursive form gets the long way: empty the folder child by child, then
 * remove it. A single file is one `removeEntry`.
 */
async function removeEntryDeep(dir: WipeDirectoryHandle, name: string): Promise<void> {
  try {
    await dir.removeEntry(name, { recursive: true });
    return;
  } catch {
    // Fall through to the long way: the entry may be a folder and the recursive flag unsupported.
  }
  let child: WipeDirectoryHandle | null = null;
  try {
    child = (await dir.getDirectoryHandle(name)) as WipeDirectoryHandle;
  } catch {
    // Not a folder, or already gone: the plain delete below is the last word.
  }
  if (child) {
    for (const childName of await listDirectoryNames(child)) {
      await removeEntryDeep(child, childName).catch(() => undefined);
    }
  }
  await dir.removeEntry(name);
}

/** Removes every entry in the OPFS root: `/db`, `/backups`, `/cold`, `/tmp` and anything else. */
async function clearOpfsRoot(): Promise<{
  opfsEntriesRemoved: number;
  opfsEntriesStillPresent: string[];
  failures: string[];
}> {
  const failures: string[] = [];
  let opfsEntriesRemoved = 0;
  const root = (await getOpfsRoot().catch(() => null)) as WipeDirectoryHandle | null;
  if (!root) {
    return { opfsEntriesRemoved, opfsEntriesStillPresent: [], failures };
  }
  for (const name of await listDirectoryNames(root)) {
    try {
      await removeEntryDeep(root, name);
      opfsEntriesRemoved += 1;
    } catch (error) {
      // Named in the report's failure list: the post-wipe check below names it again.
      failures.push(`The browser file "${name}" would not delete (${messageOf(error)}).`);
    }
  }
  const survivors = await listDirectoryNames(root);
  for (const name of survivors) {
    failures.push(`The browser file "${name}" is still there after the wipe.`);
  }
  return { opfsEntriesRemoved, opfsEntriesStillPresent: survivors, failures };
}

/**
 * Wipes every store this app keeps in this browser origin, and says what it did.
 *
 * Nothing here is best-effort in silence: a store that refuses lands in `failures`, and the caller
 * must not claim the app was reset.
 */
export async function wipeAppOriginStorage(): Promise<FactoryWipeReport> {
  const failures: string[] = [];

  // 1. Let go of what this session holds open, so the deletes below are not blocked by ourselves.
  const released = releaseOpenIdbResources();
  releaseOpenBroadcastChannels();
  await releaseActiveOpfsHandles().catch(() => undefined);

  // 2. IndexedDB: every database on the origin, one bounded delete each.
  const idb = getSafeIndexedDb();
  const databasesDeleted: string[] = [];
  const databasesStillPresent: string[] = [];
  if (!idb) {
    failures.push('This browser did not offer IndexedDB, so its databases could not be listed.');
  } else {
    const names = await listDatabaseNames(idb);
    for (const name of names) {
      const deleted = await deleteOneDatabase(idb, name);
      if (deleted) databasesDeleted.push(name);
    }
    // One retry: a connection another tab closed a moment ago refuses the first delete.
    const refusedFirst = names.filter((name) => !databasesDeleted.includes(name));
    if (refusedFirst.length > 0) {
      await new Promise<void>((resolve) => setTimeout(resolve, RACE_RETRY_DELAY_MS));
      for (const name of refusedFirst) {
        if (await deleteOneDatabase(idb, name)) databasesDeleted.push(name);
      }
    }
    for (const name of names) {
      if (!databasesDeleted.includes(name)) {
        databasesStillPresent.push(name);
        failures.push(`The IndexedDB database "${name}" is still there after the wipe.`);
      }
    }
  }

  // 3. The cached build: worker first, then the caches it would refill.
  const worker = await clearWorkerAndCaches();
  failures.push(...worker.failures);

  // 4. Web Storage: key by key, then the whole area.
  const localStorageKeysRemoved = clearStorageArea(getSafeLocalStorage());
  const sessionStorageKeysRemoved = clearStorageArea(getSafeSessionStorage());
  const localStorageAfterWipe = getSafeLocalStorage();
  if (localStorageAfterWipe && localStorageAfterWipe.length > 0) {
    failures.push('This browser still holds localStorage keys after the wipe.');
  }
  const sessionStorageAfterWipe = getSafeSessionStorage();
  if (sessionStorageAfterWipe && sessionStorageAfterWipe.length > 0) {
    failures.push('This browser still holds sessionStorage keys after the wipe.');
  }

  // 5. The Origin Private File System: every folder, whole.
  const opfs = await clearOpfsRoot();
  failures.push(...opfs.failures);

  return {
    databasesDeleted,
    databasesStillPresent,
    localStorageKeysRemoved,
    sessionStorageKeysRemoved,
    cachesDeleted: worker.cachesDeleted,
    serviceWorkersUnregistered: worker.serviceWorkersUnregistered,
    opfsEntriesRemoved: opfs.opfsEntriesRemoved,
    opfsEntriesStillPresent: opfs.opfsEntriesStillPresent,
    idbConnectionsClosed: released.connectionsClosed,
    failures,
  };
}
