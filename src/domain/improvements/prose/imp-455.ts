/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-455, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_455: ImprovementProse = {
  summary:
    'Run 7 scored 93 of 100 and left four warnings, all of them cost or shape rather than contradiction. `AGENTS.md` sat at 90.3% of its own 40,960 B per-request ceiling, which meant the next policy would land over budget and force an emergency rewrite instead of a decision. Aider paid 64,566 B per request because its read list loaded the binding master prompt on top of two files that already restate it. `.roorules` is the legacy Roo location: current releases read `.roo/rules/`, so an agent on today\'s Roo loaded no rules at all while every gate stayed green. And `docs/agent/AGENT_READING_MAP.md`, the page every session is told to read first, stated nine byte figures that no gate compared with disk — three were stale the moment a merge touched a carrier. All four are fixed at the cause. The iOS storage mechanism and the full-sweep Phase 2/3 tables moved into `docs/agent/` behind named pointers, taking `AGENTS.md` to 34,776 B (84.9%), with the rules that must bite in the first few tool calls left in place. Aider now reads `AGENTS.md` and `GEMINI.md` only. `.roo/rules/project.md` exists and must stay byte-identical to `.roorules`, enforced by the gate. And `verify:agent-config` now compares every stated route figure with `statSync`, requires a row for each carrier, checks the route sum, and reads `public/llms.txt` plus the AI-crawler policy in `public/robots.txt` — the two site files no other gate opens. A route page is a promise about where the rules live; a number in it that nobody measures is the promise quietly expiring.',
  userIntent:
    'The owner asked for every remaining item to be fixed until the audit could score 100, self-solving where possible, then to clean up the hand-offs and land it.',
  restorePlaybook: [
    'The three new gate checks are the fix, not the report: restoring an older `verify-agent-config.ts` puts the stale reading map, the split Roo carriers and the unread site files back without any visible symptom.',
    'When a carrier changes size, re-measure the reading map with `wc -c` rather than trusting the number already there; the gate fails on the difference, which is the point.',
    'Keep `AGENTS.md` detail in `docs/agent/` behind named pointers; the 40,960 B ceiling exists so the first read stays affordable, and a trim that drops a rule instead of moving it is not a budget fix.',
    'Both Roo files carry the same text; edit one and copy it to the other, then run `npm run verify:agent-config`.',
  ],
};
