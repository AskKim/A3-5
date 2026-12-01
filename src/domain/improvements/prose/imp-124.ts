/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-124, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_124: ImprovementProse = {
  summary: 'Third slice of the milestone 5 split: `hooks/barnStore/syncStateSlice.tsx` carries `backupStatus`, `syncOperations`, `backupSyncStatus`, `pruneSyncWarning`, `storageStatus`, `cloudSyncState`, `cloudSyncBusy`, their twelve backup-sync/cloud-sync actions and a memoised `pendingOperationCount`, and `SyncStateSliceProvider` wraps the hub inside the vault provider. The hub no longer declares any of those nineteen props; it reads them from `useSyncStateSlice()`, which throws outside the provider. `useBarnStore` still returns all 200 keys, so the contract snapshot is untouched. `selectPendingOperationCount` is pure and unit-tested.',
  userIntent: 'The Import/Export hub accepted the outbox, backup status, storage-protection status and the whole backup-sync/cloud-sync action surface as nineteen props it only forwarded to the sync and backup panels, so any outbox or cloud-sync change re-rendered the hub.',
  restorePlaybook: [
    'Wrap a consumer in `<SyncStateSliceProvider>` before calling `useSyncStateSlice()`; the hook throws outside one by design.',
    'Keep `useBarnStore` returning every key it did before the split — slices are additional ways in, not removals.',
    'Remaining milestone 5 work is rev-keyed memoised selectors for the derived lists; no store key may be dropped.',
  ],
};
