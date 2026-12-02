/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Backlog Workflow Gate Now Covers Open Handoffs, Not Just Plans.
 * PART 2 — FOR AI / DEVELOPERS: IMP-105, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-105.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_105: ImprovementEntry = {
  id: 'IMP-105',
  title: 'Backlog Workflow Gate Now Covers Open Handoffs, Not Just Plans',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  files: [
    'prompts/start_new_backlog_prompt.md',
    'prompts/resume_backlog_plan_prompt.md',
    'docs/plans/suggestions-backlog.md',
    'src/domain/promptRegistry.ts',
    'src/domain/promptsCatalog.ts',
  ],
  invariants: [
    {
      filePath: 'prompts/start_new_backlog_prompt.md',
      requiredSubstrings: ['handoff-*.yaml', 'open handoff'],
      rationale:
        'Without the handoff branch the precheck only guards plans, which is exactly how an unfinished handoff got abandoned for a fresh backlog item.',
    },
    {
      filePath: 'prompts/resume_backlog_plan_prompt.md',
      requiredSubstrings: ['handoff-*.yaml'],
      rationale:
        'The resume path is the one that decides what to work on when no plan exists; it must see handoffs before falling through to the starter.',
    },
    {
      filePath: 'docs/plans/suggestions-backlog.md',
      requiredSubstrings: ['no open plan and no open handoff', 'scratch pad'],
      rationale:
        'The backlog file itself has to say that it is a one-at-a-time scratch pad behind an open-work gate, or the next reader treats an empty list as an invitation.',
    },
  ],
};
