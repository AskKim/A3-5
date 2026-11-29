/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Moves a saved database from its old name to its new one, once, without
 * losing anything, and keeps the old copy around afterwards.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One-shot IndexedDB rename migration (`src/storage/indexedDbMigration.ts`).
 *
 * The rebrand renamed the databases this app opens. Renaming a database outright looks like total
 * data loss to an existing install, so each module calls `resolveMigratedIndexedDbName` before its
 * first open and gets back the name it should actually use:
 *
 * - If the canonical database already exists, nothing happens — the migration never re-runs.
 * - Otherwise every object store is recreated on the canonical database with the same key path,
 *   `autoIncrement` flag and indexes, and every record is copied inside one `readwrite`
 *   transaction, so a copy is all-or-nothing.
 * - A failed copy deletes the half-created canonical database again and the caller keeps using the
 *   legacy name for the rest of the session, so the herd is still visible and the next boot retries.
 * - The legacy database is never deleted: it stays on disk, readable, for one release.
 * - `pedigree_idb_migration_v1` (a Web Lock) keeps two tabs from copying at the same time.
 *
 * This module deliberately takes a logger callback instead of importing `crashLogger`, which is one
 * of its callers — importing it would make the two modules a cycle.
 */

import { withCrossTabLock } from '@engine/storage/crossTabSync';
import {
  getSafeIndexedDb,
  trackActiveIdbConnection,
  trackActiveIdbTransaction,
} from './storageProbes';

/** Web Lock name shared by every database rename so two tabs cannot copy at once. */
export const INDEXED_DB_MIGRATION_LOCK_NAME = 'pedigree_idb_migration_v1';

/** Diagnostic sink supplied by the calling module. */
export type IndexedDbMigrationLog = (event: {
  level: 'info' | 'warn';
  message: string;
  error?: unknown;
}) => void;

const OPEN_TIMEOUT_MS = 8000;
const MIGRATION_LOCK_TIMEOUT_MS = 15_000;

interface OpenOutcome {
  db: IDBDatabase;
  /** True when the database did not exist and this open created it. */
  createdNow: boolean;
}

interface CopiedIndexSchema {
  name: string;
  keyPath: string | string[];
  unique: boolean;
  multiEntry: boolean;
}

interface CopiedStoreSchema {
  name: string;
  keyPath: string | string[] | null;
  autoIncrement: boolean;
  indexes: CopiedIndexSchema[];
}

interface CopiedRow {
  key: IDBValidKey;
  value: unknown;
}

interface DatabaseContents {
  stores: CopiedStoreSchema[];
  rows: Map<string, CopiedRow[]>;
  totalRows: number;
}

const resolvedNames = new Map<string, Promise<string>>();

function closeQuietly(db: IDBDatabase | null): void {
  if (!db) return;
  try {
    db.close();
  } catch {
    // Ignore close error
  }
}

function openWithTimeout(
  idb: IDBFactory,
  name: string,
  version?: number,
  onUpgrade?: (db: IDBDatabase) => void
): Promise<OpenOutcome> {
  return new Promise<OpenOutcome>((resolve, reject) => {
    let settled = false;
    let createdNow = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error(`Timed out opening IndexedDB "${name}".`));
    }, OPEN_TIMEOUT_MS);

    const finishResolve = (db: IDBDatabase) => {
      if (settled) {
        closeQuietly(db);
        return;
      }
      settled = true;
      clearTimeout(timer);
      resolve({ db, createdNow });
    };
    const finishReject = (err: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err instanceof Error ? err : new Error(String(err ?? 'IndexedDB open failed.')));
    };

    try {
      const req = version === undefined ? idb.open(name) : idb.open(name, version);
      req.onupgradeneeded = () => {
        createdNow = true;
        if (!onUpgrade) return;
        try {
          onUpgrade(req.result);
        } catch (upgradeErr) {
          try {
            req.transaction?.abort();
          } catch {
            // Ignore abort error
          }
          finishReject(upgradeErr);
        }
      };
      req.onsuccess = () => finishResolve(req.result);
      req.onerror = () => finishReject(req.error);
    } catch (err) {
      finishReject(err);
    }
  });
}

