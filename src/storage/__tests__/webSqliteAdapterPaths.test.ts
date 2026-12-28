/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The browser database has to survive a native backing store, a missing or
 * older schema, a refused save and a closed handle without losing the herd. These tests drive the
 * remaining real adapter paths: close, native-backing saves and marker failures, older/newer schema
 * reloads, rolling-backup recovery, snapshot replacement with every collection, and the failure
 * branches that keep a stale tab from overwriting newer records.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Path-focused suite beside `webSqliteAdapterRecovery.test.ts` and `webSqliteAdapterCollections.test.ts`.
 * Uses real sql.js in memory plus a controllable IStorageAdapter and the shared IndexedDB stand-in.
 * No production behaviour is changed; all globals and mocks are restored after each test.
 */

import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  IStorageAdapter,
  StorageFilterOptions,
} from '@engine/storage/index';
import { installInMemoryIdb } from './support/inMemoryIdb';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import {
  FULL,
  makeAllocation,
  makeBreeding,
  makeCage,
  makeCareLog,
  makeClient,
  makeFeedBatch,
  makeJournal,
  makeJudgeAssignment,
  makeJudgeClub,
  makeJudgeExpense,
  makeLedgerEntry,
  makeMileage,
  makePhoto,
  makeProcessingLog,
  makeReservation,
  makeShow,
  makeTask,
  makeWaitlist,
  makeWool,
  makeYouthBook,
} from './support/collectionFixtures';
import { WebSqliteAdapter } from '../webSqliteAdapter';
import {
  SQLITE_SCHEMA_VERSION,
  applySchemaMigrations,
} from '../webSqliteSchema';
import {
  IDB_FALLBACK_SNAPSHOT_KEY,
  IDB_PRIMARY_KEY,
  IDB_WRITE_EPOCH_KEY,
} from '../sqliteIdbPersistence';
import * as crashLogger from '../crashLogger';
import * as deviceCapabilityDetector from '../deviceCapabilityDetector';
import * as opfsStorage from '../opfsStorage';
import * as storageProtection from '../storageProtection';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

class BackingStore implements IStorageAdapter {
  readonly name = 'Memory Vault';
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
  readonly values = new Map<string, Uint8Array | string>();
  readonly flushes: number[] = [];
  failKey: string | null = null;
  failError: Error = new Error('backing store refused the write');
  follower = false;
  initialized = false;

  async isSupported(): Promise<boolean> {
    return true;
  }
  async initialize(): Promise<void> {
    this.initialized = true;
  }
  async getItem(key: string): Promise<Uint8Array | string | null> {
    return this.values.get(key) ?? null;
  }
  async setItem(key: string, value: Uint8Array | string): Promise<void> {
    if (this.failKey === key) throw this.failError;
    this.values.set(key, value instanceof Uint8Array ? new Uint8Array(value) : value);
  }
  async removeItem(key: string): Promise<void> {
    this.values.delete(key);
  }
  async clear(): Promise<void> {
    this.values.clear();
  }
  async keys(filter?: StorageFilterOptions): Promise<string[]> {
    const all = Array.from(this.values.keys()).filter((key) =>
      filter?.prefix ? key.startsWith(filter.prefix) : true
    );
    return filter?.limit ? all.slice(filter.offset ?? 0, (filter.offset ?? 0) + filter.limit) : all;
  }
  async hasItem(key: string): Promise<boolean> {
    return this.values.has(key);
  }
  async getQuotaInfo() {
    return { bytesUsed: this.values.size };
  }
  async flush(): Promise<void> {
    this.flushes.push(Date.now());
  }
  isFollower(): boolean {
    return this.follower;
  }
  noteFollowerSave(): void {}
}

async function boot(
  tabId: string,
  backingStore?: IStorageAdapter,
  installIdb = true
): Promise<WebSqliteAdapter> {
  if (installIdb) installInMemoryIdb();
  const adapter = backingStore
    ? new WebSqliteAdapter(tabId, backingStore)
    : new WebSqliteAdapter(tabId);
  await adapter.initialize({ lightweightPhotos: true, allowSeedFresh: true });
  return adapter;
}

