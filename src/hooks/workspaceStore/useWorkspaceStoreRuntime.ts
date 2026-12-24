/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds every part of the store in the right order and hands the results back as small groups.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Runtime assembly for `useWorkspaceStore`. Calls the state, persistence, services, history, startup,
 * navigation, lookup/reload, slice wiring, recovery and notice hooks in the same order their code ran
 * inline in the store, and returns named groups so the public hook stays a small return literal.
 */
import type { IPlatformBridge } from '@engine/bridge';
import type { StorageAdapter } from '../../storage/storageAdapter';
import { PEDIGREE_APP_CONFIG } from '../../app/ModuleHider';
import { forgetPhoto } from './usePhotoCache';
import { useStoreState } from './useStoreState';
import { useStorePersistence } from './useStorePersistence';
import { useStoreServices } from './useStoreServices';
import { useWorkspaceHistory } from './useWorkspaceHistory';
import { useStoreStartup } from './useStoreStartup';
import { useWorkspaceNavigation } from './useWorkspaceNavigation';
import { useStoreLookupAndReload } from './useStoreLookupAndReload';
import { useSpeciesSliceWiring } from './useSpeciesSliceWiring';
import { useHusbandrySliceWiring } from './useHusbandrySliceWiring';
import { useCollectionSliceWiring } from './useCollectionSliceWiring';
import { useSyncSliceWiring } from './useSyncSliceWiring';
import { useRecoverySliceWiring } from './useRecoverySliceWiring';
import { useStoreNotices } from './useStoreNotices';

interface WorkspaceStoreRuntimeDeps {
  activeBridge: IPlatformBridge;
  adapterRef: { current: StorageAdapter | null };
}

