/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The browser database can be parked in a key/value vault instead of
 * IndexedDB. This suite boots that mode against a real in-memory SQLite engine, checks the bytes,
 * the write epoch and the JSON mirror the vault holds, and then the reads that have to work on
 * both the SQL file and the JSON-only session: the pedigree walk, the parent-existence answer,
 * the photo a dehydrated replacement must not lose, and the raw export / import pair.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `WebSqliteAdapter` residual arms: the injected backing-store read/write path (epoch metadata,
 * primary bytes, flush gate, mirror), the mirrors it refuses (corrupt epoch, corrupt JSON) and the
 * mirror it restores from, the bounded pedigree queries in both database modes, the photo
 * preservation both replace paths implement, and the raw-byte entry points' refusals. SQLite is
 * real; only the vault is a fixture.
 */

import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

const engine = vi.hoisted(() => ({ broken: false }));

vi.mock('sql.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('sql.js')>();
  return {
    ...actual,
    default: (config?: Parameters<typeof actual.default>[0]) =>
      engine.broken
        ? Promise.reject(new Error('sql.js refused to initialise in this session'))
        : actual.default(config),
  };
});

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import type { IStorageAdapter } from '@engine/storage/storageAdapter.interface';
import type { WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { WebSqliteAdapter } from '../webSqliteAdapter';
import {
  IDB_FALLBACK_SNAPSHOT_KEY,
  IDB_PRIMARY_KEY,
  IDB_WRITE_EPOCH_KEY,
} from '../sqliteIdbPersistence';
import { FULL, THUMB, makePhoto } from './support/collectionFixtures';

/** Minimal vault: a key/value map, the flush hook and a name for the engine label. */
class FakeBackingStore implements IStorageAdapter {
  readonly map = new Map<string, Uint8Array | string>();
  flushes = 0;
  failSetWith: Error | null = null;

  constructor(
    readonly name: string = 'Test Vault',
    private readonly flushable: boolean = true
  ) {}

  get capabilities() {
    return {
      driver: 'memory' as const,
      isPersistent: true,
      supportsBinary: true,
      supportsTransactions: false,
      supportsFlush: this.flushable,
      supportsClose: false,
      supportsQuerying: false,
      supportsStreaming: false,
    };
  }

  async isSupported(): Promise<boolean> {
    return true;
  }
  async initialize(): Promise<void> {}
  async getItem(key: string): Promise<Uint8Array | string | null> {
    return this.map.get(key) ?? null;
  }
  async setItem(key: string, value: Uint8Array | string): Promise<void> {
    if (this.failSetWith) throw this.failSetWith;
    this.map.set(key, value instanceof Uint8Array ? new Uint8Array(value) : value);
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
  async flush(): Promise<void> {
    this.flushes += 1;
  }
}

function headerOf(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes.slice(0, 5));
}

function chainSnapshot(): WorkspaceSnapshot {
  return makeEmptySnapshot({
    animals: [
      makeAnimal('kid', { sireId: 'sire', damId: '' }),
      makeAnimal('sire', { sireId: 'grandsire', damId: '' }),
      makeAnimal('grandsire'),
      makeAnimal('orphan', { sireId: 'ghost', damId: '' }),
      makeAnimal('archived', { sireId: '', damId: '', offloadedColdKey: 'cold-key' }),
    ],
  });
}

async function bootVault(store: FakeBackingStore, tabId: string): Promise<WebSqliteAdapter> {
  const adapter = new WebSqliteAdapter(tabId, store);
  await adapter.initialize();
  return adapter;
}

afterEach(() => {
  engine.broken = false;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('WebSqliteAdapter backing-store lifecycle', () => {
  it('names the engine from the vault it was handed, before and after the database opens', async () => {
    vi.stubGlobal('indexedDB', undefined);
    expect(new WebSqliteAdapter('label-plain').engineName).toBe('Local IndexedDB Store');

    const store = new FakeBackingStore();
    const adapter = new WebSqliteAdapter('label-store', store);
    expect(adapter.engineName).toBe('Local Store (Test Vault)');
    expect(adapter.isEphemeralMode()).toBe(false);

    await adapter.initialize();
    expect(adapter.engineName).toBe('Local SQLite (WASM + Test Vault)');
    // Seeding the empty shell is itself a write, so the first epoch is 1.
    expect(adapter.getLoadedEpoch()).toBe(1);
    expect(adapter.getWipedRecoveryContext()).toBeNull();
    expect(adapter.getNewerSchemaNotice()).toBeNull();
  });

  it('persists the database bytes, the write epoch and the JSON mirror through the vault', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const store = new FakeBackingStore();
    const adapter = await bootVault(store, 'vault-write');
    const flushesAfterBoot = store.flushes;

    await adapter.saveAnimal(makeAnimal('vault-1', { name: 'Vault Doe' }));

    expect(store.flushes).toBeGreaterThan(flushesAfterBoot);
    expect(headerOf(store.map.get(IDB_PRIMARY_KEY) as Uint8Array)).toBe('SQLit');
    const epoch = JSON.parse(String(store.map.get(IDB_WRITE_EPOCH_KEY))) as {
      epoch: number;
      writerTabId: string;
    };
    expect(epoch.epoch).toBe(2);
    expect(epoch.writerTabId).toBe('vault-write');
    const mirror = JSON.parse(String(store.map.get(IDB_FALLBACK_SNAPSHOT_KEY))) as WorkspaceSnapshot;
    expect(mirror.animals.map((a) => a.name)).toContain('Vault Doe');
  });

  it('reopens the herd from the bytes another session stored', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const store = new FakeBackingStore();
    const first = await bootVault(store, 'vault-first');
    await first.saveAnimal(makeAnimal('vault-2', { name: 'Second Session' }));

    const second = new WebSqliteAdapter('vault-second', store);
    const reopened = await second.initialize();

    expect(reopened.animals.map((a) => a.id)).toEqual(['vault-2']);
    expect(second.engineName).toBe('Local SQLite (WASM + Test Vault)');
    expect(second.getLoadedEpoch()).toBe(2);
  });

  it('reads through a corrupt epoch record and starts counting from zero', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const store = new FakeBackingStore();
    store.map.set(IDB_WRITE_EPOCH_KEY, '{not an epoch');

    const adapter = await bootVault(store, 'vault-bad-epoch');
    expect(adapter.getLoadedEpoch()).toBe(1);
    expect((await adapter.loadSnapshot()).animals).toEqual([]);

    await adapter.saveAnimal(makeAnimal('vault-3'));
    expect(adapter.getLoadedEpoch()).toBe(2);
  });

  it('discards a corrupt JSON mirror and opens the empty shell', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const store = new FakeBackingStore();
    store.map.set(IDB_FALLBACK_SNAPSHOT_KEY, '{not a snapshot');

    const adapter = await bootVault(store, 'vault-bad-mirror');

    expect((await adapter.loadSnapshot()).animals).toEqual([]);
    expect(adapter.engineName).toContain('SQLite');
    expect(headerOf(store.map.get(IDB_PRIMARY_KEY) as Uint8Array)).toBe('SQLit');
  });

  it('restores a herd from the JSON mirror when the primary blob is missing', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const store = new FakeBackingStore();
    store.map.set(
      IDB_FALLBACK_SNAPSHOT_KEY,
      JSON.stringify({
        ...makeEmptySnapshot(),
        animals: [makeAnimal('mirror-1', { name: 'Mirror Survivor' })],
      })
    );

    const adapter = new WebSqliteAdapter('vault-mirror', store);
    const restored = await adapter.initialize();

    expect(restored.animals.map((a) => a.name)).toEqual(['Mirror Survivor']);
    expect((await adapter.loadSnapshot()).animals.map((a) => a.id)).toEqual(['mirror-1']);
    expect(headerOf(store.map.get(IDB_PRIMARY_KEY) as Uint8Array)).toBe('SQLit');
  });

  it('skips the flush hook when the vault does not support one', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const store = new FakeBackingStore('No Flush Vault', false);
    const adapter = await bootVault(store, 'vault-no-flush');

    await adapter.saveAnimal(makeAnimal('vault-4'));
    expect(store.flushes).toBe(0);
    expect((await adapter.loadSnapshot()).animals.map((a) => a.id)).toEqual(['vault-4']);
  });

  it('surfaces a vault write failure to the caller', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const store = new FakeBackingStore();
    const adapter = await bootVault(store, 'vault-readonly');
    store.failSetWith = new Error('vault is read-only');

    await expect(adapter.saveAnimal(makeAnimal('vault-5'))).rejects.toThrow('vault is read-only');
  });

  it('reports that no cross-tab reload applies when a vault owns the bytes', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const store = new FakeBackingStore();
    const adapter = await bootVault(store, 'vault-sync');

    expect(await adapter.syncFromPersistedStorageIfStale()).toBe(false);
  });
});

