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
  userIntent:
    'The memory audit rerun found the same peak-allocation shape one engine over: when `applySchemaMigrations` throws, the SQLite path ran `SELECT * FROM animals` and `SELECT * FROM species_profiles` through `queryObjects`, so both tables were fully materialised in one object before the rescue dump could write a byte — on the primary engine, in the middle of a failed migration.',
  summary:
    '`src/storage/sqliteSnapshotReaders.ts` gained `queryObjectBatchesFromDb`, the streaming sibling of `queryObjectsFromDb`: one prepared statement, `step()` per row, yielded in `SALVAGE_BATCH_ROWS` (200) batches, freed in `finally`, nothing for an empty table. `WebSqliteAdapter` keeps the snapshot preference and, when no snapshot can be read, passes a `storeBatches` async iterable over `SALVAGE_TABLE_NAMES` to `dumpRawRecordsToOpfsRecoveryBackup` — the streaming writer added for the IndexedDB rescue (IMP-312). Peak heap on the rescue is now one 200-row batch plus the write buffer instead of both whole tables, the `SELECT *` row objects are sanitised per batch, and the dump\'s checksum still describes the bytes that reached disk. `queryObjects` stays for the per-row lookups that legitimately need one array; only the whole-table rescue moved.',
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
  restorePlaybook: [
    'A whole-table read on a recovery path uses `queryObjectBatchesFromDb`; `queryObjectsFromDb` stays for bounded lookups that genuinely need the array.',
    'Every caller of `dumpRawRecordsToOpfsRecoveryBackup` either passes a snapshot or `storeBatches` — the `stores:` argument is for callers that already hold rows, and no rescue path should.',
    'Keep the snapshot preference: a readable snapshot is the richer artifact, and the streamed raw dump is the fallback, not the first choice.',
  ],
};
