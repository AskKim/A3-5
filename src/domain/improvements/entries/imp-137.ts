/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Handoff Closure Must Scan Every Handoff File.
 * PART 2 — FOR AI / DEVELOPERS: IMP-137, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-137.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_137: ImprovementEntry = {
  id: 'IMP-137',
  title: 'Handoff Closure Must Scan Every Handoff File',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'prompts/resume_backlog_plan_prompt.md',
    'prompts/start_new_backlog_prompt.md',
    'GEMINI.md',
    'src/domain/improvements/registry-part-05.ts',
  ],
  invariants: [
    {
      filePath: 'GEMINI.md',
      requiredSubstrings: ['PLANS: mine=', 'held=', '--verbose'],
      rationale:
        'The status line is the first thing a run reports; if it can name only one file, a second open handoff stays invisible.',
    },
    {
      filePath: 'prompts/resume_backlog_plan_prompt.md',
      requiredSubstrings: [
        're-scan `docs/plans/handoff-*.yaml` after every closure',
        'List **every** open `handoff-*.yaml`',
      ],
      rationale:
        'The resume path decides when a run is finished, so the all-files scan and the re-scan rule have to live there.',
    },
    {
      filePath: 'prompts/start_new_backlog_prompt.md',
      requiredSubstrings: [
        'scan every `handoff-*.yaml`, not just the first',
        'a finished file is not a finished directory',
      ],
      rationale:
        'The backlog gate is the other place that can start unrelated work while a handoff is still open.',
    },
  ],
};
