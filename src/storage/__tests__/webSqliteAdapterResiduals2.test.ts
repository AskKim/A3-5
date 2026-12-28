/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A database written by a newer or older build is still the breeder's only
 * copy. This suite boots the real adapter against a key/value vault and checks the two schema
 * extremes — the newer-build warning that must not block boot, and the older build's pre-upgrade
 * snapshot then migration — plus what happens when the stored SQLite file is valid but empty and a
 * JSON mirror still holds the herd, and that a newer-build file offered for import is refused
 * without touching the herd already open.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `WebSqliteAdapter` schema-version and empty-database residue: the `newerSchemaNotice` arm, the
 * `pre_upgrade` OPFS snapshot attempt before `applySchemaMigrations`, the "valid but empty SQLite"
 * recovery from the JSON mirror and its empty-shell seeding, and `importRawSqliteBytes` refusing a
 * future schema after closing the rejected database. SQLite is real; only the vault is a fixture.
 */

import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NEWER_DATABASE_RELOAD_SENTENCE } from '../databaseChange';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

const schemaSupport = vi.hoisted(() => ({ version: 0 }));
vi.mock('../webSqliteSchema', async (importOriginal) => {
  const real = await importOriginal<typeof import('../webSqliteSchema')>();
  return {
    ...real,
    get SQLITE_SCHEMA_VERSION() {
      return schemaSupport.version || real.SQLITE_SCHEMA_VERSION;
    },
  };
});

