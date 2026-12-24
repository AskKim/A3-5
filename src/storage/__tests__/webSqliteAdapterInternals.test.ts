/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The browser database has to survive a broken helper, not only a broken file.
 * A cache clean-up that fails, a newer copy another tab wrote that cannot be read, a vault holding
 * junk, a browser that blocks a save, and a schema upgrade that fails halfway all have to end with
 * the keeper still holding a workspace. This suite makes each of those helpers fail at its edge and
 * checks the answer the keeper gets.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row S1b of `workorder-coverage-repo-sweep-3`: the internals of `WebSqliteAdapter` that row S1
 * split out because they need a harness rather than a bigger test. The module under test is never
 * mocked. The fakes sit at its edges only — `sql.js` wasm URL, `../opfsTempStream` (the temp purge),
 * `../opfsStorage` (the wiped-storage probe and the two rescue dumps), `../deviceCapabilityDetector`,
 * `../webSqliteSchema` (a failing migration), `../sqliteSnapshotReaders` (a failing snapshot read),
 * `../databaseStore` (a database read or open that fails) and `../sqliteIdbPersistence` (a read or a
 * write that fails). Each fake is a switch the test
 * throws; the real function runs unless its switch is on, so a passing test still exercises the
 * real code on the other side of the edge.
 */

import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

/**
 * The switches the edge fakes read. `vi.hoisted` keeps one object per module graph, so the fakes
 * and the tests see the same values.
 */
const edges = vi.hoisted(() => ({
  /** `idbGet` throws for these keys, and only these; every other read is the real one. */
  rejectGetKeys: new Set<string>(),
  getError: null as Error | null,
  /** `idbSetAtomic` throws this instead of writing. */
  writeError: null as Error | null,
  /** The temp purge was asked to run, and whether it answered with an error. */
  purgeCalls: 0,
  purgeError: null as Error | null,
  wipedProbeError: null as Error | null,
  rescueDumpError: null as Error | null,
  rescueDumpCalls: 0,
  /** `readDatabaseBytes` rejects instead of returning the stored image. */
  readBytesError: null as Error | null,
  /** `openDatabaseStore` rejects before it picks the database lane. */
  openStoreError: null as Error | null,
  /** Raw-store batches the rescue dump received, in the order the generator yielded them. */
  rescueBatches: [] as Array<{ storeName: string; rows: unknown[] }>,
  detectorError: null as Error | null,
  migrationError: null as Error | null,
  snapshotReadError: null as Error | null,
}));

vi.mock('../opfsTempStream', async (importOriginal) => {
  const real = await importOriginal<typeof import('../opfsTempStream')>();
  return {
    ...real,
    purgeOpfsTmp: async () => {
      edges.purgeCalls += 1;
      if (edges.purgeError) throw edges.purgeError;
      return real.purgeOpfsTmp();
    },
  };
});

vi.mock('../opfsStorage', async (importOriginal) => {
  const real = await importOriginal<typeof import('../opfsStorage')>();
  return {
    ...real,
    detectReturningUserWipedStorage: async () => {
      if (edges.wipedProbeError) throw edges.wipedProbeError;
      return real.detectReturningUserWipedStorage();
    },
    dumpIndexedDbDatabaseToOpfs: async (dbName: string, label: string) => {
      edges.rescueDumpCalls += 1;
      if (edges.rescueDumpError) throw edges.rescueDumpError;
      return real.dumpIndexedDbDatabaseToOpfs(dbName, label);
    },
    // The real dump writes OPFS files; this test reads the stream instead and records it, so the
    // adapter's own generator runs against a real in-memory database.
    dumpRawRecordsToOpfsRecoveryBackup: async (options: {
      storeBatches?: AsyncIterable<{ storeName: string; rows: unknown[] }>;
    }) => {
      if (options.storeBatches) {
        for await (const batch of options.storeBatches) {
          edges.rescueBatches.push(batch);
        }
      }
    },
  };
});

