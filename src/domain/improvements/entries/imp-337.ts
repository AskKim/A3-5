/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: After the logging rule learned to count outcomes instead of steps, one idea was
 * left on the table: fold the `workflow-polish` and `ci-tooling` entries into a rolling "churn" section
 * so the ledger stops growing by meta work. It is declined here, with the reasons, so the next chat does
 * not spend a turn proposing it again.
 * PART 2 — FOR AI / DEVELOPERS: IMP-337. Registered through `./index.ts`, which is generated; never
 * move it into a `registry-part-0N.ts` file. This is a decision entry: it changes no code, and its
 * invariants pin the rules that made the decision for us.
 */

import type { ImprovementEntry } from '../types';

export const IMP_337: ImprovementEntry = {
  id: 'IMP-337',
  claimToken: 'd586c18d-41ff-409c-a86e-7c0fc055a74d',
  title: 'The Improvement Ledger Stays Append-Only: Rolling Churn Section Declined',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-11-30',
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
    },
    {
      filePath: 'src/domain/improvements/README.md',
      requiredSubstrings: ['Append, never renumber', 'existing entries are never rewritten'],
    },
    {
      filePath: 'scripts/regen-ledgers.ts',
      requiredSubstrings: ['evaluateLedgerFreshness'],
    },
    {
      filePath: 'src/domain/improvements/granularity.ts',
      requiredSubstrings: ['auditGranularity', 'GRANULARITY_DEFAULTS'],
    },
    {
      filePath: 'scripts/verify-improvements.ts',
      requiredSubstrings: ['auditGranularity', 'never fails the gate'],
    },
  ],
  rejected:
    'A rolling churn section for `workflow-polish` and `ci-tooling` in `IMPROVEMENTS.md` — older entries in those two categories collapsed into one block that is rewritten as new meta work lands. Declined on the repo\'s own terms: it rewrites the presentation of appended history, which the append-only rule forbids; it cannot be hand-kept, because `regen-ledgers.ts` renders the whole file and `verify:improvements` fails on any drift; and it does not reduce the measured cost — entries per commit and id collisions — which the granularity floor and `claims/` already address. The only compliant form is a deterministic block produced by the renderer, and nothing has asked for one.',
};
