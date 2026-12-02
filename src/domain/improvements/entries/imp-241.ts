/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Rename the SQLite Tables, Column and Print Preset to the Workspace Vocabulary.
 * PART 2 — FOR AI / DEVELOPERS: IMP-241, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-241.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_241: ImprovementEntry = {
  id: 'IMP-241',
  title: 'Rename the SQLite Tables, Column and Print Preset to the Workspace Vocabulary',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/storage/sqliteSchema.ts',
    'src/storage/webSqliteAdapter.ts',
    'src/storage/sqliteRowMappers.ts',
    'src/storage/sqliteRowWriters.ts',
    'src/storage/sqliteSnapshotReaders.ts',
    'src/storage/__tests__/schemaMigrations.test.ts',
    'src/storage/__tests__/postImportHardening.test.ts',
    'src/domain/pedigreePrintStyles.ts',
    'src/domain/models.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/sqliteSchema.ts',
      requiredSubstrings: ['CREATE TABLE IF NOT EXISTS workspace_settings (', 'CREATE TABLE IF NOT EXISTS workspace_tasks (', 'workspace_name TEXT NOT NULL'],
      forbiddenSubstrings: ['CREATE TABLE IF NOT EXISTS barn_settings', 'CREATE TABLE IF NOT EXISTS barn_tasks'],
    },
    {
      filePath: 'src/storage/webSqliteAdapter.ts',
      requiredSubstrings: ['SQLITE_SCHEMA_VERSION = 10', "renameLegacyTable('barn_settings', 'workspace_settings')", 'tableColumnsCache.clear()', "UPDATE workspace_settings SET id = 'workspace_settings'"],
    },
    {
      filePath: 'src/storage/__tests__/schemaMigrations.test.ts',
      requiredSubstrings: ['ALTER TABLE workspace_settings RENAME TO barn_settings', 'toBe(10)'],
    },
  ],
};