describe('WebSqliteAdapter pedigree and photo reads over SQL', () => {
  it('walks the pedigree neighborhood in bounded chunks and bounds the depth', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const store = new FakeBackingStore();
    const adapter = await bootVault(store, 'pedigree-sql');
    await adapter.replaceSnapshot(chainSnapshot());

    expect((await adapter.queryPedigreeNeighborhood(['kid'], 2)).map((a) => a.id).sort()).toEqual([
      'grandsire',
      'kid',
      'sire',
    ]);
    expect((await adapter.queryPedigreeNeighborhood(['kid'], 0)).map((a) => a.id)).toEqual(['kid']);
    expect(await adapter.queryPedigreeNeighborhood([], 3)).toEqual([]);
    expect(await adapter.queryPedigreeNeighborhood(['missing'], 3)).toEqual([]);
  });

  it('answers parent existence per animal, including archived branches', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const store = new FakeBackingStore();
    const adapter = await bootVault(store, 'ancestors-sql');
    await adapter.replaceSnapshot(chainSnapshot());

    expect(
      await adapter.queryPedigreeBranchAncestorsExist(['kid', 'orphan', 'archived', 'ghost'])
    ).toEqual({ kid: true, orphan: false, archived: true });
    expect(await adapter.queryPedigreeBranchAncestorsExist([])).toEqual({});
  });

  it('keeps a stored photo data URL over SQL when a dehydrated replacement arrives', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const store = new FakeBackingStore();
    const adapter = await bootVault(store, 'photo-sql');
    await adapter.replaceSnapshot({
      ...makeEmptySnapshot(),
      animals: [makeAnimal('photo-animal')],
      animalPhotos: [makePhoto('photo-1', { animalId: 'photo-animal' })],
    });

    await adapter.replaceSnapshot({
      ...makeEmptySnapshot(),
      animals: [makeAnimal('photo-animal')],
      animalPhotos: [makePhoto('photo-1', { animalId: 'photo-animal', dataUrl: '' })],
    });

    const loaded = await adapter.loadSnapshot();
    expect(loaded.animalPhotos[0].dataUrl).toBe(FULL);
    expect(loaded.animalPhotos[0].thumbnailDataUrl).toBe(THUMB);
  });

  it('exports its own bytes, inspects them and imports them back', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const store = new FakeBackingStore();
    const adapter = await bootVault(store, 'bytes-sql');
    await adapter.replaceSnapshot({
      ...makeEmptySnapshot(),
      animals: [makeAnimal('bytes-1', { name: 'Round Trip' })],
    });

    const bytes = await adapter.exportRawSqliteBytes();
    expect(bytes).not.toBeNull();
    expect(headerOf(bytes as Uint8Array)).toBe('SQLit');

    const inspected = await adapter.inspectRawSqliteBytes(bytes as Uint8Array);
    expect(inspected.animals.map((a) => a.name)).toEqual(['Round Trip']);

    const imported = await adapter.importRawSqliteBytes(bytes as Uint8Array);
    expect(imported.animals.map((a) => a.id)).toEqual(['bytes-1']);
    expect(headerOf(store.map.get(IDB_PRIMARY_KEY) as Uint8Array)).toBe('SQLit');
  });

  it('refuses bytes that are not a SQLite database before touching the open one', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const store = new FakeBackingStore();
    const adapter = await bootVault(store, 'bytes-reject');
    await adapter.replaceSnapshot({
      ...makeEmptySnapshot(),
      animals: [makeAnimal('keep-1')],
    });

    const junk = new Uint8Array(128);
    await expect(adapter.inspectRawSqliteBytes(junk)).rejects.toThrow(
      'does not have a valid SQLite 3 database header'
    );
    await expect(adapter.importRawSqliteBytes(junk)).rejects.toThrow(
      'does not have a valid SQLite 3 database header'
    );
    expect((await adapter.loadSnapshot()).animals.map((a) => a.id)).toEqual(['keep-1']);
  });
});

