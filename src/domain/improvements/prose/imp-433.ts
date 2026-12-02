/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-433, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_433: ImprovementProse = {
  summary:
    'The last slice empties `registry-part-05.ts` — IMP-233 … IMP-309 move into `entries/imp-NNN.ts` — and then deletes the file rather than leaving a 29-line husk: its import and spread in `src/domain/improvementRegistry.ts` go, its `EXTRACTION_INVENTORY.md` bullet goes, and its row in `src/domain/improvements/README.md` narrows the frozen parts to IMP-001 … IMP-068. Three invariants had to move with it rather than dangle: IMP-426 and IMP-431 pinned the part\'s export, so they now forbid `registry-part-05` in the assembler and require its `...NEW_ENTRIES` line instead, and IMP-379\'s prose-free token for the deleted part was removed. `AGENTS.md` and `GEMINI.md` now send a logged change to `entries/imp-<NNN>.ts`, which is the rule the last four slices made true. The whole part was 9,302 lines and 240 entries this morning; it is 240 modules of a few dozen lines each now, and `IMPROVEMENTS.md` renders the same 414 entries apart from its counts, this entry and the three invariant lines.',
  userIntent:
    'The owner asked for the remaining long files to be worked through from a handoff; this closes its first row by deleting the largest file in the repository.',
  restorePlaybook: [
    'To bring a part back, create `registry-part-05.ts` exporting `REGISTRY_PART_05: ImprovementEntry[]`, paste the objects in id order, re-add its import and spread in `src/domain/improvementRegistry.ts`, and delete the `entries/imp-NNN.ts` modules it takes over; then run `npm run regen:entries` and `npm run regen:ledgers` — the render must be unchanged, which is the proof either direction of a move.',
    '`verify:entries` rejects a duplicate id across parts and modules, so never add an object to a new part without deleting the module that holds it.',
    'Keep `AGENTS.md` and `GEMINI.md` pointing at `entries/imp-<NNN>.ts`: a rule that still says `registry-part-*.ts` sends the next chat to a file whose last entry already moved.',
    'If a retired part is ever re-attached, IMP-426 and IMP-431 fail first — that is the guard working, not a broken entry: update those invariants to name the new structure and record why in a new entry.',
  ],
};
