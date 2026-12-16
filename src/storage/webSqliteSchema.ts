/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Knows every column the local database has gained since the first release, and adds the missing ones on open.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The schema half of `src/storage/webSqliteAdapter.ts`, moved verbatim: the schema version, the
 * forward-only `ALTER TABLE ... ADD COLUMN` ladder and its parser, `applySchemaMigrations`,
 * `readSqliteUserVersion` and the newer-build guard. The adapter re-exports every public name, so no
 * call site moved and the migration order is untouched.
 */
import type { Database } from 'sql.js';
import { assertSchemaNotFromFuture } from '../domain/models';
import { PEDIGREE_SQLITE_SCHEMA } from './sqliteSchema';

export const SQLITE_SCHEMA_VERSION = 18;

/** Tables the migration-failure rescue streams out, in this order, when no snapshot can be read. */
const SALVAGE_TABLE_NAMES = ['animals', 'species_profiles'] as const;


const ALTER_TABLE_ADD_COLUMN_RE =
  /^ALTER TABLE\s+([a-zA-Z_][a-zA-Z0-9_]*)\s+ADD COLUMN\s+([a-zA-Z_][a-zA-Z0-9_]*)\b/i;

/**
 * Every column the schema has grown since the first shipped database, in the order it was added.
 * They live outside the migration so a forward-only test can rebuild an older table shape and prove
 * these same statements put it back.
 */
