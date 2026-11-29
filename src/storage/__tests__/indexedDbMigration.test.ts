/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves that renaming a saved database really does move every record across,
 * keeps the old copy, and never runs twice.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * IndexedDB rename migration tests (`src/storage/__tests__/indexedDbMigration.test.ts`).
 *
 * `fake-indexeddb` supplies a real IDB implementation, so these tests exercise the actual cursor
 * copy instead of a mock: an out-of-line-key store, a `keyPath` store with an index, the
 * "canonical already exists" short circuit, an empty legacy database, and the rescue-copy guarantee
 * that the legacy database is still on disk after a successful migration.
 */

import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  INDEXED_DB_MIGRATION_LOCK_NAME,
  resetIndexedDbMigrationCacheForTests,
  resolveMigratedIndexedDbName,
} from '../indexedDbMigration';

const LEGACY_DB = 'test_rename_legacy_db';
const CANONICAL_DB = 'test_rename_canonical_db';

function openDb(name: string, version?: number): Promise<IDBDatabase> {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = version === undefined ? indexedDB.open(name) : indexedDB.open(name, version);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function deleteDb(name: string): Promise<void> {
  return new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
}

async function databaseNames(): Promise<string[]> {
  const rows = await indexedDB.databases();
  return rows.map((row) => row.name ?? '');
}

function readStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise<T[]>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(Array.isArray(req.result) ? (req.result as T[]) : []);
    req.onerror = () => reject(req.error);
  });
}

function readKeys(db: IDBDatabase, storeName: string): Promise<IDBValidKey[]> {
  return new Promise<IDBValidKey[]>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAllKeys();
    req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
    req.onerror = () => reject(req.error);
  });
}

/** Builds the legacy database with one out-of-line-key store and one keyed store with an index. */
async function seedLegacyDatabase(): Promise<void> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(LEGACY_DB, 1);
    req.onupgradeneeded = () => {
      const upgradeDb = req.result;
      upgradeDb.createObjectStore('files');
      const rows = upgradeDb.createObjectStore('rows', { keyPath: 'id' });
      rows.createIndex('by_name', 'name', { unique: false });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(['files', 'rows'], 'readwrite');
    tx.objectStore('files').put(new Uint8Array([1, 2, 3]), 'pedigree_master.sqlite');
    tx.objectStore('rows').put({ id: 'alpha', name: 'Alpha' });
    tx.objectStore('rows').put({ id: 'beta', name: 'Beta' });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });

  db.close();
}

beforeEach(async () => {
  resetIndexedDbMigrationCacheForTests();
  await deleteDb(LEGACY_DB);
  await deleteDb(CANONICAL_DB);
});

afterEach(async () => {
  resetIndexedDbMigrationCacheForTests();
  await deleteDb(LEGACY_DB);
  await deleteDb(CANONICAL_DB);
});

describe('IndexedDB rename migration', () => {
  it('copies every store, record and index into the canonical database and keeps the legacy copy', async () => {
    await seedLegacyDatabase();

    const resolved = await resolveMigratedIndexedDbName({
      legacyName: LEGACY_DB,
      canonicalName: CANONICAL_DB,
    });
    expect(resolved).toBe(CANONICAL_DB);

    const canonical = await openDb(CANONICAL_DB);
    try {
      expect(Array.from(canonical.objectStoreNames).sort()).toEqual(['files', 'rows']);

      const files = await readStore<Uint8Array>(canonical, 'files');
      expect(Array.from(files[0] ?? [])).toEqual([1, 2, 3]);
      // The out-of-line key must survive the copy, not just the value.
      expect(await readKeys(canonical, 'files')).toEqual(['pedigree_master.sqlite']);

      const rows = await readStore<{ id: string; name: string }>(canonical, 'rows');
      expect(rows.map((row) => row.id).sort()).toEqual(['alpha', 'beta']);

      const rowsStore = canonical.transaction('rows', 'readonly').objectStore('rows');
      expect(Array.from(rowsStore.indexNames)).toEqual(['by_name']);
      expect(rowsStore.keyPath).toBe('id');
    } finally {
      canonical.close();
    }

    // The legacy database is a rescue copy for one release: it must still hold the data.
    const legacy = await openDb(LEGACY_DB);
    try {
      expect((await readStore<unknown>(legacy, 'rows')).length).toBe(2);
    } finally {
      legacy.close();
    }
  });

  it('opens the canonical name without creating a legacy database when there is nothing to migrate', async () => {
    const resolved = await resolveMigratedIndexedDbName({
      legacyName: LEGACY_DB,
      canonicalName: CANONICAL_DB,
    });

    expect(resolved).toBe(CANONICAL_DB);
    expect(await databaseNames()).not.toContain(LEGACY_DB);
  });

  it('skips an empty legacy database instead of copying its empty stores', async () => {
    const legacy = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(LEGACY_DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore('files');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    legacy.close();

    const resolved = await resolveMigratedIndexedDbName({
      legacyName: LEGACY_DB,
      canonicalName: CANONICAL_DB,
    });
    expect(resolved).toBe(CANONICAL_DB);

    const canonical = await openDb(CANONICAL_DB);
    try {
      expect(Array.from(canonical.objectStoreNames)).toEqual([]);
    } finally {
      canonical.close();
    }
  });

  it('never re-copies once the canonical database exists', async () => {
    await seedLegacyDatabase();
    const options = { legacyName: LEGACY_DB, canonicalName: CANONICAL_DB };
    await resolveMigratedIndexedDbName(options);

    // Delete a record from the canonical copy, clear the cache and resolve again: a second copy
    // would bring the deleted row back, so its absence proves the migration did not re-run.
    const canonical = await openDb(CANONICAL_DB);
    await new Promise<void>((resolve, reject) => {
      const tx = canonical.transaction('rows', 'readwrite');
      tx.objectStore('rows').delete('alpha');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    canonical.close();

    resetIndexedDbMigrationCacheForTests();
    expect(await resolveMigratedIndexedDbName(options)).toBe(CANONICAL_DB);

    const reopened = await openDb(CANONICAL_DB);
    try {
      const rows = await readStore<{ id: string }>(reopened, 'rows');
      expect(rows.map((row) => row.id)).toEqual(['beta']);
    } finally {
      reopened.close();
    }
  });

  it('names its Web Lock so two tabs fail together rather than at random', () => {
    expect(INDEXED_DB_MIGRATION_LOCK_NAME).toBe('pedigree_idb_migration_v1');
  });
});