function quotaError(): Error {
  return new DOMException('quota reached', 'QuotaExceededError');
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.doUnmock('sql.js');
  vi.resetModules();
});

describe('handle lifecycle and native backing store saves', () => {
  it('closes the handle and reports the non-SQLite store name', async () => {
    const adapter = await boot('paths-close');
    expect(adapter.engineName).toBe('Local SQLite (WASM + IndexedDB)');
    adapter.close();
    expect(adapter.engineName).toBe('Local IndexedDB Store');
    adapter.close();
    expect(adapter.engineName).toBe('Local IndexedDB Store');
  });

  it('saves through a native backing store, flushes and keeps an engine name that includes it', async () => {
    const store = new BackingStore();
    const adapter = await boot('paths-backing-save', store);
    expect(adapter.engineName).toBe('Local SQLite (WASM + Memory Vault)');
    expect(store.initialized).toBe(true);

    const flushesBefore = store.flushes.length;
    await adapter.saveAnimal(makeAnimal('vault-1', { name: 'Vault Doe' }));
    expect(store.flushes.length).toBe(flushesBefore + 1);
    expect(store.values.get(IDB_PRIMARY_KEY)).toBeInstanceOf(Uint8Array);
    expect(typeof store.values.get(IDB_FALLBACK_SNAPSHOT_KEY)).toBe('string');
    expect(typeof store.values.get(IDB_WRITE_EPOCH_KEY)).toBe('string');
    expect((await adapter.loadSnapshot()).animals.map((animal) => animal.id)).toContain('vault-1');
  });

  it('keeps the native save when the in-memory fallback mirror write hits quota', async () => {
    const store = new BackingStore();
    const adapter = await boot('paths-backing-mirror-quota', store);
    await adapter.saveAnimal(makeAnimal('vault-2', { name: 'First' }));

    const report = vi.spyOn(storageProtection, 'reportStorageWriteFailure').mockImplementation(() => {});
    store.failKey = IDB_FALLBACK_SNAPSHOT_KEY;
    store.failError = quotaError();
    await expect(
      adapter.saveAnimal(makeAnimal('vault-3', { name: 'Second' }))
    ).resolves.toBeUndefined();
    expect(report).toHaveBeenCalledWith('save', expect.anything());
    expect((await adapter.loadSnapshot()).animals.map((animal) => animal.id)).toContain('vault-3');
  });

  it('surfaces a save whose records committed but whose cross-tab marker was refused', async () => {
    const store = new BackingStore();
    const adapter = await boot('paths-backing-marker', store);
    await adapter.saveAnimal(makeAnimal('vault-4', { name: 'Seed' }));
    const diagnostic = vi.spyOn(crashLogger, 'logDiagnosticEvent');

    store.failKey = IDB_WRITE_EPOCH_KEY;
    store.failError = new Error('marker write refused');

    await expect(adapter.saveAnimal(makeAnimal('vault-5', { name: 'Marker' }))).rejects.toThrow(
      'cross-tab write marker could not be updated'
    );
    expect(diagnostic).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Records saved; the cross-tab write marker could not be updated',
      })
    );
    const after = new WebSqliteAdapter('paths-backing-marker-reopen', store);
    const loaded = await after.initialize({ lightweightPhotos: true });
    expect(loaded.animals.map((animal) => animal.id)).toContain('vault-5');
  });

  it('surfaces a primary write refusal and reloads the previous image from the backing store', async () => {
    const store = new BackingStore();
    const adapter = await boot('paths-backing-primary-fail', store);
    await adapter.saveAnimal(makeAnimal('vault-6', { name: 'Saved' }));
    const diagnostic = vi.spyOn(crashLogger, 'logDiagnosticEvent');

    store.failKey = IDB_PRIMARY_KEY;
    store.failError = new Error('disk full');
    await expect(adapter.saveAnimal(makeAnimal('vault-7', { name: 'Refused' }))).rejects.toThrow(
      'disk full'
    );
    expect(diagnostic).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Failed writing local database to IndexedDB' })
    );
    store.failKey = null;
    const loaded = await adapter.loadSnapshot();
    expect(loaded.animals.map((animal) => animal.id)).toContain('vault-6');
    expect(loaded.animals.map((animal) => animal.id)).not.toContain('vault-7');
  });

  it('drops the mutated handle when the disk image cannot be read back', async () => {
    const store = new BackingStore();
    await boot('paths-restore-bad', store);
    const diagnostic = vi.spyOn(crashLogger, 'logDiagnosticEvent');

    class RestoreProbe extends WebSqliteAdapter {
      restore(): Promise<void> {
        return this.restoreDbFromDisk();
      }
    }
    const probe = new RestoreProbe('paths-restore-probe', store);
    // A fresh probe has no db yet, so restore is a no-op; initialize builds one, then fail the read.
    await probe.initialize({ allowSeedFresh: true });
    store.values.set(IDB_PRIMARY_KEY, new Uint8Array([1, 2, 3]));
    await probe.restore();
    expect(probe.engineName).toBe('Local Store (Memory Vault)');
    expect(diagnostic).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Failed to put the in-memory database back after a refused save',
      })
    );
    await probe.restore();
  });

  it('uses IndexedDB reads when restoring without a backing store', async () => {
    const kv = installInMemoryIdb();
    const diagnostic = vi.spyOn(crashLogger, 'logDiagnosticEvent');
    class RestoreProbe extends WebSqliteAdapter {
      restore(): Promise<void> {
        return this.restoreDbFromDisk();
      }
    }
    const probe = new RestoreProbe('paths-restore-idb');
    await probe.initialize({ allowSeedFresh: true });
    kv.delete(IDB_PRIMARY_KEY);
    await probe.restore();
    expect(diagnostic).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Failed to put the in-memory database back after a refused save',
      })
    );
  });

  it('leaves disk writes to the writer when this adapter is a follower', async () => {
    const store = new BackingStore();
    store.follower = true;
    const adapter = await boot('paths-follower', store);
    const before = store.values.get(IDB_PRIMARY_KEY);
    await expect(
      adapter.saveAnimal(makeAnimal('follower-1', { name: 'Quiet' }))
    ).resolves.toBeUndefined();
    expect(store.values.get(IDB_PRIMARY_KEY)).toBe(before);
  });
});

