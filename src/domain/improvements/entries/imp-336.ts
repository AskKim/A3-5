/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: After the logging rule learned to count outcomes instead of steps, one idea was
 * left on the table: fold the `workflow-polish` and `ci-tooling` entries into a rolling "churn" section
 * so the ledger stops growing by meta work. It is declined here, with the reasons, so the next chat does
 * not spend a turn proposing it again.
 * PART 2 — FOR AI / DEVELOPERS: IMP-336. Registered through `./index.ts`, which is generated; never
 * move it into a `registry-part-0N.ts` file. This is a decision entry: it changes no code, and its
 * invariants pin the rules that made the decision for us.
 */

import type { ImprovementEntry } from '../types';

export const IMP_336: ImprovementEntry = {
  id: 'IMP-336',
  claimToken: 'a988982d-5939-495d-9236-b54b56690f26',
  title: 'The Improvement Ledger Stays Append-Only: Rolling Churn Section Declined',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-11-30',
  userIntent:
    'With the granularity floor landed, one option from that review was still open: a rolling section that would collapse the older `workflow-polish` and `ci-tooling` entries into a single re-written block, on the theory that meta entries are what inflate the log. The owner asked for a decision against the master prompt and the repo guardrails rather than a preference, so the option is settled in writing instead of being re-proposed every few days.',
  summary:
    'Declines the rolling churn section. The ledger is a render, not a document: `prompts/master_system_prompt.md` §2 says both ledgers are generated and "never hand-edit" them, and the same section calls the log append-only with the not-yet-written entry as the only control point; `src/domain/improvements/README.md` states that existing entries are never rewritten. `scripts/regen-ledgers.ts` compares the whole file against a fresh render, so a hand-kept section fails `npm run verify` outright and could only exist as renderer output. It also buys nothing for the measured problem: the growth was entries per commit (0.70 on 2026-11-29, 0.21 on 2026-11-30 across 561 commits in four days) and duplicate ids, which the fold-in rule and `claims/` already address. Re-presenting 164 already-appended meta entries would add a second ledger shape, more `merge=ours` render surface and one more place a specific entry hides — in a generated file nobody edits by hand.',
  files: [
    'prompts/master_system_prompt.md',
    'src/domain/improvements/README.md',
    'scripts/regen-ledgers.ts',
    'scripts/verify-improvements.ts',
    'src/domain/improvements/granularity.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'prompts/master_system_prompt.md',
      requiredSubstrings: ['never hand-edit them', 'the ledger is append-only'],
      rationale:
        'Both halves of the ruling live in the canonical prompt: the ledger is a render, and the only place to fix granularity is the entry that has not been written yet.',
    },
    {
      filePath: 'src/domain/improvements/README.md',
      requiredSubstrings: ['Append, never renumber', 'existing entries are never rewritten'],
      rationale:
        'The folder README is what a chat reads before logging; a rolling section is only impossible while that rule is still there to read.',
    },
    {
      filePath: 'scripts/regen-ledgers.ts',
      requiredSubstrings: ['evaluateLedgerFreshness'],
      rationale:
        'Whole-file freshness is the mechanism that makes a hand-kept section fail instead of drifting silently, so the gate has to keep comparing the entire ledger.',
    },
    {
      filePath: 'src/domain/improvements/granularity.ts',
      requiredSubstrings: ['auditGranularity', 'GRANULARITY_DEFAULTS'],
      rationale:
        'The advisory audit is the compliant answer to the same complaint; if it is ever removed, the declined option comes back with no cheaper alternative on the table.',
    },
    {
      filePath: 'scripts/verify-improvements.ts',
      requiredSubstrings: ['auditGranularity', 'never fails the gate'],
      rationale:
        'The audit is printed by the verifier and must stay advisory — advice that can fail a landing is a gate, and a gate on history is the rolling section under another name.',
    },
  ],
  restorePlaybook: [
    'Do not reintroduce a rolling or per-category summary block by hand: `npm run verify` re-renders the ledger and reports every line that drifts.',
    'If a discoverability aid is ever genuinely needed, implement it in `scripts/regen-ledgers.ts` as a deterministic block so the same freshness check covers it, and say which request asked for it.',
    'Keep the granularity floor in place: entries per outcome plus `claims/` is the fix for growth and id collisions, not a change to how already-appended history is displayed.',
  ],
  rejected:
    'A rolling churn section for `workflow-polish` and `ci-tooling` in `IMPROVEMENTS.md` — older entries in those two categories collapsed into one block that is rewritten as new meta work lands. Declined on the repo\'s own terms: it rewrites the presentation of appended history, which the append-only rule forbids; it cannot be hand-kept, because `regen-ledgers.ts` renders the whole file and `verify:improvements` fails on any drift; and it does not reduce the measured cost — entries per commit and id collisions — which the granularity floor and `claims/` already address. The only compliant form is a deterministic block produced by the renderer, and nothing has asked for one.',
};
