/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-583, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_583: ImprovementProse = {
  summary:
    "`src/storage/localSyncChannels.ts` — `allocateNextLogicalCounter` numbers every outbox operation, and `appendSyncOperationsToIdb` trims the outbox with `selectExportedOperationsToTrim`, which treats any local operation whose `logical_counter` is at or below `getExportedSyncCounter(deviceId)` — the highest counter a written delta file carried — as already exported and safe to drop. The allocator was not monotonic: when the browser refused the tiny `localStorage` write it fell back to `Date.now()`, and once a write succeeded again it resumed from the small stored value, handing out a counter below the timestamp watermark a delta had already recorded. Reproduction, run on the fetched tip with only the storage surface stubbed for the refusal: counters 1, 2, 3 with storage working, `Date.now()` while the write is refused, then 4 after it recovers; a delta file carrying the first four records a watermark of `Date.now()`, and `selectExportedOperationsToTrim({ existing: [<counter 4>], overflow: 1, localDeviceId, exportedUpTo: <watermark> })` returned the counter-4 operation — a change no other device had seen, dropped from the outbox as if it had been exported. The allocator keeps a per-tab `lastIssuedLogicalCounter` and returns `Math.max(candidate, lastIssuedLogicalCounter + 1)`, so the reachable sequence is `…, Date.now(), Date.now()+1, …` and no issued counter can fall under a watermark the tab has already written; the same probe returns `[]` for the trim afterwards. No floor, allowlist or gate threshold moved. Regression: `src/storage/__tests__/logicalCounterMonotonic.test.ts` (2 tests, both failing with the allocator reverted: the trim returns the unexported operation, and the counter repeats instead of increasing).",
  userIntent:
    'The outbox is the list of changes another device has not seen yet. Trimming it is safe only because the counter proves the change already left the device; a counter that goes backwards turns that proof into a guess, and the loser is a user whose edit silently never syncs.',
  restorePlaybook: [
    'Reproduce: stub `localStorage` so `setItem` throws for one call and works either side, allocate a counter in each phase, feed the pre-refusal counters plus the timestamped one to `buildDeltaFilePayload` (which records the watermark), then ask `selectExportedOperationsToTrim` about the post-recovery counter. Before the change it is returned for trimming; after it, `[]`.',
    'Keep the monotonicity in `allocateNextLogicalCounter`, not in the trim: the trim compares one number against one watermark, and a second rule there would have to re-derive which operations a delta actually carried.',
    'Do not seed the counter from `Date.now()` unconditionally — the stored counter is what keeps numbering cheap across reloads, and only the refused-write path needs the clock.',
    'The regression test owns the module-level state only through the exported allocator; never reach into `lastIssuedLogicalCounter` from a test, and do not reset it between the two cases — monotonicity is the property, not a fixture.',
  ],
};
