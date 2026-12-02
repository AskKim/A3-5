/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover Delta Operation Merge and the Wiped-Recovery Actions.
 * PART 2 — FOR AI / DEVELOPERS: IMP-255, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-255.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_255: ImprovementEntry = {
  id: 'IMP-255',
  title: 'Cover Delta Operation Merge and the Wiped-Recovery Actions',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/hooks/__tests__/deltaMergeAndWipeRecovery.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'vitest.config.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/__tests__/deltaMergeAndWipeRecovery.test.tsx',
      requiredSubstrings: [
        'Merged 1 field operation(s) cleanly with zero collisions.',
        'Delta sync checked — no new remote operations needed applying.',
        'No OPFS vault backup found to restore.',
      ],
      rationale:
        'The merge receipts and the empty-sync answer are what tells a breeder whether their other device reached this barn; losing them leaves delta sync untested in both directions.',
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ["'src/hooks/**': { statements:", "'src/engine/**': { statements:"],
      rationale:
        'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
    },
  ],
};
