/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-136, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_136: ImprovementProse = {
  summary: 'Adds `src/storage/sqliteSnapshotReaders.ts` (`readSnapshotFromDatabase`, `queryObjectsFromDb`, `mapAnimalRow`, lightweight-photo projections, missing-table tolerance) and `src/storage/sqliteMutationHelpers.ts` (`runSqliteTransaction`, `writeRowsInTransaction`, `deleteRowsForIds`). The adapter drops 2,609 → 2,352 lines and now describes statements instead of loop-and-transaction plumbing: `saveEntityBatch` calls `writeRowsInTransaction`, and `deleteAnimalsBatch`/`deleteTasksBatch` pass their cascade SQL to `deleteRowsForIds`. New `sqliteSnapshotReaders.test.ts` and `sqliteMutationHelpers.test.ts` (10 tests) cover name ordering, malformed JSON falling back without dropping the row, lightweight payload stripping, a missing optional table, commit, rollback-and-rethrow, empty batches, and multi-statement deletes.',
  userIntent: 'webSqliteAdapter.ts was still 2,609 lines and carried three unrelated jobs inside one class: connection lifecycle, reading every barn table back into a snapshot, and its own copies of the transaction envelope, batch-write and multi-row-delete loops. A new entity had to re-implement the transaction handling to add a batch save or a cascade delete.',
  restorePlaybook: [
    'Snapshot reads belong in `sqliteSnapshotReaders.ts`; a new table is one query plus one mapper call there, not a new adapter method.',
    'Batch writes and multi-row deletes belong in `sqliteMutationHelpers.ts`; pass statements, do not re-open a transaction by hand.',
    'Keep the missing-table tolerance in `safeTableQuery` — older imported databases legitimately lack the newer tables.',
  ],
};
