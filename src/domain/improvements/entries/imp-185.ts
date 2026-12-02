/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pin A One-Line Chat Status In AGENTS.md.
 * PART 2 — FOR AI / DEVELOPERS: IMP-185, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-185.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_185: ImprovementEntry = {
  id: 'IMP-185',
  title: 'Pin A One-Line Chat Status In AGENTS.md',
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
        '## 7. Chat Title Status Line (Required)',
        'STATUS: <state of the work now>',
        'One line, ≤ 45 characters in total',
      ],
      rationale:
        'Without the heading, the length cap and the topic-then-plan shape, the line degrades back to long, stale, unlabelled prose that cannot be pasted into a chat title.',
    },
  ],
};
