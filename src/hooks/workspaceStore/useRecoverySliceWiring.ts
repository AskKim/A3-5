/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Connects backup restore, wipe recovery, SQLite import/export and database repair to the store.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Wire-up of `useBackupRestoreSlice` and `useDiagnosticsMaintenance`, moved from
 * `useWorkspaceStore.ts` unchanged in the same order.
 */
import type { SyncOperation } from '../../domain/syncOutbox';
import type { SliceCorePorts } from './slicePorts';
import { useBackupRestoreSlice } from './useBackupRestoreSlice';
import { useDiagnosticsMaintenance } from './useDiagnosticsMaintenance';
import type { StoreState } from './storeTypes';

type BackupExports = ReturnType<typeof import('./useBackupExports').useBackupExports>;
type BackupReminderActions = ReturnType<typeof import('./useBackupReminderActions').useBackupReminderActions>;
type StorageStatus = ReturnType<typeof import('./useStorageStatus').useStorageStatus>;

interface RecoverySliceWiringDeps {
  state: StoreState;
  sliceCorePorts: SliceCorePorts;
  restoreOpfsVaultBackupUnqueued: (key: string) => Promise<void>;
  loadSyncOperationsFromIdbAndIndex: () => Promise<SyncOperation[]>;
  replaceSyncOperationsWithRetention: (operations: SyncOperation[]) => Promise<void>;
  rebuildMaxRevIndex: (ops: SyncOperation[]) => void;
  syncOperationsHydratedRef: { current: boolean };
  refreshStorageStatus: StorageStatus['refreshStorageStatus'];
  refreshVaultAndColdStore: StorageStatus['refreshVaultAndColdStore'];
  hydrateSnapshotForExport: BackupExports['hydrateSnapshotForExport'];
  mirrorSnapshotToNativeVaultIfWrapped: BackupExports['mirrorSnapshotToNativeVaultIfWrapped'];
  saveSafetyRollingBackup: BackupExports['saveSafetyRollingBackup'];
  recordBackupExport: BackupReminderActions['recordBackupExport'];
  clearLocalSyncAndBackupReminderState: () => Promise<void>;
}

export function useRecoverySliceWiring({
  state,
  sliceCorePorts,
  restoreOpfsVaultBackupUnqueued,
  loadSyncOperationsFromIdbAndIndex,
  replaceSyncOperationsWithRetention,
  rebuildMaxRevIndex,
  syncOperationsHydratedRef,
  refreshStorageStatus,
  refreshVaultAndColdStore,
  hydrateSnapshotForExport,
  mirrorSnapshotToNativeVaultIfWrapped,
  saveSafetyRollingBackup,
  recordBackupExport,
  clearLocalSyncAndBackupReminderState,
}: RecoverySliceWiringDeps) {
  const {
    adapterRef,
    snapshot,
    snapshotRef,
    syncOperationsRef,
    syncOperations,
    photoCacheRef,
    wipedRecoveryContext,
    writeQueueRef,
    cloudBackgroundTimerRef,
    scheduleBackgroundCloudSyncRef,
    setBackupSyncStatus,
    setCloudSyncBusy,
    setCloudSyncState,
    setErrorMessage,
    setPruneSyncWarning,
    setRoute,
    setSelectedAnimalId,
    setPedigreeAnimalId,
    setActiveSpeciesName,
    setSnapshot,
    setSyncConflicts,
    setSyncOperations,
    setWipedRecoveryContext,
    setImportConflictAlert,
  } = state;

  const {
    importDeltaOperations,
    reconcileP2pOutboxOps,
    buildLocalDeltaJsonPayload,
    runManualCloudSyncNow,
    resetAndRetryCloudSync,
    dismissCloudCircuitBreakerWarning,
    createAndVerifyPreUpgradeBackup,
    connectBackupSyncFolder,
    reauthorizeBackupSyncFolderAction,
    disconnectBackupSyncFolderAction,
    syncVaultBackupsToSyncNow,
    dismissPruneSyncWarning,
    restoreColdStoreBundle,
    downloadColdStoreBundle,
    deleteColdStoreBundle,
    restoreLatestOpfsOnWipedRecovery,
    startFreshAfterWipedRecovery,
    startOverEmptyAfterWipedRecovery,
    applyPlatformImportPreview,
    exportSqliteBytes,
    inspectSqliteRestoreBytes,
    importSqliteBytes,
  } = useBackupRestoreSlice({
    ...sliceCorePorts,
    adapterRef,
    snapshot,
    snapshotRef,
    hydrateSnapshotForExport,
    mirrorSnapshotToNativeVaultIfWrapped,
    clearLocalSyncAndBackupReminderState,
    loadSyncOperationsFromIdbAndIndex,
    replaceSyncOperationsWithRetention,
    rebuildMaxRevIndex,
    refreshStorageStatus,
    refreshVaultAndColdStore,
    syncOperationsRef,
    syncOperationsHydratedRef,
    cloudBackgroundTimerRef,
    restoreOpfsVaultBackupUnqueued,
    photoCacheRef,
    recordBackupExport,
    syncOperations,
    wipedRecoveryContext,
    setBackupSyncStatus,
    setCloudSyncBusy,
    setCloudSyncState,
    setErrorMessage,
    setPruneSyncWarning,
    setRoute,
    setSelectedAnimalId,
    setPedigreeAnimalId,
    setActiveSpeciesName,
    setSnapshot,
    setSyncConflicts,
    setSyncOperations,
    setWipedRecoveryContext,
    scheduleBackgroundCloudSyncRef,
    writeQueueRef,
    saveSafetyRollingBackup,
    setImportConflictAlert,
  });

  const {
    analyzePhotoStorageFootprint,
    pruneOrphanAnimalPhotos,
    reoptimizeOversizedAnimalPhotos,
    pruneFullResPhotoPayloadsKeepingThumbnails,
    scanDatabaseHealth,
    runHealthCheckAndRepair,
    resetDatabaseConnection,
    purgeCorruptedCachesAndRecover,
  } = useDiagnosticsMaintenance({
    ...sliceCorePorts,
    snapshot,
    adapterRef,
    photoCacheRef,
    hydrateSnapshotForExport,
    saveSafetyRollingBackup,
    refreshStorageStatus,
    setSnapshot,
    resetSelections: () => {
      setSelectedAnimalId(null);
      setPedigreeAnimalId(null);
    },
  });

  return {
    importDeltaOperations,
    reconcileP2pOutboxOps,
    buildLocalDeltaJsonPayload,
    runManualCloudSyncNow,
    resetAndRetryCloudSync,
    dismissCloudCircuitBreakerWarning,
    createAndVerifyPreUpgradeBackup,
    connectBackupSyncFolder,
    reauthorizeBackupSyncFolderAction,
    disconnectBackupSyncFolderAction,
    syncVaultBackupsToSyncNow,
    dismissPruneSyncWarning,
    restoreColdStoreBundle,
    downloadColdStoreBundle,
    deleteColdStoreBundle,
    restoreLatestOpfsOnWipedRecovery,
    startFreshAfterWipedRecovery,
    startOverEmptyAfterWipedRecovery,
    applyPlatformImportPreview,
    exportSqliteBytes,
    inspectSqliteRestoreBytes,
    importSqliteBytes,
    analyzePhotoStorageFootprint,
    pruneOrphanAnimalPhotos,
    reoptimizeOversizedAnimalPhotos,
    pruneFullResPhotoPayloadsKeepingThumbnails,
    scanDatabaseHealth,
    runHealthCheckAndRepair,
    resetDatabaseConnection,
    purgeCorruptedCachesAndRecover,
  };
}
