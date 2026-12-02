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
    },
    {
      filePath: 'scripts/plan-claim.ts',
      requiredSubstrings: ["case 'reconcile'", 'holdMarkerRepair'],
    },
    {
      filePath: 'scripts/post-git-merge.sh',
      requiredSubstrings: ['scripts/plan-claim.ts reconcile', 'improvement-id.ts reconcile'],
    },
    {
      filePath: 'scripts/verify-plans.ts',
      requiredSubstrings: ['plans:claim -- reconcile'],
    },
    {
      filePath: 'src/domain/improvementClaims.ts',
      requiredSubstrings: [
        'claimTokenRepair',
        'claimReconcilePlan',
        'claimPrunePlan',
        'CLAIM_PRUNE_GRACE_MS',
      ],
    },
    {
      filePath: 'scripts/improvement-id.ts',
      requiredSubstrings: ["case 'reconcile'", 'claimReconcilePlan', 'sweepAbandonedClaims'],
    },
  ],
};
