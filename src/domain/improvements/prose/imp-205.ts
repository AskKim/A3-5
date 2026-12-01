/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-205, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_205: ImprovementProse = {
  summary: 'Adds `src/storage/__tests__/schemaMigrations.test.ts` (13 cases) as a forward-only matrix. Version 0 through 8 each gets a fixture database whose `animals` and `barn_settings` tables are missing the columns added after that era — a seeded row included — and `applySchemaMigrations` must put every column back with its declared default, keep the row’s own values byte-for-byte, stamp v9, and then issue zero `db.run` calls on a second boot. A version without a fixture fails the suite with the version named instead of being skipped, and a guard test asserts a database stamped by a *newer* build is never downgraded or touched. A force re-stamp on a current database must not duplicate a column, and a migration that throws mid-transaction must leave the row queryable and the version unchanged, which is the pre-reset dump’s salvage path. To make the fixtures possible without a second copy of the migration, `webSqliteAdapter.ts` now exports `SQLITE_SCHEMA_VERSION` and `SQLITE_SCHEMA_ALTER_COLUMNS` (the shipped ALTER statements, parsed): the older table shape is rebuilt by dropping those exact columns, so a newly added column lands in the matrix automatically.',
  userIntent: 'The schema has grown to v9, but the migration gate had only ever been proven from v0 on a single table: no test built a database at the versions between, so a version that silently skipped the add-column pass — or a column whose default was lost on an upgraded row — would only surface as an empty field in a real breeder’s herd after an update.',
  restorePlaybook: [
    'Fixture drift is expressed by dropping the tail of `SQLITE_SCHEMA_ALTER_COLUMNS`, so `LEGACY_FIXTURES` values are counts, not versions of record: bump `SQLITE_SCHEMA_VERSION` and add the new version’s entry or the first case fails by name.',
    '`ALTER TABLE … DROP COLUMN` needs SQLite 3.35+; the bundled sql.js currently reports 3.54.1, so a downgrade of that dependency would break fixture construction, not the migration itself.',
    'The suite pins `SQLITE_SCHEMA_VERSION` to 9 on purpose: a schema bump must be a deliberate edit that also extends the ladder, never a silently enlarged loop.',
  ],
};
