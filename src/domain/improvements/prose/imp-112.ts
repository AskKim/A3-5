/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-112, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_112: ImprovementProse = {
  summary: 'Milestone 4: `src/domain/__tests__/mergeDeltaProperties.test.ts` drives real `diffSnapshotsToSyncOperations` output through the merge engine across five seeds, asserting that merge order does not change the resulting operation set, that operation ids never duplicate, that replaying the same delta is idempotent, that local operations keep their order with unseen remote operations appended, and that repeated replay does not grow the log. The generator is a small LCG, so a failure names the seed and reproduces exactly — no new dependency and no randomised CI failures.',
  userIntent: 'Hand-picked merge fixtures prove one path each; nothing checked the properties multi-device sync actually depends on across many different divergences.',
  restorePlaybook: [
    'Merge properties: order-independent op set, no duplicate ids, idempotent replay, stable local order, bounded log.',
    'Keep the seed list literal so a failing case is reproducible.',
  ],
};
