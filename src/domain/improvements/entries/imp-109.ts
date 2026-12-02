/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Milestone Closure Is Not a Turn Boundary.
 * PART 2 — FOR AI / DEVELOPERS: IMP-109, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-109.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_109: ImprovementEntry = {
  id: 'IMP-109',
  title: 'Milestone Closure Is Not a Turn Boundary',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  files: [
    'GEMINI.md',
    'prompts/resume_backlog_plan_prompt.md',
    'src/domain/promptRegistry.ts',
    'src/domain/promptsCatalog.ts',
  ],
  invariants: [
    {
      filePath: 'prompts/resume_backlog_plan_prompt.md',
      requiredSubstrings: [
        'not a stopping point',
        'Execution Continuity',
        'only acceptable reason to stop with work left',
      ],
      rationale:
        'Without the continuity rule the resume workflow hands back after every verified milestone — the exact behaviour this entry exists to prevent.',
    },
    {
      filePath: 'GEMINI.md',
      requiredSubstrings: ['execution_policy', 'not a stopping point'],
      rationale:
        'The rule has to live in the always-loaded rules, not in a single handoff: a finished handoff is deleted, so a rule parked only in one disappears with it.',
    },
  ],
};
