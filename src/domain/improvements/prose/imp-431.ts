/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-431, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_431: ImprovementProse = {
  summary:
    "Slice 2 moves IMP-079 … IMP-155 — 76 entries, since IMP-135 was already a per-file module — out of `registry-part-05.ts` and into `entries/imp-NNN.ts`, leaving the part file at 154 entries and 6,071 lines from 9,302 this morning. The recipe is deliberately boring: each object is dedented by two spaces and nothing else changes, its `prose/imp-NNN.ts` stays untouched, and the ten-entry slice size in the plan was raised to ~76 because the proof does not depend on slice size — `IMPROVEMENTS.md` is a render of the registry, so `npm run regen:ledgers` must leave every line of it alone apart from the new entry that logs the slice. A script did the move and asserted, per entry, that the module's object text equals the original object minus its two-space indent, which is how a truncated or restitched object is caught before anything renders. `entries/index.ts`, both READMEs, `EXTRACTION_INVENTORY.md` (76 bullets plus refreshed counts) and `MODULES.md` are all regenerated from files rather than typed. The id moved from IMP-431 to IMP-431 because a parallel chat landed its own IMP-431 (the chunk-cycle entry) on `main` before this push; the claim was rerun on the rebased base and no landed id was reused. The slice also fixed the guard the first batch wrote: IMP-426 pinned `id: 'IMP-079'` as 'the first remaining id', which made this slice fail `verify:improvements` for doing exactly what it was supposed to do. Both entries now pin the part file's own export plus the ids their slice owns — durable for every later slice, and the reason the two ledger entries changed by a sentence each here.",
  userIntent:
    'The owner asked for the remaining long files to be worked through from a handoff, starting wherever I chose; this is the second slice of the first row.',
  restorePlaybook: [
    'To undo a single entry, delete `src/domain/improvements/entries/imp-NNN.ts` and paste its object back into `REGISTRY_PART_05` between the ids on either side, then run `npm run regen:entries` and `npm run regen:ledgers`; the render must come back unchanged, which is the same proof in the other direction.',
    'Never let a move renumber an id or edit a prose module: `verify:improvements` compares the ledger against the registry, and the only acceptable diff after a migration slice is the count lines and the new slice entry.',
    'The move is a dedent, not a reformat — if a migrated object stops matching its original minus two spaces per line, fix the migration rather than the ledger.',
    'Keep the inventory bullets and the counts in step: add the bullets first, then run `npx tsx scripts/verify-inventory.ts --write`, or the gate names the file whose count disagrees.',
  ],
};
