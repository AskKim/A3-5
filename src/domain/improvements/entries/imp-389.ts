/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A merge that keeps one chat's `held_by:` marker and another chat's claim file
 * no longer leaves the plan gate red — the marker is rebuilt from the claim's heartbeat, by the merge
 * hook and by one command.
 * PART 2 — FOR AI / DEVELOPERS: IMP-389. Registered through `./index.ts`, which is generated; do not
 * move it back into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_389: ImprovementEntry = {
  id: 'IMP-389',
  claimToken: 'b4a1f458-b60e-4c20-aba7-65b1fcdc18cb',
  title: 'A Merged Plan Hold Rebuilds Its Marker From the Claim',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'src/domain/planClaims.ts',
    'src/domain/__tests__/planClaims.test.ts',
    'src/domain/improvementClaims.ts',
    'src/domain/__tests__/improvementClaims.test.ts',
    'scripts/improvement-id.ts',
    'scripts/registry-entries.ts',
    'scripts/plan-claim.ts',
    'scripts/verify-plans.ts',
    'scripts/post-git-merge.sh',
    'AGENTS.md',
    'docs/AGENT_RULES_GENERATED_FILES.md',
    'GEMINI.md',
    'src/domain/improvements/claims/README.md',
    'src/domain/improvements/claims/IMP-389.json',
    'src/domain/improvements/entries/imp-389.ts',
    'src/domain/improvements/prose/imp-389.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/planClaims.ts',
      requiredSubstrings: ['holdMarkerRepair', "reason: 'stale'"],
      rationale:
        'The repair is one pure rule, so the CLI, the hook and the gate cannot disagree about which half wins; deleting it makes the marker writable by two chats again.',
    },
    {
      filePath: 'scripts/plan-claim.ts',
      requiredSubstrings: ["case 'reconcile'", 'holdMarkerRepair'],
      rationale:
        "Without the command the only cure for a divergent pair is a hand edit of another chat's marker, which is the collision this removes.",
    },
    {
      filePath: 'scripts/post-git-merge.sh',
      requiredSubstrings: ['scripts/plan-claim.ts reconcile', 'improvement-id.ts reconcile'],
      rationale:
        'The hook is what makes it automatic: a merge that never calls reconcile ships the stale marker and `verify:plans` fails on main for every chat.',
    },
    {
      filePath: 'scripts/verify-plans.ts',
      requiredSubstrings: ['plans:claim -- reconcile'],
      rationale:
        'The gate still refuses a divergent pair, but it now names the one command that repairs it instead of asking the reader which side is stale.',
    },
    {
      filePath: 'src/domain/improvementClaims.ts',
      requiredSubstrings: [
        'claimTokenRepair',
        'claimReconcilePlan',
        'claimPrunePlan',
        'CLAIM_PRUNE_GRACE_MS',
      ],
      rationale:
        'The second pair this entry covers: an id claim and its entry repeat the same token in two files, so the rule that only a mismatch writes — and that the entry wins — has to stay one tested function. Pruning deletes files, so it is the same shape: a claim whose entry landed, or whose reservation is still fresh, is kept — the `newestEntry` comparison it replaced deleted a live reservation.',
    },
    {
      filePath: 'scripts/improvement-id.ts',
      requiredSubstrings: ["case 'reconcile'", 'claimReconcilePlan', 'sweepAbandonedClaims'],
      rationale:
        "Without the command the only cure for a drifted token is a hand edit of a claim file, and `verify:entries` names a repair nobody can run. The sweep has to run inside `claim`, or dead reservations are only ever cleared by hand.",
    },
  ],
};
