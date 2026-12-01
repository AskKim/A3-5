/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The backup vault's retention rule is now pinned at its boundary, and the cap
 * constants that the code never reads are documented as describing the largest tier rather than the
 * live policy.
 * PART 2 — FOR AI / DEVELOPERS: IMP-344, recovered verbatim from commit 3b642b0 after concurrent
 * chat reused IMP-339 for a different outcome and overwrote this file (it was renumbered once more when IMP-343 was claimed in the same minute). The tests landed and still
 * pass; only the registry entry was lost. Registered through the generated `./index.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_344: ImprovementEntry = {
  id: 'IMP-344',
  claimToken: 'a2a821b0-7b9a-4b38-8286-5ee27ce8f162',
  title: 'OPFS Vault Retention Pinned at Its Boundary',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/storage/__tests__/opfsStorage.test.ts',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/__tests__/opfsStorage.test.ts',
      requiredSubstrings: [
        'retention decisions',
        'policy.preResetCap',
        'MAX_PRE_RESET_OPFS_BACKUPS',
      ],
      rationale:
        'These three strings are the boundary rule, the kind that was never exercised and the declared-constant finding; losing any of them turns the block back into a count check.',
    },
  ],
};
