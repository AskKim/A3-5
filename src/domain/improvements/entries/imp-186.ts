/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Close Every Reply With The Next Owner Action.
 * PART 2 — FOR AI / DEVELOPERS: IMP-186, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-186.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_186: ImprovementEntry = {
  id: 'IMP-186',
  title: 'Close Every Reply With The Next Owner Action',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'AGENTS.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: [
        '## 8. Turn-End Handoff Line (Required)',
        'Need from you: <one concrete action, decision or answer>',
        'Need from you: nothing.',
      ],
      rationale:
        'The heading and both literal forms are the whole rule; without the `nothing.` case, models pad a finished job with invented asks, and without the concrete form they revert to "let me know".',
    },
  ],
};