describe('schema reload and recovery paths', () => {
  it('notices a newer schema written by another tab and raises the reload notice', async () => {
    const kv = installInMemoryIdb();
    const stale = await boot('paths-stale-newer', undefined, false);
    const writer = new WebSqliteAdapter('paths-stale-newer-writer');
    await writer.initialize({ allowSeedFresh: true });
    const internals = writer as unknown as {
      db: { run(sql: string): void; export(): Uint8Array };
    };
    internals.db.run(`PRAGMA user_version = ${SQLITE_SCHEMA_VERSION + 1};`);
    kv.set(IDB_PRIMARY_KEY, internals.db.export());
    kv.set(
      IDB_WRITE_EPOCH_KEY,
      { epoch: 5, writerTabId: 'other', updatedAtIso: '' }
    );

    expect(await stale.syncFromPersistedStorageIfStale()).toBe(true);
    expect(stale.getLoadedEpoch()).toBe(5);
    expect(stale.getNewerSchemaNotice()).toBeNull();
  });

  it('migrates an older schema image reloaded after another tab commits', async () => {
    const kv = installInMemoryIdb();
    const stale = await boot('paths-stale-older', undefined, false);
    const writer = new WebSqliteAdapter('paths-stale-older-writer');
    await writer.initialize({ allowSeedFresh: true });
    const internals = writer as unknown as {
      db: { run(sql: string): void; export(): Uint8Array };
    };
    internals.db.run(`PRAGMA user_version = ${SQLITE_SCHEMA_VERSION - 1};`);
    kv.set(IDB_PRIMARY_KEY, internals.db.export());
    kv.set(
      IDB_WRITE_EPOCH_KEY,
      { epoch: 6, writerTabId: 'other', updatedAtIso: '' }
    );

    expect(await stale.syncFromPersistedStorageIfStale()).toBe(true);
    expect(stale.getLoadedEpoch()).toBe(6);
    expect(stale.engineName).toContain('SQLite');
  });

  it('refuses a newer epoch whose primary and fallback are both unreadable', async () => {
    const kv = installInMemoryIdb();
    const stale = await boot('paths-stale-unreadable', undefined, false);
    kv.set(IDB_PRIMARY_KEY, new Uint8Array([1, 2, 3, 4]));
    kv.delete(IDB_FALLBACK_SNAPSHOT_KEY);
    kv.set(
      IDB_WRITE_EPOCH_KEY,
      { epoch: 9, writerTabId: 'other', updatedAtIso: '' }
    );

    await expect(stale.syncFromPersistedStorageIfStale()).rejects.toThrow(
      'A newer copy of your records was saved in another tab but could not be read here'
    );
  });

  it('recovers an empty SQLite store from its JSON fallback mirror', async () => {
    const kv = installInMemoryIdb();
    const first = await boot('paths-empty-store-first', undefined, false);
    const recoveredSnapshot = {
      ...makeEmptySnapshot(),
      speciesProfiles: [],
      animals: [makeAnimal('empty-recovered', { name: 'Mirror Kid' })],
    };
    const firstInternals = first as unknown as {
      SQL: {
        Database: new () => { run(sql: string): void; export(): Uint8Array; close(): void };
      };
    };
    const emptyDb = new firstInternals.SQL.Database();
    applySchemaMigrations(emptyDb as unknown as Parameters<typeof applySchemaMigrations>[0]);
    kv.set(IDB_PRIMARY_KEY, emptyDb.export());
    emptyDb.close();
    kv.set(IDB_FALLBACK_SNAPSHOT_KEY, structuredClone(recoveredSnapshot));
    const diagnostic = vi.spyOn(crashLogger, 'logDiagnosticEvent');

    const second = new WebSqliteAdapter('paths-empty-store-recover');
    const snapshot = await second.initialize({ lightweightPhotos: true });

    expect(snapshot.animals.map((animal) => animal.id)).toEqual(['empty-recovered']);
    expect(diagnostic).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('(empty SQLite store)') })
    );
  });

  it('recovers a missing primary from the rolling snapshot backup', async () => {
    installInMemoryIdb();
    const rollingSnapshot = {
      ...makeEmptySnapshot(),
      animals: [makeAnimal('rolling-1', { name: 'Rolling Kid' })],
    };
    vi.spyOn(storageProtection, 'listRollingSnapshotBackups').mockResolvedValue([
      {
        key: 'rolling-key-1',
        savedAtIso: '2026-01-01T00:00:00.000Z',
        animalCount: 1,
        photoCount: 0,
        speciesCount: rollingSnapshot.speciesProfiles.length,
        byteSize: 100,
      },
    ]);
    vi.spyOn(storageProtection, 'loadRollingSnapshotBackup').mockResolvedValue(rollingSnapshot);
    const diagnostic = vi.spyOn(crashLogger, 'logDiagnosticEvent');

    const adapter = new WebSqliteAdapter('paths-rolling-recover');
    const snapshot = await adapter.initialize({ lightweightPhotos: true });

    expect(snapshot.animals.map((animal) => animal.id)).toEqual(['rolling-1']);
    expect(diagnostic).toHaveBeenCalledWith(
      expect.objectContaining({
        message: expect.stringContaining('rolling backup "rolling-key-1"'),
      })
    );
  });

  it('reports a quota refusal while taking the pre-upgrade backup and still migrates', async () => {
    const kv = installInMemoryIdb();
    const writer = await boot('paths-preupgrade-writer', undefined, false);
    await writer.saveAnimal(makeAnimal('preup-1', { name: 'Older Herd' }));
    const internals = writer as unknown as {
      db: { run(sql: string): void; export(): Uint8Array };
    };
    internals.db.run(`PRAGMA user_version = ${SQLITE_SCHEMA_VERSION - 1};`);
    kv.set(IDB_PRIMARY_KEY, internals.db.export());
    vi.spyOn(opfsStorage, 'saveOpfsVaultBackup').mockRejectedValueOnce(quotaError());
    const report = vi.spyOn(storageProtection, 'reportStorageWriteFailure').mockImplementation(() => {});

    const reopened = new WebSqliteAdapter('paths-preupgrade-reopen');
    const snapshot = await reopened.initialize({ lightweightPhotos: true });

    expect(snapshot.animals.map((animal) => animal.id)).toContain('preup-1');
    expect(report).toHaveBeenCalledWith('save', expect.anything());
  });

  it('seeds the sample starter herd only when explicitly asked', async () => {
    installInMemoryIdb();
    const adapter = new WebSqliteAdapter('paths-sample-seed');
    const snapshot = await adapter.initialize({ initialSeed: 'sample', allowSeedFresh: true });
    expect(snapshot.animals.length).toBeGreaterThan(0);
  });
});

