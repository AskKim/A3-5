/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: An old database should get one pre-upgrade backup, not a new copy on every
 * page load. A leftover swap file from an interrupted save should be cleared when the saved
 * database opens fine, but kept when the database is missing or cannot be read.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Focused checks for `MIGRATION-PREUPGRADE-ONCE-1`. The real `WebSqliteAdapter`, real
 * `databaseStore.ts`, real `opfsStream.ts` and real backup code run against an in-memory OPFS tree
 * and `fake-indexeddb`. The old database is a real current-build SQLite image with
 * `animals.deleted_at_iso` dropped and `PRAGMA user_version = 18`, so the real migration runs on
 * each boot while the disk image stays v18 until a save.
 */

import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import type { Database } from 'sql.js';
import { makeAnimal } from '../../domain/__tests__/testFixtures';
import { resetDatabaseChangeForTests } from '../databaseChange';
import { resetDatabaseStoreForTests } from '../databaseStore';
import {
  resetPedigreeOpfsProbesForTests,
  setOpfsRootResolverForTest,
} from '../opfsTempStream';
import { createSqlJsStatic } from '../webSqliteRuntime';
import { WebSqliteAdapter } from '../webSqliteAdapter';
import { createInMemoryOpfsMock } from './support/inMemoryOpfs';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

type OpfsMock = ReturnType<typeof createInMemoryOpfsMock>;

const NOTE_V18_TO_V19 = 'Automatic pre-upgrade snapshot (SQLite schema v18 → v19)';
const DB_FILE = 'pedigree_master.sqlite';
const SWAP_FILE = 'pedigree_master.sqlite.crswap';

