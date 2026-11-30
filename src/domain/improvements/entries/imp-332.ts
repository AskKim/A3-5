/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A held plan now carries a claim file with a heartbeat, so "free" means nobody
 * is on it and a hold left behind by a chat that stopped answering stops hiding the plan.
 * PART 2 — FOR AI / DEVELOPERS: IMP-332, allocated from `claims/IMP-332.json` (claimToken below).
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_332: ImprovementEntry = {
  id: 'IMP-332',
  claimToken: 'a0a4515b-b7ff-48f0-b13b-b97764b34d6f',
  title: 'Claim Handoffs Per Chat and Score Quiet Holds Free',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'After the merge-collision work, the owner asked which handoffs were free and got the honest but useless answer that the repo could only see markers: a plan with no `held_by:` might still be someone\u2019s, and a hold left by a chat that walked away could hide a plan forever. The request was to add per-chat claim files and to make `verify:plans` flag holds whose chat has gone quiet, so free means nobody is on it rather than no marker being written.',
  summary:
    'A hold is now a pair. `npm run plans:claim -- claim --plan handoff-<topic> --mine <label>` writes the plan\u2019s `held_by:` line and `docs/plans/claims/<plan>.json` in one step, and `touch` moves the heartbeat while `release` removes both. The classification lives in the pure `src/domain/planClaims.ts`: an unmarked, unclaimed plan is free; a marker with no claim is unclaimed; a claim whose plan lost its marker is an orphan; a marker and claim naming different chats is a mismatch; and a claim whose `heartbeatAt` is older than `PLAN_HOLD_QUIET_HOURS` (8) is quiet. `verify:plans` fails on the three contradictions, keeps quiet claims out of `held=`, and prints them on their own `QUIET <plan> (<label>, <n>h)` line, so a stale hold is visible without blocking another chat\u2019s push. The startup line stays compact: `quiet=<n>` appears only when there is one. Limits are stated rather than papered over: a heartbeat shows a claim is current, never what another chat is doing, and the seed claims for the plans already held were written from each plan\u2019s last commit time instead of inventing a fresh one.',
  files: [
    'src/domain/planClaims.ts',
    'src/domain/__tests__/planClaims.test.ts',
    'scripts/plan-claim.ts',
    'scripts/verify-plans.ts',
    'docs/plans/claims/README.md',
    'docs/plans/claims/handoff-component-decomposition.json',
    'docs/plans/claims/handoff-merge-collisions.json',
    'docs/plans/claims/handoff-opfs-storage.json',
    'docs/plans/claims/handoff-repo-ergonomics.json',
    'src/domain/improvements/claims/IMP-332.json',
    'src/domain/improvements/entries/imp-332.ts',
    'GEMINI.md',
    'AGENTS.md',
    'package.json',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/planClaims.ts',
      requiredSubstrings: [
        'export const PLAN_HOLD_QUIET_HOURS = 8;',
        "state: 'unclaimed'",
        "state: 'orphan-claim'",
      ],
      rationale:
        'The window and the two contradiction states are the whole rule; loosening any of them silently turns a stale marker back into a live hold.',
    },
    {
      filePath: 'scripts/verify-plans.ts',
      requiredSubstrings: [
        'const claim = claims.get(planName) ?? null;',
        'quiet.push({ file, label: hold[1], ageHours: verdict.ageHours });',
        '[verify:plans] QUIET',
      ],
      rationale:
        'Reading the claim beside the marker, and pushing a stale one into `quiet` instead of `held`, is what makes the count mean someone is on it rather than someone wrote a line.',
    },
    {
      filePath: 'scripts/plan-claim.ts',
      requiredSubstrings: ["case 'touch':", 'setHeldBy(plan, mine)', 'heartbeatAt: now'],
      rationale:
        'The marker and the claim are written by one command and refreshed by one command, so the two cannot drift the way a hand-edited pair would.',
    },
    {
      filePath: 'GEMINI.md',
      requiredSubstrings: ['plans:claim', 'quiet=<n>'],
      rationale:
        'An agent that never reads the claim command leaves unclaimed markers behind, which the gate then refuses — the protocol has to name the command, not just the key.',
    },
  ],
  restorePlaybook: [
    'Start on a handoff with `npm run plans:claim -- claim --plan handoff-<topic> --mine <label>`; it writes `held_by:` and the claim together.',
    'Run `touch --plan <topic>` on later runs. Eight hours without a heartbeat is quiet, which frees the plan for someone else by design.',
    'Finish, abandon or hand off with `release --plan <topic>`; `verify:plans` fails on a finished plan that still has a claim.',
    'Delete a claim by hand only beside a plan file you are deleting; the gate reports a claim naming no plan.',
  ],
};
