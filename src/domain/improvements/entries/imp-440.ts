/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The rulebook warned that a five-minute shell might not finish the coverage
 * half, which invited an agent to skip it on belief alone. Measured, the whole suite takes 138-235 s
 * here, so the skip is now allowed only after an observed overrun.
 * PART 2 — FOR AI / DEVELOPERS: IMP-440, allocated from `claims/IMP-440.json` (claimToken below).
 * Registered through the generated `./index.ts`; never move this entry into a `registry-part-0N.ts`.
 *
 * The gate is unchanged: `verify:coverage` still runs `vitest run --coverage` as the only coverage
 * gate and every floor stays where it was. Only the runner advice moved, from an assumption to a
 * measurement, so a green gates half can no longer be justified by a timeout that never happened.
 */
import type { ImprovementEntry } from '../types';

export const IMP_440: ImprovementEntry = {
  id: 'IMP-440',
  claimToken: '7e33204e-4f7d-4660-af47-1327241a7f0c',
  title: 'Skipping Coverage Needs an Observed Timeout, Not a Guess',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'AGENTS.md',
    'src/domain/improvements/claims/IMP-440.json',
    'src/domain/improvements/entries/imp-440.ts',
    'src/domain/improvements/prose/imp-440.ts',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: [
        'Coverage fits a five-minute shell',
        '138-235 s',
        'report coverage as *not run*',
      ],
      rationale:
        'The rule now has to carry the measurement that justifies it: without the wall clock, the next reader is back to guessing that the suite cannot fit, and without the *not run* wording the honest fallback line disappears with it.',
    },
  ],
};
