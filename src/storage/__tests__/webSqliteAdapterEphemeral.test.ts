/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: In Private Browsing, Lockdown Mode or a browser that has refused
 * IndexedDB, the app still has to work: a breeder can look at their herd and add a record for this
 * session, but nothing is written to disk. Every write in the SQLite adapter has a branch for that
 * mode, and the export button still has to produce a real `.sqlite` file from memory. If any of
 * those branches silently tried to persist, the whole save would fail and the screen would look
 * broken instead of merely temporary.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `WebSqliteAdapter` with no IndexedDB available: `initialize` takes the ephemeral path (empty
 * workspace shell, in-memory SQLite), `isEphemeralMode()` reports it, no write tries to reach persistence,
 * a second adapter is fully independent, and `exportRawSqliteBytes` still yields a real database
 * that `inspectRawSqliteBytes` can read back.
 */

import path from 'node:path';
import initSqlJs from 'sql.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import { describeUnreadableBackup } from '../../components/hub/backupSentences';
import { inspectSnapshotBeforeRestorePure } from '../../domain/archiveInspector';
import type { Animal } from '../../domain/models';
import { PEDIGREE_SQLITE_SCHEMA } from '../sqliteSchema';
import {
  SQLITE_SCHEMA_ALTER_COLUMNS,
  SQLITE_SCHEMA_VERSION,
} from '../webSqliteSchema';
import { WebSqliteAdapter } from '../webSqliteAdapter';

