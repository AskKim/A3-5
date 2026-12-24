/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Connects animals, photos, cages, breeding, tasks, calendar, care logs, shows and feed to the store.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Wire-up of the husbandry slices — entity adapters, breeding/tasks, task calendar, care logs and
 * show/feed actions — moved from `useWorkspaceStore.ts` unchanged in the same order.
 */
import { getEffectiveOnlineStatus } from '../../storage/storageProtection';
import { isOpfsSupported } from '../../storage/opfsStorage';
import type { SliceCorePorts } from './slicePorts';
import type { SnapshotWritePatch } from './snapshotWritePatch';
import { useBreedingAndTasks } from './useBreedingAndTasks';
import { useCareLogActions } from './useCareLogActions';
import { useEntityAdapters } from './useEntityAdapters';
import { useShowAndFeedActions } from './useShowAndFeedActions';
import { useTaskCalendarActions } from './useTaskCalendarActions';
import { forgetPhoto, rememberPhoto } from './usePhotoCache';
import type { StoreState } from './storeTypes';

type BackupExports = ReturnType<typeof import('./useBackupExports').useBackupExports>;

interface HusbandrySliceWiringDeps {
  state: StoreState;
  sliceCorePorts: SliceCorePorts;
  reloadFromAdapterSilently: (patch?: SnapshotWritePatch) => Promise<void>;
  saveSafetyRollingBackup: BackupExports['saveSafetyRollingBackup'];
  hasSnapshotReady: boolean;
  wipedRecoveryDetected: boolean;
}

export function useHusbandrySliceWiring({
  state,
  sliceCorePorts,
  reloadFromAdapterSilently,
  saveSafetyRollingBackup,
  hasSnapshotReady,
  wipedRecoveryDetected,
}: HusbandrySliceWiringDeps) {
  const {
    adapterRef,
    snapshot,
    photoCacheRef,
    offloadAnimalsRef,
    selectedAnimalId,
    pedigreeAnimalId,
    setSelectedAnimalId,
    setPedigreeAnimalId,
    activeSpeciesName,
    setPendingCalendarSync,
    pendingCalendarSync,
    setGoogleSyncBusy,
    setGoogleAuthConnected,
    setGoogleUserEmail,
    setGoogleCalendars,
    setErrorMessage,
    isLoading,
  } = state;

  const {
    saveAnimal,
    archiveAnimals,
    deleteAnimalsBatch,
    deleteAnimal,
    addOptimizedAnimalPhotos,
    setPrimaryAnimalPhoto,
    updateAnimalPhotoCaption,
    deleteAnimalPhoto,
    entityCrudPorts,
    saveCage,
    deleteCage,
    assignAnimalToCage,
    ignoreAnimalConflicts,
    restoreAnimalConflictAlert,
  } = useEntityAdapters({
    ...sliceCorePorts,
    adapterRef,
    snapshot,
    reloadFromAdapterSilently,
    rememberPhoto: (photoId, dataUrl) => rememberPhoto(photoCacheRef, photoId, dataUrl),
    forgetPhoto: (photoId) => forgetPhoto(photoCacheRef, photoId),
    saveSafetyRollingBackup,
    selectedAnimalId,
    pedigreeAnimalId,
    setSelectedAnimalId,
    setPedigreeAnimalId,
    isOpfsSupported: () => isOpfsSupported(),
    getOffloadAnimals: () => offloadAnimalsRef.current,
  });

  const {
    logBreedingWithCascade,
    updateBreedingOutcome,
    saveImportedBreedings,
    recalculateBreedingPostBirthTasks,
    completeBreedingTaskWithOutcome,
    deleteBreeding,
    saveTask,
  } = useBreedingAndTasks({
    ...sliceCorePorts,
    snapshot,
    activeSpeciesName,
    adapterRef,
    entityCrudPorts,
    isOnline: getEffectiveOnlineStatus,
    setPendingCalendarSync: (payload) => setPendingCalendarSync(payload),
  });

  const {
    exportTasksToCalendar,
    connectGoogleCalendar,
    disconnectGoogleCalendar,
    refreshGoogleCalendars,
    confirmGoogleCalendarSync,
    fallbackPendingCalendarSyncToIcs,
    cancelPendingCalendarSync,
    copyTaskAppLink,
    toggleTaskCompleted,
    rescheduleTask,
    applySmartTaskEscalations,
    deleteTask,
    deleteTasks,
  } = useTaskCalendarActions({
    ...sliceCorePorts,
    entityCrudPorts,
    adapterRef,
    snapshot,
    pendingCalendarSync,
    setPendingCalendarSync,
    setGoogleSyncBusy,
    setGoogleAuthConnected,
    setGoogleUserEmail,
    setGoogleCalendars,
    setErrorMessage,
  });

  const { addCareLog, updateCareLog, commitBenchEntry, deleteCareLog } = useCareLogActions({
    ...sliceCorePorts,
    adapterRef,
    snapshot,
  });

  /** Show results drive each entered animal's leg counter; save and delete share this cascade. */
  const {
    saveShow,
    deleteShow,
    saveFeedBatch,
    deleteFeedBatch,
    logFeedAllocation,
    deleteFeedAllocation,
    runFeedTagBiosecurityAutoPurge,
  } = useShowAndFeedActions({
    ...sliceCorePorts,
    entityCrudPorts,
    adapterRef,
    loading: isLoading,
    ready: hasSnapshotReady,
    wiped: wipedRecoveryDetected,
  });

  return {
    saveAnimal,
    archiveAnimals,
    deleteAnimalsBatch,
    deleteAnimal,
    addOptimizedAnimalPhotos,
    setPrimaryAnimalPhoto,
    updateAnimalPhotoCaption,
    deleteAnimalPhoto,
    entityCrudPorts,
    saveCage,
    deleteCage,
    assignAnimalToCage,
    ignoreAnimalConflicts,
    restoreAnimalConflictAlert,
    logBreedingWithCascade,
    updateBreedingOutcome,
    saveImportedBreedings,
    recalculateBreedingPostBirthTasks,
    completeBreedingTaskWithOutcome,
    deleteBreeding,
    saveTask,
    exportTasksToCalendar,
    connectGoogleCalendar,
    disconnectGoogleCalendar,
    refreshGoogleCalendars,
    confirmGoogleCalendarSync,
    fallbackPendingCalendarSyncToIcs,
    cancelPendingCalendarSync,
    copyTaskAppLink,
    toggleTaskCompleted,
    rescheduleTask,
    applySmartTaskEscalations,
    deleteTask,
    deleteTasks,
    addCareLog,
    updateCareLog,
    commitBenchEntry,
    deleteCareLog,
    saveShow,
    deleteShow,
    saveFeedBatch,
    deleteFeedBatch,
    logFeedAllocation,
    deleteFeedAllocation,
    runFeedTagBiosecurityAutoPurge,
  };
}
