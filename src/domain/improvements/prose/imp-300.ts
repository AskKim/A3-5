/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-300, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_300: ImprovementProse = {
  summary: '`scripts/verify-plans.ts` now prints one line — `PLANS: mine=<topic|none> held=<n> open=<n>` — replacing the old `PENDING:` / `HELD:` / `EXISTING INCOMPLETE:` filename lists. `--mine <label>` matches this chat against the top-level `held_by` markers, so `mine` names the plan this chat holds and `held` counts the plans other chats claimed; `--verbose` prints the names when they are actually wanted. `GEMINI.md` carries the same single-line rule plus a label convention (`c` + six hex of the chat id, or a plain kebab slug), and keeps the deletion rule: a file with no open steps is deleted in the run that finds it, which the gate still fails on.',
  userIntent: 'The owner reads the chat title and the first lines on a phone, half a screen wide. The startup status listed every open plan filename on every reply, which cost tokens each turn and still left one question unanswered: which handoff is this chat working, and which are another chat holding.',
  restorePlaybook: [
    'The status line stays one line: it is rendered on every reply, so a filename list belongs behind `--verbose`, never in the default output.',
    '`mine` is derived from `held_by` alone; a chat that works a plan without claiming it will read `none`, so claim on the first edit and drop the hold when the plan finishes or is handed off.',
  ],
};