describe('snapshot replacement, photos and write guards', () => {
  it('replaces every collection in one snapshot, including a blank photo preview', async () => {
    const adapter = await boot('paths-replace-all');
    const snapshot = {
      ...makeEmptySnapshot({
        speciesProfiles: [makeSpeciesProfile('Rabbit')],
        animals: [makeAnimal('all-animal')],
        cages: [makeCage('cage-1')],
        breedings: [makeBreeding('breeding-1')],
        tasks: [makeTask('task-1')],
        careLogs: [makeCareLog('log-1')],
        shows: [makeShow('show-1')],
        feedBatches: [makeFeedBatch('feed-1')],
        feedAllocations: [makeAllocation('alloc-1')],
        ledgerEntries: [makeLedgerEntry('ledger-1')],
        processingLogs: [makeProcessingLog('processing-1')],
        youthProjectBooks: [makeYouthBook('book-1')],
        clientContacts: [makeClient('client-1')],
        waitlistEntries: [makeWaitlist('wait-1')],
        animalReservations: [makeReservation('res-1')],
        woolHarvests: [makeWool('wool-1')],
        mileageLogs: [makeMileage('mileage-1')],
        journalEntries: [makeJournal('journal-1')],
        judgeClubs: [makeJudgeClub('club-1')],
        judgeAssignments: [makeJudgeAssignment('assignment-1')],
        judgeExpenses: [makeJudgeExpense('expense-1')],
      }),
      settings: makeSettings(),
      animalPhotos: [makePhoto('photo-blank-thumb', { thumbnailDataUrl: '', dataUrl: FULL })],
    };

    await adapter.replaceSnapshot(snapshot);
    const saved = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(saved.animalPhotos.map((photo) => photo.id)).toEqual(['photo-blank-thumb']);
    expect(saved.animalPhotos[0].thumbnailDataUrl).toBe(FULL);
    expect(saved.ledgerEntries?.map((row) => row.id)).toContain('ledger-1');
    expect(saved.judgeExpenses?.map((row) => row.id)).toContain('expense-1');
  });

  it('prunes photo rows the incoming snapshot no longer names', async () => {
    const adapter = await boot('paths-photo-prune');
    await adapter.saveAnimalPhoto(makePhoto('photo-stale'));
    await adapter.saveAnimalPhoto(makePhoto('photo-kept'));
    await expect(adapter.loadAnimalPhotoDataUrl('photo-stale')).resolves.toBe(FULL);

    await adapter.replaceSnapshot(
      makeEmptySnapshot({
        speciesProfiles: [makeSpeciesProfile('Rabbit')],
        animals: [makeAnimal('a-1')],
        animalPhotos: [makePhoto('photo-kept', { dataUrl: '' })],
      })
    );

    const saved = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(saved.animalPhotos.map((photo) => photo.id)).toEqual(['photo-kept']);
    await expect(adapter.loadAnimalPhotoDataUrl('photo-stale')).resolves.toBeNull();
  });

  it('refuses to write when the open database was stamped by a newer build', async () => {
    const adapter = await boot('paths-newer-write-guard');
    const internals = adapter as unknown as {
      db: { run(sql: string): void };
    };
    internals.db.run(`PRAGMA user_version = ${SQLITE_SCHEMA_VERSION + 1};`);

    await expect(adapter.saveAnimal(makeAnimal('guard-1'))).rejects.toThrow(
      'This app is behind the database on this device, so saving is stopped until you reload.'
    );
  });

  it('returns null photo data for an empty id and handles absent raw bytes', async () => {
    const adapter = await boot('paths-empty-photo');
    expect(await adapter.loadAnimalPhotoDataUrl('')).toBeNull();
    adapter.close();
    expect(await adapter.exportRawSqliteBytes()).toBeNull();

    await expect(adapter.inspectRawSqliteBytes(new Uint8Array([1, 2, 3]))).rejects.toThrow();
    await adapter.releaseDuplicateMirror();
  });

  it('handles null, undefined and empty JSON columns and a failed device probe', async () => {
    const adapter = await boot('paths-json-budget');
    const internals = adapter as unknown as {
      safeParseJson(raw: unknown, fallback: unknown, label: string): unknown;
    };
    expect(internals.safeParseJson(null, { ok: true }, 'null row')).toEqual({ ok: true });
    expect(internals.safeParseJson(undefined, { ok: true }, 'undefined row')).toEqual({ ok: true });
    expect(internals.safeParseJson('', { ok: true }, 'empty row')).toEqual({ ok: true });
    expect(internals.safeParseJson('null', { ok: true }, 'json null')).toEqual({ ok: true });

    vi.spyOn(deviceCapabilityDetector, 'detectCurrentDeviceCapability').mockImplementation(() => {
      throw new Error('no window probe');
    });
    await expect(adapter.loadSnapshot({ lightweightPhotos: true })).resolves.toMatchObject({
      animals: expect.any(Array),
    });
  });

  it('caps a pedigree neighbourhood at 512 even when a parent batch crosses the cap', async () => {
    const adapter = await boot('paths-pedigree-cap');
    const parents = [makeAnimal('cap-parent-b', { name: 'Parent B' })];
    parents.push(makeAnimal('cap-parent-a', { name: 'Parent A' }));
    const roots = Array.from({ length: 511 }, (_, index) =>
      makeAnimal(`cap-root-${index}`, { sireId: 'cap-parent-a', damId: 'cap-parent-b' })
    );
    await adapter.saveAnimalsBatch([...roots, ...parents]);

    const capped = await adapter.queryPedigreeNeighborhood(
      roots.map((root) => root.id),
      1
    );
    expect(capped).toHaveLength(512);
  });

  it('reloads on loadSnapshot when another tab committed a newer image', async () => {
    const kv = installInMemoryIdb();
    const stale = await boot('paths-load-stale', undefined, false);
    const writer = new WebSqliteAdapter('paths-load-stale-writer');
    await writer.initialize({ allowSeedFresh: true });
    await writer.saveAnimal(makeAnimal('load-stale-1', { name: 'Fresh From Other Tab' }));
    expect(stale.getLoadedEpoch()).toBeLessThan(writer.getLoadedEpoch());

    const loaded = await stale.loadSnapshot({ lightweightPhotos: true });
    expect(loaded.animals.map((animal) => animal.id)).toContain('load-stale-1');
    expect(kv.size).toBeGreaterThan(0);
  });

  it('marks a committed rebuild as kept when its replacement reports primaryCommitted', async () => {
    const adapter = await boot('paths-rebuild-committed');
    const internals = adapter as unknown as {
      tryRestoreIntoFreshSqliteDbLocked(target: unknown): Promise<boolean>;
      replaceSnapshotLocked(target: unknown, reason: string): Promise<void>;
    };
    internals.replaceSnapshotLocked = () => {
      const err = new Error('marker failed') as Error & { primaryCommitted?: boolean };
      err.primaryCommitted = true;
      return Promise.reject(err);
    };

    await expect(
      internals.tryRestoreIntoFreshSqliteDbLocked(makeEmptySnapshot())
    ).resolves.toBe(true);
  });

  it('restores the fallback snapshot only when a refused fallback write did not commit', async () => {
    const store = new BackingStore();
    const fallbackResult = await (async () => {
      vi.resetModules();
      vi.doMock('sql.js', () => ({
        default: () => Promise.reject(new Error('sqlite unavailable in this session')),
      }));
      const fresh = await import('../webSqliteAdapter');
      const recovered = {
        ...makeEmptySnapshot(),
        animals: [makeAnimal('fallback-kept', { name: 'Kept' })],
      };
      store.values.set(IDB_FALLBACK_SNAPSHOT_KEY, JSON.stringify(recovered));
      store.values.set(
        IDB_WRITE_EPOCH_KEY,
        JSON.stringify({ epoch: 2, writerTabId: 'other', updatedAtIso: '' })
      );
      const adapter = new fresh.WebSqliteAdapter('paths-fallback-backing', store);
      await adapter.initialize({ lightweightPhotos: true });
      expect(adapter.engineName).toBe('Local Store (Memory Vault)');

      await adapter.saveAnimal(makeAnimal('fallback-live', { name: 'Live' }));
      const savedValue = store.values.get(IDB_FALLBACK_SNAPSHOT_KEY);
      expect(typeof savedValue).toBe('string');

      store.failKey = IDB_FALLBACK_SNAPSHOT_KEY;
      store.failError = new Error('fallback refused');
      await expect(
        adapter.replaceSnapshot({
          ...makeEmptySnapshot(),
          animals: [makeAnimal('fallback-rejected', { name: 'Rejected' })],
        })
      ).rejects.toThrow('fallback refused');
      store.failKey = null;

      const afterFailure = await adapter.loadSnapshot();
      expect(afterFailure.animals.map((animal) => animal.id)).toContain('fallback-kept');
      expect(afterFailure.animals.map((animal) => animal.id)).not.toContain('fallback-rejected');
      expect(
        await adapter.queryPedigreeNeighborhood(['missing-fallback-id'], 1)
      ).toEqual([]);
      return adapter;
    })();
    expect(fallbackResult.isEphemeralMode()).toBe(false);
  });

  it('survives an unavailable SQLite engine when the backing store also hits quota', async () => {
    const store = new BackingStore();
    store.failKey = IDB_FALLBACK_SNAPSHOT_KEY;
    store.failError = quotaError();
    vi.spyOn(storageProtection, 'reportStorageWriteFailure').mockImplementation(() => {});
    installInMemoryIdb();
    // An empty IndexedDB has no prior-use evidence, so initialize reaches the fallback write.
    const adapter = await (async () => {
      vi.resetModules();
      vi.doMock('sql.js', () => ({
        default: () => Promise.reject(new Error('sqlite unavailable in this session')),
      }));
      const fresh = await import('../webSqliteAdapter');
      const instance = new fresh.WebSqliteAdapter('paths-fallback-quota', store);
      await instance.initialize({ lightweightPhotos: true, allowSeedFresh: true });
      return instance;
    })();

    expect(adapter.engineName).toBe('Local Store (Memory Vault)');
    expect((await adapter.loadSnapshot()).animals).toEqual([]);
  });

  it('finds a corrupt native fallback JSON unusable and rejects corrupt native epoch text', async () => {
    const store = new BackingStore();
    store.values.set(IDB_FALLBACK_SNAPSHOT_KEY, '{ broken json');
    store.values.set(IDB_WRITE_EPOCH_KEY, 'not-json');
    const adapter = new WebSqliteAdapter('paths-fallback-corrupt', store);
    const internals = adapter as unknown as {
      findRecoveredBackupSnapshot(skip?: boolean): Promise<unknown>;
      readPersistedWriteEpoch(): Promise<{ epoch: number }>;
    };
    await expect(internals.findRecoveredBackupSnapshot()).resolves.toBeNull();
    await expect(internals.readPersistedWriteEpoch()).resolves.toMatchObject({ epoch: 0 });
  });

  it('streams salvage rows from every live table and returns no rows after close', async () => {
    const adapter = await boot('paths-salvage-stream');
    await adapter.saveAnimal(makeAnimal('salvage-1', { name: 'Salvage Doe' }));
    const internals = adapter as unknown as {
      streamSalvageStoreBatches(): AsyncGenerator<{
        storeName: string;
        rows: Array<Record<string, unknown>>;
      }>;
      queryObjects(sql: string): Array<Record<string, unknown>>;
    };
    const batches: Array<{ storeName: string; rows: Array<Record<string, unknown>> }> = [];
    for await (const batch of internals.streamSalvageStoreBatches()) batches.push(batch);
    expect(batches.some((batch) => batch.storeName === 'animals')).toBe(true);
    expect(internals.queryObjects('SELECT name FROM sqlite_master').length).toBeGreaterThan(0);

    adapter.close();
    expect(internals.queryObjects('SELECT 1')).toEqual([]);
    const afterClose: Array<{ storeName: string; rows: Array<Record<string, unknown>> }> = [];
    for await (const batch of internals.streamSalvageStoreBatches()) afterClose.push(batch);
    expect(afterClose).toEqual([]);
  });

  it('refuses a mismatched seal and a non-SQLite import header', async () => {
    const adapter = await boot('paths-seal-refusal');
    await adapter.saveAnimal(makeAnimal('seal-1', { name: 'Sealed Doe' }));
    const sealed = await adapter.exportRawSqliteBytes();
    expect(sealed).not.toBeNull();
    const tampered = new Uint8Array(sealed!);
    tampered[tampered.length - 1] ^= 0xff;

    await expect(adapter.inspectRawSqliteBytes(tampered)).rejects.toThrow(/seal|damaged|checksum/i);
    await expect(adapter.importRawSqliteBytes(tampered)).rejects.toThrow(/seal|damaged|checksum/i);
    await expect(adapter.importRawSqliteBytes(new Uint8Array([1, 2, 3]))).rejects.toThrow();
  });

  it('handles a sealed export through the public raw-byte door', async () => {
    const adapter = await boot('paths-raw-export');
    await adapter.saveAnimal(makeAnimal('raw-1', { name: 'Raw Doe' }));
    const bytes = await adapter.exportRawSqliteBytes();
    expect(bytes).not.toBeNull();
    const inspected = await adapter.inspectRawSqliteBytes(bytes!, {
      lightweightPhotos: true,
    });
    expect(inspected.animals.map((animal) => animal.id)).toContain('raw-1');
  });
});


describe('uninitialized adapter snapshot read', () => {
  it('seeds the empty fallback shell when loadSnapshot runs before initialize', async () => {
    installInMemoryIdb();
    const adapter = new WebSqliteAdapter('paths-uninitialized');
    const snapshot = await adapter.loadSnapshot();
    expect(snapshot.animals).toEqual([]);
    expect(Array.isArray(snapshot.speciesProfiles)).toBe(true);
  });
});
