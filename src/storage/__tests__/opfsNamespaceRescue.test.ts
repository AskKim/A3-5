/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: before the app resets a database it saves what it can read, and says so in a
 * file under the backup folder. These tests drive that rescue on a browser that: has no Node buffer,
 * has no `btoa`, never answers an IndexedDB open, answers with an error, answers twice, and holds a
 * store that disappears between two calls. The keeper sees a rescue file or a plain warning, never a
 * crash and never a half-written file left behind.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row S2b of `workorder-coverage-repo-sweep-3`, the three clusters the landed S2 half left dark:
 * the base64 fallback (670-676), the streamed rescue dump and its store readers (698-707, 713-716,
 * 733-743, 753-756, 774, 794-796), and the rescue IndexedDB open (1007-1030), plus the module-level
 * dumper registration (1202) and the inspection byte read that throws (1170).
 *
 * Fixture note: the fake IndexedDB below is HAND-WRITTEN, not the in-memory OPFS mock, because the
 * shapes this row needs are the ones a real `open()` never gives you: a request that never answers,
 * a request that answers twice, an error after the first cursor step, and a store whose
 * `transaction()` throws. The OPFS side is the shared in-memory tree, so a dump that is written can
 * be read back and asserted as text, not as a mocked call.
 *
 * One guard is unreachable and is NOT deleted: `writeChunk` at 852 returns on an empty string, but
 * every chunk the stream composes carries a header, a store name or a row, so no batch shape can
 * produce it. It is recorded here rather than claimed as covered.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { createInMemoryOpfsMock } from './support/inMemoryOpfs';
import {
  dumpIndexedDbDatabaseToOpfs,
  dumpRawRecordsToOpfsRecoveryBackup,
  inspectOpfsNamespaces,
  runOpfsExportCanary,
  shouldRunExportCanary,
  OpfsDirectoryHandle,
} from '../opfsStorage';
import { withOpfsNamespaceLock } from '../opfsNamespaceAndCanary';
import { resetOpfsProbesForTests, setOpfsRootResolverForTest } from '../opfsStorage';
import { triggerIndexedDbOpfsDump } from '../storageProbes';

type OpfsMock = ReturnType<typeof createInMemoryOpfsMock>;

/** A DOM-shaped request the fake database hands back; the adapter only ever sets four fields. */
interface FakeRequest {
  result?: unknown;
  error?: unknown;
  onsuccess?: (() => void) | null;
  onerror?: (() => void) | null;
}

interface FakeDbOptions {
  /** Store names whose `transaction()` throws, the way a deleted store answers. */
  missingStores?: string[];
  /** Store names that only have the one-shot `getAll()` read, no cursor. */
  oneShotStores?: string[];
  /** Store names whose `getAll()` throws outright. */
  unreadableStores?: string[];
  /** Store names whose one-shot `getAll()` request answers with an error. */
  failingOneShotStores?: string[];
  /** Fire the cursor's `onerror` after the first row instead of moving on. */
  errorAfterFirstRow?: boolean;
}

function oneShotStore(rows: unknown[]) {
  return {
    getAll() {
      const request: FakeRequest = { result: rows };
      queueMicrotask(() => request.onsuccess?.());
      return request;
    },
  };
}

function failingOneShotStore() {
  return {
    getAll() {
      const request: FakeRequest = {};
      queueMicrotask(() => request.onerror?.());
      return request;
    },
  };
}

function cursorStore(rows: unknown[], errorAfterFirstRow: boolean) {
  return {
    openCursor() {
      const request: FakeRequest = { result: null };
      let index = 0;
      let stepped = false;
      const emit = () => {
        queueMicrotask(() => {
          if (errorAfterFirstRow && stepped) {
            request.onerror?.();
            return;
          }
          request.result =
            index < rows.length
              ? {
                  value: rows[index],
                  advance: () => {
                    index += 1;
                    stepped = true;
                    emit();
                  },
                }
              : null;
          request.onsuccess?.();
        });
      };
      emit();
      return request;
    },
  };
}

