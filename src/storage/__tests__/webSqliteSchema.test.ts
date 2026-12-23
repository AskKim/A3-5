/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The schema half extracted to `src/storage/webSqliteSchema.ts`: the version stamp, the column list,
 * and a migration that is convergent (idempotent) and refuses a database from a newer build.
 */
import path from "node:path";
import initSqlJs, { type Database, type SqlJsStatic } from "sql.js";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("sql.js/dist/sql-wasm.wasm?url", () => ({
  default: path.resolve(
    process.cwd(),
    "node_modules/sql.js/dist/sql-wasm.wasm",
  ),
}));

import { PEDIGREE_SQLITE_SCHEMA } from "../sqliteSchema";
import {
  SQLITE_SCHEMA_ALTER_COLUMNS,
  SQLITE_SCHEMA_VERSION,
  applySchemaMigrations,
  assertDatabaseNotFromFuture,
  readSqliteUserVersion,
} from "../webSqliteSchema";

let SQL: SqlJsStatic;
let db: Database;

beforeAll(async () => {
  SQL = await initSqlJs({
    locateFile: (file: string) =>
      path.resolve(process.cwd(), "node_modules/sql.js/dist", file),
  });
});

beforeEach(() => {
  db = new SQL.Database();
  db.exec(PEDIGREE_SQLITE_SCHEMA);
});

describe("webSqliteSchema", () => {
  it("stamps the current version on a fresh database", () => {
    expect(readSqliteUserVersion(db)).toBe(0);
    applySchemaMigrations(db);
    expect(readSqliteUserVersion(db)).toBe(SQLITE_SCHEMA_VERSION);
  });

  it("is convergent: a second boot changes nothing", () => {
    applySchemaMigrations(db);
    const first = db.export();
    applySchemaMigrations(db);
    expect(readSqliteUserVersion(db)).toBe(SQLITE_SCHEMA_VERSION);
    expect(Buffer.from(db.export()).equals(Buffer.from(first))).toBe(true);
  });

  it("adds every declared column to an older table shape", () => {
    const column = SQLITE_SCHEMA_ALTER_COLUMNS.find(
      (entry) => entry.table === "animals",
    );
    expect(column).toBeDefined();
    const table = column!.table;
    const name = column!.column;
    db.exec(`ALTER TABLE ${table} DROP COLUMN ${name};`);
    applySchemaMigrations(db);
    const columns = (
      db.exec(`PRAGMA table_info(${table})`)[0].values as unknown[][]
    ).map((row) => String(row[1]));
    expect(columns).toContain(name);
    expect(readSqliteUserVersion(db)).toBe(SQLITE_SCHEMA_VERSION);
  });

  it("quotes an imported previous-key column name so a crafted name still restores and a normal name still works", () => {
    const restoreColumns = (previousKeyColumn: string): string[] => {
      const localDb = new SQL.Database();
      try {
        localDb.exec(PEDIGREE_SQLITE_SCHEMA);
        const quotedOldName = `"${previousKeyColumn.replace(/"/g, '""')}"`;
        localDb.run(
          `ALTER TABLE animals RENAME COLUMN offloaded_cold_key TO ${quotedOldName};`,
        );
        applySchemaMigrations(localDb);
        return (
          localDb.exec("PRAGMA table_info(animals)")[0].values as unknown[][]
        ).map((row) => String(row[1]));
      } finally {
        localDb.close();
      }
    };

    const craftedColumns = restoreColumns('offloaded_bad";x_key');
    expect(craftedColumns).toContain("offloaded_cold_key");
    expect(craftedColumns).not.toContain('offloaded_bad";x_key');

    const normalColumns = restoreColumns("offloaded_old_key");
    expect(normalColumns).toContain("offloaded_cold_key");
    expect(normalColumns).not.toContain("offloaded_old_key");
  });

  it("refuses a database written by a newer build", () => {
    db.run(`PRAGMA user_version = ${SQLITE_SCHEMA_VERSION + 5}`);
    expect(() => assertDatabaseNotFromFuture(db)).toThrow(
      /newer version of the app/,
    );
    db.run(`PRAGMA user_version = ${SQLITE_SCHEMA_VERSION}`);
    expect(() => assertDatabaseNotFromFuture(db)).not.toThrow();
  });
});
