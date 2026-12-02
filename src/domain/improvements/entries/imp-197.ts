/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Judge Notebook Gate, Shows, Expenses and Club Contacts.
 * PART 2 — FOR AI / DEVELOPERS: IMP-197, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-197.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_197: ImprovementEntry = {
  id: 'IMP-197',
  title: 'Cover the Judge Notebook Gate, Shows, Expenses and Club Contacts',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/components/__tests__/judgeNotebook.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'"],
      rationale:
        'The floors this entry earned are pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the judge suite still has to stay in place.',
    },
    {
      filePath: 'src/components/__tests__/judgeNotebook.render.test.tsx',
      requiredSubstrings: ['Mark Bid Accepted', 'Save Assignment', 'Save Expense', 'Save Club Contact'],
      rationale:
        'The quick bid patch and the three editors are the contracts this suite exists to protect.',
    },
  ],
};
