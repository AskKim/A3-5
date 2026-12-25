/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Connects the species settings, profiles, ordering, backup, migration and sample-data actions to the store.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Wire-up of the species slices — settings, alert dismissals, backup reminders, species profile,
 * profile writes, ordering, backup/migration and species data actions — moved from
 * `useWorkspaceStore.ts` unchanged in the same order.
 */
import { requireAdapter } from '../../domain/models/helpers';
import type { SliceCorePorts } from './slicePorts';
import { useAlertDismissals } from './useAlertDismissals';
import { useBackupReminderActions } from './useBackupReminderActions';
import { useSettingsActions } from './useSettingsActions';
import { useSpeciesBackupAndMigration } from './useSpeciesBackupAndMigration';
import { useSpeciesDataActions } from './useSpeciesDataActions';
import { useSpeciesOrdering } from './useSpeciesOrdering';
import { useSpeciesProfileActions } from './useSpeciesProfileActions';
import { useSpeciesProfileWrites } from './useSpeciesProfileWrites';
import type { StoreState } from './storeTypes';

type BackupExports = ReturnType<typeof import('./useBackupExports').useBackupExports>;

interface SpeciesSliceWiringDeps {
  state: StoreState;
  sliceCorePorts: SliceCorePorts;
  hydrateSnapshotForExport: BackupExports['hydrateSnapshotForExport'];
  saveSafetyRollingBackup: BackupExports['saveSafetyRollingBackup'];
  clearLocalSyncAndBackupReminderState: () => Promise<void>;
}

export function useSpeciesSliceWiring({
  state,
  sliceCorePorts,
  hydrateSnapshotForExport,
  saveSafetyRollingBackup,
  clearLocalSyncAndBackupReminderState,
}: SpeciesSliceWiringDeps) {
  const {
    adapterRef,
    snapshot,
    photoCacheRef,
    setSnapshot,
    setPedigreeGenerations,
    activeSpeciesName,
    setActiveSpeciesName,
    setLocalLastBackupMeta,
    setLocalSnoozedUntilMs,
    selectedAnimalId,
    pedigreeAnimalId,
    setSelectedAnimalId,
    setPedigreeAnimalId,
    setRoute,
  } = state;

  const { updateSettingsInternal, updateSettings, togglePinSpeciesLanding } =
    useSettingsActions({
      ...sliceCorePorts,
      setSnapshot,
      adapterRef,
      setPedigreeGenerations,
    });

  const { ignoreTaskAlertsPermanently, clearTaskAlertGroup, dismissSpeciesMemoAlert } =
    useAlertDismissals({
      ...sliceCorePorts,
      updateSettingsInternal,
    });

  const { recordBackupExport, snoozeBackupReminder } = useBackupReminderActions({
    ...sliceCorePorts,
    updateSettingsInternal,
    setLocalLastBackupMeta,
    setLocalSnoozedUntilMs,
  });

  const { saveSpeciesProfile } = useSpeciesProfileActions({
    ...sliceCorePorts,
    getAdapter: () => requireAdapter(adapterRef),
    activeSpeciesName,
    setActiveSpeciesName,
  });

  const {
    updateSpeciesTargetWeightCurve,
    saveSpeciesMemo,
    deleteSpeciesProfile,
  } =
    useSpeciesProfileWrites({
      ...sliceCorePorts,
      adapterRef,
      saveSafetyRollingBackup,
      updateSettingsInternal,
      activeSpeciesName,
      setActiveSpeciesName,
      goHome: () => setRoute('home'),
    });

  const { reorderSpeciesCards, moveSpeciesCard, reorderSpeciesHubBlocks, moveSpeciesHubBlock } =
    useSpeciesOrdering({
      ...sliceCorePorts,
      adapterRef,
      updateSettingsInternal,
    });

  const { exportTimestampedSpeciesBackup, migrateAnimalsSpecies } =
    useSpeciesBackupAndMigration({
      ...sliceCorePorts,
      adapterRef,
      snapshot,
      hydrateSnapshotForExport,
      recordBackupExport,
      saveSafetyRollingBackup,
      selectedAnimalId,
      pedigreeAnimalId,
      setSelectedAnimalId,
      setPedigreeAnimalId,
    });

  const {
    seedSpeciesSampleData,
    seedAllPredefinedSpecies,
    addSampleData,
    removeAllSampleData,
    completeGettingStarted,
    deleteSpeciesTestingData,
    deleteSpeciesNonTestingData,
    deleteAllSpeciesRecords,
    clearAllRecordsKeepSpecies,
    restoreFactoryDefaults,
  } = useSpeciesDataActions({
    ...sliceCorePorts,
    adapterRef,
    snapshot,
    hydrateSnapshotForExport,
    recordBackupExport,
    saveSafetyRollingBackup,
    photoCacheRef,
    selectedAnimalId,
    pedigreeAnimalId,
    setSelectedAnimalId,
    setPedigreeAnimalId,
    clearLocalSyncAndBackupReminderState,
    setPedigreeGenerations,
    setActiveSpeciesName,
    setRoute,
  });

  return {
    updateSettingsInternal,
    updateSettings,
    togglePinSpeciesLanding,
    ignoreTaskAlertsPermanently,
    clearTaskAlertGroup,
    dismissSpeciesMemoAlert,
    recordBackupExport,
    snoozeBackupReminder,
    saveSpeciesProfile,
    updateSpeciesTargetWeightCurve,
    saveSpeciesMemo,
    deleteSpeciesProfile,
    reorderSpeciesCards,
    moveSpeciesCard,
    reorderSpeciesHubBlocks,
    moveSpeciesHubBlock,
    exportTimestampedSpeciesBackup,
    migrateAnimalsSpecies,
    seedSpeciesSampleData,
    seedAllPredefinedSpecies,
    addSampleData,
    removeAllSampleData,
    completeGettingStarted,
    deleteSpeciesTestingData,
    deleteSpeciesNonTestingData,
    deleteAllSpeciesRecords,
    clearAllRecordsKeepSpecies,
    restoreFactoryDefaults,
  };
}
