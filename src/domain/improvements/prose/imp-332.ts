/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-332, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_332: ImprovementProse = {
  summary: 'A hold is now a pair. `npm run plans:claim -- claim --plan handoff-<topic> --mine <label>` writes the plan’s `held_by:` line and `docs/plans/claims/<plan>.json` in one step, and `touch` moves the heartbeat while `release` removes both. The classification lives in the pure `src/domain/planClaims.ts`: an unmarked, unclaimed plan is free; a marker with no claim is unclaimed; a claim whose plan lost its marker is an orphan; a marker and claim naming different chats is a mismatch; and a claim whose `heartbeatAt` is older than `PLAN_HOLD_QUIET_HOURS` (8) is quiet. `verify:plans` fails on the three contradictions, keeps quiet claims out of `held=`, and prints them on their own `QUIET <plan> (<label>, <n>h)` line, so a stale hold is visible without blocking another chat’s push. The startup line stays compact: `quiet=<n>` appears only when there is one. Limits are stated rather than papered over: a heartbeat shows a claim is current, never what another chat is doing, and the seed claims for the plans already held were written from each plan’s last commit time instead of inventing a fresh one.',
  userIntent: 'After the merge-collision work, the owner asked which handoffs were free and got the honest but useless answer that the repo could only see markers: a plan with no `held_by:` might still be someone’s, and a hold left by a chat that walked away could hide a plan forever. The request was to add per-chat claim files and to make `verify:plans` flag holds whose chat has gone quiet, so free means nobody is on it rather than no marker being written.',
  restorePlaybook: [
    'Start on a handoff with `npm run plans:claim -- claim --plan handoff-<topic> --mine <label>`; it writes `held_by:` and the claim together.',
    'Run `touch --plan <topic>` on later runs. Eight hours without a heartbeat is quiet, which frees the plan for someone else by design.',
    'Finish, abandon or hand off with `release --plan <topic>`; `verify:plans` fails on a finished plan that still has a claim.',
    'Delete a claim by hand only beside a plan file you are deleting; the gate reports a claim naming no plan.',
  ],
};