function deleteDatabaseQuietly(idb: IDBFactory, name: string): Promise<void> {
  return new Promise<void>((resolve) => {
    try {
      const req = idb.deleteDatabase(name);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
      req.onblocked = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Reads every store schema and record in one `readonly` transaction.
 * Cursors are used so out-of-line keys (stores without a `keyPath`) survive the copy.
 */
function readDatabaseContents(db: IDBDatabase): Promise<DatabaseContents> {
  const storeNames = Array.from(db.objectStoreNames) as string[];
  const empty: DatabaseContents = { stores: [], rows: new Map(), totalRows: 0 };
  if (storeNames.length === 0) return Promise.resolve(empty);

  return new Promise<DatabaseContents>((resolve, reject) => {
    const tx = db.transaction(storeNames, 'readonly');
    const untrackTx = trackActiveIdbTransaction(tx);
    const stores: CopiedStoreSchema[] = [];
    const rows = new Map<string, CopiedRow[]>();
    let totalRows = 0;

    for (const storeName of storeNames) {
      const store = tx.objectStore(storeName);
      const indexNames = Array.from(store.indexNames) as string[];
      stores.push({
        name: storeName,
        keyPath: store.keyPath as string | string[] | null,
        autoIncrement: store.autoIncrement,
        indexes: indexNames.map((indexName) => {
          const index = store.index(indexName);
          return {
            name: index.name,
            keyPath: index.keyPath as string | string[],
            unique: index.unique,
            multiEntry: index.multiEntry,
          };
        }),
      });
      const storeRows: CopiedRow[] = [];
      rows.set(storeName, storeRows);
      const req = store.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) return;
        storeRows.push({ key: cursor.primaryKey, value: cursor.value });
        totalRows += 1;
        cursor.continue();
      };
    }

    tx.oncomplete = () => {
      untrackTx();
      resolve({ stores, rows, totalRows });
    };
    tx.onerror = () => {
      untrackTx();
      reject(tx.error || new Error('IndexedDB migration read failed.'));
    };
    tx.onabort = () => {
      untrackTx();
      reject(tx.error || new Error('IndexedDB migration read aborted.'));
    };
  });
}

/**
 * Recreates `contents` on `targetName` at version 1. Every record is written in one `readwrite`
 * transaction covering every store, so the copy either fully lands or leaves nothing behind.
 */
async function writeDatabaseContents(
  idb: IDBFactory,
  targetName: string,
  contents: DatabaseContents
): Promise<void> {
  const { db } = await openWithTimeout(idb, targetName, 1, (upgradeDb) => {
    for (const schema of contents.stores) {
      const store = upgradeDb.createObjectStore(
        schema.name,
        schema.keyPath === null
          ? { autoIncrement: schema.autoIncrement }
          : { keyPath: schema.keyPath, autoIncrement: schema.autoIncrement }
      );
      for (const index of schema.indexes) {
        store.createIndex(index.name, index.keyPath, {
          unique: index.unique,
          multiEntry: index.multiEntry,
        });
      }
    }
  });

  const untrackDb = trackActiveIdbConnection(db);
  try {
    const storeNames = contents.stores.map((store) => store.name);
    if (storeNames.length === 0) return;
    const schemaByName = new Map(contents.stores.map((store) => [store.name, store]));
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeNames, 'readwrite');
      const untrackTx = trackActiveIdbTransaction(tx);
      for (const storeName of storeNames) {
        const store = tx.objectStore(storeName);
        const schema = schemaByName.get(storeName);
        const rows = contents.rows.get(storeName) ?? [];
        for (const row of rows) {
          if (schema && schema.keyPath === null) {
            store.put(row.value, row.key);
          } else {
            store.put(row.value);
          }
        }
      }
      tx.oncomplete = () => {
        untrackTx();
        resolve();
      };
      tx.onerror = () => {
        untrackTx();
        reject(tx.error || new Error('IndexedDB migration copy failed.'));
      };
      tx.onabort = () => {
        untrackTx();
        reject(tx.error || new Error('IndexedDB migration copy aborted.'));
      };
    });
  } finally {
    untrackDb();
    closeQuietly(db);
  }
}

