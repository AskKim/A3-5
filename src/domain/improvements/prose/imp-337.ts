/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-337, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_337: ImprovementProse = {
  summary: 'Declines the rolling churn section. The ledger is a render, not a document: `prompts/master_system_prompt.md` §2 says both ledgers are generated and "never hand-edit" them, and the same section calls the log append-only with the not-yet-written entry as the only control point; `src/domain/improvements/README.md` states that existing entries are never rewritten. `scripts/regen-ledgers.ts` compares the whole file against a fresh render, so a hand-kept section fails `npm run verify` outright and could only exist as renderer output. It also buys nothing for the measured problem: the growth was entries per commit (0.70 on 2026-11-29, 0.21 on 2026-11-30 across 561 commits in four days) and duplicate ids, which the fold-in rule and `claims/` already address. Re-presenting 164 already-appended meta entries would add a second ledger shape, more `merge=ours` render surface and one more place a specific entry hides — in a generated file nobody edits by hand.',
  userIntent: 'With the granularity floor landed, one option from that review was still open: a rolling section that would collapse the older `workflow-polish` and `ci-tooling` entries into a single re-written block, on the theory that meta entries are what inflate the log. The owner asked for a decision against the master prompt and the repo guardrails rather than a preference, so the option is settled in writing instead of being re-proposed every few days.',
  restorePlaybook: [
    'Do not reintroduce a rolling or per-category summary block by hand: `npm run verify` re-renders the ledger and reports every line that drifts.',
    'If a discoverability aid is ever genuinely needed, implement it in `scripts/regen-ledgers.ts` as a deterministic block so the same freshness check covers it, and say which request asked for it.',
    'Keep the granularity floor in place: entries per outcome plus `claims/` is the fix for growth and id collisions, not a change to how already-appended history is displayed.',
  ],
};
