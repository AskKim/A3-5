/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Kill points. This suite writes a small herd, kills the writer at a chosen
 * moment in a save, an import and a backup export, reopens the app, and asks what is there. Every
 * answer must be the complete state before the write or the complete state after it — never a mix,
 * never a short collection, never a record with half its fields. Two cheap extras ride along: a
 * button pressed twice and a backup file with one byte missing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Durability harness for the three kill points, defects DUR-1 and DUR-4 to DUR-6 and the
 * truncated-backup case.
 *
 * The IndexedDB lane is real: `fake-indexeddb` (already a dev dependency) backs the real
 * `WebSqliteAdapter` and the real `src/storage/databaseStore.ts`. A kill before commit is modelled
 * by making the one primary-image `put` throw, which leaves the transaction with no request and
 * therefore nothing stored; the app's own error path runs. A kill after commit is a normal save with
 * no injection. Reopen means a new adapter over the same store — the same code a reload runs.
 *
 * The OPFS lane has no filesystem in Node, so the database store's own edge is faked at the handle
 * level (`setOpfsRootResolverForTest`), with a file handle that offers only `createSyncAccessHandle`.
 * That is the lane a browser without `createWritable` gets, and its write truncates the target in
 * place. Anything else in that test is the real store: the real write, the real read-back, the real
 * previous-image fallback. The save's bytes are a header-valid one-page image; only that lane is
 * exercised here, because the kill there is a file-level fact, not a row-level one.
 */

import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import type { BindParams, Database } from 'sql.js';
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import type { WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal } from '../../domain/__tests__/testFixtures';
import { resetDatabaseChangeForTests } from '../databaseChange';
import {
  areDatabaseBytesEqual,
  clearDatabaseBytes,
  DatabaseSaveError,
  openDatabaseStore,
  readDatabaseBytes,
  resetDatabaseStoreForTests,
  writeDatabaseBytes,
} from '../databaseStore';
import { IDB_PRIMARY_KEY } from '../sqliteIdbPersistence';
import { setOpfsRootResolverForTest } from '@engine/storage/index';
import { WebSqliteAdapter } from '../webSqliteAdapter';
import { createSqlJsStatic } from '../webSqliteRuntime';

/** The three animals the first workspace holds, and the edit the kill interrupts. */
const LOCAL_ROWS = [
  makeAnimal('local-1', { name: 'Clover', notes: 'first local row' }),
  makeAnimal('local-2', { name: 'Birch', notes: 'second local row' }),
  makeAnimal('local-3', { name: 'Hazel', notes: 'third local row' }),
];

let adapterSequence = 0;

/** Rows by id with the fields a round trip must keep, in a stable order. */
function rows(snapshot: WorkspaceSnapshot) {
  return snapshot.animals
    .map((animal) => ({
      id: animal.id,
      name: animal.name,
      tattoo: animal.tattoo,
      notes: animal.notes,
    }))
    .sort((left, right) => left.id.localeCompare(right.id));
}

/** A reload: a new adapter over the same store, with the store's module state forgotten. */
async function reopen(): Promise<{ adapter: WebSqliteAdapter; snapshot: WorkspaceSnapshot }> {
  resetDatabaseStoreForTests();
  resetDatabaseChangeForTests();
  adapterSequence += 1;
  const adapter = new WebSqliteAdapter(`durability-reopen-${adapterSequence}`);
  const snapshot = await adapter.initialize({ initialSeed: 'empty' });
  return { adapter, snapshot };
}

/** Makes the next primary-image write fail before it commits. Returns the disarm. */
function killNextPrimaryWrite(): () => void {
  const prototype = IDBObjectStore.prototype;
  const original = prototype.put;
  prototype.put = function (this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
    if (key === IDB_PRIMARY_KEY && value instanceof Uint8Array) {
      prototype.put = original;
      throw new Error('durability harness: writer killed before commit');
    }
    return original.call(this, value, key);
  };
  return () => {
    prototype.put = original;
  };
}

/**
 * Makes every primary-image write fail with the browser's own full-disk error. A real full disk does
 * not heal between attempts: the storage engine's own quota recovery purges caches and retries once,
 * and that retry fails too, which is the case this models. The store's own error path runs and the
 * store keeps the image it already held.
 */
function fillDiskUntilDisarmed(): () => void {
  const prototype = IDBObjectStore.prototype;
  const original = prototype.put;
  prototype.put = function (this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
    if (key === IDB_PRIMARY_KEY && value instanceof Uint8Array) {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    }
    return original.call(this, value, key);
  };
  return () => {
    prototype.put = original;
  };
}