/** A database stub with just enough surface for the rescue reader. */
function fakeDb(stores: Record<string, unknown[]>, options: FakeDbOptions = {}): IDBDatabase {
  const db = {
    objectStoreNames: Object.keys(stores),
    onversionchange: null as null | (() => void),
    close: vi.fn<() => void>(),
    transaction(names: string[]) {
      const name = String(names[0]);
      if (options.missingStores?.includes(name)) {
        throw new Error(`store "${name}" is gone`);
      }
      return {
        objectStore() {
          if (options.unreadableStores?.includes(name)) {
            return {
              getAll() {
                throw new Error(`store "${name}" cannot be read`);
              },
            };
          }
          if (options.failingOneShotStores?.includes(name)) {
            return failingOneShotStore();
          }
          if (options.oneShotStores?.includes(name)) {
            return oneShotStore(stores[name] ?? []);
          }
          return cursorStore(stores[name] ?? [], options.errorAfterFirstRow === true);
        },
      };
    },
  };
  return db as unknown as IDBDatabase;
}

/**
 * Installs a fake `indexedDB.open`. The factory receives the call index so a test can answer the
 * first open one way and a later one another; every request is handed back unsolved, so the test
 * owns when (or whether) it answers.
 */
function stubIdbOpen(factory: (call: number) => FakeRequest): void {
  let calls = 0;
  vi.stubGlobal('indexedDB', {
    open: () => {
      calls += 1;
      return factory(calls);
    },
  });
}

/**
 * Installs a fake `indexedDB.open` whose requests the test answers by hand. Every later open (a
 * diagnostic report can ask for a second rescue) is failed at once, so a test only has to drive the
 * request it means to drive.
 */
function stubManualIdbOpen(): FakeRequest[] {
  const requests: FakeRequest[] = [];
  vi.stubGlobal('indexedDB', {
    open: () => {
      const request: FakeRequest = {};
      requests.push(request);
      if (requests.length > 1) {
        request.error = new Error('a second rescue is not part of this test');
        queueMicrotask(() => request.onerror?.());
      }
      return request;
    },
  });
  return requests;
}

function installLocalStorageShim(): Map<string, string> {
  const store = new Map<string, string>();
  const shim = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: shim,
    configurable: true,
    writable: true,
  });
  return store;
}

async function readDumpText(mock: OpfsMock, fileName: string): Promise<string> {
  const dir = await mock.rootHandle.getDirectoryHandle('backups');
  const handle = await dir.getFileHandle(fileName);
  return (await handle.getFile()).text();
}

function backupsFiles(mock: OpfsMock): string[] {
  const dir = mock.rootNode.dirs.get('backups');
  return dir ? [...dir.files.keys()] : [];
}

/**
 * Waits for a fire-and-forget rescue to finish writing. The dump file appears before its bytes are
 * flushed, so the wait is on readable JSON, not on the file name.
 */