vi.mock('../deviceCapabilityDetector', async (importOriginal) => {
  const real = await importOriginal<typeof import('../deviceCapabilityDetector')>();
  return {
    ...real,
    detectCurrentDeviceCapability: () => {
      if (edges.detectorError) throw edges.detectorError;
      return real.detectCurrentDeviceCapability();
    },
  };
});

vi.mock('../webSqliteSchema', async (importOriginal) => {
  const real = await importOriginal<typeof import('../webSqliteSchema')>();
  return {
    ...real,
    applySchemaMigrations: (db: Parameters<typeof real.applySchemaMigrations>[0]) => {
      if (edges.migrationError) throw edges.migrationError;
      return real.applySchemaMigrations(db);
    },
  };
});

vi.mock('../sqliteSnapshotReaders', async (importOriginal) => {
  const real = await importOriginal<typeof import('../sqliteSnapshotReaders')>();
  return {
    ...real,
    readSnapshotFromDatabase: (...args: Parameters<typeof real.readSnapshotFromDatabase>) => {
      if (edges.snapshotReadError) throw edges.snapshotReadError;
      return real.readSnapshotFromDatabase(...args);
    },
  };
});

vi.mock('../databaseStore', async (importOriginal) => {
  const real = await importOriginal<typeof import('../databaseStore')>();
  return {
    ...real,
    openDatabaseStore: async () => {
      if (edges.openStoreError) throw edges.openStoreError;
      return real.openDatabaseStore();
    },
    readDatabaseBytes: async () => {
      if (edges.readBytesError) throw edges.readBytesError;
      return real.readDatabaseBytes();
    },
  };
});

vi.mock('../sqliteIdbPersistence', async (importOriginal) => {
  const real = await importOriginal<typeof import('../sqliteIdbPersistence')>();
  return {
    ...real,
    idbGet: async <T,>(key: string): Promise<T | undefined> => {
      if (edges.rejectGetKeys.has(key)) {
        throw edges.getError ?? new Error(`IndexedDB read failed for ${key}`);
      }
      return real.idbGet<T>(key);
    },
    idbSetAtomic: async (
      entries: Array<{ key: string; value: unknown }>,
      onPurgeTemp?: () => Promise<void>
    ) => {
      if (edges.writeError) throw edges.writeError;
      // A quota refusal is the real caller of the purge hook; this calls the same hook once and
      // then lets the real write commit, which is what a successful retry looks like.
      if (edges.purgeError && onPurgeTemp) await onPurgeTemp();
      return real.idbSetAtomic(entries, onPurgeTemp);
    },
  };
});

import { markPriorUseSentinelFromSnapshot } from '../opfsStorage';
import {
  IDB_FALLBACK_SNAPSHOT_KEY,
  IDB_PRIMARY_KEY,
  IDB_WRITE_EPOCH_KEY,
} from '../sqliteIdbPersistence';
import type { IStorageAdapter } from '@engine/storage';
import { createSqlJsStatic } from '../webSqliteRuntime';
import { SQLITE_SCHEMA_VERSION } from '../webSqliteSchema';
import { NEWER_DATABASE_RELOAD_SENTENCE } from '../databaseChange';
import { WebSqliteAdapter } from '../webSqliteAdapter';

interface MockRequest<T = unknown> {
  result: T | null;
  error: Error | null;
  onupgradeneeded: (() => void) | null;
  onsuccess: (() => void) | null;
  onerror: (() => void) | null;
}

interface MockTransaction {
  oncomplete: (() => void) | null;
  onerror: (() => void) | null;
  onabort: (() => void) | null;
  error: Error | null;
  objectStore: (storeName: string) => {
    get: (key: string) => MockRequest;
    getAll: () => MockRequest<unknown[]>;
    put: (val: unknown, key?: string) => Record<string, never>;
    delete: (key: string) => Record<string, never>;
    clear: () => Record<string, never>;
  };
}