/**
 * Makes the import's own snapshot read throw. The seam is the herd statement, which only
 * `readSnapshotFromDatabase` prepares, so the kill lands on the read whichever side of the write it
 * runs on. Returns the disarm.
 */
async function killNextSnapshotRead(): Promise<() => void> {
  const SQL = await createSqlJsStatic();
  const prototype = SQL.Database.prototype;
  const original = prototype.prepare;
  prototype.prepare = function (this: Database, sql: string, params?: BindParams) {
    if (sql.includes('FROM animals ORDER BY name ASC')) {
      prototype.prepare = original;
      throw new Error('durability harness: snapshot read killed');
    }
    return original.call(this, sql, params);
  };
  return () => {
    prototype.prepare = original;
  };
}

beforeEach(() => {
  resetDatabaseStoreForTests();
  resetDatabaseChangeForTests();
  vi.stubGlobal('indexedDB', new IDBFactory());
  vi.stubGlobal('localStorage', {
    getItem: () => null,
    setItem: () => undefined,
    removeItem: () => undefined,
    clear: () => undefined,
  });
  vi.stubGlobal('window', {
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
});

afterEach(() => {
  setOpfsRootResolverForTest(null);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('kill point 1 — a normal save (an animal edit)', () => {
  it('shows the complete old herd when killed before commit, and the complete new herd after one', async () => {
    const first = new WebSqliteAdapter('durability-save-1');
    await first.initialize({ initialSeed: 'empty' });
    await first.saveAnimalsBatch(LOCAL_ROWS);
    const oldRows = rows(await first.loadSnapshot());

    const disarm = killNextPrimaryWrite();
    await expect(
      first.saveAnimal(makeAnimal('local-1', { name: 'Clover edited', notes: 'killed edit' }))
    ).rejects.toThrow(/save|write|killed/i);
    disarm();

    const afterKill = await reopen();
    expect(rows(afterKill.snapshot)).toEqual(oldRows);
    expect(afterKill.snapshot.animals.find((animal) => animal.id === 'local-1')?.notes).toBe(
      'first local row'
    );

    // The same edit, now allowed to commit. A kill a moment later than the first one must leave the
    // complete new herd, and only that.
    await afterKill.adapter.saveAnimal(
      makeAnimal('local-1', { name: 'Clover edited', notes: 'killed edit' })
    );
    const afterCommit = await reopen();
    expect(afterCommit.snapshot.animals).toHaveLength(3);
    expect(afterCommit.snapshot.animals.find((animal) => animal.id === 'local-1')?.name).toBe(
      'Clover edited'
    );
    expect(afterCommit.snapshot.animals.find((animal) => animal.id === 'local-1')?.notes).toBe(
      'killed edit'
    );
  });

  it('keeps one row when Save is pressed twice quickly with the same record', async () => {
    const adapter = new WebSqliteAdapter('durability-save-twice');
    await adapter.initialize({ initialSeed: 'empty' });
    await adapter.saveAnimalsBatch(LOCAL_ROWS);

    const twice = makeAnimal('local-2', { name: 'Birch saved twice', notes: 'same id' });
    await Promise.all([adapter.saveAnimal(twice), adapter.saveAnimal(twice)]);

    const reopened = await reopen();
    expect(reopened.snapshot.animals.filter((animal) => animal.id === 'local-2')).toHaveLength(1);
    expect(reopened.snapshot.animals.find((animal) => animal.id === 'local-2')?.name).toBe(
      'Birch saved twice'
    );
  });

  it('keeps one breeding row when the same submission is written twice', async () => {
    const adapter = new WebSqliteAdapter('durability-breeding-twice');
    await adapter.initialize({ initialSeed: 'empty' });
    const breeding = {
      id: 'litter-1',
      species: 'Rabbit',
      sireId: 'local-1',
      damId: 'local-2',
      sireName: 'Clover',
      damName: 'Birch',
      bredDateIso: '2026-02-01',
      expectedDueDateIso: '2026-03-04',
      actualBirthDateIso: '',
      projectedCoiPercent: 0,
      liveCount: 0,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      offspringCreated: false,
      status: 'Bred' as const,
      litterWeightMilestones: [],
      notes: 'one litter, submitted twice',
      createdAt: '2026-02-01T00:00:00.000Z',
      updatedAt: '2026-02-01T00:00:00.000Z',
    };

    await Promise.all([adapter.saveBreeding(breeding), adapter.saveBreeding(breeding)]);

    const reopened = await reopen();
    expect(reopened.snapshot.breedings.filter((row) => row.id === 'litter-1')).toHaveLength(1);
  });
});

describe('the full disk — an animal added when the device has no room (job 31)', () => {
  it('refuses the save, keeps the complete old herd, and saves the same animal once there is room', async () => {
    const adapter = new WebSqliteAdapter('durability-full-disk');
    await adapter.initialize({ initialSeed: 'empty' });
    await adapter.saveAnimalsBatch(LOCAL_ROWS);
    const oldRows = rows(await adapter.loadSnapshot());

    const added = makeAnimal('local-4', { name: 'Alder', notes: 'added when the disk is full' });
    const disarm = fillDiskUntilDisarmed();
    const failure = await adapter.saveAnimal(added).then(
      () => null,
      (error: unknown) => error
    );
    disarm();

    // The app says the save did not hold, and it stops at the write rather than pretending.
    expect(failure).toBeInstanceOf(DatabaseSaveError);
    expect((failure as DatabaseSaveError).stage).toBe('write');
    expect((failure as DatabaseSaveError).message).toMatch(/unchanged/);

    // It kept what it had: the three animals, and no trace of the fourth.
    const afterFullDisk = await reopen();
    expect(rows(afterFullDisk.snapshot)).toEqual(oldRows);
    expect(afterFullDisk.snapshot.animals.some((animal) => animal.id === 'local-4')).toBe(false);

    // The way out works: once there is room, the same animal saves and stays.
    await afterFullDisk.adapter.saveAnimal(added);
    const afterRoom = await reopen();
    expect(afterRoom.snapshot.animals.map((animal) => animal.id).sort()).toEqual([
      'local-1',
      'local-2',
      'local-3',
      'local-4',
    ]);
    expect(afterRoom.snapshot.animals.find((animal) => animal.id === 'local-4')?.notes).toBe(
      'added when the disk is full'
    );
  });
});

describe('kill point 2 — an import', () => {
  it('shows the complete old herd when killed before the import commits, and the imported herd after', async () => {
    const target = new WebSqliteAdapter('durability-import-target');
    await target.initialize({ initialSeed: 'empty' });
    await target.saveAnimalsBatch([
      makeAnimal('incoming-1', { name: 'Juniper' }),
      makeAnimal('incoming-2', { name: 'Rowan' }),
    ]);
    const incomingBytes = await target.exportRawSqliteBytes();
    expect(incomingBytes).not.toBeNull();

    // Put the three local rows in place of the incoming two in one write: a cleared database would
    // let the rolling mirror hand the incoming rows back to the next open, which is recovery
    // working, not the import under test.
    const baseline = await target.loadSnapshot();
    await target.replaceSnapshot({ ...baseline, animals: LOCAL_ROWS });
    const oldRows = rows(await target.loadSnapshot());
    expect(oldRows).toHaveLength(3);

    const disarm = killNextPrimaryWrite();
    await expect(target.importRawSqliteBytes(incomingBytes!)).rejects.toThrow(/save|write|killed/i);
    disarm();

    const afterKill = await reopen();
    expect(rows(afterKill.snapshot)).toEqual(oldRows);

    await afterKill.adapter.importRawSqliteBytes(incomingBytes!);
    const afterCommit = await reopen();
    expect(rows(afterCommit.snapshot).map((row) => row.id)).toEqual(['incoming-1', 'incoming-2']);
  });
});

describe('kill point 4 — an import that fails part way (DUR-3)', () => {
  it('keeps the keeper\u2019s own herd when a later save follows a refused import', async () => {
    const target = new WebSqliteAdapter('durability-import-leak-target');
    await target.initialize({ initialSeed: 'empty' });
    await target.saveAnimalsBatch([
      makeAnimal('incoming-1', { name: 'Juniper', notes: 'imported row' }),
      makeAnimal('incoming-2', { name: 'Rowan', notes: 'imported row' }),
    ]);
    const incomingBytes = await target.exportRawSqliteBytes();
    expect(incomingBytes).not.toBeNull();

    // The keeper's own three rows in the store, and the inherited file was made from this store.
    const baseline = await target.loadSnapshot();
    await target.replaceSnapshot({ ...baseline, animals: LOCAL_ROWS });
    const oldRows = rows(await target.loadSnapshot());
    expect(oldRows).toHaveLength(3);

    // The import dies part way, in the write of its working copy. The keeper is told it failed.
    const disarm = killNextPrimaryWrite();
    await expect(target.importRawSqliteBytes(incomingBytes!)).rejects.toThrow(/save|write|killed/i);
    disarm();

    // A later, unrelated save: the keeper edits their own animal and the app reports it saved.
    await target.saveAnimal(
      makeAnimal('local-1', { name: 'Clover edited', notes: 'saved after the refused import' })
    );

    const afterSave = await reopen();
    expect(afterSave.snapshot.animals.map((animal) => animal.id).sort()).toEqual([
      'local-1',
      'local-2',
      'local-3',
    ]);
    expect(afterSave.snapshot.animals.find((animal) => animal.id === 'local-1')?.name).toBe(
      'Clover edited'
    );
  });

  it('refuses a real herd file cut short, and a later save still holds the complete old herd', async () => {
    const adapter = new WebSqliteAdapter('durability-import-cut-short');
    await adapter.initialize({ initialSeed: 'empty' });
    await adapter.saveAnimalsBatch(LOCAL_ROWS);
    const good = await adapter.exportRawSqliteBytes();
    expect(good).not.toBeNull();
    const oldRows = rows(await adapter.loadSnapshot());

    // The last page of the real herd workspace never arrives: the header still names it.
    const cut = good!.slice(0, good!.byteLength - 4096);
    await expect(adapter.importRawSqliteBytes(cut)).rejects.toThrow(/cut short|malformed/i);

    await adapter.saveAnimal(
      makeAnimal('local-2', { name: 'Birch edited', notes: 'saved after the refused import' })
    );

    const afterSave = await reopen();
    expect(rows(afterSave.snapshot)).toHaveLength(3);
    expect(afterSave.snapshot.animals.some((animal) => animal.id.startsWith('incoming-'))).toBe(
      false
    );
    expect(afterSave.snapshot.animals.find((animal) => animal.id === 'local-2')?.name).toBe(
      'Birch edited'
    );
  });

  it('keeps the first import\u2019s animals when a second import fails part way', async () => {
    const target = new WebSqliteAdapter('durability-import-neighbour');
    await target.initialize({ initialSeed: 'empty' });
    await target.saveAnimalsBatch(LOCAL_ROWS);
    const firstImportBytes = await target.exportRawSqliteBytes();
    expect(firstImportBytes).not.toBeNull();

    await target.saveAnimalsBatch([
      makeAnimal('second-1', { name: 'Ash', notes: 'second import' }),
      makeAnimal('second-2', { name: 'Willow', notes: 'second import' }),
    ]);
    const secondImportBytes = await target.exportRawSqliteBytes();
    expect(secondImportBytes).not.toBeNull();

    // The first import lands: the keeper now holds those three animals.
    await target.importRawSqliteBytes(firstImportBytes!);
    expect((await target.loadSnapshot()).animals.map((animal) => animal.id).sort()).toEqual([
      'local-1',
      'local-2',
      'local-3',
    ]);

    // The second import dies part way, and a later save must not carry its rows over the first.
    const disarm = killNextPrimaryWrite();
    await expect(target.importRawSqliteBytes(secondImportBytes!)).rejects.toThrow(/save|write|killed/i);
    disarm();
    await target.saveAnimal(
      makeAnimal('local-3', { name: 'Hazel edited', notes: 'saved after the second import failed' })
    );

    const afterSave = await reopen();
    expect(afterSave.snapshot.animals.map((animal) => animal.id).sort()).toEqual([
      'local-1',
      'local-2',
      'local-3',
    ]);
    expect(afterSave.snapshot.animals.some((animal) => animal.id.startsWith('second-'))).toBe(
      false
    );
  });
});

describe('kill point 5 — an import whose snapshot read throws (DUR-4)', () => {
  /** The keeper's three rows in the store, and the 2-animal herd file they import over them. */
  async function keeperWithImportFile(id: string) {
    const target = new WebSqliteAdapter(id);
    await target.initialize({ initialSeed: 'empty' });
    await target.saveAnimalsBatch([
      makeAnimal('incoming-1', { name: 'Juniper', notes: 'imported row' }),
      makeAnimal('incoming-2', { name: 'Rowan', notes: 'imported row' }),
    ]);
    const incomingBytes = await target.exportRawSqliteBytes();
    expect(incomingBytes).not.toBeNull();

    const baseline = await target.loadSnapshot();
    await target.replaceSnapshot({ ...baseline, animals: LOCAL_ROWS });
    const oldRows = rows(await target.loadSnapshot());
    expect(oldRows).toHaveLength(3);
    return { target, incomingBytes: incomingBytes!, oldRows };
  }

  it('keeps the keeper\u2019s complete herd when the read after the import\u2019s write throws', async () => {
    const { target, incomingBytes, oldRows } = await keeperWithImportFile(
      'durability-import-read-kill'
    );

    const disarm = await killNextSnapshotRead();
    await expect(target.importRawSqliteBytes(incomingBytes)).rejects.toThrow(
      /snapshot read killed/
    );
    disarm();

    const afterKill = await reopen();
    expect(rows(afterKill.snapshot)).toEqual(oldRows);
    expect(afterKill.snapshot.animals.some((animal) => animal.id.startsWith('incoming-'))).toBe(
      false
    );
  });

  it('keeps every original animal when the keeper adds one and saves after that failed import', async () => {
    const { target, incomingBytes } = await keeperWithImportFile('durability-import-read-kill-save');

    const disarm = await killNextSnapshotRead();
    await expect(target.importRawSqliteBytes(incomingBytes)).rejects.toThrow(
      /snapshot read killed/
    );
    disarm();

    await target.saveAnimal(
      makeAnimal('local-4', { name: 'Sage', notes: 'added after the failed import' })
    );

    const afterSave = await reopen();
    expect(afterSave.snapshot.animals.map((animal) => animal.id).sort()).toEqual([
      'local-1',
      'local-2',
      'local-3',
      'local-4',
    ]);
  });
});

describe('kill point 3 — a backup export', () => {
  it('leaves the saved database byte-identical and shows every row after the writer dies mid-export', async () => {
    const adapter = new WebSqliteAdapter('durability-export');
    await adapter.initialize({ initialSeed: 'empty' });
    await adapter.saveAnimalsBatch(LOCAL_ROWS);
    const oldRows = rows(await adapter.loadSnapshot());
    const beforeBytes = await readDatabaseBytes();

    // An export is a read. The kill lands between the export's own read and its caller: the bytes
    // are never written back, so the store must still hold exactly the image it held before.
    const exported = await adapter.exportRawSqliteBytes();
    expect(exported).not.toBeNull();
    expect(exported!.byteLength).toBeGreaterThan(0);

    const afterBytes = await readDatabaseBytes();
    expect(areDatabaseBytesEqual(beforeBytes, afterBytes)).toBe(true);

    const afterKill = await reopen();
    expect(rows(afterKill.snapshot)).toEqual(oldRows);
    expect(afterKill.snapshot.animals).toHaveLength(3);
  });
});

describe('a backup file missing one byte', () => {
  it('refuses a byte cut from the end, and a byte cut from the middle, without touching the herd', async () => {
    const adapter = new WebSqliteAdapter('durability-truncated');
    await adapter.initialize({ initialSeed: 'empty' });
    await adapter.saveAnimalsBatch(LOCAL_ROWS);
    const good = await adapter.exportRawSqliteBytes();
    expect(good).not.toBeNull();
    const oldRows = rows(await adapter.loadSnapshot());

    const cutEnd = good!.slice(0, good!.byteLength - 1);
    const middle = Math.floor(good!.byteLength / 2);
    const cutMiddle = new Uint8Array(good!.byteLength - 1);
    cutMiddle.set(good!.subarray(0, middle), 0);
    cutMiddle.set(good!.subarray(middle + 1), middle);

    for (const damaged of [cutEnd, cutMiddle]) {
      await expect(adapter.inspectRawSqliteBytes(damaged)).rejects.toThrow(/cut short|malformed/i);
      await expect(adapter.importRawSqliteBytes(damaged)).rejects.toThrow(/cut short|malformed/i);
    }

    const afterRefusals = await reopen();
    expect(rows(afterRefusals.snapshot)).toEqual(oldRows);
  });

  it('refuses a SQLite backup with one byte changed in the middle, keeping the file the same size', async () => {
    const adapter = new WebSqliteAdapter('durability-one-byte-changed');
    await adapter.initialize({ initialSeed: 'empty' });
    await adapter.saveAnimalsBatch(LOCAL_ROWS);
    const good = await adapter.exportRawSqliteBytes();
    expect(good).not.toBeNull();
    const oldRows = rows(await adapter.loadSnapshot());

    const middle = Math.floor(good!.byteLength / 2);
    const changed = good!.slice();
    changed[middle] = changed[middle] === 0x41 ? 0x42 : 0x41;
    expect(changed.byteLength).toBe(good!.byteLength);
    expect(changed[middle]).not.toBe(good![middle]);

    await expect(adapter.inspectRawSqliteBytes(changed)).rejects.toThrow(/do not match the check saved/i);
    await expect(adapter.importRawSqliteBytes(changed)).rejects.toThrow(/do not match the check saved/i);

    const afterRefusals = await reopen();
    expect(rows(afterRefusals.snapshot)).toEqual(oldRows);
  });
});

/**
 * Makes the read-back that verifies a primary-image write answer nothing, on the IndexedDB lane.
 * The kill arms on the `put` of the image, so a read that runs before the write is not killed.
 * Returns the disarm.
 */
function killNextIndexedDbReadBack(options?: { refusePutBack?: boolean }): () => void {
  const prototype = IDBObjectStore.prototype;
  const putOriginal = prototype.put;
  const getOriginal = prototype.get;
  let armed = true;
  let written = false;
  let readKilled = false;
  let putBackArmed = Boolean(options?.refusePutBack);
  prototype.put = function (this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
    if (putBackArmed && readKilled && key === IDB_PRIMARY_KEY && value instanceof Uint8Array) {
      // DUR-6: the old image cannot be put back after the read-back failed.
      putBackArmed = false;
      throw new Error('durability harness: put-back refused');
    }
    if (armed && key === IDB_PRIMARY_KEY && value instanceof Uint8Array) written = true;
    return putOriginal.call(this, value, key);
  };
  prototype.get = function (this: IDBObjectStore, query: IDBValidKey | IDBKeyRange) {
    if (armed && written) {
      armed = false;
      readKilled = true;
      throw new Error('durability harness: read-back killed');
    }
    return getOriginal.call(this, query);
  };
  return () => {
    prototype.put = putOriginal;
    prototype.get = getOriginal;
  };
}

/* ─────────────────────── the lane whose OPFS write truncates in place ─────────────────────── */

interface FakeFile {
  name: string;
  bytes: Uint8Array;
  /** True once a save wrote to it and no read has run since. */
  written: boolean;
}

interface KillSwitch {
  file: string;
  afterBytes: number;
  written: number;
}

let killSwitch: KillSwitch | null = null;
/** The next read of this file, after a write to it, throws: the save's own read-back dies. */
let readKill: string | null = null;
/** The next write of this file lands half its bytes, without an error. */
let shortWrite: string | null = null;
let shortWriteUsed = false;
/** The put-back of the old image, after a killed read-back, cannot even start. */
let putBackKill: string | null = null;
let putBackPending = false;

function fakeRoot() {
  const directories = new Map<string, Map<string, FakeFile>>();
  const dirFor = (namespace: string) => {
    let dir = directories.get(namespace);
    if (!dir) {
      dir = new Map();
      directories.set(namespace, dir);
    }
    return dir;
  };

  const fileHandle = (file: FakeFile) => ({
    kind: 'file' as const,
    name: file.name,
    getFile: async () => {
      if (readKill === file.name && file.written) {
        readKill = null;
        putBackPending = true;
        throw new Error('durability harness: read-back killed');
      }
      file.written = false;
      return {
        size: file.bytes.byteLength,
        arrayBuffer: async () =>
          file.bytes.buffer.slice(file.bytes.byteOffset, file.bytes.byteOffset + file.bytes.byteLength),
      } as unknown as File;
    },
    createSyncAccessHandle: async () => {
      let closed = false;
      return {
        write(buffer: ArrayBuffer | ArrayBufferView, options?: { at?: number }) {
          if (closed) throw new Error('sync handle is closed');
          const source =
            buffer instanceof Uint8Array
              ? buffer
              : buffer instanceof ArrayBuffer
                ? new Uint8Array(buffer)
                : new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
          const at = options?.at ?? 0;
          let take = source.byteLength;
          let reported = take;
          let killed = false;
          if (killSwitch && killSwitch.file === file.name) {
            const allowed = killSwitch.afterBytes - killSwitch.written;
            if (allowed <= 0) throw new Error('durability harness: writer killed mid-write');
            take = Math.min(take, allowed);
            killSwitch.written += take;
            killed = take < source.byteLength;
            reported = take;
          }
          if (shortWrite === file.name) {
            shortWrite = null;
            shortWriteUsed = true;
            take = Math.min(take, Math.floor(source.byteLength / 2));
            // Reports the full write while storing only half, so the file lands short silently.
            reported = source.byteLength;
          }
          const head = file.bytes.slice(0, at);
          const next = new Uint8Array(head.byteLength + take);
          next.set(head, 0);
          next.set(source.subarray(0, take), head.byteLength);
          file.bytes = next;
          file.written = true;
          if (killed) throw new Error('durability harness: writer killed mid-write');
          return reported;
        },
        flush() {},
        getSize: () => file.bytes.byteLength,
        truncate: (newSize: number) => {
          file.bytes = file.bytes.slice(0, newSize);
        },
        close() {
          closed = true;
        },
      };
    },
  });

  const directoryHandle = (namespace: string) => ({
    kind: 'directory' as const,
    name: namespace,
    getDirectoryHandle: async (name: string) => directoryHandle(`${namespace}/${name}`),
    getFileHandle: async (name: string, options?: { create?: boolean }) => {
      if (putBackKill === name && putBackPending && options?.create) {
        putBackKill = null;
        putBackPending = false;
        throw new Error('durability harness: put-back refused');
      }
      const dir = dirFor(namespace);
      let file = dir.get(name);
      if (!file) {
        if (!options?.create) {
          const err = new Error(`missing file ${name}`);
          err.name = 'NotFoundError';
          throw err;
        }
        file = { name, bytes: new Uint8Array(0), written: false };
        dir.set(name, file);
      }
      return fileHandle(file);
    },
    removeEntry: async (name: string) => {
      if (!dirFor(namespace).delete(name)) throw new Error(`missing entry ${name}`);
    },
  });

  return directoryHandle('');
}

/** A header-valid SQLite image: magic, 4096-byte pages, a stated page count, one page each. */
function sqliteImage(fill: number, pages = 1): Uint8Array {
  const bytes = new Uint8Array(4096 * pages);
  bytes.set(new TextEncoder().encode('SQLite format 3\0'));
  bytes[16] = 0x10;
  bytes[17] = 0x00;
  bytes[18] = 0x01;
  bytes[19] = 0x01;
  bytes[28] = (pages >>> 24) & 0xff;
  bytes[29] = (pages >>> 16) & 0xff;
  bytes[30] = (pages >>> 8) & 0xff;
  bytes[31] = pages & 0xff;
  bytes.fill(fill, 100);
  return bytes;
}

describe('kill point 6 — the read-back that verifies a save (DUR-5)', () => {
  it('keeps the previous image when the IndexedDB read-back cannot be read', async () => {
    resetDatabaseStoreForTests();
    await openDatabaseStore();
    const oldImage = sqliteImage(0x55, 2);
    const newImage = sqliteImage(0x66, 3);
    await writeDatabaseBytes(oldImage, 'durability-idb-seed');
    expect(areDatabaseBytesEqual(await readDatabaseBytes(), oldImage)).toBe(true);

    const disarm = killNextIndexedDbReadBack();
    await expect(writeDatabaseBytes(newImage, 'durability-idb-readback')).rejects.toThrow(
      DatabaseSaveError
    );
    disarm();

    // The save reported failure, so the store must still hold the image from before it.
    const afterFailure = await readDatabaseBytes();
    expect(areDatabaseBytesEqual(afterFailure, newImage)).toBe(false);
    expect(areDatabaseBytesEqual(afterFailure, oldImage)).toBe(true);
    resetDatabaseStoreForTests();
    await openDatabaseStore();
    expect(areDatabaseBytesEqual(await readDatabaseBytes(), oldImage)).toBe(true);
  });

  it('keeps the previous complete image when the OPFS read-back cannot be read', async () => {
    vi.unstubAllGlobals();
    const root = fakeRoot();
    setOpfsRootResolverForTest(async () => root);
    resetDatabaseStoreForTests();
    killSwitch = null;
    readKill = null;

    const oldImage = sqliteImage(0x77, 2);
    const newImage = sqliteImage(0x88, 3);
    await openDatabaseStore();
    await writeDatabaseBytes(oldImage, 'durability-opfs-seed');

    readKill = 'pedigree_master.sqlite';
    await expect(writeDatabaseBytes(newImage, 'durability-opfs-readback')).rejects.toThrow(
      DatabaseSaveError
    );
    readKill = null;

    expect(areDatabaseBytesEqual(await readDatabaseBytes(), oldImage)).toBe(true);
    resetDatabaseStoreForTests();
    await openDatabaseStore();
    expect(areDatabaseBytesEqual(await readDatabaseBytes(), oldImage)).toBe(true);
  });

  it('names the restore stage and the keeper\u2019s next step when the put-back is refused (OPFS)', async () => {
    vi.unstubAllGlobals();
    const root = fakeRoot();
    setOpfsRootResolverForTest(async () => root);
    resetDatabaseStoreForTests();
    killSwitch = null;
    readKill = null;
    putBackKill = null;
    putBackPending = false;

    const oldImage = sqliteImage(0xbb, 2);
    const newImage = sqliteImage(0xcc, 3);
    await openDatabaseStore();
    await writeDatabaseBytes(oldImage, 'durability-putback-seed');

    readKill = 'pedigree_master.sqlite';
    putBackKill = 'pedigree_master.sqlite';
    const failure = await writeDatabaseBytes(newImage, 'durability-putback-kill').catch(
      (error: unknown) => error
    );
    readKill = null;
    putBackKill = null;
    putBackPending = false;

    expect(failure).toBeInstanceOf(DatabaseSaveError);
    expect((failure as DatabaseSaveError).stage).toBe('restore');
    // Nothing put the old image back, so the store holds the new one.
    expect(areDatabaseBytesEqual(await readDatabaseBytes(), newImage)).toBe(true);
    // The report says that plainly, and says what the keeper can do about it.
    expect((failure as DatabaseSaveError).message).not.toMatch(/last saved records are kept/i);
    expect((failure as DatabaseSaveError).message).toMatch(/could not put the previous copy back/i);
    expect((failure as DatabaseSaveError).message).toMatch(/backup you hold/i);
  });

  it('names the restore stage and the keeper\u2019s next step when the put-back is refused (IndexedDB)', async () => {
    resetDatabaseStoreForTests();
    await openDatabaseStore();
    const oldImage = sqliteImage(0xdd, 2);
    const newImage = sqliteImage(0xee, 3);
    await writeDatabaseBytes(oldImage, 'durability-idb-putback-seed');

    const disarm = killNextIndexedDbReadBack({ refusePutBack: true });
    const failure = await writeDatabaseBytes(newImage, 'durability-idb-putback-kill').catch(
      (error: unknown) => error
    );
    disarm();

    expect(failure).toBeInstanceOf(DatabaseSaveError);
    expect((failure as DatabaseSaveError).stage).toBe('restore');
    expect(areDatabaseBytesEqual(await readDatabaseBytes(), newImage)).toBe(true);
    expect((failure as DatabaseSaveError).message).not.toMatch(/last saved records are kept/i);
    expect((failure as DatabaseSaveError).message).toMatch(/backup you hold/i);
  });

  it('still refuses a save whose image lands short, so the comparison is not a blanket', async () => {
    vi.unstubAllGlobals();
    const root = fakeRoot();
    setOpfsRootResolverForTest(async () => root);
    resetDatabaseStoreForTests();
    killSwitch = null;
    shortWriteUsed = false;

    const oldImage = sqliteImage(0x99, 2);
    const newImage = sqliteImage(0xaa, 3);
    await openDatabaseStore();
    await writeDatabaseBytes(oldImage, 'durability-short-seed');

    // The write reports success, but only half the image reached the file.
    shortWrite = 'pedigree_master.sqlite';
    await expect(writeDatabaseBytes(newImage, 'durability-short-write')).rejects.toThrow(
      DatabaseSaveError
    );
    expect(shortWriteUsed).toBe(true);

    expect(areDatabaseBytesEqual(await readDatabaseBytes(), oldImage)).toBe(true);
    resetDatabaseStoreForTests();
    await openDatabaseStore();
    expect(areDatabaseBytesEqual(await readDatabaseBytes(), oldImage)).toBe(true);
  });
});

describe('kill during a save on the in-place OPFS lane', () => {
  it('reopens on the previous complete image, never on the half write', async () => {
    vi.unstubAllGlobals();
    const root = fakeRoot();
    setOpfsRootResolverForTest(async () => root);
    resetDatabaseStoreForTests();
    killSwitch = null;

    const oldImage = sqliteImage(0x11, 2);
    const newImage = sqliteImage(0x22, 3);
    await openDatabaseStore();
    await writeDatabaseBytes(oldImage, 'durability-seed');
    expect(areDatabaseBytesEqual(await readDatabaseBytes(), oldImage)).toBe(true);

    killSwitch = {
      file: 'pedigree_master.sqlite',
      afterBytes: 4096,
      written: 0,
    };
    await expect(writeDatabaseBytes(newImage, 'durability-killed-save')).rejects.toThrow(
      /killed mid-write/
    );
    // Before the reload, the same store already answers with the complete old image.
    expect(areDatabaseBytesEqual(await readDatabaseBytes(), oldImage)).toBe(true);

    // The reload: a new session over the same file. It must give the complete old image.
    resetDatabaseStoreForTests();
    killSwitch = null;
    await openDatabaseStore();
    expect(areDatabaseBytesEqual(await readDatabaseBytes(), oldImage)).toBe(true);
  });

  it('does not bring the old image back after an explicit reset', async () => {
    vi.unstubAllGlobals();
    const root = fakeRoot();
    setOpfsRootResolverForTest(async () => root);
    resetDatabaseStoreForTests();
    killSwitch = null;

    await openDatabaseStore();
    await writeDatabaseBytes(sqliteImage(0x33), 'durability-seed');
    await writeDatabaseBytes(sqliteImage(0x44), 'durability-second-save');
    await clearDatabaseBytes('durability-reset');

    resetDatabaseStoreForTests();
    await openDatabaseStore();
    expect(await readDatabaseBytes()).toBeNull();
  });
});
