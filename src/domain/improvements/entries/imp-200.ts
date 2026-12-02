/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Feed Ledger: Lots, Intake Allocations and the Biosecurity Tab.
 * PART 2 — FOR AI / DEVELOPERS: IMP-200, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-200.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_200: ImprovementEntry = {
  id: 'IMP-200',
  title: 'Cover the Feed Ledger: Lots, Intake Allocations and the Biosecurity Tab',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/components/__tests__/feedLedger.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'"],
      rationale:
        'The floors this entry earned are pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the feed suite still has to stay in place.',
    },
    {
      filePath: 'src/components/__tests__/feedLedger.render.test.tsx',
      requiredSubstrings: ['Confirm Recall Flag', 'Save Feed Batch', 'Save Feed Allocation'],
      rationale:
        'The recall flag save and the two editors are the contracts this suite exists to protect.',
    },
  ],
};
