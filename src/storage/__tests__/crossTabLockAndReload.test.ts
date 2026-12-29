/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Animal, WorkspaceSnapshot } from '../../domain/models';
import { SyncOperation } from '../../domain/syncOutbox';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

const schemaMock = vi.hoisted(() => ({ failOnce: false }));

// The real migrations run everywhere; one test flips this flag so the open path meets a failing
// migration exactly once, the way a damaged upgrade does in the field.
vi.mock('../webSqliteSchema', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../webSqliteSchema')>();
  return {
    ...actual,
    applySchemaMigrations: (db: Parameters<typeof actual.applySchemaMigrations>[0]) => {
      if (schemaMock.failOnce) {
        schemaMock.failOnce = false;
        throw new Error('Simulated schema migration failure');
      }
      return actual.applySchemaMigrations(db);
    },
  };
});

import {
  appendSyncConflictsToIdb,
  appendSyncOperationsToIdb,
  clearAllSyncStateInIdb,
  DB_WRITE_EPOCH_LS_KEY,
  loadAllSyncConflictsFromIdb,
  loadAllSyncOperationsFromIdb,
  loadSyncCheckpointFromIdb,
  publishCrossTabDbCommit,
  saveSyncCheckpointToIdb,
  subscribeCrossTabDbCommits,
  TAB_SYNC_CHANNEL_NAME,
  writeWipeTombstone,
} from '../localSyncChannels';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { listRollingSnapshotBackups, saveRollingSnapshotBackup } from '../storageProtection';
import { WebSqliteAdapter } from '../webSqliteAdapter';
import { IDB_WRITE_EPOCH_KEY } from '../sqliteIdbPersistence';

interface SharedMockIdbEnv {
  kvStores: Map<string, Map<string, unknown>>;
  keyPathStores: Map<string, Map<string, Record<string, any>>>;
}

