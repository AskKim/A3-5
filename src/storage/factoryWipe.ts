/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Throws away everything this app keeps in this browser — and only this
 * copy of the app. The preview and the live app can share one browser address, so the wipe
 * checks the name on every box before throwing it: the other copy's herd is never touched.
 * Other open tabs of this copy are told to start over, so none of them saves the erased herd
 * back. It works even when the database will not open, because it talks to the raw browser
 * stores instead of asking the app's own storage code.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The factory wipe (`src/storage/factoryWipe.ts`), scoped to this deployment (audit #1
 * findings 5 and 6).
 *
 * Why raw: the unstable case is the reason this exists. A database that is slow, refuses to open or
 * answers with an error must not be able to refuse the clean-up either, so nothing here goes through
 * `WebSqliteAdapter`, `databaseStore` or `crashLogStore`. It reaches the stores directly:
 *
 * 1. Leaves a wipe tombstone and broadcasts it on the cross-tab commit bus, so other tabs of this
 *    deployment reload to first-run and a tab that missed the broadcast is refused at its next
 *    save instead of resurrecting the erased data. A second tombstone at the end covers a tab
 *    that booted mid-wipe.
 * 2. Takes the database write lock for the whole deletion, so a save already in flight in
 *    another tab finishes (and is then deleted) instead of landing after the wipe. No lock
 *    within the timeout means no deletion: the report says so rather than wiping unlocked.
 * 3. Releases this session's open IndexedDB connections and broadcast channels; an open
 *    connection is what makes `deleteDatabase` sit in `blocked` for ever.
 * 4. Deletes this deployment's IndexedDB databases: the known app names plus any listed name
 *    carrying this deployment's storage prefix. A sibling deployment's databases on the same
 *    origin (live Pedigree beside the A3-5 preview on askkim.github.io) are never named.
 * 5. Unregisters only the service worker whose scope is this deployment's base path, deletes
 *    caches named for that scope (the Workbox precache), and prunes this deployment's entries
 *    from shared-name runtime caches instead of deleting the whole cache.
 * 6. Removes this deployment's `localStorage`/`sessionStorage` keys, keeping the tombstone.
 * 7. Removes this deployment's OPFS root entries (its prefixed namespaces, or the known
 *    unprefixed ones on the live deployment).
 *
 * One report, one call. A store that refuses is named in `failures`, so a caller can say the app was
 * not reset instead of reloading into a half-wiped origin.
 */

import {
  getSafeIndexedDb,
  getSafeLocalStorage,
  getSafeSessionStorage,
  getSafeWebLocks,
  releaseOpenBroadcastChannels,
  releaseOpenIdbResources,
} from './storageProbes';
import { getOpfsRoot, releaseActiveOpfsHandles } from './opfsTempStream';
import { RACE_RETRY_DELAY_MS } from '@utils/timingConstants';
import {
  clearDeploymentWorkerAndCaches,
  getStorageNamespacePrefix,
  scopeStorageKey,
} from './storageNamespace';
import { WIPE_TOMBSTONE_STORAGE_KEY, writeWipeTombstone } from './localSyncChannels';
import { LEGACY_COLD_DIR } from '../domain/coldStoreNotice';

/** Every database name this app has ever opened, after the deploy-path prefix is applied. */
const PENDING_WIPE_ACTION_KEY = scopeStorageKey('pedigree.pendingKeeperAction.v1');

/** Form drafts use raw keys; prefixed deployments also write the stamped copy. */
const FORM_DRAFT_STORAGE_PREFIX = 'pedigree.formDraft.';

function isOwnFormDraftStorageName(name: string, prefix: string): boolean {
  return (
    name.startsWith(FORM_DRAFT_STORAGE_PREFIX) ||
    (prefix !== '' && name.startsWith(prefix + FORM_DRAFT_STORAGE_PREFIX))
  );
}

export const FACTORY_WIPE_DATABASE_NAMES = [
  'pedigree_local_db',
  'pedigree_diagnostics_v1',
  'pedigree_ideas_v1',
  'pedigree_sync_v1',
  'pedigree_rolling_backups',
] as const;

/** OPFS root folders this app owns, before the deploy-path prefix is applied. */
const FACTORY_WIPE_OPFS_DIRS = ['db', 'backups', 'cold', 'tmp', LEGACY_COLD_DIR, 'ideas'] as const;

/**
 * True when a database or Web Storage key belongs to the deployment with this storage prefix.
 *
 * A prefixed deployment (the preview at `/A3-5/`, prefix `a3-5__`) owns only names carrying its
 * prefix — unprefixed `pedigree…` names are the live app's and must survive. The unprefixed
 * deployment (live at `/Pedigree/` or `/`) owns its `pedigree…`/`app.…` names; a sibling's
 * prefixed names do not match, so they survive too.
 */
