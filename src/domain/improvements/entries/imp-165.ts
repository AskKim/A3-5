/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Protect Live Hosting From Any Dev Copy, Not Just This One.
 * PART 2 — FOR AI / DEVELOPERS: IMP-165, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-165.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_165: ImprovementEntry = {
  id: 'IMP-165',
  title: 'Protect Live Hosting From Any Dev Copy, Not Just This One',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'AGENTS.md',
    'GEMINI.md',
    'CLAUDE.md',
    '.cursor/rules/project.mdc',
    '.github/copilot-instructions.md',
    '.windsurfrules',
    '.clinerules',
    '.roorules',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: [
        'Live hosting is off-limits unless the request says otherwise',
        'Hosting plumbing is live infrastructure',
        'An explicit request is required',
        'a failing live-side check is reported, not fixed',
      ],
      rationale:
        'This is the only place the rule is stated in full; without the explicit-request clause an agent working in a dev copy treats the live deploy path as scaffolding and deletes or retargets it.',
    },
    {
      filePath: 'GEMINI.md',
      requiredSubstrings: ['## Live Hosting: Never Without A Request', 'not permission to clean up the live path'],
      rationale:
        'GEMINI.md is loaded alongside AGENTS.md on every task, so the short form must stay to catch agents that only read the handoff rules.',
    },
    {
      filePath: 'CLAUDE.md',
      requiredSubstrings: ['Live Hosting Off-Limits'],
      rationale:
        'The one-line non-negotiables are what inline editors load; dropping this bullet silently narrows the rule back to the long files they never read.',
    },
  ],
};
