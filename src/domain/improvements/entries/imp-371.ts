/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The claim-protocol plan had two checkpoints left when the owner moved them to
 * the V4 list instead of finishing them before the Alpha 3 tag. Their content now lives on that list,
 * so the plan file could be deleted without dropping the work it described.
 * PART 2 — FOR AI / DEVELOPERS: IMP-371, allocated from `claims/IMP-371.json` (claimToken below) after
 * another chat took IMP-347 between this claim and the merge. Registered through the generated
 * `./index.ts`; do not move this entry into a `registry-part-0N.ts` file. Roadmap copy only — no
 * script, gate or runtime behaviour changed.
 */

import type { ImprovementEntry } from '../types';

export const IMP_371: ImprovementEntry = {
  id: 'IMP-371',
  claimToken: '8e591ccf-7651-4bf1-b2c6-6f64ee54e896',
  title: 'The Claim-Protocol Remainder Moves To The V4 List',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/domain/milestones.ts',
    'src/domain/__tests__/milestones.test.ts',
    'docs/plans/handoff-claim-protocol.yaml',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/milestones.ts',
      requiredSubstrings: ['claim-relationships', 'handoff-landing-check', 'verify:landed'],
      rationale:
        'The item id is where CP4 is scheduled, and `verify:landed` is where CP3 lives; dropping either deletes work that no longer exists in any plan file.',
    },
    {
      filePath: 'src/domain/__tests__/milestones.test.ts',
      requiredSubstrings: ['claim-relationships', 'verify:landed'],
      rationale:
        'A deleted plan is only safe to delete while a test reads the list that inherited its rows; without this the remainder can vanish in a refactor unnoticed.',
    },
  ],
};