function installLocalStorageShim(): void {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
  });
  vi.stubGlobal('window', {
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
}

function installFreshIndexedDb(): void {
  vi.stubGlobal('indexedDB', new IDBFactory());
}

async function putOpfsFile(
  root: OpfsMock,
  dirName: string,
  fileName: string,
  bytes: Uint8Array
): Promise<void> {
  const dir = await root.rootHandle.getDirectoryHandle(dirName, { create: true });
  const handle = await dir.getFileHandle(fileName, { create: true });
  if (!handle.createWritable) throw new Error('Mock file handle cannot create a writable');
  const writable = await handle.createWritable();
  await writable.write(bytes);
  await writable.close();
}

function hasOpfsFile(root: OpfsMock, dirName: string, fileName: string): boolean {
  return root.rootNode.dirs.get(dirName)?.files.has(fileName) ?? false;
}

function preUpgradeBackupNames(root: OpfsMock): string[] {
  const files = root.rootNode.dirs.get('backups')?.files ?? new Map();
  return Array.from(files.keys()).filter(
    (name) =>
      name.startsWith('pre-upgrade-') && (name.endsWith('.json') || name.endsWith('.vault.zip'))
  );
}

function preUpgradeBackupNotes(root: OpfsMock): Array<string | undefined> {
  const indexFile = root.rootNode.dirs.get('backups')?.files.get('vault-index.json');
  if (!indexFile) return [];
  const parsed = JSON.parse(new TextDecoder().decode(indexFile.bytes)) as Array<{
    kind?: string;
    note?: string;
  }>;
  return parsed.filter((item) => item.kind === 'pre_upgrade').map((item) => item.note);
}

/**
 * Makes a real current-build database with one animal, then either returns it as v19 or
 * down-stamps it to the same v18 shape the shape 38 walk used.
 */
async function makeDatabaseImage(
  animalName: string,
  version: 18 | 19 = 18
): Promise<Uint8Array> {
  const seedRoot = createInMemoryOpfsMock();
  resetPedigreeOpfsProbesForTests();
  setOpfsRootResolverForTest(async () => seedRoot.rootHandle);
  resetDatabaseStoreForTests();
  resetDatabaseChangeForTests();
  installFreshIndexedDb();
  installLocalStorageShim();

  const seed = new WebSqliteAdapter(`migration-once-seed-${animalName}`);
  await seed.initialize({ initialSeed: 'empty' });
  await seed.saveAnimal(makeAnimal(`old-${animalName.toLowerCase()}`, { name: animalName }));
  const v19 = await seed.exportRawSqliteBytes();
  expect(v19).not.toBeNull();
  if (version === 19) return new Uint8Array(v19!);

  const SQL = await createSqlJsStatic();
  const db: Database = new SQL.Database(v19!);
  db.run('ALTER TABLE animals DROP COLUMN deleted_at_iso;');
  db.run('PRAGMA user_version = 18;');
  const v18 = db.export();
  db.close();
  return v18;
}

/** A boot of the real adapter over the given OPFS root. */
async function boot(root: OpfsMock, label: string): Promise<WebSqliteAdapter> {
  resetDatabaseStoreForTests();
  resetDatabaseChangeForTests();
  setOpfsRootResolverForTest(async () => root.rootHandle);
  installFreshIndexedDb();
  installLocalStorageShim();
  const adapter = new WebSqliteAdapter(`migration-once-boot-${label}`);
  await adapter.initialize({ initialSeed: 'empty' });
  return adapter;
}

beforeEach(() => {
  resetPedigreeOpfsProbesForTests();
  resetDatabaseStoreForTests();
  resetDatabaseChangeForTests();
  installFreshIndexedDb();
  installLocalStorageShim();
});

afterEach(() => {
  setOpfsRootResolverForTest(null);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('MIGRATION-PREUPGRADE-ONCE-1', () => {
  it('writes one pre-upgrade backup across two boots of the same old database', async () => {
    const root = createInMemoryOpfsMock();
    const oldImage = await makeDatabaseImage('Amber', 18);
    await putOpfsFile(root, 'db', DB_FILE, oldImage);

    await boot(root, 'same-old-image-first');
    expect(preUpgradeBackupNames(root)).toHaveLength(1);

    // No save: the disk primary is still the same v18 image, exactly as after a page reload.
    await boot(root, 'same-old-image-second');
    expect(preUpgradeBackupNames(root)).toHaveLength(1);
    expect(preUpgradeBackupNotes(root)).toEqual([NOTE_V18_TO_V19]);
  });

  it('writes another pre-upgrade backup when the old database image changes, with the same note', async () => {
    const root = createInMemoryOpfsMock();
    const firstOldImage = await makeDatabaseImage('Amber', 18);
    await putOpfsFile(root, 'db', DB_FILE, firstOldImage);
    await boot(root, 'different-old-image-first');
    expect(preUpgradeBackupNames(root)).toHaveLength(1);

    const secondOldImage = await makeDatabaseImage('Bramble', 18);
    expect(Buffer.from(secondOldImage).equals(Buffer.from(firstOldImage))).toBe(false);
    await putOpfsFile(root, 'db', DB_FILE, secondOldImage);

    await boot(root, 'different-old-image-second');
    expect(preUpgradeBackupNames(root)).toHaveLength(2);
    expect(preUpgradeBackupNotes(root)).toEqual([NOTE_V18_TO_V19, NOTE_V18_TO_V19]);
  });

  it('removes a leftover swap file on a readable boot', async () => {
    const root = createInMemoryOpfsMock();
    await putOpfsFile(root, 'db', DB_FILE, await makeDatabaseImage('Amber', 19));
    await putOpfsFile(root, 'db', SWAP_FILE, new Uint8Array([1, 2, 3, 4]));

    const adapter = await boot(root, 'readable-primary');
    expect(hasOpfsFile(root, 'db', DB_FILE)).toBe(true);
    expect(hasOpfsFile(root, 'db', SWAP_FILE)).toBe(false);
    expect((await adapter.loadSnapshot()).animals.map((animal) => animal.name)).toEqual(['Amber']);
  });

  it('leaves the swap file when the primary database is missing', async () => {
    const root = createInMemoryOpfsMock();
    await putOpfsFile(root, 'db', SWAP_FILE, new Uint8Array([1, 2, 3, 4]));

    await boot(root, 'missing-primary');
    expect(hasOpfsFile(root, 'db', SWAP_FILE)).toBe(true);
  });

  it('leaves the swap file when the primary database is unreadable', async () => {
    const root = createInMemoryOpfsMock();
    await putOpfsFile(root, 'db', DB_FILE, new TextEncoder().encode('not a sqlite database'));
    await putOpfsFile(root, 'db', SWAP_FILE, new Uint8Array([1, 2, 3, 4]));

    await boot(root, 'unreadable-primary');
    expect(hasOpfsFile(root, 'db', SWAP_FILE)).toBe(true);
  });
});