export function useWorkspaceStoreRuntime({
  activeBridge,
  adapterRef,
}: WorkspaceStoreRuntimeDeps) {
  const state = useStoreState({ activeBridge, adapterRef });
  const persistence = useStorePersistence(state);
  const services = useStoreServices({
    state,
    notify: persistence.notify,
    syncOperationsHydratedRef: persistence.syncOperationsHydratedRef,
    loadSyncOperationsFromIdbAndIndex: persistence.loadSyncOperationsFromIdbAndIndex,
  });
  const history = useWorkspaceHistory(state);
  useStoreStartup({
    state,
    refreshVaultAndColdStore: services.refreshVaultAndColdStore,
    ensureMaxRevIndexInitialized: persistence.ensureMaxRevIndexInitialized,
    enqueueStoreMutation: persistence.enqueueStoreMutation,
  });
  const navigation = useWorkspaceNavigation({
    state,
    refreshVaultAndColdStore: services.refreshVaultAndColdStore,
    clearLocalSyncAndBackupReminderState: persistence.clearLocalSyncAndBackupReminderState,
  });
  const lookup = useStoreLookupAndReload({
    state,
    enqueueStoreMutation: persistence.enqueueStoreMutation,
    notify: persistence.notify,
    reportPersistenceFailure: persistence.reportPersistenceFailure,
    recordOutboxOps: persistence.recordOutboxOps,
    nextEntityRev: persistence.nextEntityRev,
    rebuildMaxRevIndex: persistence.rebuildMaxRevIndex,
    syncOperationsHydratedRef: persistence.syncOperationsHydratedRef,
    refreshStorageStatus: services.refreshStorageStatus,
    refreshVaultAndColdStore: services.refreshVaultAndColdStore,
    hydrateSnapshotForExport: navigation.hydrateSnapshotForExport,
    mirrorSnapshotToNativeVaultIfWrapped: navigation.mirrorSnapshotToNativeVaultIfWrapped,
    saveSafetyRollingBackup: navigation.saveSafetyRollingBackup,
  });
  const species = useSpeciesSliceWiring({
    state,
    sliceCorePorts: lookup.sliceCorePorts,
    hydrateSnapshotForExport: navigation.hydrateSnapshotForExport,
    saveSafetyRollingBackup: navigation.saveSafetyRollingBackup,
    clearLocalSyncAndBackupReminderState: persistence.clearLocalSyncAndBackupReminderState,
  });
  const husbandry = useHusbandrySliceWiring({
    state,
    sliceCorePorts: lookup.sliceCorePorts,
    reloadFromAdapterSilently: lookup.reloadFromAdapterSilently,
    saveSafetyRollingBackup: navigation.saveSafetyRollingBackup,
    hasSnapshotReady: lookup.hasSnapshotReady,
    wipedRecoveryDetected: lookup.wipedRecoveryDetected,
  });
  const collection = useCollectionSliceWiring({
    state,
    sliceCorePorts: lookup.sliceCorePorts,
    entityCrudPorts: husbandry.entityCrudPorts,
    saveSafetyRollingBackup: navigation.saveSafetyRollingBackup,
    refreshVaultAndColdStore: services.refreshVaultAndColdStore,
    clearLocalSyncAndBackupReminderState: persistence.clearLocalSyncAndBackupReminderState,
  });
  const sync = useSyncSliceWiring({
    state,
    sliceCorePorts: lookup.sliceCorePorts,
    restorePorts: navigation.restorePorts,
    syncOperationsHydratedRef: persistence.syncOperationsHydratedRef,
    replaceSyncOperationsWithRetention: persistence.replaceSyncOperationsWithRetention,
    rebuildMaxRevIndex: persistence.rebuildMaxRevIndex,
    loadSyncOperationsFromIdbAndIndex: persistence.loadSyncOperationsFromIdbAndIndex,
    nextEntityRev: persistence.nextEntityRev,
    notify: persistence.notify,
    refreshStorageStatus: services.refreshStorageStatus,
    hydrateSnapshotForExport: navigation.hydrateSnapshotForExport,
    mirrorSnapshotToNativeVaultIfWrapped: navigation.mirrorSnapshotToNativeVaultIfWrapped,
    recordBackupExport: species.recordBackupExport,
  });
  state.offloadAnimalsRef.current = sync.offloadAnimalsToColdStoreInternal;
  const recovery = useRecoverySliceWiring({
    state,
    sliceCorePorts: lookup.sliceCorePorts,
    restoreOpfsVaultBackupUnqueued: sync.restoreOpfsVaultBackupUnqueued,
    loadSyncOperationsFromIdbAndIndex: persistence.loadSyncOperationsFromIdbAndIndex,
    replaceSyncOperationsWithRetention: persistence.replaceSyncOperationsWithRetention,
    rebuildMaxRevIndex: persistence.rebuildMaxRevIndex,
    syncOperationsHydratedRef: persistence.syncOperationsHydratedRef,
    refreshStorageStatus: services.refreshStorageStatus,
    refreshVaultAndColdStore: services.refreshVaultAndColdStore,
    hydrateSnapshotForExport: navigation.hydrateSnapshotForExport,
    mirrorSnapshotToNativeVaultIfWrapped: navigation.mirrorSnapshotToNativeVaultIfWrapped,
    saveSafetyRollingBackup: navigation.saveSafetyRollingBackup,
    recordBackupExport: species.recordBackupExport,
    clearLocalSyncAndBackupReminderState: persistence.clearLocalSyncAndBackupReminderState,
  });
  const notices = useStoreNotices({ state, updateSettings: species.updateSettings });

  return {
    appConfig: PEDIGREE_APP_CONFIG,
    state,
    persistence,
    services,
    history,
    navigation,
    lookup,
    species,
    husbandry,
    collection,
    sync,
    recovery,
    notices,
    forgetPhoto: (photoId: string) => forgetPhoto(state.photoCacheRef, photoId),
    openGrowthCompareForAnimals: (animalIds: string[]) => {
      state.setPreselectedGrowthAnimalIds(animalIds.length > 0 ? animalIds : null);
      state.setRoute('growth');
    },
  };
}
