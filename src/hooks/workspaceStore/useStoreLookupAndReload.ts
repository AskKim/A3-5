/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Loads pedigree ancestors, reloads the workspace, builds the shared helper bundle and runs quiet housekeeping.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `usePedigreeLookup`, `useSnapshotReload`, the `sliceCorePorts` memo and `useIdleMaintenance`,
 * moved from `useWorkspaceStore.ts` unchanged in the same order.
 */
import { useMemo } from 'react';
import { allocateNextLogicalCounter } from '../../storage/localSyncChannels';
import { getAdjustedNowIsoUtc } from '../../storage/storageProtection';
import { createSliceCorePorts, type SliceCorePorts } from './slicePorts';
import { useIdleMaintenance } from './useIdleMaintenance';
import { usePedigreeLookup } from './usePedigreeLookup';
import { useSnapshotReload } from './useSnapshotReload';
import type { StoreState } from './storeTypes';
import type { SyncOperation } from '../../domain/syncOutbox';

type BackupExports = ReturnType<typeof import('./useBackupExports').useBackupExports>;
type StorageStatus = ReturnType<typeof import('./useStorageStatus').useStorageStatus>;

interface StoreLookupAndReloadDeps {
  state: StoreState;
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  notify: (msg: string) => void;
  reportPersistenceFailure: (action: string, err: unknown) => void;
  recordOutboxOps: (ops: SyncOperation[]) => Promise<void>;
  nextEntityRev: (entityUuid: string, currentRev?: number) => number;
  rebuildMaxRevIndex: (ops: SyncOperation[]) => void;
  syncOperationsHydratedRef: { current: boolean };
  refreshStorageStatus: StorageStatus['refreshStorageStatus'];
  refreshVaultAndColdStore: StorageStatus['refreshVaultAndColdStore'];
  hydrateSnapshotForExport: BackupExports['hydrateSnapshotForExport'];
  mirrorSnapshotToNativeVaultIfWrapped: BackupExports['mirrorSnapshotToNativeVaultIfWrapped'];
  saveSafetyRollingBackup: BackupExports['saveSafetyRollingBackup'];
}

export function useStoreLookupAndReload({
  state,
  enqueueStoreMutation,
  notify,
  reportPersistenceFailure,
  recordOutboxOps,
  nextEntityRev,
  rebuildMaxRevIndex,
  syncOperationsHydratedRef,
  refreshStorageStatus,
  refreshVaultAndColdStore,
  hydrateSnapshotForExport,
  mirrorSnapshotToNativeVaultIfWrapped,
  saveSafetyRollingBackup,
}: StoreLookupAndReloadDeps) {
  const {
    adapterRef,
    snapshotRef,
    photoCacheRef,
    pedigreeAncestorCacheRef,
    loadedPedigreeArchiveKeysRef,
    syncOperationsRef,
    syncConflictsRef,
    reloadFromAdapterSilentlyRef,
    backgroundMaintenanceInFlightRef,
    snapshot,
    isLoading,
    wipedRecoveryContext,
    deviceId,
    setSnapshot,
    setPedigreeGenerations,
    setSyncOperations,
    setSyncConflicts,
    setSelectedAnimalId,
    setPedigreeAnimalId,
    setHighlightedTaskId,
    setActiveSpeciesName,
    setExportCanaryWarning,
  } = state;

  // =============================================================================================
  // Pedigree neighbourhood lookup
  // =============================================================================================

  const { loadPedigreeNeighborhood, checkPedigreeBranchesHaveAncestors } = usePedigreeLookup({
    snapshotRef,
    adapterRef,
    ancestorCacheRef: pedigreeAncestorCacheRef,
    loadedColdKeysRef: loadedPedigreeArchiveKeysRef,
  });

  // =============================================================================================
  // Snapshot reload
  // =============================================================================================

  const { reloadFromAdapter, reloadFromAdapterSilently } = useSnapshotReload({
    isLoading,
    adapterRef,
    snapshotRef,
    photoCacheRef,
    pedigreeAncestorCacheRef,
    loadedPedigreeArchiveKeysRef,
    syncOperationsRef,
    syncConflictsRef,
    syncOperationsHydratedRef,
    snapshot,
    wipedRecoveryContext,
    setSnapshot,
    setPedigreeGenerations,
    setSyncOperations,
    setSyncConflicts,
    setSelectedAnimalId,
    setPedigreeAnimalId,
    setHighlightedTaskId,
    setActiveSpeciesName,
    rebuildMaxRevIndex,
    refreshStorageStatus,
    refreshVaultAndColdStore,
    enqueueStoreMutation,
    notify,
  });
  reloadFromAdapterSilentlyRef.current = reloadFromAdapterSilently;

  /**
   * Shared slice wiring: every `use*` slice takes these ten capabilities from one bundle, so a
   * capability cannot be wired into one call site and silently missed at another.
   */
  const sliceCorePorts = useMemo<SliceCorePorts>(
    () =>
      createSliceCorePorts({
        enqueueStoreMutation,
        snapshotRef,
        deviceId,
        nextEntityRev,
        allocateNextLogicalCounter,
        nowIsoUtc: getAdjustedNowIsoUtc,
        recordOutboxOps,
        reloadFromAdapter,
        notify,
        reportPersistenceFailure,
      }),
    [
      deviceId,
      nextEntityRev,
      enqueueStoreMutation,
      recordOutboxOps,
      reloadFromAdapter,
      notify,
      reportPersistenceFailure,
    ]
  );

  // Cross-tab reloads, the prior-use sentinel and the freeze/visible trim live in
  // `useSnapshotReload`.

  const hasSnapshotReady = Boolean(snapshot);
  const wipedRecoveryDetected = Boolean(wipedRecoveryContext?.detected);

  useIdleMaintenance({
    isLoading,
    hasSnapshot: hasSnapshotReady,
    wipedRecoveryDetected,
    snapshotRef,
    backgroundMaintenanceInFlightRef,
    hydrateSnapshotForExport,
    mirrorSnapshotToNativeVaultIfWrapped,
    refreshVaultAndColdStore,
    setExportCanaryWarning,
  });

  return {
    loadPedigreeNeighborhood,
    checkPedigreeBranchesHaveAncestors,
    reloadFromAdapter,
    reloadFromAdapterSilently,
    sliceCorePorts,
    hasSnapshotReady,
    wipedRecoveryDetected,
  };
}