export function isOwnDeploymentStorageName(name: string, prefix: string): boolean {
  if (prefix) return name.startsWith(prefix);
  return name === 'sf' || /^sf(-d)?$/.test(name) || /^(pedigree|app[._])/.test(name);
}

/** True when an OPFS root entry belongs to this deployment. */
function isOwnOpfsEntry(name: string, prefix: string): boolean {
  if (prefix) return name.startsWith(prefix);
  return (FACTORY_WIPE_OPFS_DIRS as readonly string[]).includes(name);
}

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

/** A wipe that deleted nothing, with the reason in `failures`. */
const EMPTY_REPORT: FactoryWipeReport = {
  databasesDeleted: [],
  databasesStillPresent: [],
  localStorageKeysRemoved: 0,
  sessionStorageKeysRemoved: 0,
  cachesDeleted: 0,
  serviceWorkersUnregistered: 0,
  opfsEntriesRemoved: 0,
  opfsEntriesStillPresent: [],
  idbConnectionsClosed: 0,
  failures: [],
};

/** The minimal shape of an OPFS directory handle this module needs. */
interface WipeDirectoryHandle {
  entries: () => AsyncIterable<[string, unknown]>;
  getDirectoryHandle: (name: string, options?: { create?: boolean }) => Promise<unknown>;
  getFileHandle: (name: string, options?: { create?: boolean }) => Promise<unknown>;
  removeEntry: (name: string, options?: { recursive?: boolean }) => Promise<void>;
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
    const timer = setTimeout(() => resolveFactoryWipe(false), 10_000);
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
    // `blocked` (another tab holds it open) waits for the timeout, not a false success.
  });
}

/** This deployment's database names: the known app names, plus listed names it owns. */
async function listDatabaseNames(idb: IDBFactory, prefix: string): Promise<string[]> {
  const names = new Set(FACTORY_WIPE_DATABASE_NAMES.map((name) => scopeStorageKey(name)));
  try {
    const listed = await (idb as IDBFactory & { databases?: () => Promise<Array<{ name?: string }>> }).databases?.();
    for (const { name } of listed ?? []) {
      if (name && isOwnDeploymentStorageName(name, prefix)) names.add(name);
    }
  } catch {
    // A browser that refuses `databases()` still gets the known names above.
  }
  return [...names];
}

