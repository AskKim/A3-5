/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-241, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_241: ImprovementProse = {
  summary: 'Schema v10 renames the storage itself: table `barn_settings` to `workspace_settings` (with its `barn_name` column to `workspace_name`) and table `barn_tasks` to `workspace_tasks`, so the writer, reader, snapshot reader, deletes, purges and the post-import hardening fixture all speak the new names. `applySchemaMigrations` renames before the DDL runs - `CREATE TABLE IF NOT EXISTS workspace_*` would otherwise leave the legacy rows in a table nothing reads, which looks exactly like a wiped herd - guarded on the legacy table existing and the new one not, and it then moves the settings row id, so a database written by an earlier build keeps every row and a second boot issues no statement at all. The column cache is cleared after the DDL because the rename pass inspects tables that may not exist yet; a stale empty set would have re-added an existing column. On the print side `barn_palette` becomes `workspace_palette` through the union, the preset, the normalizer and the colour branch, with the "My Barn Theme" label untouched because it is a product name. Compatibility deliberately stops at files, not tables: a backup JSON written before today still restores because the parser reads `barnName` / `barnNameOnboarded`, and the mapper still accepts the old `extra_settings_json` key, but nothing reads the old table names, because after this tag the first real herd is written by the new code. The forward-only matrix now builds every pre-v10 fixture with the old table and column names and proves the rename lands with the seeded row, its id and every value intact.',
  userIntent: 'Owner decision, on the record: nothing but temporary data has ever been entered and the first real herd goes in only after alpha 3 is tagged, so the persisted names can move now, in the one window where no live record exists, instead of carrying the barn spelling forever.',
  restorePlaybook: [
    'A persisted name is a data contract even in the window before real data: rename through `applySchemaMigrations` before the DDL, guard on the old table existing and the new one not, and keep the forward-only matrix building its fixtures with the old names.',
    'Never recreate the legacy table or drop the rename step while any database written by an earlier build may still open; `CREATE TABLE IF NOT EXISTS` beside an unrenamed table is silent data loss.',
    'The file formats keep their old-key readers (`barnName`, `barnNameOnboarded`); only the tables and the settings row moved.',
  ],
};
