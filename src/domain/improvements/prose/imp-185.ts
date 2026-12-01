/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-185, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_185: ImprovementProse = {
  summary: 'Adds `AGENTS.md` §7 (`Chat Title Status Line (Required)`): every reply opens with `STATUS: <state of the work now>` after `ALIGNED` and the `GEMINI.md` pending/held line, capped at 45 characters total — one line that fits roughly two-thirds of a phone screen and is paste-ready as the chat name. It has to describe the present step or patch, be rewritten whenever the work moves, keep a commit SHA only when the SHA is the only useful fact, and be omitted exactly where the other status lines are omitted (import-only fast-boot, read-only Q&A, inline completions, handoff-only requests). The rule lives in the binding rules file so it survives chats that never see this conversation.',
  userIntent: 'The owner tracks this work from the chat title on a phone, where a long, stale or missing title means re-reading a whole reply to learn what is happening. Nothing in the repo said what that line should contain, so it drifted with each turn and each chat.',
  restorePlaybook: [
    'The line belongs after `ALIGNED` and the `GEMINI.md` pending status, not before them: those two are asserted by the master prompt and by existing tests, while this line is a presentation convention.',
    'The 45-character cap is a phone-width budget for the topic part, not a style preference — a longer line is truncated in the chat title on the owner’s device and loses the part that says what is happening. IMP-320 keeps the fixed plan parenthetical outside that budget.',
    'Rewriting on movement is the point: a line left unchanged after the work moved is worse than no line, because it reports a finished step as current.',
  ],
};
