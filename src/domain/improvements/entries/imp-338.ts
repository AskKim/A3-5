/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A run closes by getting its work onto `main`, not by offering the next
 * handoff. Unlanded commits are unfinished work, and the close-out line says so.
 * PART 2 — FOR AI / DEVELOPERS: IMP-338, allocated from `claims/IMP-338.json` (claimToken below).
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_338: ImprovementEntry = {
  id: 'IMP-338',
  claimToken: '645d23a0-8375-4519-b068-6e788982e57f',
  title: 'Land on Main Before Asking for the Next Handoff',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'AGENTS.md',
    'GEMINI.md',
    'src/domain/improvements/claims/IMP-338.json',
    'src/domain/improvements/entries/imp-338.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: [
        'Land the work before you ask for more',
        'a local commit, an unpushed branch or a green local gate run is',
        'Never offer, claim or start another handoff',
      ],
      rationale:
        'The closing line is the only place the owner sees what the run needs; if it offers more work while commits are unlanded, the run looks finished when it is not.',
    },
    {
      filePath: 'GEMINI.md',
      requiredSubstrings: [
        'Landing comes before the next claim',
        'no new plan is claimed until it is landed',
      ],
      rationale:
        'Claiming is how a new handoff starts, so the landing rule has to sit next to the claim rules rather than only in the turn-end formatting section.',
    },
  ],
};
