/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-346, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_346: ImprovementProse = {
  summary: 'Puts the adoption and ownership rules in the pure module and both the CLI and the gate use them. `resolveClaim` returns new, renew, adopt or refuse; a quiet hold is adopted (names the replaced label and age, starts a new `claimedAt`), a live one is refused with its holder and age. `holdOwnershipProblem` makes `touch` and `release` refuse another chat’s label unless `--force` says so out loud, and `release` now takes `--reason finished|abandoned|handed-off`, prints it with the release, and says a local release is not a landing. `planHoldExpiryHours` warns on an `EXPIRING …` line when a live hold is inside its final two hours. `claim` and `release` refresh `origin/main` first (`--no-fetch` opts out) and compare the base-branch claim with the local one by heartbeat, `git show`ing `docs/plans/claims/<plan>.json`; a live hold there is refused, a quiet one adopted, and a malformed remote claim fails rather than being overwritten. Dogfooded with a scratch plan: live refusal named c112233 at 0.0h, foreign `touch`/`release` named the flag to use, a 9h-old claim was adopted with its age printed, `verify:plans` printed `EXPIRING zz-claim-probe (c9361e0, 1.0h left)`, `release --reason finished` printed the reason and the landing note, and the claim on `origin/main` for handoff-merge-collisions refused adoption at 3.7h under c53d77. 19 domain tests cover the four outcomes, the two-hour warning and the ownership refusal. The improvement-id half of the reservation stays with the V4 `claim-safety` milestone, which already reads the base ref and schedules the prune-token work.',
  userIntent: 'The owner read the two gaps in plain English and said the first one already drove them nuts: `verify:plans` scores a claim past the eight-hour window free and puts it back in the free list, but `claim` still refused with "claimed by X — release it first", so a plan the protocol called free could not be taken without deleting another chat’s file by hand. The same file let any label `touch` or `release` a hold it did not own, and a chat that started late in the window could lose its own plan mid-run. The second gap is the same problem one step earlier: a claim was reserved against the local tree, so two chats could claim the same plan from stale views and find out at merge.',
  restorePlaybook: [
    'Keep adoption tied to `PLAN_HOLD_QUIET_HOURS`: if the window changes, adoption and the gate move together or a plan becomes free-but-unclaimable again.',
    'Keep `--force` the only override for another chat’s hold, and keep it printing whose hold it breaks; silently relaxing the label check brings back the accidental release.',
    'Leave the release reason in the printed line and the commit message. Storing it in a shared file would recreate the merge treadmill the per-plan claims removed.',
  ],
};
