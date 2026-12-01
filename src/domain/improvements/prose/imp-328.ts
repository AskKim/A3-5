/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-328, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_328: ImprovementProse = {
  summary: 'Re-measured on the merged trunk and then finished the sweep. Of 2,732 exports in 298 modules, 587 names appear in no other file; 114 of those sit behind one of the 70 `export *` modules and stay exported because a barrel makes them reachable. The remaining 344 in 141 modules lost the `export` keyword only — 335 keyword removals landed (nine names shared a declaration line with another and went with it), and a follow-up scan confirms no name on the list is exported any more. `tsc --noEmit` is clean, so every removal was a declaration nothing imported; no value was deleted and no behaviour changed. The 57 modules that no test names at all remain untouched and still measured.',
  userIntent: 'The earlier slice only took the thirteen modules holding eight or more unreachable exports, which left 344 names in 141 modules still advertising themselves as shared API. Finish the measurement rather than leaving a curated third of it done.',
  restorePlaybook: [
    'Re-run the measurement before adding an `export`: a name is public API only when another module names it or a barrel re-exports it.',
    'Keep the declaration when removing the keyword; deleting the value needs separate evidence that nothing reads it.',
    'When a name really is needed outside again, export it in that change and add the consumer in the same commit so the measurement stays honest.',
  ],
};
