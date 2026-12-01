/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-382, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_382: ImprovementProse = {
  summary:
    '`verify:gates` keeps every gate it had, in the same order, and adds one trailing `node -e` print: `[verify:gates] PASS — every gate in this half is green.` and `[verify:gates] Coverage floor NOT run yet: this half alone is not a full verification; the verify script runs the coverage floor next, or run verify:coverage on its own.` The wording says "not run yet" rather than "not run", so it stays true when the same half runs inside `npm run verify` and the coverage floor follows. `scripts/README.md` gained the matching sentence, so the documented contract and the terminal output agree. No gate was added, reordered or removed, no suite runs twice, and the statement is emitted by the half that cannot know the floor passed.',
  userIntent:
    'Splitting `verify` into `verify:gates` and `verify:coverage` let each half finish inside a five-minute shell, but it also made a fast green half look like a full verification: the gates half ended on its last gate and said nothing about the coverage floor that never ran. The owner asked for the split to be honest rather than merged back.',
  restorePlaybook: [
    'Keep the notice in `verify:gates` and not in `verify`: only the half that cannot know the outcome should say the outcome is outstanding, otherwise the wording has to guess which context it is in.',
    'Write the notice without the `npm run <script>` form. `verify:sweep-parity` expands a chain body by matching exactly that pattern, so a notice phrased that way would be counted as a gate and fail the parity check with a phantom duplicate.',
    'Do not "fix" the split by merging the halves again: each one has to fit a five-minute shell, and the notice is what keeps the short half honest.',
  ],
};
