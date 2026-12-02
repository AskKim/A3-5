/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-551, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_551: ImprovementProse = {
  summary:
    'Five storage modules each assigned a transaction\'s `oncomplete`, `onerror` and `onabort` by hand, with a local `trackActiveIdbTransaction` call in every one. `runTrackedTx` — already the runner for the sync channels — moved into `src/engine/storage/trackedTransaction.ts` and those seventeen sites now call it: `crashLogger` keeps "Diagnostic entry could not be persisted to IndexedDB", "Diagnostic log pruning failed" and "Diagnostic history could not be cleared" through `settleOnFailure`; `capturedIdeasStore` keeps "IndexedDB read aborted." / "write aborted." / "delete aborted." / "clear aborted." as abort messages and the matching "failed." wording through `errorMessage`; `storageProtection` keeps "Rolling backup write/list/load/delete aborted" and resolves `true` at commit for the delete; `sqliteIdbPersistence` keeps "IndexedDB read/write transaction aborted." and its best-effort delete; the IndexedDB adapter keeps "IndexedDB clear/batch transaction failed/aborted".',
  userIntent:
    'Answer the plan\'s storage-row verdict: the copies do differ in their diagnostics, but the runner can carry those differences, so the five copies collapse onto it without changing what any failure reports.',
  restorePlaybook: [
    'The only addition to the runner is `errorMessage`: on the error arm it rejects with `error || new Error(errorMessage)`, and with no `errorMessage` it rejects `error` exactly as before.',
    '`settleOnFailure` still wins over both arms, which is how the best-effort writes resolve instead of rejecting.',
    '`valueAtComplete` still produces the committed value, which is how `deleteRollingSnapshotBackup` resolves `true`.',
    'The runner suite (`src/storage/__tests__/runTrackedTx.test.ts`) still imports it from `localSyncChannels`, which re-exports the engine module.',
  ],
};
