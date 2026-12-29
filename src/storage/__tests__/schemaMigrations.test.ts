/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Forward-only migration matrix for the SQLite schema.
 *
 * Every `user_version` this app has ever stamped gets a fixture database whose `animals` and
 * `workspace_settings` tables are missing the columns added after that era, seeded with a real row. The
 * shipped `applySchemaMigrations` must put every column back with its declared default, keep the
 * row's own values untouched, stamp the current version, and then go quiet on a second boot.
 *
 * The repository does not keep per-version schemas, so the fixtures are a deliberate monotone
 * ladder of drift depth rather than recovered history: v0 predates every added column and v18 is
 * missing only the most recent one. What is proven is convergence from each depth — not
 * archaeology — and a version bumped without a matching fixture fails instead of being skipped.
 */

import path from 'node:path';
import initSqlJs, { type BindParams, type Database, type SqlJsStatic } from 'sql.js';
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

import { LEGACY_COLD_DIR } from '../coldStoreMigration';
import { PEDIGREE_SQLITE_SCHEMA } from '../sqliteSchema';
import {
  applySchemaMigrations,
  readSqliteUserVersion,
  SQLITE_SCHEMA_ALTER_COLUMNS,
  SQLITE_SCHEMA_VERSION,
  type SqliteSchemaAlterColumn,
} from '../webSqliteSchema';

const MIGRATED_TABLES = ['animals', 'workspace_settings'] as const;

/**
 * The key column as v13 spelled it, derived from the one constant that names the retired word so
 * this fixture cannot become a second place the word lives.
 */
const LEGACY_KEY_COLUMN = `offloaded_${LEGACY_COLD_DIR}_key`;

const DRIFT_COLUMNS: readonly SqliteSchemaAlterColumn[] = SQLITE_SCHEMA_ALTER_COLUMNS.filter(
  (column) => (MIGRATED_TABLES as readonly string[]).includes(column.table)
);

/**
 * Columns each historical fixture is missing: 0 predates every added column, 18 is the closest to
 * current. Clamped to the real list, so adding a column does not invalidate the ladder.
 */
const LEGACY_FIXTURES: Record<number, number> = {
  0: 999,
  1: 26,
  2: 22,
  3: 18,
  4: 14,
  5: 10,
  6: 6,
  7: 3,
  8: 1,
  9: 0,
  10: 0,
  11: 0,
  12: 0,
  13: 0,
  14: 0,
  15: 0,
  16: 0,
  17: 0,
  18: 1,
  19: 1,
  20: 0,
};

let SQL: SqlJsStatic;

beforeAll(async () => {
  SQL = await initSqlJs({
    locateFile: () => path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
    useOldExtensionFunctions: false,
  });
});

interface ColumnInfo {
  name: string;
  type: string;
}

function tableInfo(db: Database, table: string): ColumnInfo[] {
  const stmt = db.prepare(`PRAGMA table_info(${table});`);
  const columns: ColumnInfo[] = [];
  try {
    while (stmt.step()) {
      const row = stmt.getAsObject() as { name?: unknown; type?: unknown };
      if (typeof row.name === 'string' && row.name) {
        columns.push({ name: row.name.toLowerCase(), type: String(row.type ?? '') });
      }
    }
  } finally {
    stmt.free();
  }
  return columns;
}

function tableColumns(db: Database, table: string): string[] {
  return tableInfo(db, table).map((column) => column.name);
}

function seedRow(db: Database, table: string, id: string): void {
  const columns = tableInfo(db, table);
  const names = columns.map((column) => column.name);
  const values = columns.map((column) => {
    if (column.name === 'id') return `'${id}'`;
    return /INT|REAL|NUM|FLOA|DOUB/i.test(column.type) ? '1' : `'legacy-${column.name}'`;
  });
  db.run(`INSERT INTO ${table} (${names.join(', ')}) VALUES (${values.join(', ')});`);
}

function readRow(db: Database, table: string, id: string): Record<string, unknown> {
  const stmt = db.prepare(`SELECT * FROM ${table} WHERE id = $id;`);
  try {
    stmt.bind({ $id: id });
    if (!stmt.step()) throw new Error(`No ${table} row for ${id}`);
    return stmt.getAsObject() as Record<string, unknown>;
  } finally {
    stmt.free();
  }
}

function missingColumnCount(version: number): number {
  return Math.min(LEGACY_FIXTURES[version], DRIFT_COLUMNS.length);
}

