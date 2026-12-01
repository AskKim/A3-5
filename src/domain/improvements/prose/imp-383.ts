/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-383, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_383: ImprovementProse = {
  summary:
    'Owner policy 2026-12-01: any agent, on any platform, may commit, push and merge to `main` whenever it judges appropriate, without asking first, provided it applies the guardrails — green gates (`npm run verify`, plus `npm run build` and `npm run verify:chunks` when imports changed), `origin/main` merged in rather than force-pushed or another chat\'s commits rewritten, rendered ledgers regenerated instead of hand-resolved, and `release`, `deploy-pages.yml` and `release.yml` untouched. The rule is written once in `AGENTS.md` §8 and repeated in `prompts/master_system_prompt.md`, `GEMINI.md` and the six platform copies; `scripts/verify-agent-config.ts` gains a `landing` invariant so a platform file that drops it fails `npm run verify:agent-config`. The close-out line now reports the landed SHA instead of asking the owner to push, which is what IMP-338 required. A follow-up sweep of the docs, prompts, preflight runbooks and handoff text removed the leftovers that still ended a run at an unlanded handoff: the owner-only tag rule in `AGENTS.md`, `prompts/master_system_prompt.md`, `GEMINI.md` and the six platform copies now says the gate row runs on the landed tip, and the two backlog prompts land the work and report the SHA instead of naming “the landing step”. `scripts/verify-agent-config.ts` now enforces that sweep rather than trusting it: a `landed-row` invariant requires “gate row on the landed tip” in all eight platform files, `CLOSEOUT_FILES` requires the master prompt and both backlog prompts to keep their landing clause, and the retired wordings (“Prepare the gate row and hand off”, a gate row planned on an unlanded tip, “the landing step when the run made commits”) are refused outright.',
  userIntent:
    'Every rule file made a landing the owner’s move, so an agent that had already run the gates still stopped and asked for a push it was perfectly capable of doing. The owner set the standing policy instead: land on `main` whenever an agent judges it appropriate, on any platform, and let the guardrails rather than a permission prompt decide whether the landing is safe.',
  restorePlaybook: [
    'Keep the landing authority in `AGENTS.md` §8 ahead of the close-out bullets — every platform file repeats the same sentence and §8 is canonical.',
    'Keep `release`, `deploy-pages.yml` and `release.yml` out of the grant: the authority covers `main` only, never live hosting.',
    'Run `npm run verify:agent-config` after editing any rule file; it names the platform file that lost the rule.',
  ],
};
