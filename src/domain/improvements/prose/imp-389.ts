/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-389, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_389: ImprovementProse = {
  summary:
    'A plan hold is a pair of files — `held_by:` in `docs/plans/<plan>.yaml` and `docs/plans/claims/<plan>.json` — and `plan-claim.ts` writes them together so they cannot disagree. A merge between two chats, however, takes one side of each file independently and git sees no conflict: the YAML keeps chat A\'s marker while the claim keeps chat B\'s label and heartbeat. `handoff-merge-collisions.yaml` merged exactly that way and left `verify:plans` red on `main`, with `held_by: c53d77` beside a claim naming `c94fa24`. The claim now wins: `holdMarkerRepair` (pure, tested) decides that a diverging marker is rewritten and the claim never is, and the new `npm run plans:claim -- reconcile` applies it. `scripts/post-git-merge.sh` runs reconcile beside the ledger regeneration, so the repair happens in the merge that caused it, and `verify:plans` names the command instead of asking the reader which side is stale. A marker with no claim is still refused, because nothing on disk says which chat meant it. The same shape was red on `main` three times in one run on the improvement side: `improvements/claims/IMP-NNN.json` and the entry\'s `claimToken` are also two files that merge independently, and `verify:entries` failed each drift with only a description of the mismatch. `@domain/improvementClaims` now holds that rule too — `claimTokenRepair` decides one pair and `claimReconcilePlan` decides the whole tree, both pure and tested, and the landed entry wins because it is what the ledger and the prose describe. `npm run improvements:id -- reconcile` is the writer, `scripts/post-git-merge.sh` runs it beside the plan reconcile, and `scripts/registry-entries.ts` names it when a claim and its entry still disagree. The residue outlived the pair: `prune` deleted every claim numbered at or below the newest entry, which is another chat\'s live reservation the moment an entry lands above it — IMP-410 through IMP-412 would have gone that way. The deletion is now `claimPrunePlan`, pure and tested: no entry **and** claimed more than a day ago, with an unreadable age kept rather than guessed, and `npm run improvements:id -- claim` runs that sweep itself so six abandoned reservations did not need anyone watching the folder.',
  userIntent:
    'Two chats can be on different handoffs and both land, and the repo already regenerates its rendered ledgers after a merge for exactly that reason. Plan state was the one pair still merged by hand, so it failed the gate after the fact and cost every chat a red `npm run verify` until someone worked out which half was stale.',
  restorePlaybook: [
    'Keep the claim authoritative: it is machine-written and carries the heartbeat, so `holdMarkerRepair` rewrites the marker and never the claim JSON.',
    'Keep the reconcile call in `scripts/post-git-merge.sh` next to the ledger regeneration; without it a merge ships the stale pair and `verify:plans` fails on `main`.',
    'Run `npm run plans:claim -- reconcile` by hand after resolving a plan-file merge conflict, then commit the rewritten markers in the same commit.',
  ],
};
