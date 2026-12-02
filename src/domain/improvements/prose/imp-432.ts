/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-432, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_432: ImprovementProse = {
  summary:
    'Slice 3 retires IMP-156 … IMP-232 — 77 entries — out of `registry-part-05.ts`, which is now 3083 lines holding 77 entries. Each object is dedented by two spaces into `entries/imp-NNN.ts` with its id, title, files and invariants untouched, and every `prose/imp-NNN.ts` stays where it was. The proof is the same as the earlier slices because the mechanism is the same: `IMPROVEMENTS.md` is a render of the registry, so `npm run regen:ledgers` leaving it alone (apart from the two count lines and this entry) is what distinguishes a move from an edit. `entries/index.ts`, both READMEs, 77 inventory bullets and `MODULES.md` are regenerated from the files.',
  userIntent:
    'The owner asked for the remaining long files to be worked through from a handoff; this is the third slice of its first row.',
  restorePlaybook: [
    'To undo one entry, delete `src/domain/improvements/entries/imp-NNN.ts` and paste its object back into `REGISTRY_PART_05` between its neighbours, then run `npm run regen:entries` and `npm run regen:ledgers`; the render must come back unchanged.',
    'A move never renumbers an id and never edits a prose module — if the ledger changes beyond the counts and the slice entry, an object was altered in transit, so fix the migration rather than accepting the render.',
    'Add the inventory bullets before `npx tsx scripts/verify-inventory.ts --write`, or the gate names the file whose count disagrees.',
  ],
};
