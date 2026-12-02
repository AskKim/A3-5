/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A plan another chat is working but never claimed now shows up as worked,
 * instead of being announced as free for anyone to take.
 * PART 2 — FOR AI / DEVELOPERS: IMP-412. `planWorkedUnclaimed` in `@domain/planClaims` is the rule;
 * `scripts/plan-activity.ts` answers how long ago a plan file changed (git commit or a dirty working
 * tree, null when git cannot tell), and both `plans:claim list` and `verify:plans` use them. A plan
 * with a `[WIP]` row and no claim is now a gate failure, because `[WIP]` is a chat saying it is on
 * that step. Registered through `./index.ts`; never move it into `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_412: ImprovementEntry = {
  id: 'IMP-412',
  claimToken: '99610b71-cda4-4fb9-8c13-e9f585865278',
  title: 'A Busy Plan Without A Claim Is Reported As Worked',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  files: [
    'src/domain/planClaims.ts',
    'src/domain/__tests__/planClaims.test.ts',
    'scripts/plan-activity.ts',
    'scripts/verify-plans.ts',
    'scripts/plan-claim.ts',
    'docs/plans/claims/README.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/planClaims.ts',
      requiredSubstrings: ['PLAN_ACTIVITY_WINDOW_HOURS', 'planWorkedUnclaimed', 'planWorkedByAnother'],
    },
    {
      filePath: 'scripts/verify-plans.ts',
      requiredSubstrings: ['WORKED-UNCLAIMED', 'planWorkedByAnother', 'has a [WIP] step but no claim'],
    },
    {
      filePath: 'scripts/plan-activity.ts',
      requiredSubstrings: ['--no-merges', 'reflog', 'planTouches'],
    },
    {
      filePath: 'scripts/plan-claim.ts',
      requiredSubstrings: ['planTouches', 'formatTouchedAge'],
    },
  ],
};
