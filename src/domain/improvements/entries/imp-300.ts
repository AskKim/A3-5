/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Plan Status Is One Line, Not a Name List.
 * PART 2 — FOR AI / DEVELOPERS: IMP-300, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-300.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_300: ImprovementEntry = {
  id: 'IMP-300',
  title: 'The Plan Status Is One Line, Not a Name List',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'docs/agent/HANDOFF_PROTOCOL.md',
    'scripts/verify-plans.ts',
    'GEMINI.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-plans.ts',
      requiredSubstrings: ['PLANS mine=', '--mine', '--verbose'],
    },
    {
      filePath: 'docs/agent/HANDOFF_PROTOCOL.md',
      requiredSubstrings: ['PLANS:', 'held_by:'],
    },
  ],
};
