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
  userIntent:
    'The owner read the two gaps in plain English and said the first one already drove them nuts: `verify:plans` scores a claim past the eight-hour window free and puts it back in the free list, but `claim` still refused with "claimed by X — release it first", so a plan the protocol called free could not be taken without deleting another chat\u2019s file by hand. The same file let any label `touch` or `release` a hold it did not own, and a chat that started late in the window could lose its own plan mid-run. The second gap is the same problem one step earlier: a claim was reserved against the local tree, so two chats could claim the same plan from stale views and find out at merge.',
  summary:
    'Puts the adoption and ownership rules in the pure module and both the CLI and the gate use them. `resolveClaim` returns new, renew, adopt or refuse; a quiet hold is adopted (names the replaced label and age, starts a new `claimedAt`), a live one is refused with its holder and age. `holdOwnershipProblem` makes `touch` and `release` refuse another chat\u2019s label unless `--force` says so out loud, and `release` now takes `--reason finished|abandoned|handed-off`, prints it with the release, and says a local release is not a landing. `planHoldExpiryHours` warns on an `EXPIRING …` line when a live hold is inside its final two hours. `claim` and `release` refresh `origin/main` first (`--no-fetch` opts out) and compare the base-branch claim with the local one by heartbeat, `git show`ing `docs/plans/claims/<plan>.json`; a live hold there is refused, a quiet one adopted, and a malformed remote claim fails rather than being overwritten. Dogfooded with a scratch plan: live refusal named c112233 at 0.0h, foreign `touch`/`release` named the flag to use, a 9h-old claim was adopted with its age printed, `verify:plans` printed `EXPIRING zz-claim-probe (c9361e0, 1.0h left)`, `release --reason finished` printed the reason and the landing note, and the claim on `origin/main` for handoff-merge-collisions refused adoption at 3.7h under c53d77. 19 domain tests cover the four outcomes, the two-hour warning and the ownership refusal. The improvement-id half of the reservation stays with the V4 `claim-safety` milestone, which already reads the base ref and schedules the prune-token work.',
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
  restorePlaybook: [
    'Keep adoption tied to `PLAN_HOLD_QUIET_HOURS`: if the window changes, adoption and the gate move together or a plan becomes free-but-unclaimable again.',
    'Keep `--force` the only override for another chat\u2019s hold, and keep it printing whose hold it breaks; silently relaxing the label check brings back the accidental release.',
    'Leave the release reason in the printed line and the commit message. Storing it in a shared file would recreate the merge treadmill the per-plan claims removed.',
  ],
};
