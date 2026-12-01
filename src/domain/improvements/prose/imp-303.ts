/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-303, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_303: ImprovementProse = {
  summary: 'The handoff execution policy now states that progress updates are note edits, gates and the commit are batched to the end of the run, and no milestone is a stopping point. The backlog gate says in its own file and in both backlog prompts that it governs the owner intake of new ideas and is not a global rule for agents.',
  userIntent: 'The handoff policy read as a checkpoint: agents paused at each milestone to run the full gates and commit, and the backlog gate was being read as a project-wide lock instead of the owner intake rule.',
  restorePlaybook: [
    'Keep the gate one-at-a-time for the owner intake of new ideas; it never blocks maintenance, tests or repairs.',
    'A milestone writes progress into the handoff and the next one starts immediately; gates, registry entry and commit land once per run.',
  ],
};
