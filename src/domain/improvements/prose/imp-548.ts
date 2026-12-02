/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-548, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_548: ImprovementProse = {
  summary:
    '`src/domain/syncOutbox.ts` did two jobs in one 754-line file: it diffed two workspace snapshots into field-level `SyncOperation` records, and it merged a peer delta back into a snapshot with a 23-case apply switch and conflict detection. The file is now a 60-line header that declares the outbox contract and re-exports the two halves. `src/domain/syncOutbox/diffing.ts` (300 lines) holds `createOutboxOperation`, the ordering comparators, `bumpRecordRevision`, `buildDiffEnvelope`, `diffEntityFieldsToOperations`, `stripPhotoBlobsForSync` and `diffSnapshotsToSyncOperations`; `src/domain/syncOutbox/merge.ts` (475 lines) holds `labelForEntity`, `getCollectionMap` and `mergeDeltaOperations` with the same switch arms, the same `timestamp + logical_counter + device_id` tie-breaking, the same 7-day conflict window, the same sequential-`_rev` supersede rule and the same 25,000-operation ceiling. Every line moved verbatim and every public name is still exported from `syncOutbox.ts`, so no call site changed. Ten scripted cases — three snapshot diffs (field edits, creations, deletions, with and without settings), merge of creates, updates and deletes across all 23 entity types, a two-device same-field collision, a stale lower-revision write, duplicate-operation replay and the unsafe-photo path — produce byte-identical results between a worktree at 35378221 and the new tree: 55,609 bytes over the ten JSON outputs, SHA-256 `8cca7eb6…` over the concatenated files, with a fixed clock and a seeded UUID sequence so operation ids and conflict timestamps are comparable, and nothing normalised. `syncOutboxDiffing.test.ts` (6 tests) and `syncOutboxMerge.test.ts` (7 tests) cover the two modules directly.',
  userIntent:
    'Split the sync engine along the seam it already had — computing changes versus replaying them — so the merge switch can be read and changed without scrolling past the diff, with no change to a single queued operation or merged record.',
  restorePlaybook: [
    'The seam is behaviour-neutral: `diffing.ts` imports only the models, the input sanitisers and the species memo, and `merge.ts` imports the comparators plus the `SyncConflictEntry` type, so neither half reaches into the other at runtime. Keep the `import type` for `SyncConflictEntry` (it is erased) or the facade and merge module would form a runtime cycle.',
    'Ordering is the contract, not an implementation detail: `compareSyncOperations` sorts by timestamp, logical counter, then device id, and `compareSameEntitySyncOperations` drops the timestamp leg. Reordering either comparator changes which write wins and which conflicts are logged.',
    'Conflict detection depends on exact thresholds — the 7-day window, the `record_rev` difference rule and the "same field, different device, different value" guard in `mergeDeltaOperations`. Do not tidy them while moving code.',
    'Re-run the ten-case comparison against 35378221 before touching a threshold or a switch arm; seed `crypto.randomUUID` and freeze the clock, otherwise operation ids and `detected_at` differ on every run for reasons that have nothing to do with the change.',
  ],
};
