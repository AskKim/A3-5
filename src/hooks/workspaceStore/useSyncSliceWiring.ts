/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Connects sync conflicts, cloud sync, backups, restores and cold offload to the store.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Wire-up of the sync and vault slices — conflict resolution/dismissal, OAuth callback, cloud sync
 * actions, rolling backup, OPFS vault and cold offload — moved from `useWorkspaceStore.ts` unchanged
 * in the same order.
 */
import { requireAdapter } from '../../domain/models/helpers';
import { saveSyncConflictInIdb } from '../../storage/localSyncChannels';
import { getAdjustedNowIsoUtc } from '../../storage/storageProtection';
import type { SliceCorePorts, SliceRestorePorts } from './slicePorts';
import { clearPhotoCache } from './usePhotoCache';
import { useCloudOAuthCallbackEffect } from './useCloudOAuthCallbackEffect';
import { useCloudSyncActions } from './useCloudSyncActions';
import { useOpfsColdOffload } from './useOpfsColdOffload';
import { useOpfsVaultActions } from './useOpfsVaultActions';
import { useRollingBackupActions } from './useRollingBackupActions';
import { useSyncConflictDismissal } from './useSyncConflictDismissal';
import { useSyncConflictResolution } from './useSyncConflictResolution';
import type { StoreState } from './storeTypes';

type BackupExports = ReturnType<typeof import('./useBackupExports').useBackupExports>;
type BackupReminderActions = ReturnType<typeof import('./useBackupReminderActions').useBackupReminderActions>;
type StorageStatus = ReturnType<typeof import('./useStorageStatus').useStorageStatus>;

interface SyncSliceWiringDeps {
  state: StoreState;
  sliceCorePorts: SliceCorePorts;
  restorePorts: SliceRestorePorts;
  syncOperationsHydratedRef: { current: boolean };
  replaceSyncOperationsWithRetention: (operations: import('../../domain/syncOutbox').SyncOperation[]) => Promise<void>;
  rebuildMaxRevIndex: (ops: import('../../domain/syncOutbox').SyncOperation[]) => void;
  loadSyncOperationsFromIdbAndIndex: () => Promise<import('../../domain/syncOutbox').SyncOperation[]>;
  nextEntityRev: (entityUuid: string, currentRev?: number) => number;
  notify: (msg: string) => void;
  refreshStorageStatus: StorageStatus['refreshStorageStatus'];
  hydrateSnapshotForExport: BackupExports['hydrateSnapshotForExport'];
  mirrorSnapshotToNativeVaultIfWrapped: BackupExports['mirrorSnapshotToNativeVaultIfWrapped'];
  recordBackupExport: BackupReminderActions['recordBackupExport'];
}

export function useSyncSliceWiring({
  state,
  sliceCorePorts,
  restorePorts,
  syncOperationsHydratedRef,
  replaceSyncOperationsWithRetention,
  rebuildMaxRevIndex,
  loadSyncOperationsFromIdbAndIndex,
  nextEntityRev,
  notify,
  refreshStorageStatus,
  hydrateSnapshotForExport,
  mirrorSnapshotToNativeVaultIfWrapped,
  recordBackupExport,
}: SyncSliceWiringDeps) {
  const {
    adapterRef,
    snapshotRef,
    snapshot,
    photoCacheRef,
    opfsVaultBackups,
    selectedAnimalId,
    pedigreeAnimalId,
    setSelectedAnimalId,
    setPedigreeAnimalId,
    setActiveSpeciesName,
    syncOperationsRef,
    setSyncOperations,
    syncConflicts,
    setSyncConflicts,
    setCloudSyncState,
    setErrorMessage,
    cloudBackgroundTimerRef,
  } = state;

  const { resolveSyncConflict } = useSyncConflictResolution({
    ...sliceCorePorts,
    syncConflicts,
    setSyncConflicts,
    syncOperationsRef,
    syncOperationsHydratedRef,
    setSyncOperations,
    nextEntityRev: (entityUuid) => nextEntityRev(entityUuid),
    loadSyncOperations: loadSyncOperationsFromIdbAndIndex,
    replaceSnapshot: (snap) => requireAdapter(adapterRef).replaceSnapshot(snap),
    replaceSyncOperations: replaceSyncOperationsWithRetention,
    rebuildMaxRevIndex,
    saveConflict: saveSyncConflictInIdb,
  });

  const { dismissSyncConflict } = useSyncConflictDismissal({
    syncConflicts,
    setSyncConflicts,
    saveConflict: saveSyncConflictInIdb,
    nowIsoUtc: getAdjustedNowIsoUtc,
  });

  useCloudOAuthCallbackEffect({
    notify,
    setCloudSyncState,
    setErrorMessage,
    cloudBackgroundTimerRef,
  });

  const {
    updateCloudSyncSettings,
    connectCloudSyncAccessToken,
    disconnectCloudSync,
    startCloudSyncPkce,
  } = useCloudSyncActions({ setCloudSyncState, notify });

  const { restoreRollingBackupByKey, deleteRollingIdbBackupByKey } = useRollingBackupActions({
    ...sliceCorePorts,
    ...restorePorts,
    readCommittedSnapshot: () =>
      requireAdapter(adapterRef).loadSnapshot({ lightweightPhotos: true }),
  });

  const {
    saveManualOpfsVaultBackup,
    downloadOpfsVaultBackupByKey,
    deleteOpfsVaultBackupByKey,
    restoreOpfsVaultBackup,
    restoreOpfsVaultBackupUnqueued,
  } = useOpfsVaultActions({
    ...sliceCorePorts,
    ...restorePorts,
    snapshot,
    opfsVaultBackups,
    hydrateSnapshotForExport,
    mirrorToNativeVault: (snap) => mirrorSnapshotToNativeVaultIfWrapped(snap, 'manual'),
    setActiveSpeciesName,
    refreshStorageStatus,
    recordBackupExport,
    readCommittedSnapshot: () =>
      requireAdapter(adapterRef).loadSnapshot({ lightweightPhotos: true }),
  });

  const {
    offloadAnimalsToColdStore,
    offloadAnimalsToColdStoreInternal,
  } = useOpfsColdOffload({
    ...sliceCorePorts,
    loadFreshSnapshot: () =>
      adapterRef.current
        ? adapterRef.current.loadSnapshot({ lightweightPhotos: true })
        : Promise.resolve(snapshotRef.current),
    hydrateSnapshotForExport,
    replaceSnapshot: (snap) => requireAdapter(adapterRef).replaceSnapshot(snap),
    clearPhotoCache: () => clearPhotoCache(photoCacheRef),
    selectedAnimalId,
    pedigreeAnimalId,
    clearSelectedAnimal: () => setSelectedAnimalId(null),
    clearPedigreeAnimal: () => setPedigreeAnimalId(null),
  });

  return {
    resolveSyncConflict,
    dismissSyncConflict,
    updateCloudSyncSettings,
    connectCloudSyncAccessToken,
    disconnectCloudSync,
    startCloudSyncPkce,
    restoreRollingBackupByKey,
    deleteRollingIdbBackupByKey,
    saveManualOpfsVaultBackup,
    downloadOpfsVaultBackupByKey,
    deleteOpfsVaultBackupByKey,
    restoreOpfsVaultBackup,
    restoreOpfsVaultBackupUnqueued,
    offloadAnimalsToColdStore,
    offloadAnimalsToColdStoreInternal,
  };
}
