/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-576.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose, see `loadImprovementsProse()`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_576: ImprovementProse = {
  summary:
    '`runInWorker` arms a 90-second timeout per job, and its callback called `pendingJobs.delete(id)` before `rejectAndResetWorker(...)` — the only place a pending job is rejected. The job that timed out was therefore removed from the map and never rejected: its promise stayed unsettled forever, so `buildCompleteBackupZipOffThread` / `parseExternalImportOffThread` never settled, the export spinner never went away, and the timeout message the branch was written for never reached the caller. Every other in-flight job was rejected correctly, which is why a two-job test hides it and the existing fallback suite (worker constructor throws) never reached the branch. The delete is gone; `rejectAndResetWorker` terminates the worker, clears each timer and rejects every entry, including the one that timed out.',
  userIntent:
    'The timeout exists so a wedged archive job fails loudly instead of holding the UI hostage. A branch that leaves the promise pending is worse than no timeout at all: the user cannot retry, cannot see why, and the app looks frozen.',
  restorePlaybook: [
    'Keep the regression single-job: with two jobs the sibling rejection masks the hang, which is exactly how this survived.',
    'Advance fake timers past `WORKER_TIMEOUT_MS` (90 000) with a `Worker` stub that never posts back, and assert the rejection message rather than just "settled" — a resolved value would pass a weaker assertion while the export silently produced nothing.',
    'Adjacent, not fixed here: the timeout path does not increment `consecutiveWorkerFailures`, so a worker that wedges repeatedly never trips `MAX_TRANSIENT_WORKER_FAILURES` and keeps being rebuilt. Counting a timeout as a transient failure would change the disable policy, so it belongs to a decision rather than this patch.',
  ],
};
