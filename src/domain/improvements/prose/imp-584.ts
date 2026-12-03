/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-584, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_584: ImprovementProse = {
  summary:
    "`src/engine/primitives/genericSync.ts` — `compareSameEntityGenericSyncOperations` orders two operations on the same `(entity_type, entity_uuid)`. It returned `a.record_rev - b.record_rev` whenever both carried a revision and otherwise fell back to `compareGenericSyncOperations` (timestamp, then counter, then device, then op id). Two keys in one relation make it intransitive, and `mergeDeltaOperations` both sorts incoming operations with it and skips an operation that loses to the recorded winner, so the outcome depended on arrival order. Reproduction, run on the fetched tip with the real comparator and the real merge: A(rev 5, 2026-12-05) < B(rev 6, 2026-12-01) by revision, B < C(no rev, 2026-12-02) by timestamp, and C < A by timestamp — a cycle; merging the same three operations into one device left `weightGrams` 70, while a device that had already seen C and then received A and B kept 60. `diffSnapshotsToSyncOperations` carries no `recordRev` at all, so rev-less operations are produced by ordinary bulk diffs and mix with revision-bearing ones from single-entity writes. The comparison now uses one key: revision first, with a missing revision treated as `-Infinity` (revisions exist only on operations written after the record-revision feature, so a rev-less operation is older by construction), then the unchanged timestamp/counter/device/op order. The highest revision still wins, and both devices now settle on 60. Regression: `src/domain/__tests__/sameEntityOrderTransitive.test.ts` (2 tests, both failing with the comparator reverted: the cycle assertion, and the 70-vs-60 divergence).",
  userIntent:
    'Sync promises that two devices holding the same changes show the same record. An ordering that depends on which delta happened to arrive first breaks that promise quietly: the animal is 60 g on one phone and 70 g on the other with nothing on screen saying why.',
  restorePlaybook: [
    'Reproduce: build A(rev 5, later timestamp), B(rev 6, earlier timestamp) and C(no revision, middle timestamp) for one field, then merge them as `[A, B, C]` into a fresh snapshot and as `[C]` then `[A, B]` into another. Before the change the two snapshots differ (70 vs 60); after it both are 60.',
    'Keep exactly one comparison key inside the same-entity branch. Any rule of the form "compare revisions when both have one, otherwise compare something else" cycles as soon as a rev-less operation is in the set.',
    'Do not drop the entity guard: the revision key only applies to two operations on the same entity; everything else still goes through `compareGenericSyncOperations`.',
    'The rev-less side deliberately loses: `diffSnapshotsToSyncOperations` never sets `record_rev`, so treating a missing revision as `-Infinity` is what makes the bulk-diff operations older than the per-record edits they must not override.',
  ],
};