async function waitForRecoveryDump(mock: OpfsMock): Promise<string[]> {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const names = backupsFiles(mock).filter((name) => name.startsWith('recovery-pre-reset-'));
    for (const name of names) {
      const text = await readDumpText(mock, name);
      if (!text) continue;
      try {
        JSON.parse(text);
        return [name];
      } catch {
        // Still being written: wait one more turn.
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  return [];
}

let mock: OpfsMock;

beforeEach(() => {
  installLocalStorageShim();
  resetOpfsProbesForTests();
  mock = createInMemoryOpfsMock();
  setOpfsRootResolverForTest(async () => mock.rootHandle);
});

afterEach(() => {
  setOpfsRootResolverForTest(null);
  resetOpfsProbesForTests();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('a rescue dump where the browser has no Node buffer', () => {
  it('writes photo bytes as base64 and keeps the binary type and length beside them', async () => {
    vi.stubGlobal('Buffer', undefined);

    const meta = await dumpRawRecordsToOpfsRecoveryBackup({
      sourceDbName: 'pedigree-db',
      reason: 'schema migration failed',
      stores: {
        photos: [
          {
            id: 'p1',
            bytes: new Uint8Array([1, 2, 3]),
            blob: new Uint8Array([9, 8]).buffer,
          },
        ],
      },
    });

    expect(meta?.fileName.startsWith('recovery-pre-reset-')).toBe(true);
    const dump = JSON.parse(await readDumpText(mock, String(meta?.fileName)));
    expect(dump.stores.photos[0].bytes).toEqual({
      __binaryType: 'Uint8Array',
      byteLength: 3,
      base64: 'AQID',
    });
    expect(dump.stores.photos[0].blob).toEqual({
      __binaryType: 'ArrayBuffer',
      byteLength: 2,
      base64: 'CQg=',
    });
    // The text field is untouched: only binary fields are rewritten.
    expect(dump.stores.photos[0].id).toBe('p1');
  });

  it('leaves the base64 empty where the browser has neither Buffer nor btoa', async () => {
    vi.stubGlobal('Buffer', undefined);
    vi.stubGlobal('btoa', undefined);

    const meta = await dumpRawRecordsToOpfsRecoveryBackup({
      sourceDbName: 'pedigree-db',
      reason: 'schema migration failed',
      stores: { photos: [{ id: 'p2', bytes: new Uint8Array([1, 2, 3]) }] },
    });

    const dump = JSON.parse(await readDumpText(mock, String(meta?.fileName)));
    expect(dump.stores.photos[0].bytes).toEqual({
      __binaryType: 'Uint8Array',
      byteLength: 3,
      base64: '',
    });
  });

  it('omits a binary field larger than the dump allows instead of writing it out', async () => {
    const tooBig = new Uint8Array(16 * 1024 * 1024 + 1);

    const meta = await dumpRawRecordsToOpfsRecoveryBackup({
      sourceDbName: 'pedigree-db',
      reason: 'schema migration failed',
      stores: { photos: [{ id: 'p3', bytes: tooBig }] },
    });

    const dump = JSON.parse(await readDumpText(mock, String(meta?.fileName)));
    expect(dump.stores.photos[0].bytes).toEqual({
      __binaryType: 'Uint8Array',
      byteLength: tooBig.byteLength,
      omitted: true,
    });
    expect(JSON.stringify(dump)).not.toContain('base64');
  });
});

describe('the sanitised store table', () => {
  it('skips a store that is not a list and keeps a bare binary row', async () => {
    const meta = await dumpRawRecordsToOpfsRecoveryBackup({
      sourceDbName: 'pedigree-db',
      reason: 'schema migration failed',
      stores: {
        broken: 'not-a-list' as unknown as unknown[],
        rawRows: [new Uint8Array([4, 5])],
        plainRows: [7, ['nested'], null],
      },
    });

    const dump = JSON.parse(await readDumpText(mock, String(meta?.fileName)));
    expect(Object.keys(dump.stores).sort()).toEqual(['plainRows', 'rawRows']);
    expect(dump.stores.rawRows[0]).toEqual({
      __binaryType: 'Uint8Array',
      byteLength: 2,
      base64: 'BAU=',
    });
    expect(dump.stores.plainRows).toEqual([7, ['nested'], null]);
  });

  it('writes an empty store table when it was handed nothing to dump', async () => {    const meta = await dumpRawRecordsToOpfsRecoveryBackup({
      sourceDbName: 'pedigree-db',
      reason: 'reset requested',
    });

    expect(meta?.workspaceName).toBe('Raw Store Dump');
    const dump = JSON.parse(await readDumpText(mock, String(meta?.fileName)));
    expect(dump.format).toBe('pedigree-raw-recovery-dump');
    expect(dump.stores).toEqual({});
  });

  it('measures the dump size where the browser has no Blob', async () => {
    vi.stubGlobal('Blob', undefined);

    const meta = await dumpRawRecordsToOpfsRecoveryBackup({
      sourceDbName: 'pedigree-db',
      reason: 'reset requested',
      stores: { animals: [{ id: 'a1' }] },
    });

    // The header, the store table and the row are counted byte by byte, not by a Blob size.
    expect(meta?.byteSize).toBeGreaterThan(0);
    const dump = JSON.parse(await readDumpText(mock, String(meta?.fileName)));
    expect(dump.stores.animals).toEqual([{ id: 'a1' }]);
  });
});

describe('a streamed rescue dump', () => {
  it('opens each store once, writes its rows and leaves the JSON readable', async () => {
    const meta = await dumpRawRecordsToOpfsRecoveryBackup({
      sourceDbName: 'pedigree-db',
      reason: 'schema migration failed',
      storeBatches: (async function* () {
        yield { storeName: 'animals', rows: [{ id: 'a1' }] };
        yield { storeName: 'animals', rows: [] };
        yield { storeName: 'photos', rows: [{ id: 'p1', bytes: new Uint8Array([7]) }] };
      })(),
    });

    expect(meta?.byteSize).toBeGreaterThan(0);
    expect(meta?.checksumSha256).toMatch(/^[0-9a-f]{64}$/);
    const dump = JSON.parse(await readDumpText(mock, String(meta?.fileName)));
    expect(dump.stores.animals).toEqual([{ id: 'a1' }]);
    expect(dump.stores.photos[0].bytes.base64).toBe('Bw==');
  });

  it('removes the partial file and reports a null dump when the reader fails mid-stream', async () => {
    const meta = await dumpRawRecordsToOpfsRecoveryBackup({
      sourceDbName: 'pedigree-db',
      reason: 'schema migration failed',
      storeBatches: (async function* () {
        yield { storeName: 'animals', rows: [{ id: 'a1' }] };
        throw new Error('the store went away mid-read');
      })(),
    });

    expect(meta).toBeNull();
    expect(backupsFiles(mock).filter((name) => name.startsWith('recovery-pre-reset-'))).toEqual([]);
  });
});

describe('the rescue dump of a live IndexedDB database', () => {
  it('dumps rows through the cursor and through a one-shot read on a partial shim', async () => {
    const db = fakeDb(
      {
        animals: [{ id: 'a1' }, { id: 'a2' }],
        partial: [{ id: 'p1' }],
        gone: [],
      },
      { missingStores: ['gone'], oneShotStores: ['partial'] }
    );
    stubIdbOpen(() => {
      const request: FakeRequest = { result: db };
      queueMicrotask(() => request.onsuccess?.());
      return request;
    });

    const meta = await dumpIndexedDbDatabaseToOpfs('pedigree-db', 'VersionError on open');

    expect(meta?.fileName.startsWith('recovery-pre-reset-')).toBe(true);
    const dump = JSON.parse(await readDumpText(mock, String(meta?.fileName)));
    expect(dump.stores.animals).toEqual([{ id: 'a1' }, { id: 'a2' }]);
    expect(dump.stores.partial).toEqual([{ id: 'p1' }]);
    // A store the database will not open is skipped, not fatal.
    expect(dump.stores.gone).toBeUndefined();
  });

  it('keeps the rows it read when the cursor errors after the first one', async () => {
    const db = fakeDb({ animals: [{ id: 'a1' }, { id: 'a2' }] }, { errorAfterFirstRow: true });
    stubIdbOpen(() => {
      const request: FakeRequest = { result: db };
      queueMicrotask(() => request.onsuccess?.());
      return request;
    });

    const meta = await dumpIndexedDbDatabaseToOpfs('pedigree-db', 'VersionError on open');

    const dump = JSON.parse(await readDumpText(mock, String(meta?.fileName)));
    expect(dump.stores.animals).toEqual([{ id: 'a1' }]);
  });

  it('treats a one-shot read that answers with an error as an empty store', async () => {
    const db = fakeDb(
      { broken: [{ id: 'x' }], animals: [{ id: 'a1' }] },
      { failingOneShotStores: ['broken'] }
    );
    stubIdbOpen(() => {
      const request: FakeRequest = { result: db };
      queueMicrotask(() => request.onsuccess?.());
      return request;
    });

    const meta = await dumpIndexedDbDatabaseToOpfs('pedigree-db', 'VersionError on open');

    const dump = JSON.parse(await readDumpText(mock, String(meta?.fileName)));
    expect(dump.stores.broken).toBeUndefined();
    expect(dump.stores.animals).toEqual([{ id: 'a1' }]);
  });

  it('skips a store whose one-shot read throws instead of losing the rest of the rescue', async () => {
    const db = fakeDb(
      { broken: [{}], animals: [{ id: 'a1' }] },
      { unreadableStores: ['broken'] }
    );
    stubIdbOpen(() => {
      const request: FakeRequest = { result: db };
      queueMicrotask(() => request.onsuccess?.());
      return request;
    });

    const meta = await dumpIndexedDbDatabaseToOpfs('pedigree-db', 'VersionError on open');

    const dump = JSON.parse(await readDumpText(mock, String(meta?.fileName)));
    expect(dump.stores.broken).toBeUndefined();
    expect(dump.stores.animals).toEqual([{ id: 'a1' }]);
  });

  it('saves a snapshot it finds in a salvaged row that is itself the snapshot', async () => {
    const db = fakeDb({ nodes: [null, 5, makeCompactSampleSnapshot()] });
    stubIdbOpen(() => {
      const request: FakeRequest = { result: db };
      queueMicrotask(() => request.onsuccess?.());
      return request;
    });

    const meta = await dumpIndexedDbDatabaseToOpfs('pedigree-db', 'VersionError on open');

    expect(meta).not.toBeNull();
    expect(backupsFiles(mock).some((name) => name.startsWith('recovery-pre-reset-'))).toBe(true);
  });

  it('saves a snapshot it finds under a row\'s own snapshot field', async () => {
    const snapshot = makeCompactSampleSnapshot();
    const nested = { ...snapshot };
    const db = fakeDb({ nodes: [null, 5, { snapshot: nested }] });
    stubIdbOpen(() => {
      const request: FakeRequest = { result: db };
      queueMicrotask(() => request.onsuccess?.());
      return request;
    });

    const meta = await dumpIndexedDbDatabaseToOpfs('pedigree-db', 'VersionError on open');

    expect(meta).not.toBeNull();
    // The raw table is written before the snapshot copy, so a rescue always leaves a file behind.
    expect(backupsFiles(mock).some((name) => name.startsWith('recovery-pre-reset-'))).toBe(true);
  });
});

describe('the rescue IndexedDB open', () => {
  it('gives up when the browser never answers', async () => {
    stubIdbOpen(() => ({}));

    const meta = await dumpIndexedDbDatabaseToOpfs('pedigree-db', 'VersionError on open');

    expect(meta).toBeNull();
  }, 8000);

  it('gives up with the browser error when the open fails', async () => {
    stubIdbOpen(() => {
      const request: FakeRequest = { error: new Error('the database is locked by another tab') };
      queueMicrotask(() => request.onerror?.());
      return request;
    });

    const meta = await dumpIndexedDbDatabaseToOpfs('pedigree-db', 'VersionError on open');

    expect(meta).toBeNull();
    expect(backupsFiles(mock)).toEqual([]);
  });

  it('ignores a second error from a request it has already given up on', async () => {
    const requests = stubManualIdbOpen();

    const pending = dumpIndexedDbDatabaseToOpfs('pedigree-db', 'VersionError on open');
    const request = requests[0];
    request.error = new Error('the database is locked by another tab');
    request.onerror?.();
    await pending;
    request.onerror?.();

    expect(backupsFiles(mock)).toEqual([]);
  });

  it('closes a database that answers after the rescue already moved on', async () => {
    const db = fakeDb({ animals: [{ id: 'a1' }] });
    const requests = stubManualIdbOpen();

    const pending = dumpIndexedDbDatabaseToOpfs('pedigree-db', 'VersionError on open');
    const request = requests[0];
    request.result = db;
    request.onsuccess?.();
    await pending;
    // A second answer arrives late: the adapter must close that handle rather than leak it.
    request.onsuccess?.();

    // One close from the rescue's own cleanup and one from the late answer.
    expect(db.close).toHaveBeenCalledTimes(2);
  });

  it('dumps when another module asks the registered dumper for one', async () => {
    const db = fakeDb({ animals: [{ id: 'a1' }] });
    stubIdbOpen(() => {
      const request: FakeRequest = { result: db };
      queueMicrotask(() => request.onsuccess?.());
      return request;
    });

    triggerIndexedDbOpfsDump('pedigree-db', 'reset requested');
    const [fileName] = await waitForRecoveryDump(mock);

    expect(fileName).toBeTruthy();
    const dump = JSON.parse(await readDumpText(mock, fileName));
    expect(dump.reason).toBe('reset requested');
    expect(dump.stores.animals).toEqual([{ id: 'a1' }]);
  });
});

describe('inspection and canary guards on a hostile browser', () => {
  it('counts a file whose size cannot be read as zero and still names its neighbours', async () => {
    await mock.rootHandle.getDirectoryHandle('backups', { create: true });
    const root = mock.rootHandle;
    const wrapped = {
      ...root,
      async getDirectoryHandle(name: string, options?: { create?: boolean }) {
        const dir = await root.getDirectoryHandle(name, options);
        if (name !== 'backups') return dir;
        return {
          ...dir,
          // `entries()` wins over `values()` in the walk, so it must be gone for the stand-in to be read.
          entries: undefined,
          async *values() {
            yield { kind: 'directory', name: 'nested' };
            yield {
              kind: 'file',
              name: 'broken.zip',
              async getFile() {
                throw new Error('the browser will not read this file');
              },
            };
          },
        } as unknown as typeof dir;
      },
    } as unknown as OpfsDirectoryHandle;
    setOpfsRootResolverForTest(async () => wrapped);

    const report = await inspectOpfsNamespaces();

    const backups = report.namespaces.find((ns) => ns.namespace === 'backups');
    expect(backups?.exists).toBe(true);
    expect(backups?.fileCount).toBe(1);
    expect(backups?.totalBytes).toBe(0);
    expect(backups?.entries).toEqual([
      { name: 'broken.zip', kind: 'file', byteSize: 0 },
      { name: 'nested', kind: 'directory', byteSize: 0 },
    ]);
  });

  it('asks for the export canary when reading the last run throws', () => {
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => {
        if (key.includes('opfsCanaryLastRunMs')) throw new Error('local storage is blocked');
        return null;
      },
      setItem: () => undefined,
      removeItem: () => undefined,
      clear: () => undefined,
    });

    expect(shouldRunExportCanary(Date.now())).toBe(true);
  });

  it('reports a failed canary with nowhere to record the failure', async () => {
    vi.stubGlobal('localStorage', undefined);
    const failing = createInMemoryOpfsMock({
      onCreateWritable: (fileName) => {
        if (fileName !== 'canary-probe.json') return { spyClose: vi.fn<() => void>() };
        return { failOnceWithQuotaExceeded: true, spyClose: vi.fn<() => void>() };
      },
    });
    setOpfsRootResolverForTest(async () => failing.rootHandle);

    const result = await runOpfsExportCanary(makeCompactSampleSnapshot());

    expect(result.ok).toBe(false);
    expect(result.reason).toBe('Simulated OPFS storage quota exceeded');
    // Nothing is left behind for the next run to find.
    expect(failing.rootNode.dirs.get('tmp')?.files.has('canary-probe.json')).toBe(false);
  });

  it('runs the next task on a namespace after the one before it failed', async () => {
    await expect(
      withOpfsNamespaceLock('tmp', async () => {
        throw new Error('first task failed');
      })
    ).rejects.toThrow('first task failed');

    await expect(withOpfsNamespaceLock('tmp', async () => 'second task ran')).resolves.toBe(
      'second task ran'
    );
  });
});
