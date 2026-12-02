/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Growth, Rate of Gain and Litter Survival Lab.
 * PART 2 — FOR AI / DEVELOPERS: IMP-246, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-246.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_246: ImprovementEntry = {
  id: 'IMP-246',
  title: 'Cover the Growth, Rate of Gain and Litter Survival Lab',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'vitest.config.ts',
    'scripts/chunk-budget.json',
    'src/components/__tests__/growthAndSurvivalLab.deep.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'"],
      rationale:
        'This entry carries the current component floors; without them the growth lab suite could be deleted while the gate still passed at the old, lower numbers.',
    },
    {
      filePath: 'src/components/__tests__/growthAndSurvivalLab.deep.render.test.tsx',
      requiredSubstrings: ['Save Goal Curve', 'Largest Litter Cohort', 'Log / Edit Litter Weights'],
      rationale:
        'The goal-curve write, the cohort preset and the litter-outcome handoff are the three actions here that change stored data or navigate away; a renamed control should fail the suite rather than stop being exercised.',
    },
  ],
};
