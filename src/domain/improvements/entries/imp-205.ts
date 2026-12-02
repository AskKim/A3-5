/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Prove Every Historical SQLite user_version Migrates Forward.
 * PART 2 — FOR AI / DEVELOPERS: IMP-205, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-205.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_205: ImprovementEntry = {
  id: 'IMP-205',
  title: 'Prove Every Historical SQLite user_version Migrates Forward',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/storage/__tests__/schemaMigrations.test.ts',
    'src/storage/webSqliteAdapter.ts',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-platform-depth.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/webSqliteAdapter.ts',
      requiredSubstrings: [
        'export const SQLITE_SCHEMA_VERSION = 10',
        'export const SQLITE_SCHEMA_ALTER_COLUMNS',
      ],
      rationale:
        'The matrix builds its fixtures from these two exports; without them the test would have to duplicate the ALTER list, and a new migration column could ship without the suite seeing it.',
    },
    {
      filePath: 'src/storage/__tests__/schemaMigrations.test.ts',
      requiredSubstrings: [
        'migrates a user_version',
        'never downgrades a database stamped by a newer build',
        'leaves the legacy rows queryable when a migration fails',
      ],
      rationale:
        'These three cases are the contract: every historical version converges, a newer database is never downgraded, and a failed migration still leaves the rows the pre-reset dump would salvage.',
    },
  ],
};
