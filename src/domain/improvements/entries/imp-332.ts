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
};
