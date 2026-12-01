/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A plan the gate calls free can now actually be claimed, a live hold belongs to
 * the chat that holds it, and a long run is warned before its claim lapses. Also: a claim reads
 * `origin/main` before it writes, so a hold another chat pushed is refused instead of overwritten.
 * PART 2 — FOR AI / DEVELOPERS: IMP-346, allocated from `claims/IMP-346.json` (claimToken below).
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 * One entry covers both halves of the same protocol fix; the second reservation was released.
 */
import type { ImprovementEntry } from '../types';

export const IMP_346: ImprovementEntry = {
  id: 'IMP-346',
  claimToken: '92f27949-be86-4eee-891a-41fd1661175a',
  title: 'A Quiet Hold Is Adoptable and a Live Hold Has an Owner',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/domain/planClaims.ts',
    'src/domain/__tests__/planClaims.test.ts',
    'scripts/plan-claim.ts',
    'scripts/verify-plans.ts',
    'docs/plans/claims/README.md',
    'GEMINI.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/planClaims.ts',
      requiredSubstrings: ['resolveClaim', 'holdOwnershipProblem', 'planHoldExpiryHours'],
      rationale:
        'All three are the rule: adoption is what makes a quiet hold match the gate, ownership is what stops a mistyped plan name freeing another chat\u2019s work, and the expiry warning is what stops a long run losing its own hold.',
    },
    {
      filePath: 'scripts/plan-claim.ts',
      requiredSubstrings: ['fetchBase', 'newestClaim', 'RELEASE_REASONS', 'holdOwnershipProblem'],
      rationale:
        'The CLI is where a stale local view used to overwrite a pushed claim; reading the base branch, choosing the newer claim, and refusing a foreign label unless forced are the four pieces that make the promise true.',
    },
    {
      filePath: 'docs/plans/claims/README.md',
      requiredSubstrings: [
        'A quiet hold belongs to whoever claims it next',
        'only act on a hold whose label matches',
      ],
      rationale:
        'The README is what a chat reads before claiming; if it still says a quiet hold is refused, the documented rule and the tool disagree again.',
    },
  ],
};