function makeAnimal(id: string, name: string): Animal {
  const now = '2026-04-01T12:00:00.000Z';
  return {
    id,
    tattoo: id.toUpperCase(),
    name,
    species: 'Rabbit',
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

beforeEach(() => {
  // jsdom exposes no IndexedDB, which is exactly the Private Browsing / Lockdown Mode shape.
  vi.stubGlobal('indexedDB', undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('ephemeral SQLite mode (no IndexedDB)', () => {
  it('boots an empty workspace in memory and says the session is ephemeral', async () => {
    const adapter = new WebSqliteAdapter('ephemeral-tab');
    const snapshot = await adapter.initialize({ lightweightPhotos: true });

    expect(adapter.isEphemeralMode()).toBe(true);
    // No automatic path may seed sample data: the shell holds the preset species and no records.
    expect(snapshot.animals).toEqual([]);
    expect(snapshot.speciesProfiles.length).toBeGreaterThan(0);
    // The empty shell is itself the first write, so the epoch starts at 1 and never persists.
    expect(adapter.getLoadedEpoch()).toBe(1);
    expect(adapter.getWipedRecoveryContext()).toBeNull();
    expect(adapter.getCorruptionRecoveryNotice()).toBeNull();
  });

  it('keeps writes for the session without attempting to reach a disk', async () => {
    const adapter = new WebSqliteAdapter('ephemeral-writes');
    await adapter.initialize({ lightweightPhotos: true });

    await adapter.saveAnimal(makeAnimal('eph-1', 'Ephemeral Doe'));
    const loaded = await adapter.loadSnapshot({ lightweightPhotos: true });

    expect(loaded.animals.some((animal) => animal.id === 'eph-1')).toBe(true);
    // Nothing to sync from: there is no persisted epoch to be stale against.
    await expect(adapter.syncFromPersistedStorageIfStale()).resolves.toBe(false);
  });

  it('deletes for the session and leaves the rest of the herd alone', async () => {
    const adapter = new WebSqliteAdapter('ephemeral-deletes');
    await adapter.initialize({ lightweightPhotos: true });
    await adapter.saveAnimal(makeAnimal('eph-keep-1', 'Kept Doe'));
    await adapter.saveAnimal(makeAnimal('eph-keep-2', 'Kept Buck'));

    await adapter.saveAnimal(makeAnimal('eph-delete', 'Temporary'));
    await adapter.deleteAnimal('eph-delete');

    const loaded = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(loaded.animals.some((animal) => animal.id === 'eph-delete')).toBe(false);
    expect(loaded.animals.some((animal) => animal.id === 'eph-keep-1')).toBe(true);
    expect(loaded.animals.some((animal) => animal.id === 'eph-keep-2')).toBe(true);
  });

  it('still exports a real SQLite file from memory', async () => {
    const adapter = new WebSqliteAdapter('ephemeral-export');
    await adapter.initialize({ lightweightPhotos: true });
    await adapter.saveAnimal(makeAnimal('eph-export', 'Exported Doe'));

    const bytes = await adapter.exportRawSqliteBytes();

    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(String.fromCharCode(...bytes!.slice(0, 5))).toBe('SQLit');
    const inspected = await adapter.inspectRawSqliteBytes(bytes!, { lightweightPhotos: true });
    expect(inspected.animals.some((animal) => animal.id === 'eph-export')).toBe(true);
  });

  it('replaces the whole in-memory snapshot in one write', async () => {
    const adapter = new WebSqliteAdapter('ephemeral-replace');
    const initial = await adapter.initialize({ lightweightPhotos: true });
    await adapter.saveAnimal(makeAnimal('eph-replace', 'Original Doe'));
    const kept = (await adapter.loadSnapshot({ lightweightPhotos: true })).animals[0];

    await adapter.replaceSnapshot({
      ...initial,
      animals: [{ ...kept, name: 'Replaced Doe' }],
      animalPhotos: [],
    });
    const loaded = await adapter.loadSnapshot({ lightweightPhotos: true });

    expect(loaded.animals).toHaveLength(1);
    expect(loaded.animals[0].id).toBe(kept.id);
    expect(loaded.animals[0].name).toBe('Replaced Doe');
  });

  it('imports raw SQLite bytes into a second ephemeral tab', async () => {
    const source = new WebSqliteAdapter('ephemeral-source');
    await source.initialize({ lightweightPhotos: true });
    await source.saveAnimal(makeAnimal('eph-copied', 'Copied Doe'));
    const bytes = await source.exportRawSqliteBytes();

    const target = new WebSqliteAdapter('ephemeral-target');
    await target.initialize({ lightweightPhotos: true });
    const imported = await target.importRawSqliteBytes(bytes!, { lightweightPhotos: true });

    expect(target.isEphemeralMode()).toBe(true);
    expect(imported.animals.some((animal) => animal.id === 'eph-copied')).toBe(true);
  });

  it('answers empty and missing lookups without a disk behind them', async () => {
    const adapter = new WebSqliteAdapter('ephemeral-lookups');
    await adapter.initialize({ lightweightPhotos: true });

    await expect(adapter.loadAnimalPhotoDataUrlsBatch([])).resolves.toEqual({});
    await expect(adapter.loadAnimalPhotoDataUrl('no-such-photo')).resolves.toBeNull();
    await expect(adapter.loadFeedBatchTagPhotoDataUrl('')).resolves.toBeNull();
    await expect(adapter.loadFeedBatchTagPhotoDataUrl('no-such-batch')).resolves.toBeNull();
    await expect(adapter.loadLedgerEntryReceiptPhotoDataUrl('no-such-entry')).resolves.toBeNull();
  });

  it('keeps two ephemeral adapters completely independent', async () => {
    const tabA = new WebSqliteAdapter('ephemeral-a');
    const tabB = new WebSqliteAdapter('ephemeral-b');
    await tabA.initialize({ lightweightPhotos: true });
    await tabB.initialize({ lightweightPhotos: true });

    await tabA.saveAnimal(makeAnimal('eph-only-a', 'Only In A'));

    const bSnapshot = await tabB.loadSnapshot({ lightweightPhotos: true });
    expect(bSnapshot.animals.some((animal) => animal.id === 'eph-only-a')).toBe(false);
  });
});

describe('OLD-FILE-5 — a SQLite backup must be an app database', () => {
  async function sqlJs() {
    return initSqlJs({
      locateFile: () => path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
      useOldExtensionFunctions: false,
    });
  }

  it('OLD-FILE-5: refuses a foreign SQLite file with a widgets table and leaves the keeper records untouched', async () => {
    const SQL = await sqlJs();
    const foreign = new SQL.Database();
    let foreignBytes: Uint8Array;
    try {
      foreign.run(
        "CREATE TABLE widgets (id INTEGER PRIMARY KEY, label TEXT); INSERT INTO widgets (label) VALUES ('from another program');"
      );
      foreignBytes = foreign.export();
    } finally {
      foreign.close();
    }

    const adapter = new WebSqliteAdapter('old-file-5-keeper');
    await adapter.initialize({ lightweightPhotos: true });
    await adapter.saveAnimal(makeAnimal('old-file-5-keep', 'Kept Doe'));

    const cause = await adapter
      .inspectRawSqliteBytes(foreignBytes, { lightweightPhotos: true })
      .then(() => null, (err: unknown) => err);
    expect(cause).toBeInstanceOf(Error);
    expect((cause as Error).message).toMatch(/not a backup/i);
    expect((cause as Error).message).toMatch(/no app tables|another program/i);

    const sentence = describeUnreadableBackup('foreign-widgets.sqlite', null, cause);
    expect(sentence).toContain('foreign-widgets.sqlite');
    expect(sentence).toMatch(/SQLite database from another program/i);
    expect(sentence).toMatch(/nothing was changed/i);

    await expect(
      adapter.importRawSqliteBytes(foreignBytes, { lightweightPhotos: true })
    ).rejects.toThrow(/not a backup/i);
    const after = await adapter.loadSnapshot({ lightweightPhotos: true });
    expect(after.animals.map((animal) => animal.id)).toEqual(['old-file-5-keep']);
    expect(after.animals[0].name).toBe('Kept Doe');
  });

  it("OLD-FILE-5: refuses another app's SQLite animals table when it lacks the app's columns", async () => {
    const SQL = await sqlJs();
    const foreign = new SQL.Database();
    let foreignBytes: Uint8Array;
    try {
      foreign.run("CREATE TABLE animals (id INTEGER PRIMARY KEY, label TEXT); INSERT INTO animals (label) VALUES ('Widget Farm');");
      foreignBytes = foreign.export();
    } finally {
      foreign.close();
    }

    await expect(
      new WebSqliteAdapter('old-file-5-animals-shape').inspectRawSqliteBytes(foreignBytes, {
        lightweightPhotos: true,
      })
    ).rejects.toThrow(/not a backup/i);
  });

  it('OLD-FILE-5: still accepts an older A3-5 backup with legacy barn table names and keeps its records', async () => {
    const SQL = await sqlJs();
    const db = new SQL.Database();
    let bytes: Uint8Array;
    try {
      db.run(PEDIGREE_SQLITE_SCHEMA);
      db.run('ALTER TABLE workspace_settings RENAME TO barn_settings;');
      db.run('ALTER TABLE barn_settings RENAME COLUMN workspace_name TO barn_name;');
      db.run('ALTER TABLE workspace_tasks RENAME TO barn_tasks;');
      db.run('PRAGMA user_version = 9;');
      db.run(
        "INSERT INTO barn_settings (id, barn_name, breeder_name, preferred_unit, default_species, pinned_landing_species, default_generations, theme_mode, updated_at) VALUES ('barn_settings', 'Old Meadow', 'Old Breeder', 'lbs_oz', 'Rabbit', '', 3, 'light', '2025-01-01T00:00:00.000Z');"
      );
      const columnStmt = db.prepare('PRAGMA table_info(animals);');
      const columns: Array<{ name: string; type: string }> = [];
      try {
        while (columnStmt.step()) {
          const row = columnStmt.getAsObject() as { name?: unknown; type?: unknown };
          columns.push({ name: String(row.name), type: String(row.type ?? '') });
        }
      } finally {
        columnStmt.free();
      }
      const values = columns.map((column) => {
        switch (column.name) {
          case 'id':
            return "'old-file-5-animal'";
          case 'name':
            return "'Old Backup Doe'";
          case 'tattoo':
            return "'OLD5'";
          case 'species':
            return "'Rabbit'";
          case 'breed':
            return "'Rex'";
          case 'variety':
            return "'Castor'";
          case 'sex':
            return "'Female'";
          case 'status':
            return "'Active'";
          case 'birth_date_iso':
            return "'2024-01-01'";
          case 'created_at':
          case 'updated_at':
            return "'2025-01-01T00:00:00.000Z'";
          default:
            if (column.name.endsWith('_json')) return "'[]'";
            if (/INT|REAL|FLOA|DOUB|NUM/i.test(column.type)) return '0';
            return "''";
        }
      });
      db.run(
        `INSERT INTO animals (${columns.map((column) => column.name).join(', ')}) VALUES (${values.join(', ')});`
      );
      bytes = db.export();
    } finally {
      db.close();
    }

    const adapter = new WebSqliteAdapter('old-file-5-old-backup');
    await adapter.initialize({ lightweightPhotos: true });
    const inspected = await adapter.inspectRawSqliteBytes(bytes, { lightweightPhotos: true });
    expect(inspected.settings.workspaceName).toBe('Old Meadow');
    expect(inspected.animals.map((animal) => animal.name)).toContain('Old Backup Doe');

    const imported = await adapter.importRawSqliteBytes(bytes, { lightweightPhotos: true });
    expect(imported.settings.workspaceName).toBe('Old Meadow');
    expect((await adapter.loadSnapshot({ lightweightPhotos: true })).animals.map((animal) => animal.name)).toContain(
      'Old Backup Doe'
    );
  });
});

describe('OLD-FILE look — old, foreign and damaged backups through the real reader', () => {
  async function sqlJs() {
    return initSqlJs({
      locateFile: () => path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
      useOldExtensionFunctions: false,
    });
  }

  async function exportTodayBackup(workspaceName: string, breederName: string, animalName: string) {
    const source = new WebSqliteAdapter(`old-file-look-source-${workspaceName}`);
    const base = await source.initialize({ lightweightPhotos: true });
    await source.replaceSnapshot({
      ...base,
      settings: { ...base.settings, workspaceName, breederName },
      animals: [makeAnimal(`old-file-look-${animalName}`, animalName)],
    });
    const bytes = await source.exportRawSqliteBytes();
    if (!bytes) throw new Error('export produced no bytes');
    return bytes;
  }

  /** One older schema shape from the real forward-only ladder, with a seeded settings row and animal. */
  function buildLegacyShape(SQL: Awaited<ReturnType<typeof sqlJs>>, version: number): Uint8Array {
    const db = new SQL.Database();
    try {
      db.run(PEDIGREE_SQLITE_SCHEMA);
      const drift = SQLITE_SCHEMA_ALTER_COLUMNS.filter(
        (column) => column.table === 'animals' || column.table === 'workspace_settings'
      );
      const missing = Math.min(version * 2, drift.length);
      for (const column of drift.slice(drift.length - missing)) {
        db.run(`ALTER TABLE ${column.table} DROP COLUMN ${column.column};`);
      }
      if (version < 10) {
        db.run('ALTER TABLE workspace_settings RENAME TO barn_settings;');
        db.run('ALTER TABLE barn_settings RENAME COLUMN workspace_name TO barn_name;');
        db.run('ALTER TABLE workspace_tasks RENAME TO barn_tasks;');
      }
      db.run(`PRAGMA user_version = ${version};`);
      const settingsTable = version < 10 ? 'barn_settings' : 'workspace_settings';
      const nameColumn = version < 10 ? 'barn_name' : 'workspace_name';
      const settingsId = version < 10 ? 'barn_settings' : 'workspace_settings';
      db.run(
        `INSERT INTO ${settingsTable} (id, ${nameColumn}, breeder_name, preferred_unit, default_species, pinned_landing_species, default_generations, theme_mode, updated_at) VALUES ('${settingsId}', 'Old Barn ${version}', 'Old Keeper', 'lbs_oz', 'Rabbit', '', 3, 'light', '2025-01-01T00:00:00.000Z');`
      );
      const columns: Array<{ name: string; type: string }> = [];
      const columnStmt = db.prepare('PRAGMA table_info(animals);');
      try {
        while (columnStmt.step()) {
          const row = columnStmt.getAsObject() as { name?: unknown; type?: unknown };
          columns.push({ name: String(row.name), type: String(row.type ?? '') });
        }
      } finally {
        columnStmt.free();
      }
      const values = columns.map((column) => {
        switch (column.name) {
          case 'id':
            return `'old-${version}'`;
          case 'name':
            return `'Old Doe ${version}'`;
          case 'tattoo':
            return `'O${version}'`;
          case 'species':
            return "'Rabbit'";
          case 'breed':
            return "'Rex'";
          case 'variety':
            return "'Castor'";
          case 'sex':
            return "'Female'";
          case 'status':
            return "'Active'";
          case 'birth_date_iso':
            return "'2024-01-01'";
          case 'created_at':
          case 'updated_at':
            return "'2025-01-01T00:00:00.000Z'";
          default:
            if (column.name.endsWith('_json')) return "'[]'";
            if (/INT|REAL|FLOA|DOUB|NUM/i.test(column.type)) return '0';
            return "''";
        }
      });
      db.run(
        `INSERT INTO animals (${columns.map((column) => column.name).join(', ')}) VALUES (${values.join(', ')});`
      );
      return db.export();
    } finally {
      db.close();
    }
  }

  it('accepts and restores a backup this app wrote today', async () => {
    const bytes = await exportTodayBackup('Today Barn', 'Today Keeper', 'Today Doe');
    const target = new WebSqliteAdapter('old-file-look-today');
    await target.initialize({ lightweightPhotos: true });

    const inspected = await target.inspectRawSqliteBytes(bytes, { lightweightPhotos: true });
    expect(inspected.settings.workspaceName).toBe('Today Barn');
    expect(inspected.animals.map((animal) => animal.name)).toContain('Today Doe');

    const imported = await target.importRawSqliteBytes(bytes, { lightweightPhotos: true });
    expect(imported.settings.workspaceName).toBe('Today Barn');
    const created = await target.loadSnapshot({ lightweightPhotos: true });
    expect(created.animals.map((animal) => animal.name)).toContain('Today Doe');
  });

  it('accepts every older schema shape from v0 through the newest pre-current version', async () => {
    const SQL = await sqlJs();
    const reader = new WebSqliteAdapter('old-file-look-legacy');
    await reader.initialize({ lightweightPhotos: true });

    for (let version = 0; version < SQLITE_SCHEMA_VERSION; version += 1) {
      const bytes = buildLegacyShape(SQL, version);
      const inspected = await reader.inspectRawSqliteBytes(bytes, { lightweightPhotos: true });
      expect(inspected.settings.workspaceName, `v${version} workspace name`).toBe(`Old Barn ${version}`);
      expect(inspected.animals.map((animal) => animal.name), `v${version} animal`).toContain(
        `Old Doe ${version}`
      );
    }

    const oldest = buildLegacyShape(SQL, 0);
    const imported = await reader.importRawSqliteBytes(oldest, { lightweightPhotos: true });
    expect(imported.settings.workspaceName).toBe('Old Barn 0');
    expect(imported.animals.map((animal) => animal.name)).toContain('Old Doe 0');
  });

  it('accepts another keeper’s app backup and names the incoming workspace before replace', async () => {
    const bytes = await exportTodayBackup('Friend Barn', 'Friend Keeper', 'Friend Doe');
    const keeper = new WebSqliteAdapter('old-file-look-keeper');
    await keeper.initialize({ lightweightPhotos: true });
    await keeper.saveAnimal(makeAnimal('old-file-look-mine', 'My Doe'));
    const before = await keeper.loadSnapshot({ lightweightPhotos: true });

    const incoming = await keeper.inspectRawSqliteBytes(bytes, { lightweightPhotos: true });
    expect(incoming.settings.workspaceName).toBe('Friend Barn');
    expect(incoming.settings.breederName).toBe('Friend Keeper');
    expect(incoming.animals.map((animal) => animal.name)).toContain('Friend Doe');

    const inspection = inspectSnapshotBeforeRestorePure(incoming, before, {
      fileName: 'friend.sqlite',
      sourceFormat: 'sqlite',
    });
    expect(inspection.workspaceName).toBe('Friend Barn');
    expect(inspection.replaceImpact?.currentAnimalCount).toBe(1);
    expect(inspection.replaceImpact?.currentAnimalsNotInIncoming).toBe(1);
    expect(inspection.replaceImpact?.droppedAnimals.map((animal) => animal.name)).toContain('My Doe');

    const imported = await keeper.importRawSqliteBytes(bytes, { lightweightPhotos: true });
    expect(imported.settings.workspaceName).toBe('Friend Barn');
    expect(imported.settings.breederName).toBe('Friend Keeper');
    const after = await keeper.loadSnapshot({ lightweightPhotos: true });
    expect(after.animals.map((animal) => animal.name)).toContain('Friend Doe');
    expect(after.animals.map((animal) => animal.name)).not.toContain('My Doe');
  });

  it('OLD-FILE-8: refuses a truncated SQLite file whose header still passes and leaves records untouched', async () => {
    const full = await exportTodayBackup('Cut Barn', 'Cut Keeper', 'Cut Doe');
    const pageSize = (full[16] << 8) | full[17];
    const cut = full.slice(0, Math.floor(full.length / 2));
    // A truncated copy can arrive with its header page count zeroed; the header check then passes,
    // so only the SQLite engine notices the missing pages.
    cut[28] = 0;
    cut[29] = 0;
    cut[30] = 0;
    cut[31] = 0;
    expect(pageSize).toBeGreaterThan(0);
    expect(cut.length).toBeLessThan(full.length - pageSize);

    const keeper = new WebSqliteAdapter('old-file-look-cut');
    await keeper.initialize({ lightweightPhotos: true });
    await keeper.saveAnimal(makeAnimal('old-file-look-kept', 'Kept Doe'));

    const inspectCause = await keeper
      .inspectRawSqliteBytes(cut, { lightweightPhotos: true })
      .then(() => null, (err: unknown) => err);
    expect(inspectCause).toBeInstanceOf(Error);
    const sentence = describeUnreadableBackup('cut.sqlite', null, inspectCause);
    expect(sentence).toContain('cut.sqlite');
    expect(sentence).toMatch(/cut short or damaged/i);
    expect(sentence).toMatch(/Nothing in your records was changed/);
    expect(sentence).not.toContain('Try that file again');

    await expect(
      keeper.importRawSqliteBytes(cut, { lightweightPhotos: true })
    ).rejects.toThrow();
    const after = await keeper.loadSnapshot({ lightweightPhotos: true });
    expect(after.animals.map((animal) => animal.name)).toEqual(['Kept Doe']);
  });
});