const ALTER_STATEMENTS: readonly string[] = [
    "ALTER TABLE workspace_settings ADD COLUMN custom_colors_json TEXT NOT NULL DEFAULT '{}';",
    "ALTER TABLE workspace_settings ADD COLUMN image_optimization_preset TEXT NOT NULL DEFAULT 'balanced';",
    "ALTER TABLE workspace_settings ADD COLUMN extra_settings_json TEXT NOT NULL DEFAULT '{}';",
    "ALTER TABLE workspace_settings ADD COLUMN currency_code TEXT NOT NULL DEFAULT 'USD';",
    'ALTER TABLE species_profiles ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;',
    "ALTER TABLE species_profiles ADD COLUMN default_animal_prefix TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE species_profiles ADD COLUMN preferred_unit TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE species_profiles ADD COLUMN memo_text TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE species_profiles ADD COLUMN memo_updated_at TEXT NOT NULL DEFAULT '';",
    'ALTER TABLE species_profiles ADD COLUMN maturity_days INTEGER NOT NULL DEFAULT 0;',
    'ALTER TABLE species_profiles ADD COLUMN junior_age_months INTEGER NOT NULL DEFAULT 0;',
    "ALTER TABLE species_profiles ADD COLUMN breed_overrides_json TEXT NOT NULL DEFAULT '[]';",
    "ALTER TABLE species_profiles ADD COLUMN target_weight_curve_json TEXT NOT NULL DEFAULT '[]';",
    "ALTER TABLE species_profiles ADD COLUMN crossbreed_json TEXT NOT NULL DEFAULT '{}';",
    'ALTER TABLE animals ADD COLUMN archived INTEGER NOT NULL DEFAULT 0;',
    'ALTER TABLE animals ADD COLUMN needs_attention INTEGER NOT NULL DEFAULT 0;',
    "ALTER TABLE animals ADD COLUMN ignored_conflicts_json TEXT NOT NULL DEFAULT '[]';",
    "ALTER TABLE animals ADD COLUMN suspected_carrier_of_json TEXT NOT NULL DEFAULT '[]';",
    "ALTER TABLE animals ADD COLUMN confirmed_carrier_of_json TEXT NOT NULL DEFAULT '[]';",
    "ALTER TABLE animals ADD COLUMN cleared_carrier_of_json TEXT NOT NULL DEFAULT '[]';",
    "ALTER TABLE animals ADD COLUMN rufus_level TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE animals ADD COLUMN ownership_type TEXT NOT NULL DEFAULT 'Owned';",
    'ALTER TABLE animals ADD COLUMN culled INTEGER NOT NULL DEFAULT 0;',
    "ALTER TABLE animals ADD COLUMN cull_date_iso TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE animals ADD COLUMN cull_reason TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE animals ADD COLUMN cull_kind TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE animals ADD COLUMN deceased_date_iso TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE animals ADD COLUMN death_cause TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE animals ADD COLUMN sold_date_iso TEXT NOT NULL DEFAULT '';",
    'ALTER TABLE animals ADD COLUMN sale_price_cents INTEGER NOT NULL DEFAULT 0;',
    'ALTER TABLE animals ADD COLUMN purchase_cost_cents INTEGER NOT NULL DEFAULT 0;',
    "ALTER TABLE animals ADD COLUMN buyer_name TEXT NOT NULL DEFAULT '';",
    'ALTER TABLE animals ADD COLUMN for_sale INTEGER NOT NULL DEFAULT 0;',
    'ALTER TABLE animals ADD COLUMN asking_price_cents INTEGER NOT NULL DEFAULT 0;',
    "ALTER TABLE animals ADD COLUMN sale_notes TEXT NOT NULL DEFAULT '';",
    'ALTER TABLE breedings ADD COLUMN service_fee_cents INTEGER NOT NULL DEFAULT 0;',
    "ALTER TABLE breedings ADD COLUMN service_fee_direction TEXT NOT NULL DEFAULT 'none';",
    "ALTER TABLE breedings ADD COLUMN ultrasound_date_iso TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE breedings ADD COLUMN ultrasound_result TEXT NOT NULL DEFAULT '';",
    'ALTER TABLE breedings ADD COLUMN ultrasound_fetal_count INTEGER NOT NULL DEFAULT 0;',
    "ALTER TABLE breedings ADD COLUMN ultrasound_projected_due_iso TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE breedings ADD COLUMN litter_weight_milestones_json TEXT NOT NULL DEFAULT '[]';",
    "ALTER TABLE care_logs ADD COLUMN medication_name TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE care_logs ADD COLUMN dosage TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE care_logs ADD COLUMN administration_route TEXT NOT NULL DEFAULT '';",
    'ALTER TABLE care_logs ADD COLUMN withdrawal_days INTEGER NOT NULL DEFAULT 0;',
    "ALTER TABLE care_logs ADD COLUMN withdrawal_clear_date_iso TEXT NOT NULL DEFAULT '';",
    'ALTER TABLE care_logs ADD COLUMN body_condition_score REAL NOT NULL DEFAULT 0;',
    'ALTER TABLE care_logs ADD COLUMN famacha_score INTEGER NOT NULL DEFAULT 0;',
    'ALTER TABLE care_logs ADD COLUMN fecal_egg_count INTEGER NOT NULL DEFAULT 0;',
    "ALTER TABLE care_logs ADD COLUMN ultrasound_result TEXT NOT NULL DEFAULT '';",
    'ALTER TABLE care_logs ADD COLUMN ultrasound_fetal_count INTEGER NOT NULL DEFAULT 0;',
    "ALTER TABLE animals ADD COLUMN offloaded_cold_key TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE animals ADD COLUMN offloaded_at_iso TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE cages ADD COLUMN unit_type TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE cages ADD COLUMN feed_lot_name TEXT NOT NULL DEFAULT '';",
    'ALTER TABLE cages ADD COLUMN feed_stock_remaining REAL NOT NULL DEFAULT 0;',
    "ALTER TABLE cages ADD COLUMN feed_stock_unit TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE cages ADD COLUMN daily_ration_note TEXT NOT NULL DEFAULT '';",
    'ALTER TABLE cages ADD COLUMN feed_low_threshold REAL NOT NULL DEFAULT 0;',
    'ALTER TABLE cages ADD COLUMN maintenance_interval_days INTEGER NOT NULL DEFAULT 0;',
    "ALTER TABLE cages ADD COLUMN maintenance_task_label TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE cages ADD COLUMN last_maintenance_date_iso TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE shows ADD COLUMN results_json TEXT NOT NULL DEFAULT '[]';",
    "ALTER TABLE workspace_tasks ADD COLUMN start_date_iso TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE species_profiles ADD COLUMN ear_number_uniqueness TEXT NOT NULL DEFAULT 'Sex';",
    'ALTER TABLE animals ADD COLUMN needs_fix_later INTEGER NOT NULL DEFAULT 0;',
    "ALTER TABLE animals ADD COLUMN weaned_date_iso TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE breedings ADD COLUMN weaned_date_iso TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE breedings ADD COLUMN palpation_date_iso TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE breedings ADD COLUMN palpation_result TEXT NOT NULL DEFAULT '';",
    'ALTER TABLE species_profiles ADD COLUMN record_stillborn_offspring INTEGER NOT NULL DEFAULT 0;',
    'ALTER TABLE care_logs ADD COLUMN body_condition_scale INTEGER NOT NULL DEFAULT 0;',
];

export interface SqliteSchemaAlterColumn {
  table: string;
  column: string;
  ddl: string;
}

/** The same statements, parsed, so tests can rebuild a pre-column table shape without a second list. */
export const SQLITE_SCHEMA_ALTER_COLUMNS: readonly SqliteSchemaAlterColumn[] =
  ALTER_STATEMENTS.flatMap((ddl) => {
    const match = ALTER_TABLE_ADD_COLUMN_RE.exec(ddl.trim());
    return match ? [{ table: match[1].toLowerCase(), column: match[2].toLowerCase(), ddl }] : [];
  });

