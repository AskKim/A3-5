/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-123, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_123: ImprovementProse = {
  summary: 'Second slice of the milestone 5 split: `hooks/barnStore/vaultSlice.tsx` carries the vault collections, the five vault actions and memoised counts, and `VaultSliceProvider` wraps the hub inside the conflict provider. The hub no longer declares `opfsSupported`, `opfsVaultBackups`, `rollingBackups`, `archivedHerdBundles`, `onSaveManualOpfsVaultBackup`, `onCreateVerifiedPreUpgradeBackup`, `onRestoreOpfsVaultBackup`, `onDeleteOpfsVaultBackup` or `onRestoreRollingBackup`; it reads them from `useVaultSlice()`, which throws outside the provider. `useBarnStore` still returns all 200 keys, so the contract snapshot is untouched.',
  userIntent: 'The Import/Export hub accepted four vault collections and five vault actions as props and forwarded every one to a backup panel, so a single new vault snapshot re-rendered the whole hub.',
  restorePlaybook: [
    'Wrap a consumer in `<VaultSliceProvider>` before calling `useVaultSlice()`; the hook throws outside one by design.',
    'Keep `useBarnStore` returning every key it did before the split — slices are additional ways in, not removals.',
    'Next slice on the same pattern: sync state (`syncOperations`, backup status), then drop the pass-through props.',
  ],
};
