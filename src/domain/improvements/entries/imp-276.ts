/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Suggestions Backlog Protection Is Now a Checked Invariant.
 * PART 2 — FOR AI / DEVELOPERS: IMP-276, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-276.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_276: ImprovementEntry = {
  id: 'IMP-276',
  title: 'The Suggestions Backlog Protection Is Now a Checked Invariant',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'docs/plans/suggestions-backlog.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'docs/plans/suggestions-backlog.md',
      requiredSubstrings: [
        '<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->',
        'this file is permanent project documentation',
      ],
      rationale:
        'The line-1 marker is what keeps an automated sync from deleting the file; the note is what keeps a human from clearing it.',
    },
  ],
};