function droppedColumns(version: number): readonly SqliteSchemaAlterColumn[] {
  return DRIFT_COLUMNS.slice(DRIFT_COLUMNS.length - missingColumnCount(version));
}

/** A database as that version would have left it: current tables minus the later columns. */
function buildLegacyFixture(version: number): Database {
  const db = new SQL.Database();
  db.run(PEDIGREE_SQLITE_SCHEMA);
  for (const column of droppedColumns(version)) {
    db.run(`ALTER TABLE ${column.table} DROP COLUMN ${column.column};`);
  }
  if (version < 10) {
    db.run('ALTER TABLE workspace_settings RENAME TO barn_settings;');
    db.run('ALTER TABLE barn_settings RENAME COLUMN workspace_name TO barn_name;');
    db.run('ALTER TABLE workspace_tasks RENAME TO barn_tasks;');
  }
  // v13 kept the offloaded key under the retired spelling; v14 renames it. A deeper fixture already
  // dropped the column, so the later ALTER adds it under the cold spelling and there is nothing to
  // rename — exactly what a database older than v13 looks like.
  if (version < 14 && tableColumns(db, 'animals').includes('offloaded_cold_key')) {
    db.run(`ALTER TABLE animals RENAME COLUMN offloaded_cold_key TO ${LEGACY_KEY_COLUMN};`);
  }
  db.run(`PRAGMA user_version = ${version};`);
  seedRow(db, 'animals', 'legacy-animal');
  seedRow(db, version < 10 ? 'barn_settings' : 'workspace_settings', 'legacy-settings');
  return db;
}

function declaredDefault(ddl: string): string | number | null {
  const match = /DEFAULT\s+('([^']*)'|(-?\d+(?:\.\d+)?))/i.exec(ddl);
  if (!match) return null;
  return match[2] !== undefined ? match[2] : Number(match[3]);
}

