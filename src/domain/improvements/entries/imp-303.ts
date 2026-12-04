/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Milestones Are Progress Notes, Not Stopping Points.
 * PART 2 — FOR AI / DEVELOPERS: IMP-303, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-303.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_303: ImprovementEntry = {
  id: 'IMP-303',
  title: 'Milestones Are Progress Notes, Not Stopping Points',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'docs/agent/HANDOFF_PROTOCOL.md',
    'GEMINI.md',
    'prompts/resume_backlog_plan_prompt.md',
    'prompts/start_new_backlog_prompt.md',
    'docs/plans/suggestions-backlog.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'docs/agent/HANDOFF_PROTOCOL.md',
      requiredSubstrings: ['not a stopping point'],
    },
    {
      filePath: 'prompts/resume_backlog_plan_prompt.md',
      requiredSubstrings: ['not a stopping point'],
    },
    {
      filePath: 'docs/plans/suggestions-backlog.md',
      requiredSubstrings: ['not a global rule'],
    },
  ],
};
