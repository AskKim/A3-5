/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file: the SQLite migration rescue now streams its
 * two salvage tables instead of materialising both before writing anything.
 * PART 2 — FOR AI / DEVELOPERS: IMP-318. Registered through `./index.ts`; do not move it into a
 * `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_318: ImprovementEntry = {
  id: 'IMP-318',
  title: 'The SQLite Migration Rescue Streams Its Tables Instead of SELECT * Into Memory',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/storage/sqliteSnapshotReaders.ts',
    'src/storage/webSqliteAdapter.ts',
    'src/storage/__tests__/sqliteSnapshotReaders.test.ts',
    'src/domain/improvements/entries/imp-315.ts',
    'src/domain/improvements/entries/index.ts',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/webSqliteAdapter.ts',
      requiredSubstrings: [
        'storeBatches: this.streamSalvageStoreBatches()',
        'queryObjectBatchesFromDb(this.db',
      ],
      rationale:
        'The rescue must stay streamed: a `SELECT *` back into `stores:` restores the CRIT the rerun reported.',
    },
    {
      filePath: 'src/storage/sqliteSnapshotReaders.ts',
      requiredSubstrings: ['export function* queryObjectBatchesFromDb', 'stmt.free();'],
      rationale:
        'One statement per table, freed in `finally`: a leaked prepared statement pins the page cache for the rest of the session.',
    },
  ],
};
