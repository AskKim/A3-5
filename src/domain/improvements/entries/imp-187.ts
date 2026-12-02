/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Herd Registry Toolbar, Bulk Actions and Cage-Side Care Log.
 * PART 2 — FOR AI / DEVELOPERS: IMP-187, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-187.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_187: ImprovementEntry = {
  id: 'IMP-187',
  title: 'Cover the Herd Registry Toolbar, Bulk Actions and Cage-Side Care Log',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/components/__tests__/herdRegistry.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'"],
      rationale:
        'The floors this entry earned are pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the herd suite still has to stay in place.',
    },
    {
      filePath: 'src/components/__tests__/herdRegistry.render.test.tsx',
      requiredSubstrings: ['Select All Shown', 'Confirm Delete (4)', 'Save Entry', 'Withdrawal (2)'],
      rationale:
        'The select-all path, the two-step delete, the care-log submit and the withdrawal filter are the four contracts this suite exists to protect.',
    },
  ],
};
