/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the CRM Reminder, Deposit, Waitlist and Client Write Paths.
 * PART 2 — FOR AI / DEVELOPERS: IMP-211, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-211.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_211: ImprovementEntry = {
  id: 'IMP-211',
  title: 'Cover the CRM Reminder, Deposit, Waitlist and Client Write Paths',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'scripts/chunk-budget.json',
    'src/components/__tests__/clientCrm.deep.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'"],
      rationale:
        'The component floors are pinned by the newest entry to raise them (IMP-212); this entry proves the gate still declares a components area, so the CRM write-path suite cannot be deleted while the gate quietly stops checking anything.',
    },
    {
      filePath: 'src/components/__tests__/clientCrm.deep.render.test.tsx',
      requiredSubstrings: [
        "depositPaidCents: 3234",
        'markAnimalSold: false',
        'Contacted Today',
      ],
      rationale:
        'The deposit arithmetic, the hand-off toggles and the reminder check-in are the three writes whose silent regression would cost a breeder money, so the suite pins them by value.',
    },
  ],
};
