/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-186, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_186: ImprovementProse = {
  summary: 'Adds `AGENTS.md` §8 (`Turn-End Handoff Line (Required)`): every reply’s last line is `Need from you: <one concrete action, decision or answer>`, or `Need from you: nothing.` when no input is needed. The line must name the single blocking item (a yes/no, a secret for Settings → Secrets, a button in the GitHub UI, a device to test on, the next request to type), mark the rest optional rather than listing chores, and never end on "let me know if…". It stays distinct from the `STATUS:` chat-title line at the top (§7) and the `GEMINI.md` pending/held line, which report state rather than the owner’s next move.',
  userIntent: 'A reply that ends on a summary leaves the owner to work out whether anything is waiting on them — a token to add, a run to check, a decision to make — and the honest answer was usually buried in the middle of the prose or missing entirely.',
  restorePlaybook: [
    'Three separate lines, three separate jobs — `STATUS:` (now), `PENDING:`/`HELD:` (plan state), `Need from you:` (next owner action). Collapsing them is how the next-action line disappears again.',
    '`Need from you: nothing.` is a valid, expected ending; a rule that only allows asks produces busywork on finished tasks.',
    'State the blocking item first: a list of options at the end of a long reply is read as optional, and the real blocker gets skipped.',
  ],
};