/** Removes this deployment's keys from one Web Storage area; the tombstone stays. */
function clearStorageArea(storage: Storage | null, prefix: string): [number, boolean] {
  let removed = 0;
  let remain = false;
  if (!storage) return [removed, remain];
  try {
    // Backwards, so removing a key cannot shift an unvisited key past the cursor.
    for (let index = storage.length - 1; index >= 0; index -= 1) {
      const key = storage.key(index);
      if (
        key === null ||
        key === WIPE_TOMBSTONE_STORAGE_KEY ||
        key === PENDING_WIPE_ACTION_KEY ||
        (!isOwnDeploymentStorageName(key, prefix) && !isOwnFormDraftStorageName(key, prefix))
      ) {
        continue;
      }
      try {
        storage.removeItem(key);
        removed += 1;
      } catch {
        // A stubborn key stays, and the report says keys remain.
        remain = true;
      }
    }
  } catch {
    // An unreadable storage area cannot prove the keys are gone, so report them as remaining.
    remain = true;
  }
  return [removed, remain];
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

/** Removes this deployment's OPFS root entries; a sibling's folders are left standing. */
async function clearOpfsRoot(prefix: string): Promise<[number, string[], string[]]> {
  const failures: string[] = [];
  let opfsEntriesRemoved = 0;
  const root = (await getOpfsRoot().catch(() => null)) as WipeDirectoryHandle | null;
  if (!root) return [opfsEntriesRemoved, [], failures];
  for (const name of await listDirectoryNames(root)) {
    if (!isOwnOpfsEntry(name, prefix)) continue;
    try {
      await removeEntryDeep(root, name);
      opfsEntriesRemoved += 1;
    } catch (error) {
      // Named in the report's failure list: the post-wipe check below names it again.
      failures.push(`File "${name}" would not delete (${error instanceof Error ? error.message : String(error)}).`);
    }
  }
  const survivors = (await listDirectoryNames(root)).filter((name) => isOwnOpfsEntry(name, prefix));
  for (const name of survivors) {
    failures.push(`File "${name}" remains after the wipe.`);
  }
  return [opfsEntriesRemoved, survivors, failures];
}

/** The deletion itself, run under the database write lock by `wipeAppOriginStorage`. */
async function wipeOwnStores(prefix: string): Promise<FactoryWipeReport> {
  const failures: string[] = [];

  // 1. Let go of what this session holds open, so the deletes below are not blocked by ourselves.
  const released = releaseOpenIdbResources();
  releaseOpenBroadcastChannels();
  await releaseActiveOpfsHandles().catch(() => undefined);

  // 2. IndexedDB: this deployment's databases, one bounded delete each.
  const idb = getSafeIndexedDb();
  const databasesDeleted: string[] = [];
  const databasesStillPresent: string[] = [];
  if (!idb) {
    failures.push('IndexedDB not offered.');
  } else {
    const names = await listDatabaseNames(idb, prefix);
    // Two passes: a connection another tab closed a moment ago refuses the first delete.
    for (let pass = 0; pass < 2; pass += 1) {
      const pending = names.filter((name) => !databasesDeleted.includes(name));
      if (pending.length === 0) break;
      if (pass > 0) {
        await new Promise<void>((resolve) => setTimeout(resolve, RACE_RETRY_DELAY_MS));
      }
      for (const name of pending) {
        if (await deleteOneDatabase(idb, name)) databasesDeleted.push(name);
      }
    }
    for (const name of names) {
      if (!databasesDeleted.includes(name)) {
        databasesStillPresent.push(name);
        failures.push(`Database "${name}" remains after the wipe.`);
      }
    }
  }

  // 3. The cached build: worker first, then the caches it would refill.
  const [cachesDeleted, serviceWorkersUnregistered, workerFailures] =
    await clearDeploymentWorkerAndCaches();
  failures.push(...workerFailures);

  // 4. Web Storage: this deployment's keys only; the tombstone stays for other tabs.
  const [localRemoved, localRemain] = clearStorageArea(getSafeLocalStorage(), prefix);
  const [sessionRemoved, sessionRemain] = clearStorageArea(getSafeSessionStorage(), prefix);
  if (localRemain) failures.push('localStorage keys remain.');
  if (sessionRemain) failures.push('sessionStorage keys remain.');

  // 5. The Origin Private File System: this deployment's folders, whole.
  const [opfsEntriesRemoved, opfsEntriesStillPresent, opfsFailures] = await clearOpfsRoot(prefix);
  failures.push(...opfsFailures);

  return {
    databasesDeleted,
    databasesStillPresent,
    localStorageKeysRemoved: localRemoved,
    sessionStorageKeysRemoved: sessionRemoved,
    cachesDeleted,
    serviceWorkersUnregistered,
    opfsEntriesRemoved,
    opfsEntriesStillPresent,
    idbConnectionsClosed: released.connectionsClosed,
    failures,
  };
}

/**
 * Wipes every store this deployment keeps in this browser, and says what it did.
 *
 * The tombstone goes first so other tabs stop before anything is deleted, and the deletion runs
 * under the database write lock so an in-flight save in another tab cannot land afterwards. If
 * the lock cannot be had, nothing is deleted and the report says why. Nothing here is
 * best-effort in silence: a store that refuses lands in `failures`, and the caller must not
 * claim the app was reset.
 */
export async function wipeAppOriginStorage(): Promise<FactoryWipeReport> {
  const prefix = getStorageNamespacePrefix();
  const storage = getSafeLocalStorage();
  writeWipeTombstone();
  const empty = (failures: string[]): FactoryWipeReport => ({ ...EMPTY_REPORT, failures });
  const wipe = async (): Promise<FactoryWipeReport> => {
    try {
      storage?.setItem(
        PENDING_WIPE_ACTION_KEY,
        `{"v":1,"action":"wipe","startedAtIso":"","beforeFingerprint":""}`
      );
    } catch {
      // Blocked or quota-full storage: the wipe still runs.
    }
    try {
      return await wipeOwnStores(prefix);
    } catch (error) {
      // Recorded in the report failures, never claimed as a reset.
      return empty([`Wipe stopped (${error instanceof Error ? error.message : String(error)}).`]);
    } finally {
      try {
        storage?.removeItem(PENDING_WIPE_ACTION_KEY);
      } catch {
        // Blocked storage: nothing to clear.
      }
    }
  };

  let report: FactoryWipeReport;
  const locks = getSafeWebLocks();
  if (!locks) {
    report = await wipe();
  } else {
    try {
      report = await locks.request(
        scopeStorageKey('pedigree_db_write_v1'),
        { mode: 'exclusive', signal: AbortSignal.timeout?.(30_000) },
        wipe
      );
    } catch {
      // Lock refused or timed out: recorded in the report, nothing deleted.
      report = empty([
        'Another tab is saving; nothing erased.',
      ]);
    }
  }

  // A tab that booted mid-wipe recorded the first tombstone; a fresh one stops it too. The
  // wiping tab reloads next and records this id, so its fresh install is never blocked.
  writeWipeTombstone();
  return report;
}
