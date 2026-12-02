/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Breeding Logger, Litter Ledger and Outcome Workflow.
 * PART 2 — FOR AI / DEVELOPERS: IMP-230, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-230.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_230: ImprovementEntry = {
  id: 'IMP-230',
  title: 'Cover the Breeding Logger, Litter Ledger and Outcome Workflow',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'vitest.config.ts',
    'scripts/chunk-budget.json',
    'src/components/__tests__/breedingScreen.deep.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'"],
      rationale:
        'This entry carries the current component floors; without them the breeding suite could be deleted while the gate still passed at the old, lower numbers.',
    },
    {
      filePath: 'src/components/__tests__/breedingScreen.deep.render.test.tsx',
      requiredSubstrings: [
        'allow duplicate',
        'Shift 1 uncompleted post-birth chore',
        'Input: Total Litter',
      ],
      rationale:
        'The duplicate-tattoo override, the stale-chore shift flag and the average-vs-total milestone mode are the three decisions whose silent loss would write wrong herd records or leave scheduled chores on the wrong dates.',
    },
  ],
};
