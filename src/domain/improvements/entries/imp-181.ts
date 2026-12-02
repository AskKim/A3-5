/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Say Which Plan a Chat Is Actually Working On.
 * PART 2 — FOR AI / DEVELOPERS: IMP-181, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-181.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_181: ImprovementEntry = {
  id: 'IMP-181',
  title: 'Say Which Plan a Chat Is Actually Working On',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'GEMINI.md',
    'prompts/master_system_prompt.md',
    'scripts/verify-plans.ts',
    'docs/plans/handoff-platform-capabilities.yaml',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-plans.ts',
      requiredSubstrings: ['HELD_BY', 'held_by'],
      rationale:
        'The hold marker is only worth trusting if a malformed one fails a gate; otherwise a typo silently returns a claimed plan to PENDING.',
    },
    {
      filePath: 'GEMINI.md',
      requiredSubstrings: ['PLANS:', 'held_by:'],
      rationale:
        'The status block is generated from this rule, not from memory: losing the HELD bullet loses the subsection on every future turn.',
    },
  ],
};