describe('forward-only SQLite migration matrix', () => {
  it('has a legacy fixture for every version the app has ever stamped', () => {
    expect(SQLITE_SCHEMA_VERSION).toBe(21);
    for (let version = 0; version < SQLITE_SCHEMA_VERSION; version += 1) {
      expect(
        LEGACY_FIXTURES[version],
        `No legacy fixture for user_version ${version} — add one to LEGACY_FIXTURES when SQLITE_SCHEMA_VERSION bumps.`
      ).toBeTypeOf('number');
    }
    expect(DRIFT_COLUMNS.length).toBeGreaterThan(0);
  });

  for (let version = 0; version < SQLITE_SCHEMA_VERSION; version += 1) {
    it(`migrates a user_version ${version} database to v${SQLITE_SCHEMA_VERSION} without losing a row`, () => {
      const reference = new SQL.Database();
      reference.run(PEDIGREE_SQLITE_SCHEMA);
      applySchemaMigrations(reference);
      const db = buildLegacyFixture(version);
      try {
        expect(readSqliteUserVersion(db)).toBe(version);
        const before = readRow(db, 'animals', 'legacy-animal');
        for (const column of droppedColumns(version)) {
          expect(
            tableColumns(db, column.table),
            `${column.table} should not have ${column.column} yet`
          ).not.toContain(column.column);
        }

        expect(applySchemaMigrations(db)).toBe(true);
        expect(readSqliteUserVersion(db)).toBe(SQLITE_SCHEMA_VERSION);

        for (const table of MIGRATED_TABLES) {
          expect(tableColumns(db, table).sort(), `${table} columns`).toEqual(
            tableColumns(reference, table).sort()
          );
        }

        const animalsAfter = readRow(db, 'animals', 'legacy-animal');
        if (version < 14 && LEGACY_KEY_COLUMN in before) {
          // The offload link followed the rename: the same value, under the cold-store column.
          expect(animalsAfter.offloaded_cold_key, 'offload link survived the column rename').toEqual(
            before[LEGACY_KEY_COLUMN]
          );
        }
        for (const [column, value] of Object.entries(before)) {
          if (column === LEGACY_KEY_COLUMN) continue;
          expect(animalsAfter[column], `animals.${column} kept its value`).toEqual(value);
        }

        const reAdded = droppedColumns(version);
        // v9 and v10 predate no added column; the rename is what v9 proves and v10 proves a
        // current-shape database boots unchanged; v18 proves the v19 deleted-date column is added.
        if (version < 9) expect(reAdded.length).toBeGreaterThan(0);
        for (const column of reAdded) {
          const expected = declaredDefault(column.ddl);
          expect(expected, `no parseable DEFAULT in ${column.ddl}`).not.toBeNull();
          const row =
            column.table === 'animals'
              ? animalsAfter
              : readRow(db, 'workspace_settings', 'legacy-settings');
          expect(row[column.column], `${column.table}.${column.column} default`).toEqual(expected);
        }

        const runSpy = vi.spyOn(db, 'run');
        expect(applySchemaMigrations(db)).toBe(false);
        expect(runSpy).not.toHaveBeenCalled();
        runSpy.mockRestore();
      } finally {
        db.close();
        reference.close();
      }
    });
  }

  it('adds the body condition scale column to a v17 database that predates it', () => {
    const db = new SQL.Database();
    try {
      db.run(PEDIGREE_SQLITE_SCHEMA);
      db.run('ALTER TABLE care_logs DROP COLUMN body_condition_scale;');
      db.run('PRAGMA user_version = 17;');
      expect(tableColumns(db, 'care_logs')).not.toContain('body_condition_scale');

      expect(applySchemaMigrations(db)).toBe(true);
      expect(tableColumns(db, 'care_logs')).toContain('body_condition_scale');
      expect(readSqliteUserVersion(db)).toBe(SQLITE_SCHEMA_VERSION);
    } finally {
      db.close();
    }
  });

  it('adds the weaning date column to a v15 database that predates it', () => {
    const db = new SQL.Database();
    try {
      db.run(PEDIGREE_SQLITE_SCHEMA);
      db.run('ALTER TABLE breedings DROP COLUMN weaned_date_iso;');
      db.run('PRAGMA user_version = 15;');
      expect(tableColumns(db, 'breedings')).not.toContain('weaned_date_iso');

      expect(applySchemaMigrations(db)).toBe(true);
      expect(tableColumns(db, 'breedings')).toContain('weaned_date_iso');
      expect(readSqliteUserVersion(db)).toBe(SQLITE_SCHEMA_VERSION);
    } finally {
      db.close();
    }
  });

  it('never downgrades a database stamped by a newer build', () => {
    const db = new SQL.Database();
    try {
      db.run(PEDIGREE_SQLITE_SCHEMA);
      db.run(`PRAGMA user_version = ${SQLITE_SCHEMA_VERSION + 1};`);
      const runSpy = vi.spyOn(db, 'run');

      expect(applySchemaMigrations(db)).toBe(false);
      expect(runSpy).not.toHaveBeenCalled();
      expect(readSqliteUserVersion(db)).toBe(SQLITE_SCHEMA_VERSION + 1);
      runSpy.mockRestore();
    } finally {
      db.close();
    }
  });

  it('re-stamps under force without duplicating a column', () => {
    const db = new SQL.Database();
    try {
      db.run(PEDIGREE_SQLITE_SCHEMA);
      db.run(`PRAGMA user_version = 0;`);
      const columnsBefore = tableColumns(db, 'animals');

      expect(applySchemaMigrations(db, { force: true })).toBe(true);
      expect(readSqliteUserVersion(db)).toBe(SQLITE_SCHEMA_VERSION);
      expect(tableColumns(db, 'animals').sort()).toEqual([...columnsBefore].sort());
    } finally {
      db.close();
    }
  });

  it('leaves the legacy rows queryable when a migration fails, so the pre-reset dump has data', () => {
    const db = buildLegacyFixture(0);
    try {
      const legacyAnimalsColumns = tableColumns(db, 'animals');
      const originalRun = db.run.bind(db);
      const runSpy = vi.spyOn(db, 'run').mockImplementation((sql: string, params?: BindParams) => {
        if (String(sql).includes('PRAGMA user_version =')) {
          throw new Error('Simulated disk error mid-migration');
        }
        return originalRun(sql, params);
      });

      expect(() => applySchemaMigrations(db)).toThrow(/Simulated disk error/);
      runSpy.mockRestore();

      expect(readSqliteUserVersion(db)).toBe(0);
      const row = readRow(db, 'animals', 'legacy-animal');
      expect(row.name).toBe('legacy-name');
      const raw = db.exec('SELECT id FROM animals');
      expect(raw[0].values.map((values) => values[0])).toEqual(['legacy-animal']);
      expect(tableColumns(db, 'animals')).toEqual(legacyAnimalsColumns);
    } finally {
      db.close();
    }
  });
});
