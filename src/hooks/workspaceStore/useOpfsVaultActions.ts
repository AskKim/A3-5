/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The backup vault actions: take a snapshot, describe one, restore it, or delete it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * OPFS Backup Vault actions, extracted from `useWorkspaceStore` as a sub-hook.
 *
 * Four user-facing operations over the vault: save a manual snapshot, describe a stored backup by
 * key, delete one, and restore one by key. They are the only code that treats the vault as a
 * read/write store rather than as a listing, so they live together with the exact toasts and the
 * fixed order — safety snapshot, cache clear, snapshot replace, sync-state clear, reload — that
 * makes a restore safe to interrupt.
 *
 * Ownership split: the store keeps `opfsVaultBackups`, the storage-adapter ref, the photo cache and
 * the mutation queue. This slice receives them as narrow functions plus an injectable
 * `OpfsVaultStoragePort`, so tests drive every branch without OPFS or IndexedDB.
 *
 * The type and action bodies live in `opfsVaultUnits.ts`, `opfsVaultDeps.ts`,
 * `opfsVaultUnits.ts` and `opfsVaultUnits.ts`.
 */
import { useCallback } from 'react';
import type { VaultBackupMetadata } from '../../domain/backupVault';
import type { OpfsVaultDeps } from './opfsVaultDeps';
import {
  describeOpfsVaultBackup,
  formatRestoreMigrationNote,
} from './opfsVaultUnits';
import { saveManualOpfsVaultBackupAction } from './opfsVaultUnits';
import {
  deleteOpfsVaultBackupAction,
  downloadOpfsVaultBackupAction,
  restoreOpfsVaultBackupAction,
  restoreOpfsVaultBackupUnqueued,
} from './opfsVaultUnits';

export type { OpfsVaultStoragePort } from './opfsVaultUnits';
export {
  describeOpfsVaultBackup,
  formatRestoreMigrationNote,
} from './opfsVaultUnits';
export type { OpfsVaultDeps } from './opfsVaultDeps';
export { saveManualOpfsVaultBackupAction } from './opfsVaultUnits';
export {
  deleteOpfsVaultBackupAction,
  downloadOpfsVaultBackupAction,
  restoreOpfsVaultBackupAction,
  restoreOpfsVaultBackupUnqueued,
} from './opfsVaultUnits';
export { stripRestoredBackupBookkeeping } from './restoreOrchestrator';

interface OpfsVaultActions {
  saveManualOpfsVaultBackup: (note?: string) => Promise<VaultBackupMetadata | null>;
  describeOpfsVaultBackup: (key: string) => VaultBackupMetadata | null;
  downloadOpfsVaultBackupByKey: (key: string) => Promise<void>;
  deleteOpfsVaultBackupByKey: (key: string) => Promise<void>;
  restoreOpfsVaultBackup: (key: string) => Promise<void>;
  restoreOpfsVaultBackupUnqueued: (key: string) => Promise<void>;
}

export function useOpfsVaultActions(deps: OpfsVaultDeps): OpfsVaultActions {
  const { clearLocalSyncAndBackupReminderState, clearPhotoCache, clearWipedRecoveryContext, notify, opfsVaultBackups, refreshVaultAndColdStore, reloadFromAdapter, replaceSnapshot, reportPersistenceFailure, saveSafetyRollingBackup, setActiveSpeciesName, snapshotRef, storage, wipedRecoveryDetected } = deps;
  const saveManualOpfsVaultBackup = useCallback(
    (note?: string) => saveManualOpfsVaultBackupAction(deps, note),
    [
      deps.snapshot,
      deps.hydrateSnapshotForExport,
      deps.mirrorToNativeVault,
      refreshVaultAndColdStore,
      deps.refreshStorageStatus,
      deps.recordBackupExport,
      notify,
      reportPersistenceFailure,
      storage,
    ]
  );

  const describeOpfsVaultBackupByKey = useCallback(
    (key: string) => describeOpfsVaultBackup(opfsVaultBackups, key),
    [opfsVaultBackups]
  );

  const downloadOpfsVaultBackupByKey = useCallback(
    (key: string) => downloadOpfsVaultBackupAction(deps, key),
    [opfsVaultBackups, notify, storage]
  );

  const deleteOpfsVaultBackupByKey = useCallback(
    (key: string) => deleteOpfsVaultBackupAction(deps, key),
    [refreshVaultAndColdStore, notify, storage]
  );

  const restoreOpfsVaultBackup = useCallback(
    (key: string) => restoreOpfsVaultBackupAction(deps, key),
    [
      deps.enqueueStoreMutation,
      snapshotRef,
      wipedRecoveryDetected,
      saveSafetyRollingBackup,
      clearPhotoCache,
      replaceSnapshot,
      clearLocalSyncAndBackupReminderState,
      clearWipedRecoveryContext,
      setActiveSpeciesName,
      reloadFromAdapter,
      notify,
      reportPersistenceFailure,
      storage,
    ]
  );

  const restoreOpfsVaultBackupUnqueuedCallback = useCallback(
    (key: string) => restoreOpfsVaultBackupUnqueued(deps, key),
    [
      snapshotRef,
      wipedRecoveryDetected,
      saveSafetyRollingBackup,
      clearPhotoCache,
      replaceSnapshot,
      clearLocalSyncAndBackupReminderState,
      clearWipedRecoveryContext,
      setActiveSpeciesName,
      reloadFromAdapter,
      notify,
      reportPersistenceFailure,
      deps.readCommittedSnapshot,
      storage,
    ]
  );

  return {
    saveManualOpfsVaultBackup,
    describeOpfsVaultBackup: describeOpfsVaultBackupByKey,
    downloadOpfsVaultBackupByKey,
    deleteOpfsVaultBackupByKey,
    restoreOpfsVaultBackup,
    restoreOpfsVaultBackupUnqueued: restoreOpfsVaultBackupUnqueuedCallback,
  };
}
