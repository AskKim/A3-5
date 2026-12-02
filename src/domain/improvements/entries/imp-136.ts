/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: SQLite Snapshot Readers and Mutation Helpers Split Out of the Adapter.
 * PART 2 — FOR AI / DEVELOPERS: IMP-136, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-136.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_136: ImprovementEntry = {
  id: 'IMP-136',
  title: 'SQLite Snapshot Readers and Mutation Helpers Split Out of the Adapter',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/storage/sqliteSnapshotReaders.ts',
    'src/storage/sqliteMutationHelpers.ts',
    'src/storage/__tests__/sqliteSnapshotReaders.test.ts',
    'src/storage/__tests__/sqliteMutationHelpers.test.ts',
    'src/storage/webSqliteAdapter.ts',
    'EXTRACTION_INVENTORY.md',
    'docs/plans/handoff-modularity-reusability.yaml',
    'src/domain/improvements/registry-part-05.ts',
  ],
  invariants: [
    {
      filePath: 'src/storage/sqliteSnapshotReaders.ts',
      requiredSubstrings: ['readSnapshotFromDatabase', 'queryObjectsFromDb', 'lightweightPhotos'],
      rationale:
        'The lightweight-photo projection is the difference between a fast boot and a 40 MB snapshot read; it has to stay next to the readers that apply it.',
    },
    {
      filePath: 'src/storage/webSqliteAdapter.ts',
      requiredSubstrings: ["from './sqliteSnapshotReaders'", 'deleteRowsForIds', 'writeRowsInTransaction'],
      rationale:
        'The adapter must keep delegating snapshot reads and batch mutations instead of growing a second copy of either loop.',
    },
  ],
};