async function migrateOnce(
  legacyName: string,
  canonicalName: string,
  onLog?: IndexedDbMigrationLog
): Promise<string> {
  const idb = getSafeIndexedDb();
  if (!idb || legacyName === canonicalName) return canonicalName;

  return withCrossTabLock(
    INDEXED_DB_MIGRATION_LOCK_NAME,
    async () => {
      const canonical = await openWithTimeout(idb, canonicalName);
      const canonicalExisted = !canonical.createdNow;
      closeQuietly(canonical.db);
      if (canonical.createdNow) {
        await deleteDatabaseQuietly(idb, canonicalName);
      }
      if (canonicalExisted) return canonicalName;

      const legacy = await openWithTimeout(idb, legacyName);
      const legacyExisted = !legacy.createdNow;
      if (legacy.createdNow) {
        // Close before deleting: an open connection keeps the just-created database alive.
        closeQuietly(legacy.db);
        await deleteDatabaseQuietly(idb, legacyName);
      }
      if (!legacyExisted) return canonicalName;

      const untrackDb = trackActiveIdbConnection(legacy.db);
      let contents: DatabaseContents;
      try {
        contents = await readDatabaseContents(legacy.db);
      } finally {
        untrackDb();
        closeQuietly(legacy.db);
      }
      if (contents.totalRows === 0) return canonicalName;

      try {
        await writeDatabaseContents(idb, canonicalName, contents);
      } catch (err) {
        await deleteDatabaseQuietly(idb, canonicalName);
        onLog?.({
          level: 'warn',
          message: `Corrective action: Copying IndexedDB "${legacyName}" into "${canonicalName}" failed — reading the legacy database for this session and retrying on the next launch.`,
          error: err,
        });
        // The legacy database definitely holds records here, so keep using it rather than
        // showing an empty herd.
        return legacyName;
      }

      onLog?.({
        level: 'info',
        message: `Migrated IndexedDB "${legacyName}" to "${canonicalName}" (${contents.totalRows} records); the legacy database is kept as a rescue copy.`,
      });
      return canonicalName;
    },
    { timeoutMs: MIGRATION_LOCK_TIMEOUT_MS }
  );
}

/**
 * Returns the database name a module should open.
 *
 * The canonical name is returned when there is nothing to migrate, when the migration succeeded, or
 * when IndexedDB is unavailable. The legacy name is returned only when a copy was needed and failed,
 * so the current session still reads the real data instead of an empty database.
 */
export function resolveMigratedIndexedDbName(options: {
  legacyName: string;
  canonicalName: string;
  onLog?: IndexedDbMigrationLog;
}): Promise<string> {
  const cached = resolvedNames.get(options.canonicalName);
  if (cached) return cached;

  const run = migrateOnce(options.legacyName, options.canonicalName, options.onLog).catch(
    (err: unknown) => {
      options.onLog?.({
        level: 'warn',
        message: `Corrective action: Could not inspect IndexedDB "${options.canonicalName}" for migration — opening it directly.`,
        error: err,
      });
      // Nothing is known to be at risk yet (no copy was attempted), so open the canonical name.
      return options.canonicalName;
    }
  );

  resolvedNames.set(options.canonicalName, run);
  return run;
}

/** Test-only reset of the per-session name cache. */
export function resetIndexedDbMigrationCacheForTests(): void {
  resolvedNames.clear();
}