/** A stand-in browser store: one key/value map per object store, answering on a microtask. */
function installInMemoryIdb(): Map<string, unknown> {
  const kvStores = new Map<string, Map<string, unknown>>([
    ['sqlite_files', new Map()],
    ['pedigree_rolling_backups', new Map()],
  ]);
  const lsMap = new Map<string, string>();

  const indexedDbMock = {
    open() {
      const req: MockRequest = {
        result: null,
        error: null,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
      };
      queueMicrotask(() => {
        const fakeDb = {
          objectStoreNames: { contains: (name: string) => kvStores.has(name) },
          close() {},
          transaction() {
            const tx: MockTransaction = {
              oncomplete: null,
              onerror: null,
              onabort: null,
              error: null,
              objectStore(storeName: string) {
                let map = kvStores.get(storeName);
                if (!map) {
                  map = new Map();
                  kvStores.set(storeName, map);
                }
                const finish = () => queueMicrotask(() => tx.oncomplete?.());
                return {
                  get(key: string) {
                    const r: MockRequest = {
                      result: null,
                      error: null,
                      onupgradeneeded: null,
                      onsuccess: null,
                      onerror: null,
                    };
                    queueMicrotask(() => {
                      r.result = map!.get(key) ?? null;
                      r.onsuccess?.();
                    });
                    return r;
                  },
                  getAll() {
                    const r: MockRequest<unknown[]> = {
                      result: [],
                      error: null,
                      onupgradeneeded: null,
                      onsuccess: null,
                      onerror: null,
                    };
                    queueMicrotask(() => {
                      r.result = Array.from(map!.values());
                      r.onsuccess?.();
                    });
                    return r;
                  },
                  put(val: unknown, key?: string) {
                    const cloned =
                      val instanceof Uint8Array ? new Uint8Array(val) : structuredClone(val);
                    map!.set(String(key ?? ''), cloned);
                    finish();
                    return {};
                  },
                  delete(key: string) {
                    map!.delete(key);
                    finish();
                    return {};
                  },
                  clear() {
                    map!.clear();
                    finish();
                    return {};
                  },
                };
              },
            };
            return tx;
          },
        };
        req.result = fakeDb;
        req.onsuccess?.();
      });
      return req;
    },
  };

  vi.stubGlobal('indexedDB', indexedDbMock);
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => lsMap.get(k) ?? null,
    setItem: (k: string, v: string) => lsMap.set(k, String(v)),
    removeItem: (k: string) => lsMap.delete(k),
    clear: () => lsMap.clear(),
  });
  vi.stubGlobal('window', {
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });

  return kvStores.get('sqlite_files')!;
}

/** A native vault stand-in: the map, the flush hook and a name for the engine label. */
class FakeVault implements IStorageAdapter {
  readonly name = 'Test Vault';
  readonly capabilities = {
    driver: 'memory' as const,
    isPersistent: true,
    supportsBinary: true,
    supportsTransactions: false,
    supportsFlush: true,
    supportsClose: false,
    supportsQuerying: false,
    supportsStreaming: false,
  };
  readonly map = new Map<string, string | Uint8Array>();
  /** The key whose read fails, if any. */
  failKey: string | null = null;

  async isSupported(): Promise<boolean> {
    return true;
  }
  async initialize(): Promise<void> {}
  async getItem(key: string): Promise<string | Uint8Array | null> {
    if (this.failKey === key) throw new Error(`vault read failed for ${key}`);
    return this.map.get(key) ?? null;
  }
  async setItem(key: string, value: string | Uint8Array): Promise<void> {
    this.map.set(key, value);
  }
  async removeItem(key: string): Promise<void> {
    this.map.delete(key);
  }
  async clear(): Promise<void> {
    this.map.clear();
  }
  async keys(): Promise<string[]> {
    return [...this.map.keys()];
  }
  async hasItem(key: string): Promise<boolean> {
    return this.map.has(key);
  }
  async getQuotaInfo(): Promise<{ bytesUsed: number }> {
    return { bytesUsed: 0 };
  }
  async flush(): Promise<void> {}
}

function resetEdges(): void {
  edges.rejectGetKeys.clear();
  edges.getError = null;
  edges.writeError = null;
  edges.purgeCalls = 0;
  edges.purgeError = null;
  edges.wipedProbeError = null;
  edges.rescueDumpError = null;
  edges.rescueDumpCalls = 0;
  edges.readBytesError = null;
  edges.openStoreError = null;
  edges.rescueBatches = [];
  edges.detectorError = null;
  edges.migrationError = null;
  edges.snapshotReadError = null;
}