describe('WebSqliteAdapter JSON-only session residuals', () => {
  async function bootJsonOnly(tabId: string): Promise<WebSqliteAdapter> {
    vi.stubGlobal('indexedDB', undefined);
    // A broken engine still yields an ephemeral sql.js session, so the adapter takes its SQL branch.
    engine.broken = true;
    const adapter = new WebSqliteAdapter(tabId);
    await adapter.initialize();
    return adapter;
  }

  it('names the in-memory fallback and reports ephemeral mode', async () => {
    const adapter = await bootJsonOnly('json-label');

    expect(adapter.isEphemeralMode()).toBe(true);
    expect(adapter.engineName).toBe('Local SQLite (Ephemeral Session)');
    expect(adapter.getLoadedEpoch()).toBe(1);
    expect((await adapter.loadSnapshot()).animals).toEqual([]);
    const exportBytes = await adapter.exportRawSqliteBytes();
    expect(headerOf(exportBytes as Uint8Array)).toBe('SQLit');
  });

  it('walks the pedigree and answers parent existence from the JSON snapshot', async () => {
    const adapter = await bootJsonOnly('json-pedigree');
    await adapter.replaceSnapshot(chainSnapshot());

    expect((await adapter.queryPedigreeNeighborhood(['kid'], 1)).map((a) => a.id).sort()).toEqual([
      'kid',
      'sire',
    ]);
    expect(await adapter.queryPedigreeNeighborhood(['missing'], 2)).toEqual([]);
    expect(await adapter.queryPedigreeNeighborhood([], 2)).toEqual([]);

    // The SQL branch answers only for ids that have a row, so 'ghost' has no answer to give.
    expect(
      await adapter.queryPedigreeBranchAncestorsExist(['kid', 'orphan', 'archived', 'ghost'])
    ).toEqual({ kid: true, orphan: false, archived: true });
  });

  it('keeps a stored photo data URL in a JSON-only session when a dehydrated replacement arrives', async () => {
    const adapter = await bootJsonOnly('json-photo');
    await adapter.replaceSnapshot({
      ...makeEmptySnapshot(),
      animals: [makeAnimal('json-photo-animal')],
      animalPhotos: [makePhoto('json-photo-1', { animalId: 'json-photo-animal' })],
    });

    await adapter.replaceSnapshot({
      ...makeEmptySnapshot(),
      animals: [makeAnimal('json-photo-animal')],
      animalPhotos: [
        makePhoto('json-photo-1', { animalId: 'json-photo-animal', dataUrl: '' }),
      ],
    });

    const loaded = await adapter.loadSnapshot();
    expect(loaded.animalPhotos[0].dataUrl).toBe(FULL);
  });

  it('seeds the empty shell when a snapshot is read before any boot', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const adapter = new WebSqliteAdapter('json-unbooted');

    const snapshot = await adapter.loadSnapshot();
    expect(snapshot.animals).toEqual([]);
    expect(snapshot.speciesProfiles.length).toBeGreaterThan(0);
  });
});
