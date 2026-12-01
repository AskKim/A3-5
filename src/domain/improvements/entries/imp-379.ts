/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: `npm run verify` is two halves so each fits a short shell, and a green
 * `verify:gates` used to print nothing about the other half — so its output could be quoted as a
 * full pass while the coverage floor had never run. The gates half now ends by saying exactly that.
 * PART 2 — FOR AI / DEVELOPERS: IMP-379, allocated from `claims/IMP-379.json` (claimToken below).
 * Registered through the generated `./index.ts`; never move this entry into a `registry-part-0N.ts`.
 * The notice is one trailing `node -e` print in `verify:gates`: no gate is added, removed or
 * reordered, so neither half gets slower. `verify:sweep-parity` reads a chain body as `npm run`
 * calls only, so the print is not counted as a gate — and the printed text avoids the
 * `npm run <script>` form for that same reason. `scripts/README.md` carries the same sentence.
 */
import type { ImprovementEntry } from '../types';

export const IMP_379: ImprovementEntry = {
  id: 'IMP-379',
  claimToken: '6e27e11f-761c-4553-8e60-da9dc556fb6d',
  title: 'The Gates Half Says the Coverage Floor Has Not Run',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  userIntent:
    'Splitting `verify` into `verify:gates` and `verify:coverage` let each half finish inside a five-minute shell, but it also made a fast green half look like a full verification: the gates half ended on its last gate and said nothing about the coverage floor that never ran. The owner asked for the split to be honest rather than merged back.',
  summary:
    '`verify:gates` keeps every gate it had, in the same order, and adds one trailing `node -e` print: `[verify:gates] PASS — every gate in this half is green.` and `[verify:gates] Coverage floor NOT run yet: this half alone is not a full verification; the verify script runs the coverage floor next, or run verify:coverage on its own.` The wording says "not run yet" rather than "not run", so it stays true when the same half runs inside `npm run verify` and the coverage floor follows. `scripts/README.md` gained the matching sentence, so the documented contract and the terminal output agree. Nothing else changed: no gate added, none reordered, no suite run twice, and the statement is emitted by the half that cannot know the floor passed.',
  files: ['package.json', 'scripts/README.md'],
  invariants: [
    {
      filePath: 'package.json',
      requiredSubstrings: ['Coverage floor NOT run yet'],
      rationale:
        'The whole honesty fix is the printed line; a future tidy-up of the chain that drops the trailing print silently restores a green half that reads like a full pass.',
    },
    {
      filePath: 'scripts/README.md',
      requiredSubstrings: ['quoted as a full pass'],
      rationale:
        'The scripts index is where a reader learns what each half proves; it must keep saying that a green `verify:gates` is not the full verification.',
    },
  ],
  restorePlaybook: [
    'Keep the notice in `verify:gates` and not in `verify`: only the half that cannot know the outcome should say the outcome is outstanding, or the wording has to guess which context it is in.',
    'Write the notice without the `npm run <script>` form. `verify:sweep-parity` expands a chain body by matching exactly that pattern, so a notice phrased that way would be counted as a gate and fail the parity check with a phantom duplicate.',
    'Do not "fix" the split by merging the halves again: each one has to fit a five-minute shell, and the notice is what keeps the short half honest.',
  ],
};
