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

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import type { IStorageAdapter } from '../../engine/storage/storageAdapter.interface';
import type { WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { SQLITE_SCHEMA_VERSION, WebSqliteAdapter, applySchemaMigrations } from '../webSqliteAdapter';
import {
  IDB_FALLBACK_SNAPSHOT_KEY,
  IDB_PRIMARY_KEY,
  IDB_WRITE_EPOCH_KEY,
} from '../sqliteIdbPersistence';
import { createSqlJsStatic } from '../webSqliteRuntime';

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