function installSharedIdbAndWebLocks(options?: { withBroadcastChannel?: boolean; withWebLocks?: boolean }) {
  const env: SharedMockIdbEnv = {
    kvStores: new Map([
      ['sqlite_files', new Map()],
      ['pedigree_rolling_backups', new Map()],
    ]),
    keyPathStores: new Map([
      ['snapshots', new Map()],
      ['sync_outbox', new Map()],
      ['sync_conflicts', new Map()],
      ['sync_handles', new Map()],
      ['sync_checkpoints', new Map()],
    ]),
  };

  const getKvMap = (name: string) => {
    let m = env.kvStores.get(name);
    if (!m) {
      m = new Map();
      env.kvStores.set(name, m);
    }
    return m;
  };

  const getKpMap = (name: string) => {
    let m = env.keyPathStores.get(name);
    if (!m) {
      m = new Map();
      env.keyPathStores.set(name, m);
    }
    return m;
  };

  const keyPathForStore = (storeName: string): string => {
    if (storeName === 'sync_outbox') return 'op_id';
    if (storeName === 'sync_conflicts') return 'conflict_id';
    if (storeName === 'sync_checkpoints') return 'taskId';
    return 'key';
  };

  const indexedDbMock = {
    open(dbName: string) {
      const req: any = { result: null, error: null, onupgradeneeded: null, onsuccess: null, onerror: null };
      queueMicrotask(() => {
        const fakeDb = {
          objectStoreNames: {
            contains: (name: string) => env.kvStores.has(name) || env.keyPathStores.has(name),
          },
          close() {},
          transaction(storeNames: string | string[]) {
            const names = Array.isArray(storeNames) ? storeNames : [storeNames];
            const tx: any = {
              oncomplete: null,
              onerror: null,
              onabort: null,
              error: null,
              objectStore(storeName: string) {
                const isKeyPath = dbName === 'pedigree_sync_v1' || env.keyPathStores.has(storeName);
                const finishTxSoon = () => {
                  queueMicrotask(() => tx.oncomplete?.());
                };
                if (isKeyPath) {
                  const map = getKpMap(storeName);
                  const kp = keyPathForStore(storeName);
                  return {
                    get(key: string) {
                      const r: any = { result: undefined, onsuccess: null, onerror: null };
                      queueMicrotask(() => {
                        r.result = map.get(key);
                        r.onsuccess?.();
                        if (names.length > 0) finishTxSoon();
                      });
                      return r;
                    },
                    getAll() {
                      const r: any = { result: [], onsuccess: null, onerror: null };
                      queueMicrotask(() => {
                        r.result = Array.from(map.values());
                        r.onsuccess?.();
                      });
                      return r;
                    },
                    put(val: Record<string, any>) {
                      const id = String(val?.[kp] ?? '');
                      if (id) map.set(id, { ...val });
                      finishTxSoon();
                      return {};
                    },
                    delete(key: string) {
                      map.delete(key);
                      finishTxSoon();
                      return {};
                    },
                    clear() {
                      map.clear();
                      finishTxSoon();
                      return {};
                    },
                    openCursor() {
                      const r: any = { result: null, onsuccess: null, onerror: null };
                      const values = Array.from(map.values());
                      let idx = 0;
                      const step = () => {
                        queueMicrotask(() => {
                          if (idx < values.length) {
                            const currentVal = values[idx++];
                            r.result = {
                              value: currentVal,
                              continue: step,
                            };
                          } else {
                            r.result = null;
                          }
                          r.onsuccess?.();
                        });
                      };
                      step();
                      return r;
                    },
                  };
                }

                const map = getKvMap(storeName);
                return {
                  get(key: string) {
                    const r: any = { result: undefined, onsuccess: null, onerror: null };
                    queueMicrotask(() => {
                      r.result = map.get(key);
                      r.onsuccess?.();
                    });
                    return r;
                  },
                  getAll() {
                    const r: any = { result: [], onsuccess: null, onerror: null };
                    queueMicrotask(() => {
                      r.result = Array.from(map.values());
                      r.onsuccess?.();
                    });
                    return r;
                  },
                  put(val: unknown, key: string) {
                    const cloned = val instanceof Uint8Array ? new Uint8Array(val) : structuredClone(val);
                    map.set(key, cloned);
                    finishTxSoon();
                    return {};
                  },
                  delete(key: string) {
                    map.delete(key);
                    finishTxSoon();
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

  // True mutual-exclusion Web Locks mock recording max concurrency per lock name
  const lockQueues = new Map<string, Promise<void>>();
  const activeHolders = new Map<string, number>();
  const maxConcurrency = new Map<string, number>();

  const locksMock = {
    request<T>(name: string, _opts: { mode?: string }, callback: () => Promise<T>): Promise<T> {
      const prev = lockQueues.get(name) ?? Promise.resolve();
      const next = prev.catch(() => undefined).then(async () => {
        const curr = (activeHolders.get(name) ?? 0) + 1;
        activeHolders.set(name, curr);
        maxConcurrency.set(name, Math.max(maxConcurrency.get(name) ?? 0, curr));
        try {
          return await callback();
        } finally {
          activeHolders.set(name, (activeHolders.get(name) ?? 1) - 1);
        }
      });
      lockQueues.set(
        name,
        next.then(
          () => undefined,
          () => undefined
        )
      );
      return next;
    },
  };

  // localStorage + storage event dispatcher
  const lsMap = new Map<string, string>();
  const storageListeners = new Set<(ev: StorageEvent) => void>();
  const winMock = {
    addEventListener(type: string, cb: any) {
      if (type === 'storage') storageListeners.add(cb);
    },
    removeEventListener(type: string, cb: any) {
      if (type === 'storage') storageListeners.delete(cb);
    },
    dispatchStorageEvent(key: string, newValue: string | null) {
      const ev = { key, newValue } as StorageEvent;
      for (const cb of storageListeners) {
        cb(ev);
      }
    },
  };
  const lsMock = {
    getItem: (k: string) => lsMap.get(k) ?? null,
    setItem: (k: string, v: string) => {
      lsMap.set(k, String(v));
    },
    removeItem: (k: string) => {
      lsMap.delete(k);
    },
    clear: () => lsMap.clear(),
  };

  // BroadcastChannel mock shared across instances
  const bcInstances = new Set<MockBroadcastChannel>();
  class MockBroadcastChannel {
    private listeners = new Set<(ev: MessageEvent) => void>();
    constructor(public readonly name: string) {
      bcInstances.add(this);
    }
    addEventListener(type: string, cb: (ev: MessageEvent) => void) {
      if (type === 'message') this.listeners.add(cb);
    }
    removeEventListener(type: string, cb: (ev: MessageEvent) => void) {
      if (type === 'message') this.listeners.delete(cb);
    }
    postMessage(data: unknown) {
      for (const peer of bcInstances) {
        if (peer === this || peer.name !== this.name) continue;
        for (const cb of peer.listeners) {
          cb({ data } as MessageEvent);
        }
      }
    }
    close() {
      bcInstances.delete(this);
      this.listeners.clear();
    }
  }

  vi.stubGlobal('indexedDB', indexedDbMock);
  vi.stubGlobal('localStorage', lsMock);
  vi.stubGlobal('window', winMock);
  vi.stubGlobal('navigator', options?.withWebLocks === false ? {} : { locks: locksMock });
  if (options?.withBroadcastChannel === false) {
    vi.stubGlobal('BroadcastChannel', undefined);
  } else {
    vi.stubGlobal('BroadcastChannel', MockBroadcastChannel);
  }

  return { env, lsMap, maxConcurrency, winMock };
}

function makeTestAnimal(id: string, name: string, species = 'Rabbit'): Animal {
  const now = '2026-04-01T12:00:00.000Z';
  return {
    id,
    tattoo: id.toUpperCase(),
    name,
    species,
    breed: 'Rex',
    variety: 'Castor',
    sex: 'Male',
    status: 'Active',
    archived: false,
    needsAttention: false,
    ignoredConflicts: [],
    birthDateIso: '2025-05-01',
    weightGrams: 3400,
    genotype: [],
    genotypeRaw: '',
    rufusLevel: '',
    suspectedCarrierOf: [],
    confirmedCarrierOf: [],
    clearedCarrierOf: [],
    registrationNumber: '',
    grandChampionNumber: '',
    legsCount: 0,
    cageLocation: 'R-1',
    breederName: 'Copper Creek',
    ownerName: 'Copper Creek',
    ownershipType: 'Owned',
    culled: false,
    cullDateIso: '',
    cullReason: '',
    deceasedDateIso: '',
    deathCause: '',
    soldDateIso: '',
    salePriceCents: 0,
    purchaseCostCents: 0,
    buyerName: '',
    sireId: '',
    damId: '',
    notes: '',
    createdAt: now,
    updatedAt: now,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Cross-Tab Web Locks, Stale WASM Reload & Silent Commit Sync', () => {
  it('prevents Tab B with stale WASM DB from overwriting Tab A committed writes and syncs reads via epoch', async () => {
    const { env, maxConcurrency } = installSharedIdbAndWebLocks();

    const adapterA = new WebSqliteAdapter('tab-a');
    const adapterB = new WebSqliteAdapter('tab-b');

    const initA = await adapterA.initialize({ lightweightPhotos: true });
    const initB = await adapterB.initialize({ lightweightPhotos: true });
    // A fresh install boots an empty workspace (IMP-447): no automatic sample seed any more.
    expect(initA.animals).toEqual([]);
    expect(initB.animals).toEqual([]);
    expect(adapterA.getLoadedEpoch()).toBe(1);
    expect(adapterB.getLoadedEpoch()).toBe(1);

    // Tab A writes Animal Alpha -> bumps epoch to 2
    const animalAlpha = makeTestAnimal('cross-tab-alpha', 'Cross Tab Alpha');
    await adapterA.saveAnimal(animalAlpha);
    expect(adapterA.getLoadedEpoch()).toBe(2);
    expect(adapterB.getLoadedEpoch()).toBe(1); // Tab B has NOT reloaded yet

    // Tab B (holding stale epoch 1 WASM DB) writes Animal Beta -> must reload Alpha from IDB BEFORE mutating!
    const animalBeta = makeTestAnimal('cross-tab-beta', 'Cross Tab Beta');
    await adapterB.saveAnimal(animalBeta);
    expect(adapterB.getLoadedEpoch()).toBe(3);

    // Verify both Alpha and Beta exist in Tab B AND in Tab A when Tab A calls loadSnapshot()
    const snapFromB: WorkspaceSnapshot = await adapterB.loadSnapshot({ lightweightPhotos: true });
    expect(snapFromB.animals.some((a) => a.id === 'cross-tab-alpha')).toBe(true);
    expect(snapFromB.animals.some((a) => a.id === 'cross-tab-beta')).toBe(true);

    const snapFromA: WorkspaceSnapshot = await adapterA.loadSnapshot({ lightweightPhotos: true });
    expect(adapterA.getLoadedEpoch()).toBe(3);
    expect(snapFromA.animals.some((a) => a.id === 'cross-tab-alpha')).toBe(true);
    expect(snapFromA.animals.some((a) => a.id === 'cross-tab-beta')).toBe(true);

    const epochMeta = env.kvStores.get('sqlite_files')?.get(IDB_WRITE_EPOCH_KEY) as {
      epoch: number;
      writerTabId: string;
    };
    expect(epochMeta.epoch).toBe(3);
    expect(epochMeta.writerTabId).toBe('tab-b');
    expect(maxConcurrency.get('pedigree_db_write_v1')).toBe(1);
  });

  it('without Web Locks refuses a stale whole-snapshot write and keeps the newer tab rows', async () => {
    installSharedIdbAndWebLocks({ withWebLocks: false });
    const adapterA = new WebSqliteAdapter('tab-no-locks-a');
    const adapterB = new WebSqliteAdapter('tab-no-locks-b');
    await adapterA.initialize({ lightweightPhotos: true });
    await adapterB.initialize({ lightweightPhotos: true });

    await adapterA.saveAnimal(makeTestAnimal('no-locks-a', 'From Tab A'));
    await expect(
      adapterB.replaceSnapshot(makeEmptySnapshot({ animals: [makeTestAnimal('no-locks-b', 'From Tab B')] }))
    ).rejects.toThrow(/A newer copy of your records was saved in another tab.*Reload this tab before editing/);

    const afterRefusal = await adapterA.loadSnapshot({ lightweightPhotos: true });
    expect(afterRefusal.animals.map((a) => a.id)).toContain('no-locks-a');

    // A reload reads the newer epoch; the retry then goes through.
    const reloadedB = new WebSqliteAdapter('tab-no-locks-b-reloaded');
    await reloadedB.initialize({ lightweightPhotos: true });
    await reloadedB.replaceSnapshot(
      makeEmptySnapshot({ animals: [makeTestAnimal('no-locks-b', 'From Tab B')] })
    );
    const afterRetry = await adapterA.loadSnapshot({ lightweightPhotos: true });
    expect(afterRetry.animals.map((a) => a.id)).toContain('no-locks-b');
  });

  it('refuses a stale tab save after a factory wipe in another tab (audit #1 finding 6)', async () => {
    installSharedIdbAndWebLocks();
    const reload = vi.fn();
    vi.stubGlobal('window', { location: { replace: reload, reload: vi.fn() } });
    try {
      const adapterA = new WebSqliteAdapter('tab-wipe-a');
      const adapterB = new WebSqliteAdapter('tab-wipe-b');
      await adapterA.initialize({ lightweightPhotos: true });
      await adapterB.initialize({ lightweightPhotos: true });
      await adapterA.saveAnimal(makeTestAnimal('before-wipe', 'Before Wipe'));

      // Tab A erases everything: the tombstone is the signal tab B must obey even though it
      // missed the broadcast (asleep tab). Its next save must not resurrect the herd.
      writeWipeTombstone();
      await expect(
        adapterB.saveAnimal(makeTestAnimal('resurrected', 'Resurrected'))
      ).rejects.toThrow(/erased in another tab/i);
      expect(reload).toHaveBeenCalled();

      // A tab booted after the wipe records the tombstone and saves normally.
      const adapterC = new WebSqliteAdapter('tab-after-wipe');
      await adapterC.initialize({ lightweightPhotos: true });
      await adapterC.saveAnimal(makeTestAnimal('fresh-start', 'Fresh Start'));
      const snap = await adapterC.loadSnapshot({ lightweightPhotos: true });
      expect(snap.animals.some((a) => a.id === 'fresh-start')).toBe(true);
      expect(snap.animals.some((a) => a.id === 'resurrected')).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  // The adapter is a writer, not a conflict engine: it stores what it is given, after syncing the
  // image. That is why the refusal lives in the store's save (`twoTabsSameAnimal.test.ts`), which
  // compares the version this tab loaded with the version on the device before it writes.
  it('stores the later write when two tabs edit the same animal directly at the adapter', async () => {
    installSharedIdbAndWebLocks();

    const adapterA = new WebSqliteAdapter('tab-a');
    const adapterB = new WebSqliteAdapter('tab-b');
    await adapterA.initialize({ lightweightPhotos: true });
    await adapterB.initialize({ lightweightPhotos: true });

    // One animal, saved by tab A and open in both tabs.
    await adapterA.saveAnimal(makeTestAnimal('shared-1', 'Shared Original'));

    // Tab A renames it. Tab B still holds its own copy and has not reloaded.
    await adapterA.saveAnimal(makeTestAnimal('shared-1', 'Renamed In A'));
    expect(adapterB.getLoadedEpoch()).toBe(1);

    // Tab B renames the same animal from its stale copy. It syncs the saved image first, so tab A's
    // other rows survive, but the record itself is tab B's. A keeper never reaches this path: the
    // store refuses the same save when the record moved on since the tab loaded it.
    await adapterB.saveAnimal(makeTestAnimal('shared-1', 'Renamed In B'));

    // Tab A then adds a different animal. The sync before that write must carry tab B's rename.
    await adapterA.saveAnimal(makeTestAnimal('other-1', 'Added In A Afterward'));

    const finalA = await adapterA.loadSnapshot({ lightweightPhotos: true });
    const finalB = await adapterB.loadSnapshot({ lightweightPhotos: true });

    // One row for the animal in both tabs, and it is the later save's version.
    expect(finalA.animals.filter((animal) => animal.id === 'shared-1')).toHaveLength(1);
    expect(finalB.animals.filter((animal) => animal.id === 'shared-1')).toHaveLength(1);
    expect(finalA.animals.find((animal) => animal.id === 'shared-1')?.name).toBe('Renamed In B');
    expect(finalB.animals.find((animal) => animal.id === 'shared-1')?.name).toBe('Renamed In B');

    // Neither tab's other work was dropped on the way.
    expect(finalA.animals.some((animal) => animal.id === 'other-1')).toBe(true);
    expect(finalB.animals.some((animal) => animal.id === 'other-1')).toBe(true);
  });

  it('serializes simultaneous Promise.all writes from two tabs without dropping either animal', async () => {
    const { maxConcurrency } = installSharedIdbAndWebLocks();

    const adapterA = new WebSqliteAdapter('tab-a');
    const adapterB = new WebSqliteAdapter('tab-b');
    await adapterA.initialize({ lightweightPhotos: true });
    await adapterB.initialize({ lightweightPhotos: true });

    const a1 = makeTestAnimal('race-animal-1', 'Race One');
    const a2 = makeTestAnimal('race-animal-2', 'Race Two');

    await Promise.all([adapterA.saveAnimal(a1), adapterB.saveAnimal(a2)]);

    const finalA = await adapterA.loadSnapshot({ lightweightPhotos: true });
    const finalB = await adapterB.loadSnapshot({ lightweightPhotos: true });

    expect(finalA.animals.some((a) => a.id === 'race-animal-1')).toBe(true);
    expect(finalA.animals.some((a) => a.id === 'race-animal-2')).toBe(true);
    expect(finalB.animals.some((a) => a.id === 'race-animal-1')).toBe(true);
    expect(finalB.animals.some((a) => a.id === 'race-animal-2')).toBe(true);
    expect(maxConcurrency.get('pedigree_db_write_v1')).toBe(1);
  });

  it('delivers remote commits silently once per epoch, ignores self-tab commits, and falls back to storage events for ES2018 Safari', () => {
    const { winMock } = installSharedIdbAndWebLocks({ withBroadcastChannel: true });

    const deliveredForB: Array<{ epoch: number; writerTabId: string }> = [];
    const unsubscribeB = subscribeCrossTabDbCommits(
      (ev) => {
        deliveredForB.push({ epoch: ev.epoch, writerTabId: ev.writerTabId });
      },
      { selfTabId: 'tab-b' }
    );

    // Self-tab commit is ignored
    const selfPayload = publishCrossTabDbCommit({ epoch: 10, writerTabId: 'tab-b', reason: 'self' });
    winMock.dispatchStorageEvent(DB_WRITE_EPOCH_LS_KEY, JSON.stringify(selfPayload));
    expect(deliveredForB).toHaveLength(0);

    // Remote commit from Tab A -> BroadcastChannel delivers epoch 11, duplicate storage event for epoch 11 is deduped!
    const remotePayload = publishCrossTabDbCommit({
      epoch: 11,
      writerTabId: 'tab-a',
      reason: 'saveAnimal',
    });
    // Wait: BroadcastChannel posts via postMessage synchronously to peer channels; let's check both paths
    const gBroadcast = globalThis as unknown as {
      BroadcastChannel: new (name: string) => {
        postMessage(msg: unknown): void;
        close(): void;
      };
    };
    const senderChannel = new gBroadcast.BroadcastChannel(TAB_SYNC_CHANNEL_NAME);
    senderChannel.postMessage(remotePayload);
    winMock.dispatchStorageEvent(DB_WRITE_EPOCH_LS_KEY, JSON.stringify(remotePayload));
    senderChannel.close();

    expect(deliveredForB).toHaveLength(1);
    expect(deliveredForB[0]).toEqual({ epoch: 11, writerTabId: 'tab-a' });
    unsubscribeB();

    // ES2018 Safari fallback (BroadcastChannel === undefined): storage event alone delivers commit
    installSharedIdbAndWebLocks({ withBroadcastChannel: false });
    const deliveredFallback: number[] = [];
    const unsubscribeFallback = subscribeCrossTabDbCommits(
      (ev) => deliveredFallback.push(ev.epoch),
      { selfTabId: 'tab-safari' }
    );
    const safariPayload = publishCrossTabDbCommit({
      epoch: 12,
      writerTabId: 'tab-other',
      reason: 'safariFallback',
    });
    // Trigger storage event simulation
    const win2 = (
      globalThis as unknown as {
        window: { dispatchStorageEvent: (key: string, val: string) => void };
      }
    ).window;
    win2.dispatchStorageEvent(DB_WRITE_EPOCH_LS_KEY, JSON.stringify(safariPayload));
    expect(deliveredFallback).toEqual([12]);
    unsubscribeFallback();
  });

  it('resolves colliding (device_id, logical_counter) pairs cleanly inside appendSyncOperationsToIdb lock', async () => {
    const { maxConcurrency } = installSharedIdbAndWebLocks();

    const makeOp = (opId: string, counter: number): SyncOperation => ({
      op_id: opId,
      device_id: 'dev-shared',
      logical_counter: counter,
      timestamp: '2026-04-01T12:00:00.000Z',
      entity_type: 'animal',
      entity_uuid: `animal-${opId}`,
      field_name: 'name',
      new_value: `Rabbit ${opId}`,
    });

    // Two concurrent appends claiming the exact same logical_counter = 1
    const [writtenA, writtenB] = await Promise.all([
      appendSyncOperationsToIdb([makeOp('op-a', 1)]),
      appendSyncOperationsToIdb([makeOp('op-b', 1)]),
    ]);

    expect(writtenA).toHaveLength(1);
    expect(writtenB).toHaveLength(1);
    expect(writtenA[0].logical_counter).not.toBe(writtenB[0].logical_counter);

    const allOps = await loadAllSyncOperationsFromIdb();
    expect(allOps).toHaveLength(2);
    const counters = allOps.map((o) => o.logical_counter).sort((a, b) => a - b);
    expect(counters).toEqual([1, 2]);
    expect(maxConcurrency.get('pedigree_sync_outbox_v1')).toBe(1);
  });

  it('wipes sync_outbox, sync_conflicts, and sync_checkpoints cleanly via clearAllSyncStateInIdb', async () => {
    installSharedIdbAndWebLocks();

    await appendSyncOperationsToIdb([
      {
        op_id: 'op-reset-1',
        device_id: 'dev-a',
        logical_counter: 1,
        timestamp: '2026-06-01T12:00:00.000Z',
        entity_type: 'animal',
        entity_uuid: 'ani-1',
        field_name: 'name',
        new_value: 'Stale Name',
      },
    ]);
    await appendSyncConflictsToIdb([
      {
        conflict_id: 'conf-1',
        entity_type: 'animal',
        entity_uuid: 'ani-1',
        entity_label: 'Stale',
        field_name: 'name',
        winning_value: 'A',
        winning_device_id: 'dev-a',
        winning_timestamp: '2026-06-01T12:00:00.000Z',
        losing_value: 'B',
        losing_device_id: 'dev-b',
        losing_timestamp: '2026-06-01T11:59:00.000Z',
        detected_at: '2026-06-01T12:01:00.000Z',
        resolved: false,
      },
    ]);
    await saveSyncCheckpointToIdb({
      taskId: 'directory_sync',
      folderName: 'WorkspaceSync',
      phase: 'writing_delta',
      peerFilesRead: 1,
      incomingOpsQueued: 2,
      updatedAtIso: '2026-06-01T12:02:00.000Z',
    });

    await clearAllSyncStateInIdb();

    expect(await loadAllSyncOperationsFromIdb()).toEqual([]);
    expect(await loadAllSyncConflictsFromIdb()).toEqual([]);
    expect(await loadSyncCheckpointFromIdb('directory_sync')).toBeNull();
  });

  it('skips writing empty 0-animal rolling backups unless allowEmpty is true', async () => {
    installSharedIdbAndWebLocks();
    const emptySnap = makeEmptySnapshot();
    await saveRollingSnapshotBackup(emptySnap);
    expect(await listRollingSnapshotBackups()).toHaveLength(0);

    const populated = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [makeAnimal('rb-1', { species: 'Rabbit', name: 'Daisy' })],
    });
    await saveRollingSnapshotBackup(populated);
    const list = await listRollingSnapshotBackups();
    expect(list).toHaveLength(1);
    expect(list[0].animalCount).toBe(1);
  });

  it('pauses silent starter reseed on corrupted primary SQLite and surfaces recovery notice when rolling backup recovers', async () => {
    const { env } = installSharedIdbAndWebLocks();
    const sqliteMap = env.kvStores.get('sqlite_files')!;
    // Write corrupted bytes directly to primary SQLite key with zero backups
    sqliteMap.set('pedigree_master.sqlite', new Uint8Array([0x00, 0x11, 0x22, 0x33, 0x44, 0x55]));

    const adapterNoBackup = new WebSqliteAdapter('tab-corrupt-1');
    const shellSnap = await adapterNoBackup.initialize({ lightweightPhotos: true });
    expect(shellSnap.animals).toHaveLength(0);
    const wipedCtx = adapterNoBackup.getWipedRecoveryContext();
    expect(wipedCtx?.detected).toBe(true);
    expect(wipedCtx?.reason).toBe('corrupted_sqlite');
    expect(wipedCtx?.corruptionError).toBeTruthy();

    // Now seed a valid rolling backup, keep primary SQLite corrupted, and verify recovery + notice
    const goodSnap = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [makeAnimal('rec-1', { species: 'Rabbit', name: 'Recovered Doe' })],
    });
    await saveRollingSnapshotBackup(goodSnap);

    const adapterWithRolling = new WebSqliteAdapter('tab-corrupt-2');
    const recoveredSnap = await adapterWithRolling.initialize({ lightweightPhotos: true });
    expect(recoveredSnap.animals).toHaveLength(1);
    expect(recoveredSnap.animals[0].name).toBe('Recovered Doe');
    expect(adapterWithRolling.getCorruptionRecoveryNotice()).toBe(
      'The main database could not be read, so the app used a saved copy. Review edits and download a backup.'
    );
  });

  // Pins the recovery a failed migration must reach. Measured: this passes with and without a rescue
  // added inside the migration branch, because the outer recovery path already restores the backup.
  // So it guards the behaviour, and it does not prove that extra branch is needed.
  it('opens the newest good backup instead of an empty workspace when a schema migration fails', async () => {
    installSharedIdbAndWebLocks();
    // A real database, written the way the app writes it, so the reopened bytes carry a valid header.
    const firstOpen = new WebSqliteAdapter('tab-mig-first');
    await firstOpen.initialize({ lightweightPhotos: true });

    const goodSnap = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [makeAnimal('mig-1', { species: 'Rabbit', name: 'Recovered Doe' })],
    });
    await saveRollingSnapshotBackup(goodSnap);

    schemaMock.failOnce = true;
    const reopened = new WebSqliteAdapter('tab-mig-second');
    const recovered = await reopened.initialize({ lightweightPhotos: true });
    // 1. It opens the backup, not an empty workspace.
    expect(recovered.animals).toHaveLength(1);
    expect(recovered.animals[0].name).toBe('Recovered Doe');
    // 2. The migration really did fail on this open, so those assertions are the rescue path.
    expect(schemaMock.failOnce).toBe(false);
    // 3. The species comes back too, so no screen reports a missing species.
    expect(recovered.speciesProfiles.map((profile) => profile.name)).toContain('Rabbit');
  });
});