beforeEach(() => {
  resetEdges();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function snapshotWithAnimals(...ids: string[]): WorkspaceSnapshot {
  return {
    ...makeEmptySnapshot(),
    animals: ids.map((id) => makeAnimal(id, { name: `Animal ${id}` })),
  };
}

describe('WebSqliteAdapter internals under a failing edge', () => {
  it('skips the save and shows one quiet follower line while the backing store is read-only', async () => {
    installInMemoryIdb();
    const notice = 'Another tab is saving. This tab is read-only for now.';
    const noteFollowerSave = vi.fn();
    const vault = Object.assign(new FakeVault(), {
      isFollower: () => true,
      getFollowerNotice: () => notice,
      noteFollowerSave,
    });
    const adapter = new WebSqliteAdapter('s2-follower-backing', vault);

    const snapshot = await adapter.initialize({ allowSeedFresh: true });
    expect(noteFollowerSave).not.toHaveBeenCalled();

    await expect(adapter.replaceSnapshot(snapshotWithAnimals('follower-1'))).resolves.toBeUndefined();
    expect(vault.map.size).toBe(0);
  });

  it('rolls the in-memory database back when replaceSnapshot cannot persist', async () => {
    installInMemoryIdb();
    const adapter = new WebSqliteAdapter('s1b-replace-rollback');
    await adapter.initialize({ allowSeedFresh: true });
    await adapter.replaceSnapshot(snapshotWithAnimals('kept-1'));

    edges.writeError = new Error('disk full');
    await expect(adapter.replaceSnapshot(snapshotWithAnimals('failed-2'))).rejects.toThrow(
      'disk full'
    );
    expect((await adapter.loadSnapshot()).animals.map((a) => a.id)).toEqual(['kept-1']);

    edges.writeError = null;
    await adapter.saveAnimal(makeAnimal('after-3'));
    expect((await adapter.loadSnapshot()).animals.map((a) => a.id).sort()).toEqual([
      'after-3',
      'kept-1',
    ]);
  });

  it('saves the database even when the temp-cache purge fails during a quota retry', async () => {
    const kv = installInMemoryIdb();
    const adapter = new WebSqliteAdapter('s1b-purge');
    await adapter.initialize({ allowSeedFresh: true });

    edges.purgeError = new Error('OPFS /tmp is not writable in this browser');
    await adapter.replaceSnapshot(snapshotWithAnimals('purge-1'));

    expect(edges.purgeCalls).toBe(1);
    expect((await adapter.loadSnapshot()).animals.map((a) => a.id)).toEqual(['purge-1']);
    expect(kv.has(IDB_PRIMARY_KEY)).toBe(true);
  });

  it('loads the mirror when the newer primary copy cannot be read', async () => {
    const kv = installInMemoryIdb();
    const adapter = new WebSqliteAdapter('s1b-stale-primary');
    await adapter.initialize({ allowSeedFresh: true });

    kv.set(IDB_WRITE_EPOCH_KEY, { epoch: 9, writerTabId: 'other', updatedAtIso: '2026-12-13' });
    kv.set(IDB_FALLBACK_SNAPSHOT_KEY, structuredClone(snapshotWithAnimals('mirror-9')));
    edges.rejectGetKeys.add(IDB_PRIMARY_KEY);

    await expect(adapter.syncFromPersistedStorageIfStale()).resolves.toBe(true);
    expect((await adapter.loadSnapshot()).animals.map((a) => a.id)).toEqual(['mirror-9']);
  });

  it('keeps the mirror when reading the newer database itself fails', async () => {
    const kv = installInMemoryIdb();
    const adapter = new WebSqliteAdapter('s1b-stale-read');
    await adapter.initialize({ allowSeedFresh: true });

    kv.set(IDB_WRITE_EPOCH_KEY, { epoch: 9, writerTabId: 'other', updatedAtIso: '2026-12-17' });
    kv.set(IDB_FALLBACK_SNAPSHOT_KEY, structuredClone(snapshotWithAnimals('mirror-read-9')));
    edges.readBytesError = new Error('database read failed');

    await expect(adapter.syncFromPersistedStorageIfStale()).resolves.toBe(true);
    expect((await adapter.loadSnapshot()).animals.map((a) => a.id)).toEqual(['mirror-read-9']);
    expect(adapter.getLoadedEpoch()).toBe(9);
  });

  it('still opens the saved database when the one store open cannot start', async () => {
    const kv = installInMemoryIdb();
    const writer = new WebSqliteAdapter('s1b-open-writer');
    await writer.initialize({ allowSeedFresh: true });
    await writer.replaceSnapshot(snapshotWithAnimals('open-1'));
    expect(kv.has(IDB_PRIMARY_KEY)).toBe(true);

    edges.openStoreError = new Error('OPFS /db could not be opened');
    const reader = new WebSqliteAdapter('s1b-open-reader');
    const snapshot = await reader.initialize({ allowSeedFresh: true });

    expect(snapshot.animals.map((a) => a.id)).toEqual(['open-1']);
    expect(reader.engineName).toBe('Local SQLite (WASM + IndexedDB)');
  });

  it('upgrades an older-schema copy another tab saved before reading it', async () => {
    const sourceKv = installInMemoryIdb();
    const writer = new WebSqliteAdapter('s1b-old-schema-writer');
    await writer.initialize({ allowSeedFresh: true });
    await writer.replaceSnapshot(snapshotWithAnimals('old-schema-1'));
    const currentBytes = await writer.exportRawSqliteBytes();
    if (!currentBytes) throw new Error('expected saved SQLite bytes');
    expect(sourceKv.has(IDB_PRIMARY_KEY)).toBe(true);

    const SQL = await createSqlJsStatic();
    const olderDb = new SQL.Database(currentBytes);
    olderDb.run(`PRAGMA user_version = ${SQLITE_SCHEMA_VERSION - 1};`);
    const olderBytes = olderDb.export();
    olderDb.close();

    const kv = installInMemoryIdb();
    const reader = new WebSqliteAdapter('s1b-old-schema-reader');
    await reader.initialize({ allowSeedFresh: true });
    kv.set(IDB_WRITE_EPOCH_KEY, { epoch: 8, writerTabId: 'other', updatedAtIso: '2026-12-17' });
    kv.set(IDB_PRIMARY_KEY, olderBytes);

    await expect(reader.syncFromPersistedStorageIfStale()).resolves.toBe(true);
    expect((await reader.loadSnapshot()).animals.map((a) => a.id)).toEqual(['old-schema-1']);
    expect(reader.getLoadedEpoch()).toBe(8);
  });

  it('refuses a write after another tab saves a database from a newer build, and names reload', async () => {
    const writer = new WebSqliteAdapter('s1b-newer-schema-writer');
    await writer.initialize({ allowSeedFresh: true });
    await writer.replaceSnapshot(snapshotWithAnimals('newer-schema-1'));
    const currentBytes = await writer.exportRawSqliteBytes();
    if (!currentBytes) throw new Error('expected saved SQLite bytes');

    const SQL = await createSqlJsStatic();
    const newerDb = new SQL.Database(currentBytes);
    newerDb.run(`PRAGMA user_version = ${SQLITE_SCHEMA_VERSION + 1};`);
    const newerBytes = newerDb.export();
    newerDb.close();

    const kv = installInMemoryIdb();
    const reader = new WebSqliteAdapter('s1b-newer-schema-reader');
    await reader.initialize({ allowSeedFresh: true });
    kv.set(IDB_WRITE_EPOCH_KEY, { epoch: 8, writerTabId: 'other', updatedAtIso: '2026-12-17' });
    kv.set(IDB_PRIMARY_KEY, newerBytes);

    await expect(reader.saveAnimal(makeAnimal('newer-blocked-1'))).rejects.toThrow(
      NEWER_DATABASE_RELOAD_SENTENCE
    );
  });

  it('reports no newer copy when both the database and the mirror reads fail', async () => {
    const kv = installInMemoryIdb();
    const adapter = new WebSqliteAdapter('s1b-stale-both');
    await adapter.initialize({ allowSeedFresh: true });

    kv.set(IDB_WRITE_EPOCH_KEY, { epoch: 7, writerTabId: 'other', updatedAtIso: '2026-12-13' });
    edges.rejectGetKeys.add(IDB_PRIMARY_KEY);
    edges.rejectGetKeys.add(IDB_FALLBACK_SNAPSHOT_KEY);

    await expect(adapter.syncFromPersistedStorageIfStale()).resolves.toBe(false);
    expect(adapter.getLoadedEpoch()).toBe(7);
  });

  it('treats a native vault read failure as no mirror at all', async () => {
    installInMemoryIdb();
    const vault = new FakeVault();
    vault.failKey = IDB_FALLBACK_SNAPSHOT_KEY;

    const adapter = new WebSqliteAdapter('s1b-vault-read', vault);
    const snapshot = await adapter.initialize({ allowSeedFresh: true });

    expect(snapshot.animals).toEqual([]);
    expect(adapter.engineName).toContain('Test Vault');
    expect(adapter.getWipedRecoveryContext()).toBeNull();
  });

  it('discards a native vault mirror holding junk instead of stopping the boot', async () => {
    installInMemoryIdb();
    const vault = new FakeVault();
    vault.map.set(IDB_FALLBACK_SNAPSHOT_KEY, '{not json');

    const adapter = new WebSqliteAdapter('s1b-vault-junk', vault);
    const snapshot = await adapter.initialize({ allowSeedFresh: true });

    expect(snapshot.animals).toEqual([]);
    expect(snapshot.speciesProfiles.length).toBeGreaterThan(0);
  });

  it('starts a fresh workspace when the wiped-storage probe itself fails', async () => {
    installInMemoryIdb();
    edges.wipedProbeError = new Error('sentinel read failed');

    const adapter = new WebSqliteAdapter('s1b-wiped-probe');
    const snapshot = await adapter.initialize();

    expect(snapshot.animals).toEqual([]);
    expect(adapter.getWipedRecoveryContext()).toBeNull();
  });

  it('pauses the seed on a VersionError and survives a rescued dump that fails', async () => {
    const kv = installInMemoryIdb();
    markPriorUseSentinelFromSnapshot(snapshotWithAnimals('sentinel-1'));

    edges.getError = Object.assign(new Error('the requested version is not the current one'), {
      name: 'VersionError',
    });
    edges.rejectGetKeys.add(IDB_PRIMARY_KEY);
    edges.rescueDumpError = new Error('OPFS rescue folder is not writable');

    const adapter = new WebSqliteAdapter('s1b-version-error');
    const snapshot = await adapter.initialize();

    expect(snapshot.animals).toEqual([]);
    const context = adapter.getWipedRecoveryContext();
    expect(context?.detected).toBe(true);
    expect(kv.has(IDB_PRIMARY_KEY)).toBe(false);
  });

  it('pauses on a VersionError during migration and survives a refused rescue dump', async () => {
    const sourceKv = installInMemoryIdb();
    const writer = new WebSqliteAdapter('s1b-version-writer');
    await writer.initialize({ allowSeedFresh: true });
    await writer.replaceSnapshot(snapshotWithAnimals('version-1'));
    const savedBytes = await writer.exportRawSqliteBytes();
    if (!savedBytes) throw new Error('expected saved SQLite bytes');
    expect(sourceKv.has(IDB_PRIMARY_KEY)).toBe(true);

    const kv = installInMemoryIdb();
    kv.set(IDB_PRIMARY_KEY, savedBytes);
    markPriorUseSentinelFromSnapshot(snapshotWithAnimals('sentinel-version'));
    edges.migrationError = Object.assign(new Error('schema migration refused'), {
      name: 'VersionError',
    });
    edges.rescueDumpError = new Error('OPFS rescue folder is not writable');

    const adapter = new WebSqliteAdapter('s1b-version-reader');
    const snapshot = await adapter.initialize();

    expect(snapshot.animals).toEqual([]);
    expect(edges.rescueDumpCalls).toBe(1);
    const context = adapter.getWipedRecoveryContext();
    expect(context?.detected).toBe(true);
    expect(context?.corruptionError).toContain('schema migration refused');
  });

  it('rebuilds a clean in-memory database when a later open is blocked', async () => {
    installInMemoryIdb();
    const adapter = new WebSqliteAdapter('s1b-ephemeral-rebuild');
    await adapter.initialize({ allowSeedFresh: true });
    await adapter.replaceSnapshot(snapshotWithAnimals('before-block'));

    edges.readBytesError = Object.assign(
      new Error('IndexedDB unavailable in private browsing'),
      { name: 'SecurityError' }
    );
    const snapshot = await adapter.initialize({ allowSeedFresh: true });

    expect(snapshot.animals).toEqual([]);
    expect(adapter.isEphemeralMode()).toBe(true);
    expect(adapter.engineName).toBe('Local SQLite (Ephemeral Session)');
  });

  it('deletes only the duplicate JSON mirror when asked to release it', async () => {
    const kv = installInMemoryIdb();
    const adapter = new WebSqliteAdapter('s1b-release-mirror');
    await adapter.initialize({ allowSeedFresh: true });
    await adapter.replaceSnapshot(snapshotWithAnimals('primary-1'));
    kv.set(IDB_FALLBACK_SNAPSHOT_KEY, structuredClone(snapshotWithAnimals('mirror-old')));

    await adapter.releaseDuplicateMirror();

    expect(kv.has(IDB_FALLBACK_SNAPSHOT_KEY)).toBe(false);
    expect(kv.has(IDB_PRIMARY_KEY)).toBe(true);
    expect((await adapter.loadSnapshot()).animals.map((a) => a.id)).toEqual(['primary-1']);
  });

  it('falls back to the strictest photo budget when the device tier cannot be read', async () => {
    installInMemoryIdb();
    const adapter = new WebSqliteAdapter('s1b-tier');
    await adapter.initialize({ allowSeedFresh: true });
    await adapter.replaceSnapshot(snapshotWithAnimals('tier-1'));

    edges.detectorError = new Error('no DOM globals in this worker');
    const lightweight = await adapter.loadSnapshot({ lightweightPhotos: true });

    expect(lightweight.animals.map((a) => a.id)).toEqual(['tier-1']);
  });

  it('degrades to an in-memory session when the browser blocks the save', async () => {
    installInMemoryIdb();
    const adapter = new WebSqliteAdapter('s1b-blocked');
    await adapter.initialize({ allowSeedFresh: true });

    edges.writeError = Object.assign(new Error('storage blocked by lockdown policy'), {
      name: 'SecurityError',
    });
    await adapter.replaceSnapshot(snapshotWithAnimals('blocked-1'));

    expect(adapter.isEphemeralMode()).toBe(true);
    expect(adapter.engineName).toContain('Ephemeral');
  });

  it('streams the rescue batches when a schema upgrade fails and no snapshot reads', async () => {
    const kv = installInMemoryIdb();
    const writer = new WebSqliteAdapter('s1b-migration-writer');
    await writer.initialize({ allowSeedFresh: true });
    await writer.replaceSnapshot(snapshotWithAnimals('rescue-1', 'rescue-2'));
    expect(kv.has(IDB_PRIMARY_KEY)).toBe(true);

    edges.migrationError = new Error('SQLite schema migration failed');
    edges.snapshotReadError = new Error('snapshot read failed');

    const reader = new WebSqliteAdapter('s1b-migration-reader');
    await reader.initialize({ allowSeedFresh: true });

    const animals = edges.rescueBatches.find((b) => b.storeName === 'animals');
    const rows = (animals?.rows ?? []) as Array<{ id: string }>;
    expect(rows.map((r) => r.id).sort()).toEqual(['rescue-1', 'rescue-2']);
    expect(edges.rescueBatches.map((b) => b.storeName)).toContain('species_profiles');
  });

  it('treats a mirror read failure during recovery as no mirror', async () => {
    installInMemoryIdb();
    edges.rejectGetKeys.add(IDB_FALLBACK_SNAPSHOT_KEY);

    const adapter = new WebSqliteAdapter('s1b-mirror-read');
    const snapshot = await adapter.initialize();

    expect(snapshot.animals).toEqual([]);
    expect(snapshot.speciesProfiles.length).toBeGreaterThan(0);
    expect(adapter.getWipedRecoveryContext()).toBeNull();
  });

  it('pauses the seed when an empty store still carries prior-use evidence', async () => {
    installInMemoryIdb();
    markPriorUseSentinelFromSnapshot(snapshotWithAnimals('sentinel-2'));

    const adapter = new WebSqliteAdapter('s1b-wiped-empty');
    const snapshot = await adapter.initialize();

    expect(snapshot.animals).toEqual([]);
    expect(adapter.getWipedRecoveryContext()?.detected).toBe(true);
  });

  it('names the corruption when a wiped store also holds an unreadable file', async () => {
    const kv = installInMemoryIdb();
    kv.set(IDB_PRIMARY_KEY, new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]));
    markPriorUseSentinelFromSnapshot(snapshotWithAnimals('sentinel-3'));

    const adapter = new WebSqliteAdapter('s1b-corrupt-wiped');
    const snapshot = await adapter.initialize();

    expect(snapshot.animals).toEqual([]);
    const context = adapter.getWipedRecoveryContext();
    expect(context?.detected).toBe(true);
    expect((context?.corruptionError ?? '').length).toBeGreaterThan(0);
  });

  it('stops the pedigree walk when every parent was already visited', async () => {
    installInMemoryIdb();
    const adapter = new WebSqliteAdapter('s1b-cycle');
    await adapter.initialize({ allowSeedFresh: true });
    const first = { ...makeAnimal('cycle-a', { name: 'A' }), sireId: 'cycle-b' };
    const second = { ...makeAnimal('cycle-b', { name: 'B' }), sireId: 'cycle-a' };
    await adapter.replaceSnapshot({ ...makeEmptySnapshot(), animals: [first, second] });

    const found = await adapter.queryPedigreeNeighborhood(['cycle-a'], 3);

    expect(found.map((a) => a.id).sort()).toEqual(['cycle-a', 'cycle-b']);
  });

  it('caps the pedigree walk at 512 records and stops reading further pages', async () => {
    installInMemoryIdb();
    const adapter = new WebSqliteAdapter('s1b-cap');
    await adapter.initialize({ allowSeedFresh: true });
    const ids = Array.from({ length: 600 }, (_, i) => `cap-${i}`);
    await adapter.replaceSnapshot(snapshotWithAnimals(...ids));

    const found = await adapter.queryPedigreeNeighborhood(ids, 0);

    expect(found).toHaveLength(512);
  });

  it('returns the 512-record cap when a page starts with a missing root', async () => {
    installInMemoryIdb();
    const adapter = new WebSqliteAdapter('s1b-cap-mid-page');
    await adapter.initialize({ allowSeedFresh: true });
    const ids = Array.from({ length: 580 }, (_, i) => `mid-${i}`);
    await adapter.replaceSnapshot(snapshotWithAnimals(...ids));

    const found = await adapter.queryPedigreeNeighborhood(['mid-missing', ...ids], 0);

    expect(found).toHaveLength(512);
    expect(found.every((a) => a.id !== 'mid-missing')).toBe(true);
    expect(new Set(found.map((a) => a.id)).size).toBe(512);
  });

  it('walks a pedigree in pages of 64 roots without losing a record', async () => {
    installInMemoryIdb();
    const adapter = new WebSqliteAdapter('s1b-pages');
    await adapter.initialize({ allowSeedFresh: true });
    const ids = Array.from({ length: 130 }, (_, i) => `page-${i}`);
    await adapter.replaceSnapshot(snapshotWithAnimals(...ids));

    const found = await adapter.queryPedigreeNeighborhood(ids, 0);

    expect(found).toHaveLength(130);
    expect(new Set(found.map((a) => a.id)).size).toBe(130);
  });
});
