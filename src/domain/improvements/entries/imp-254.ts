/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover Chore Completion, Rescheduling and Care-Log Writes.
 * PART 2 — FOR AI / DEVELOPERS: IMP-254, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-254.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_254: ImprovementEntry = {
  id: 'IMP-254',
  title: 'Cover Chore Completion, Rescheduling and Care-Log Writes',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/hooks/__tests__/taskAndCareLogWrites.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'vitest.config.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/__tests__/taskAndCareLogWrites.test.tsx',
      requiredSubstrings: [
        'Could not update task completion: write failed',
        'Weight Check logged.',
        'Could not save Weight Check entry: write failed',
      ],
      rationale:
        'The two failure messages are what a breeder sees when a save is refused, and the receipt is what confirms the log landed; losing any of them would leave the refusal path untested.',
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ["'src/hooks/**': { statements:", "'src/storage/**': { statements:"],
      rationale:
        'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
    },
  ],
};
