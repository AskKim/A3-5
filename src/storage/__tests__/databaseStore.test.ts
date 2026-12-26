/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The database has one owner. These tests prove the four promises that owner
 * makes: one save is seen by every reader with no reload, a save that fails keeps the old rows and
 * says so, the move to `/db` happens once and gives the same rows when it runs again, and a reset
 * clears `/db` only. One more test covers an old browser, which uses IndexedDB through the same
 * door.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/storage/databaseStore.ts` under test, with its three edges faked and nothing mocked inside:
 * `../opfsTempStream` (a Map standing in for `/db` and its siblings), `../sqliteIdbPersistence`
 * (a Map standing in for the IndexedDB key) and `../crashLogger` (a no-op report).
 *
 * Deterministic: no timers, no clock assertions, no ordering between tests. Every test starts from
 * `resetDatabaseStoreForTests()` and empty Maps, so the lane, the epoch and the listeners cannot
 * leak from one case to the next.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DatabaseChangeEvent } from '../databaseStore';

/** The fake directory handle: the store only passes it back to the faked OPFS helpers. */
interface FakeDir {
  readonly __namespace: string;
}

/**
 * The one shared world the edge fakes read. `opfsFiles` is keyed `<namespace>/<file>`, so a test can
 * see `/db` beside `backups` and `cold` and prove the reset never reaches them.
 */
const world = vi.hoisted(() => ({
  opfsSupported: true,
  opfsFiles: new Map<string, Uint8Array>(),
  idbFiles: new Map<string, unknown>(),
  /** When true, the next read of the database file comes back with one byte changed. */
  corruptNextReadBack: false,
  /**
   * When true, the next write of the database file arms `corruptNextReadBack` for the read that
   * follows it. That read is the save's own check, and no earlier read eats the corruption.
   */
  corruptNextWriteVerify: false,
  failNextIdbPrimaryGet: false,
  corruptNextIdbPrimaryGet: false,
}));

vi.mock('../crashLogger', () => ({
  logDiagnosticEvent: () => undefined,
}));

vi.mock('../opfsTempStream', () => {
  const keyOf = (dir: FakeDir, name: string): string => `${dir.__namespace}/${name}`;
  return {
    isOpfsSupported: () => world.opfsSupported,
    getOpfsSubdir: async (namespace: string): Promise<FakeDir | null> =>
      world.opfsSupported ? { __namespace: namespace } : null,
    readOpfsFileBytes: async (dir: FakeDir, name: string): Promise<Uint8Array | null> => {
      const stored = world.opfsFiles.get(keyOf(dir, name));
      if (!stored) return null;
      const copy = new Uint8Array(stored);
      if (world.corruptNextReadBack && name === 'pedigree_master.sqlite') {
        world.corruptNextReadBack = false;
        copy[0] = (copy[0] + 1) % 256;
      }
      return copy;
    },
    readOpfsFileText: async (dir: FakeDir, name: string): Promise<string | null> => {
      const stored = world.opfsFiles.get(keyOf(dir, name));
      return stored ? new TextDecoder().decode(stored) : null;
    },
    removeOpfsEntrySafe: async (dir: FakeDir, name: string): Promise<boolean> =>
      world.opfsFiles.delete(keyOf(dir, name)),
    writeFileToOpfsDir: async (
      dir: FakeDir,
      name: string,
      data: string | Uint8Array | Blob
    ): Promise<void> => {
      if (world.corruptNextWriteVerify && name === 'pedigree_master.sqlite') {
        world.corruptNextWriteVerify = false;
        world.corruptNextReadBack = true;
      }
      const bytes =
        data instanceof Uint8Array
          ? new Uint8Array(data)
          : new TextEncoder().encode(String(data));
      world.opfsFiles.set(keyOf(dir, name), bytes);
    },
  };
});

vi.mock('../sqliteIdbPersistence', () => ({
  IDB_PRIMARY_KEY: 'pedigree_master.sqlite',
  IDB_WRITE_EPOCH_KEY: 'pedigree_write_epoch',
  idbGet: async (key: string): Promise<unknown> => {
    if (key === 'pedigree_master.sqlite' && world.failNextIdbPrimaryGet) {
      world.failNextIdbPrimaryGet = false;
      throw new Error('transient IndexedDB read failure');
    }
    const stored = world.idbFiles.get(key);
    if (key === 'pedigree_master.sqlite' && world.corruptNextIdbPrimaryGet && stored instanceof Uint8Array) {
      world.corruptNextIdbPrimaryGet = false;
      const copy = new Uint8Array(stored); copy[0] = (copy[0] + 1) % 256; return copy;
    }
    return stored;
  },
  idbSet: async (key: string, value: unknown): Promise<void> => {
    if (key === 'pedigree_master.sqlite' && world.corruptNextWriteVerify) {
      world.corruptNextWriteVerify = false; world.corruptNextIdbPrimaryGet = true;
    }
    // A stored copy is copied on the way in, as a real store cannot be mutated by its writer.
    world.idbFiles.set(key, value instanceof Uint8Array ? new Uint8Array(value) : value);
  },
  idbDelete: async (key: string): Promise<void> => {
    world.idbFiles.delete(key);
  },
}));

import {
  DATABASE_FILE_NAME,
  DATABASE_MIGRATION_MARKER,
  DatabaseSaveError,
  areDatabaseBytesEqual,
  clearDatabaseBytes,
  describeDatabaseLane,
  openDatabaseStore,
  readDatabaseBytes,
  resetDatabaseStoreForTests,
  subscribeDatabaseChange,
  writeDatabaseBytes,
} from '../databaseStore';

const IDB_PRIMARY_KEY = 'pedigree_master.sqlite';
const dbKey = (name: string = DATABASE_FILE_NAME): string => `db/${name}`;

function bytes(...values: number[]): Uint8Array {
  return new Uint8Array(values);
}

/** Records every change event a reader receives, so a test can count them exactly. */
function recordEvents(): { events: DatabaseChangeEvent[]; stop: () => void } {
  const events: DatabaseChangeEvent[] = [];
  const stop = subscribeDatabaseChange((event) => {
    events.push(event);
  });
  return { events, stop };
}

beforeEach(() => {
  resetDatabaseStoreForTests();
  world.opfsSupported = true;
  world.opfsFiles.clear();
  world.idbFiles.clear();
  world.corruptNextReadBack = false;
  world.corruptNextWriteVerify = false;
  world.failNextIdbPrimaryGet = false;
  world.corruptNextIdbPrimaryGet = false;
});

describe('databaseStore — one owner, one save path', () => {
  it('shows one write to every reader with no reload, and sends one event to each', async () => {
    await openDatabaseStore();
    const readerOne = recordEvents();
    const readerTwo = recordEvents();
    const saved = bytes(1, 2, 3, 4, 5);

    const receipt = await writeDatabaseBytes(saved, 'test-write');

    expect(readerOne.events).toHaveLength(1);
    expect(readerTwo.events).toHaveLength(1);
    expect(readerOne.events[0].kind).toBe('write');
    expect(readerOne.events[0].reason).toBe('test-write');
    expect(readerOne.events[0].epoch).toBe(readerTwo.events[0].epoch);
    expect(readerOne.events[0].epoch).toBe(receipt.epoch);

    const firstRead = await readDatabaseBytes();
    const secondRead = await readDatabaseBytes();
    expect(areDatabaseBytesEqual(firstRead, saved)).toBe(true);
    expect(areDatabaseBytesEqual(secondRead, saved)).toBe(true);

    readerOne.stop();
    readerTwo.stop();
  });

  it('keeps the old rows and reports the failure when a save does not hold', async () => {
    await openDatabaseStore();
    const oldImage = bytes(10, 20, 30, 40);
    await writeDatabaseBytes(oldImage, 'seed');
    const reader = recordEvents();

    world.corruptNextWriteVerify = true;
    await expect(writeDatabaseBytes(bytes(90, 80, 70), 'failing-save')).rejects.toBeInstanceOf(
      DatabaseSaveError
    );

    const afterFailure = await readDatabaseBytes();
    expect(areDatabaseBytesEqual(afterFailure, oldImage)).toBe(true);
    expect(reader.events).toHaveLength(0);
    reader.stop();
  });

  it('never deletes the IndexedDB primary when the pre-write read failed and verify fails', async () => {
    world.opfsSupported = false;
    const oldImage = bytes(10, 20, 30, 40);
    world.idbFiles.set(IDB_PRIMARY_KEY, oldImage);
    await openDatabaseStore();
    world.failNextIdbPrimaryGet = true;
    world.corruptNextWriteVerify = true;
    await expect(writeDatabaseBytes(bytes(90, 80, 70), 'failing-save')).rejects.toBeInstanceOf(DatabaseSaveError);
    // Unreadable is not absent: the primary must still exist (the new image), never deleted.
    expect(world.idbFiles.has(IDB_PRIMARY_KEY)).toBe(true);
    expect(areDatabaseBytesEqual(world.idbFiles.get(IDB_PRIMARY_KEY) as Uint8Array, bytes(90, 80, 70))).toBe(true);
  });

  it('migrates once, verified, and gives the same rows on a second run', async () => {
    const oldImage = bytes(7, 7, 7, 7, 7, 7);
    world.idbFiles.set(IDB_PRIMARY_KEY, oldImage);

    const first = await openDatabaseStore();
    expect(first.migration).toBe('copied');
    expect(areDatabaseBytesEqual(world.opfsFiles.get(dbKey()), oldImage)).toBe(true);

    resetDatabaseStoreForTests();
    const second = await openDatabaseStore();
    expect(second.lane).toBe('opfs');
    expect(second.migration).toBe('already-migrated');
    expect(areDatabaseBytesEqual(world.opfsFiles.get(dbKey()), oldImage)).toBe(true);
    expect(world.idbFiles.has(IDB_PRIMARY_KEY)).toBe(true);

    const rows = await readDatabaseBytes();
    expect(areDatabaseBytesEqual(rows, oldImage)).toBe(true);
  });

  it('clears /db only, and tells every reader once', async () => {
    await openDatabaseStore();
    await writeDatabaseBytes(bytes(1, 1, 1), 'seed');
    world.opfsFiles.set(dbKey(DATABASE_MIGRATION_MARKER), new TextEncoder().encode('{}'));
    world.opfsFiles.set('backups/backup-1.json', new TextEncoder().encode('keep me'));
    world.opfsFiles.set('cold/bundle-1.zip', new TextEncoder().encode('keep me too'));
    const reader = recordEvents();

    await clearDatabaseBytes('reset');

    expect(world.opfsFiles.has(dbKey())).toBe(false);
    expect(world.opfsFiles.has(dbKey(DATABASE_MIGRATION_MARKER))).toBe(false);
    expect(world.opfsFiles.has('backups/backup-1.json')).toBe(true);
    expect(world.opfsFiles.has('cold/bundle-1.zip')).toBe(true);
    expect(reader.events).toHaveLength(1);
    expect(reader.events[0].kind).toBe('clear');
    expect(await readDatabaseBytes()).toBeNull();
    reader.stop();
  });

  it('uses the IndexedDB lane behind the same interface when OPFS is missing', async () => {
    world.opfsSupported = false;
    const opened = await openDatabaseStore();
    expect(opened.lane).toBe('indexeddb');
    expect(describeDatabaseLane()).toContain('IndexedDB');

    const saved = bytes(4, 5, 6);
    await writeDatabaseBytes(saved, 'old-device-write');

    expect(areDatabaseBytesEqual(world.idbFiles.get(IDB_PRIMARY_KEY) as Uint8Array, saved)).toBe(
      true
    );
    expect(areDatabaseBytesEqual(await readDatabaseBytes(), saved)).toBe(true);
  });
});

describe('databaseStore — lane freshness (audit #1 finding #2)', () => {
  it('does not roll back to the stale OPFS copy after a session wrote to IndexedDB', async () => {
    const oldImage = bytes(1, 1, 1, 1);
    const newImage = bytes(2, 2, 2, 2, 2);
    await openDatabaseStore();
    await writeDatabaseBytes(oldImage, 'opfs-session');

    // OPFS unavailable for one session: the newer herd lands in IndexedDB.
    resetDatabaseStoreForTests();
    world.opfsSupported = false;
    const idbSession = await openDatabaseStore();
    expect(idbSession.lane).toBe('indexeddb');
    await writeDatabaseBytes(newImage, 'indexeddb-session');

    // OPFS returns: the newer IndexedDB image wins and heals the OPFS copy.
    resetDatabaseStoreForTests();
    world.opfsSupported = true;
    await openDatabaseStore();
    expect(areDatabaseBytesEqual(await readDatabaseBytes(), newImage)).toBe(true);
    expect(areDatabaseBytesEqual(world.opfsFiles.get(dbKey()), newImage)).toBe(true);
  });

  it('keeps the newer OPFS copy when IndexedDB still holds an older one', async () => {
    const oldImage = bytes(3, 3, 3);
    const newImage = bytes(4, 4, 4, 4);
    world.opfsSupported = false;
    await openDatabaseStore();
    await writeDatabaseBytes(oldImage, 'indexeddb-session');

    resetDatabaseStoreForTests();
    world.opfsSupported = true;
    await openDatabaseStore();
    await writeDatabaseBytes(newImage, 'opfs-session');

    resetDatabaseStoreForTests();
    await openDatabaseStore();
    expect(areDatabaseBytesEqual(await readDatabaseBytes(), newImage)).toBe(true);
  });

  it('reset clears both lanes, so neither copy resurrects', async () => {
    world.opfsSupported = false;
    await openDatabaseStore();
    await writeDatabaseBytes(bytes(5, 5, 5), 'indexeddb-session');

    resetDatabaseStoreForTests();
    world.opfsSupported = true;
    await openDatabaseStore();
    await writeDatabaseBytes(bytes(6, 6, 6, 6), 'opfs-session');
    expect(world.idbFiles.has(IDB_PRIMARY_KEY)).toBe(true);

    await clearDatabaseBytes('reset');
    expect(world.opfsFiles.has(dbKey())).toBe(false);
    expect(world.idbFiles.has(IDB_PRIMARY_KEY)).toBe(false);
    expect(await readDatabaseBytes()).toBeNull();

    resetDatabaseStoreForTests();
    world.opfsSupported = false;
    await openDatabaseStore();
    expect(await readDatabaseBytes()).toBeNull();
  });

  it('a reset made while OPFS is unavailable still wins when OPFS returns', async () => {
    await openDatabaseStore();
    await writeDatabaseBytes(bytes(7, 7, 7), 'opfs-session');

    resetDatabaseStoreForTests();
    world.opfsSupported = false;
    await openDatabaseStore();
    await writeDatabaseBytes(bytes(8, 8, 8, 8), 'indexeddb-session');
    await clearDatabaseBytes('reset');
    // The stale OPFS copy could not be reached during the reset.
    expect(world.opfsFiles.has(dbKey())).toBe(true);

    resetDatabaseStoreForTests();
    world.opfsSupported = true;
    await openDatabaseStore();
    expect(await readDatabaseBytes()).toBeNull();
    expect(world.opfsFiles.has(dbKey())).toBe(false);
  });
});
