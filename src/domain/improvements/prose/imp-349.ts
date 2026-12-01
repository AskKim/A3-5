/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-349, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_349: ImprovementProse = {
  summary: 'Changes `AGENTS.md` §7 so the chat-title line is the topic of the work followed immediately by the plan or handoff that carries it, its dashes spaced out — `STATUS: Coverage ratchet (handoff - coverage - ratchet)`. The parenthetical is a fixed suffix and the topic keeps the 45-character budget, so the line no longer drifts into step prose; it still follows `ALIGNED` and the `GEMINI.md` pending/held line, and is still omitted wherever those lines are.',
  userIntent: 'The owner keeps the chat title in step from a phone, and a free-form `STATUS:` line made that a rewrite every turn: the topic of the work was buried inside a step description, and the plan file the chat was working through sat on the line above it instead of in the title.',
  restorePlaybook: [
    'Keep the plan name a fixed suffix: the topic carries the budget, so trimming `handoff - coverage - ratchet` to fit breaks the paste-ready title the owner relies on.',
    'Write the file name with its dashes spaced, not a prose description — `handoff - coverage - ratchet`, never `the coverage work`.',
  ],
};