export function applySchemaMigrations(
  db: Database,
  options?: { force?: boolean }
): boolean {
  const currentVersion = readSqliteUserVersion(db);
  if (!options?.force && currentVersion >= SQLITE_SCHEMA_VERSION) {
    return false;
  }

  const tableColumnsCache = new Map<string, Set<string>>();
  const getTableColumns = (tableName: string): Set<string> => {
    let cols = tableColumnsCache.get(tableName);
    if (!cols) {
      cols = new Set<string>();
      const pragmaStmt = db.prepare(`PRAGMA table_info(${tableName});`);
      try {
        while (pragmaStmt.step()) {
          const row = pragmaStmt.getAsObject() as { name?: unknown };
          if (typeof row.name === 'string' && row.name) {
            cols.add(row.name.toLowerCase());
          }
        }
      } finally {
        pragmaStmt.free();
      }
      tableColumnsCache.set(tableName, cols);
    }
    return cols;
  };

  let inTransaction = false;
  try {
    db.run('BEGIN TRANSACTION;');
    inTransaction = true;

    // Schema v10 renamed the two tables that still carried the old content word. The rename runs
    // before the DDL: `CREATE TABLE IF NOT EXISTS workspace_*` would otherwise leave the legacy
    // rows in a table nothing reads, which looks exactly like a wiped herd.
    const renameLegacyTable = (from: string, to: string): void => {
      if (getTableColumns(from).size === 0 || getTableColumns(to).size > 0) return;
      db.run(`ALTER TABLE ${from} RENAME TO ${to};`);
      tableColumnsCache.delete(from);
      tableColumnsCache.delete(to);
    };
    renameLegacyTable('barn_settings', 'workspace_settings');
    renameLegacyTable('barn_tasks', 'workspace_tasks');
    const settingsColumns = getTableColumns('workspace_settings');
    if (settingsColumns.has('barn_name') && !settingsColumns.has('workspace_name')) {
      db.run('ALTER TABLE workspace_settings RENAME COLUMN barn_name TO workspace_name;');
      tableColumnsCache.delete('workspace_settings');
    }

    // v14 renamed the offloaded key column. A v13 database still carries the earlier spelling while
    // every SELECT and INSERT of this build names the new one, so the link is moved before any read.
    // The old name is found by shape (`offloaded_*_key`) because the retired word lives in exactly one
    // constant, in `storage/coldStoreMigration.ts`; `offloaded_at_iso` does not end in `_key`.
    const animalColumns = getTableColumns('animals');
    const previousKeyColumn = [...animalColumns].find(
      (column) => column.startsWith('offloaded_') && column.endsWith('_key') && column !== 'offloaded_cold_key'
    );
    if (previousKeyColumn) {
      db.run(`ALTER TABLE animals RENAME COLUMN ${previousKeyColumn} TO offloaded_cold_key;`);
      // The DDL below clears this cache before the ALTER pass reads it again.
    }

    db.run(PEDIGREE_SQLITE_SCHEMA);
    // The rename pass above inspected tables that may not have existed yet, so the column cache is
    // stale now that the DDL has created them; a stale empty set would re-add an existing column.
    tableColumnsCache.clear();

    for (const stmt of ALTER_STATEMENTS) {
      const match = ALTER_TABLE_ADD_COLUMN_RE.exec(stmt.trim());
      if (match) {
        const tableName = match[1];
        const colName = match[2].toLowerCase();
        const existingCols = getTableColumns(tableName);
        if (existingCols.has(colName)) continue;
        db.run(stmt);
        existingCols.add(colName);
      } else {
        db.run(stmt);
      }
    }

    // A settings row written before v10 still carries the old primary key; the mapper reads either,
    // but the row itself moves so a fresh insert cannot create a second settings row.
    db.run("UPDATE workspace_settings SET id = 'workspace_settings' WHERE id = 'barn_settings';");

    db.run(`PRAGMA user_version = ${SQLITE_SCHEMA_VERSION};`);
    db.run('COMMIT;');
    inTransaction = false;
    return true;
  } catch (err) {
    if (inTransaction) {
      try {
        db.run('ROLLBACK;');
      } catch {
        // Ignore rollback failure if SQLite already rolled back
      }
    }
    throw err;
  }
}

export function readSqliteUserVersion(db: Database): number {
  try {
    const stmt = db.prepare('PRAGMA user_version;');
    try {
      if (stmt.step()) {
        const row = stmt.getAsObject() as { user_version?: unknown };
        const val = Number(row.user_version);
        return Number.isFinite(val) ? val : 0;
      }
    } finally {
      stmt.free();
    }
  } catch {
    // Ignore PRAGMA query failure
  }
  return 0;
}

/** A database stamped by a newer build has columns this build cannot see; refuse it, intact. */
export function assertDatabaseNotFromFuture(db: Database): void {
  assertSchemaNotFromFuture(readSqliteUserVersion(db), 'database', SQLITE_SCHEMA_VERSION);
}
