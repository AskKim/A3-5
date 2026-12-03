/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-618, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_618: ImprovementProse = {
  summary:
    '`FREEBUFF.md` is the Freebuff runner page `AGENTS.md` §1 points at, and it opened by declaring ' +
    'itself additive — read the three binding files, `AGENTS.md` wins on disagreement. Two lines in ' +
    'its non-negotiables undid that. The first was a duplicate Landing Authority bullet left over ' +
    'from before the 2026-12-03 ruleset: "This `main` is deliberately unprotected: land directly, ' +
    'and read a rejected push as a sync problem, never as a reason to add branch rules or switch to ' +
    'pull requests." It sat directly under the current bullet requiring the two fast checks and ' +
    'calling a refused push the rule working, so a runner could land through the ruleset or add ' +
    'branch rules to escape the refusal — the exact act the canonical rule forbids. It is deleted. ' +
    'The second was the Startup Check, which ran `ALIGNED` → clock → `PLANS:` → `STATUS:` → ' +
    '`Need from you:` and never mentioned the handoff-status notice every other carrier requires: ' +
    '`EXISTING INCOMPLETE: …` for another chat\'s open file, and `quiet=<n>` for a hold whose ' +
    'heartbeat passed 8 hours. A Freebuff session reading only that page therefore reported a ' +
    'clean reply while eight open plan files went unmentioned. The clause is restored in the ' +
    'carrier wording. `docs/agent/AGENT_READING_MAP.md` re-measures the carrier after the ' +
    'deletion (10,313 → 9,923 B) and states what it had left out of its budget: a Freebuff ' +
    'session pays 78,882 B across four files, not the three-file 68,959 B the page alone named.',
  userIntent:
    'Freebuff got its own platform rule file beside the three binding documents. It had to add the ' +
    "runner's rules, not replace them — and two lines had quietly drifted into contradicting the " +
    'ruleset and dropping the handoff status line, which is how a session lost most of what the ' +
    'rules require before its first reply.',
  restorePlaybook: [
    'Re-add the stale bullet under Landing Authority in `FREEBUFF.md` §6 only if `main` stops requiring the two fast checks; until then the pre-ruleset wording is the regression.',
    'Read `FREEBUFF.md` Startup Check against `CLAUDE.md`, `.github/copilot-instructions.md` and `GEMINI.md` when any of them changes — the copy that drifts is the one a platform actually reads.',
    'Quote the four-file Freebuff route (78,882 B) when budgeting a rule addition for this platform, not the three-file 68,959 B sum.',
  ],
};
