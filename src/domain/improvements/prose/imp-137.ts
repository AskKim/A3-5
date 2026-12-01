/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-137, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_137: ImprovementProse = {
  summary: '`prompts/resume_backlog_plan_prompt.md` and `prompts/start_new_backlog_prompt.md` now require scanning **every** `handoff-*.yaml`, name the failure mode they prevent, and treat a finished file as not a finished directory: the run re-scans `docs/plans/` after each closure and continues the next open handoff. The run-end rule in the resume prompt now says the run ends only when every open handoff and plan is empty. `GEMINI.md` emits one `PENDING HANDOFF` line per open file and reserves `NO PENDING WORK` for a directory with no open steps, with the same re-scan rule in the Resume protocol.',
  userIntent: 'Finishing one handoff was reported as `NO PENDING WORK` while `docs/plans/handoff-modularity-reusability.yaml` still had seven open steps. The workflow only ever looked at the file it was reading, so a second open handoff was invisible at the exact moment a run decided it was done.',
  restorePlaybook: [
    'Never report `NO PENDING WORK` from the file in hand: list `docs/plans/handoff-*.yaml` and read every `status:` block first.',
    'After closing a handoff, re-scan the directory before moving to a backlog item or ending the run.',
    'When a new prompt is added to this workflow, give it the same all-files scan rather than a single-file check.',
  ],
};