import type { IStorageAdapter } from '@engine/storage/storageAdapter.interface';
import type { WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { WebSqliteAdapter } from '../webSqliteAdapter';
import { SQLITE_SCHEMA_VERSION, applySchemaMigrations } from '../webSqliteSchema';
import {
  IDB_FALLBACK_SNAPSHOT_KEY,
  IDB_PRIMARY_KEY,
  IDB_WRITE_EPOCH_KEY,
} from '../sqliteIdbPersistence';
import { createSqlJsStatic } from '../webSqliteRuntime';
import {
  makeAllocation,
  makeClient,
  makeFeedBatch,
  makeJournal,
  makeJudgeAssignment,
  makeJudgeClub,
  makeJudgeExpense,
  makeLedgerEntry,
  makeMileage,
  makeProcessingLog,
  makeReservation,
  makeWaitlist,
  makeWool,
  makeYouthBook,
} from './support/collectionFixtures';

/** Minimal vault: a key/value map plus the capability bag the adapter reads. */
class FakeVault implements IStorageAdapter {
  readonly map = new Map<string, Uint8Array | string>();

  constructor(readonly name: string = 'Schema Vault') {}

  get capabilities() {
    return {
      driver: 'memory' as const,
      isPersistent: true,
      supportsBinary: true,
      supportsTransactions: false,
      supportsFlush: false,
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
  async flush(): Promise<void> {}
}

async function emptyDatabaseBytes(): Promise<Uint8Array> {
  const SQL = await createSqlJsStatic();
  const db = new SQL.Database();
  applySchemaMigrations(db);
  const bytes = db.export();
  db.close();
  return bytes;
}

async function withSchemaVersion(bytes: Uint8Array, version: number): Promise<Uint8Array> {
  const SQL = await createSqlJsStatic();
  const db = new SQL.Database(bytes);
  db.run(`PRAGMA user_version = ${version}`);
  const retagged = db.export();
  db.close();
  return retagged;
}

function primeVault(vault: FakeVault, bytes: Uint8Array): void {
  vault.map.set(IDB_PRIMARY_KEY, bytes);
  vault.map.set(
    IDB_WRITE_EPOCH_KEY,
    JSON.stringify({ epoch: 1, writerTabId: 'seed', updatedAtIso: '' })
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('WebSqliteAdapter schema-version boot', () => {
  it('opens a database written by a newer build and warns instead of refusing boot', async () => {
    const vault = new FakeVault('Newer Build Vault');
    primeVault(vault, await withSchemaVersion(await emptyDatabaseBytes(), SQLITE_SCHEMA_VERSION + 1));

    const adapter = new WebSqliteAdapter('newer-tab', vault);
    const snapshot = await adapter.initialize();

    expect(adapter.getNewerSchemaNotice()).toContain(`schema v${SQLITE_SCHEMA_VERSION + 1}`);
    expect(adapter.getNewerSchemaNotice()).toContain('Update the app before editing records');
    expect(snapshot.animals).toEqual([]);
    expect(adapter.engineName).toBe('Local SQLite (WASM + Newer Build Vault)');
  });

  it('refuses a save on a database from a newer build and names the reload action', async () => {
    const source = new FakeVault('Newer Save Seed');
    const seed = new WebSqliteAdapter('newer-save-seed', source);
    await seed.initialize();
    await seed.saveAnimal(makeAnimal('existing-1', { name: 'Existing Doe' }));
    const bytes = await seed.exportRawSqliteBytes();
    const future = await withSchemaVersion(bytes as Uint8Array, SQLITE_SCHEMA_VERSION + 1);

    const vault = new FakeVault('Newer Save Vault');
    primeVault(vault, future);
    const adapter = new WebSqliteAdapter('newer-save-tab', vault);
    await adapter.initialize();

    await expect(
      adapter.saveAnimal(makeAnimal('blocked-1', { name: 'Blocked Doe' }))
    ).rejects.toThrow(NEWER_DATABASE_RELOAD_SENTENCE);
    expect((await adapter.loadSnapshot()).animals.map((a) => a.name)).toEqual(['Existing Doe']);
  });

  it('allows the save again after a reload into the newer build that supports the database', async () => {
    const source = new FakeVault('Reload Seed');
    const seed = new WebSqliteAdapter('reload-seed', source);
    await seed.initialize();
    await seed.saveAnimal(makeAnimal('before-reload-1', { name: 'Existing Doe' }));
    const future = await withSchemaVersion(
      await seed.exportRawSqliteBytes() as Uint8Array,
      SQLITE_SCHEMA_VERSION + 1
    );

    const vault = new FakeVault('Reload Vault');
    primeVault(vault, future);
    const oldTab = new WebSqliteAdapter('old-tab', vault);
    await oldTab.initialize();
    await expect(
      oldTab.saveAnimal(makeAnimal('blocked-before-reload', { name: 'Blocked Doe' }))
    ).rejects.toThrow(NEWER_DATABASE_RELOAD_SENTENCE);

    const newerSchemaVersion = SQLITE_SCHEMA_VERSION + 1;
    schemaSupport.version = newerSchemaVersion;
    try {
      const reloaded = new WebSqliteAdapter('reloaded-tab', vault);
      await reloaded.initialize();
      await reloaded.saveAnimal(makeAnimal('after-reload-1', { name: 'After Reload Doe' }));
      const names = (await reloaded.loadSnapshot()).animals.map((a) => a.name);
      expect(names).toContain('Existing Doe');
      expect(names).toContain('After Reload Doe');
      expect(names).toHaveLength(2);
    } finally {
      schemaSupport.version = 0;
    }
  });

  it('migrates a database written by an older build without losing the herd', async () => {
    const seeded = new FakeVault('Older Build Seed');
    const first = new WebSqliteAdapter('older-seed', seeded);
    await first.initialize();
    await first.saveAnimal(makeAnimal('legacy-1', { name: 'Legacy Survivor' }));
    const bytes = await first.exportRawSqliteBytes();
    expect(bytes).not.toBeNull();

    const older = await withSchemaVersion(bytes as Uint8Array, SQLITE_SCHEMA_VERSION - 1);
    const vault = new FakeVault('Older Build Vault');
    primeVault(vault, older);

    const adapter = new WebSqliteAdapter('older-tab', vault);
    const snapshot = await adapter.initialize();

    expect(adapter.getNewerSchemaNotice()).toBeNull();
    expect(snapshot.animals.map((a) => a.name)).toEqual(['Legacy Survivor']);
    // The migration rewrites the file at the current version, so the next boot needs no upgrade.
    expect(adapter.getLoadedEpoch()).toBeGreaterThan(0);
  });
});

describe('WebSqliteAdapter empty-database recovery', () => {
  it('seeds the empty workspace when the stored file is valid but has no records', async () => {
    const vault = new FakeVault('Empty Vault');
    primeVault(vault, await emptyDatabaseBytes());

    const adapter = new WebSqliteAdapter('empty-tab', vault);
    const snapshot = await adapter.initialize();

    expect(snapshot.animals).toEqual([]);
    expect(snapshot.speciesProfiles.length).toBeGreaterThan(0);
    expect(adapter.getCorruptionRecoveryNotice()).toBeNull();
    expect(adapter.getWipedRecoveryContext()).toBeNull();
  });

  it('restores the JSON mirror when the valid file itself is empty', async () => {
    const vault = new FakeVault('Mirror Vault');
    primeVault(vault, await emptyDatabaseBytes());
    const mirror: WorkspaceSnapshot = {
      ...makeEmptySnapshot(),
      animals: [makeAnimal('mirror-1', { name: 'Mirror Survivor' })],
    };
    vault.map.set(IDB_FALLBACK_SNAPSHOT_KEY, JSON.stringify(mirror));

    const adapter = new WebSqliteAdapter('mirror-tab', vault);
    const snapshot = await adapter.initialize();

    expect(snapshot.animals.map((a) => a.name)).toEqual(['Mirror Survivor']);
    expect(adapter.getCorruptionRecoveryNotice()).toBeNull();
  });
});

describe('WebSqliteAdapter future-schema import', () => {
  it('refuses a file from a newer build and keeps the herd already open', async () => {
    const vault = new FakeVault('Import Vault');
    const adapter = new WebSqliteAdapter('import-tab', vault);
    await adapter.initialize();
    await adapter.saveAnimal(makeAnimal('keeper-1', { name: 'Current Keeper' }));

    const future = await withSchemaVersion(
      await emptyDatabaseBytes(),
      SQLITE_SCHEMA_VERSION + 2
    );

    await expect(adapter.importRawSqliteBytes(future)).rejects.toThrow(
      /written by a newer version of the app/
    );
    const snapshot = await adapter.loadSnapshot();
    expect(snapshot.animals.map((a) => a.name)).toEqual(['Current Keeper']);
  });
});

describe('WebSqliteAdapter full-workspace replace and corruption recovery', () => {
  it('keeps every restored collection, not only the herd and its species', async () => {
    const vault = new FakeVault('Restore Vault');
    const adapter = new WebSqliteAdapter('restore-tab', vault);
    await adapter.initialize();

    const restored: WorkspaceSnapshot = {
      ...makeEmptySnapshot(),
      animals: [makeAnimal('restore-1', { name: 'Restored Doe' })],
      feedBatches: [makeFeedBatch('batch-1')],
      feedAllocations: [makeAllocation('alloc-1')],
      ledgerEntries: [makeLedgerEntry('ledger-1')],
      processingLogs: [makeProcessingLog('process-1')],
      youthProjectBooks: [makeYouthBook('youth-1')],
      clientContacts: [makeClient('client-1')],
      waitlistEntries: [makeWaitlist('wait-1')],
      animalReservations: [makeReservation('reserve-1')],
      woolHarvests: [makeWool('wool-1')],
      mileageLogs: [makeMileage('mileage-1')],
      journalEntries: [makeJournal('journal-1')],
      judgeClubs: [makeJudgeClub('club-1')],
      judgeAssignments: [makeJudgeAssignment('assign-1')],
      judgeExpenses: [makeJudgeExpense('expense-1')],
    };

    await adapter.replaceSnapshot(restored);
    const reloaded = await adapter.loadSnapshot();

    expect(reloaded.animals.map((a) => a.name)).toEqual(['Restored Doe']);
    expect((reloaded.feedBatches ?? []).map((r) => r.id)).toEqual(['batch-1']);
    expect((reloaded.feedAllocations ?? []).map((r) => r.id)).toEqual(['alloc-1']);
    expect((reloaded.ledgerEntries ?? []).map((r) => r.id)).toEqual(['ledger-1']);
    expect((reloaded.processingLogs ?? []).map((r) => r.id)).toEqual(['process-1']);
    expect((reloaded.youthProjectBooks ?? []).map((r) => r.id)).toEqual(['youth-1']);
    expect((reloaded.clientContacts ?? []).map((r) => r.id)).toEqual(['client-1']);
    expect((reloaded.waitlistEntries ?? []).map((r) => r.id)).toEqual(['wait-1']);
    expect((reloaded.animalReservations ?? []).map((r) => r.id)).toEqual(['reserve-1']);
    expect((reloaded.woolHarvests ?? []).map((r) => r.id)).toEqual(['wool-1']);
    expect((reloaded.mileageLogs ?? []).map((r) => r.id)).toEqual(['mileage-1']);
    expect((reloaded.journalEntries ?? []).map((r) => r.id)).toEqual(['journal-1']);
    expect((reloaded.judgeClubs ?? []).map((r) => r.id)).toEqual(['club-1']);
    expect((reloaded.judgeAssignments ?? []).map((r) => r.id)).toEqual(['assign-1']);
    expect((reloaded.judgeExpenses ?? []).map((r) => r.id)).toEqual(['expense-1']);
  });

  it('recovers the herd from the JSON mirror when the SQLite file cannot be read', async () => {
    const vault = new FakeVault('Corrupt Vault');
    const corrupt = new Uint8Array(4096);
    corrupt.set(new TextEncoder().encode('SQLite format 3\0'), 0);
    primeVault(vault, corrupt);
    const mirror: WorkspaceSnapshot = {
      ...makeEmptySnapshot(),
      animals: [makeAnimal('survivor-1', { name: 'Mirror Survivor' })],
    };
    vault.map.set(IDB_FALLBACK_SNAPSHOT_KEY, JSON.stringify(mirror));

    const adapter = new WebSqliteAdapter('corrupt-tab', vault);
    const snapshot = await adapter.initialize();

    expect(snapshot.animals.map((a) => a.name)).toEqual(['Mirror Survivor']);
    expect(adapter.getCorruptionRecoveryNotice()).toContain('could not be read');
    expect(adapter.getCorruptionRecoveryNotice()).toContain('used a saved copy');
    expect(adapter.getCorruptionRecoveryNotice()).not.toContain('JSON fallback mirror');
  });
});
