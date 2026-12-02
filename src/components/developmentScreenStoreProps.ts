/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Everything the developer console needs from the stored workspace, in one place.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The third consumer of `src/hooks/workspaceStore/storeFacades.ts`, after the species dashboard and
 * the herd registry.
 *
 * The developer console is the screen that can overwrite, repair and purge the whole workspace, so
 * its wiring was the longest block in `src/App.tsx`: 36 attributes spread across six facets of the
 * store (engine and device identity, storage and vault state, sync state, photo-cache maintenance,
 * database health, whole-workspace resets). The shell should not own that map, so it lives here: the
 * input is a `Pick` intersection of the shell, backup, sync, photo, species and data facades, and the
 * output is `ComponentProps<typeof DevelopmentScreen>` so the screen's own prop type stays
 * authoritative.
 *
 * The prompts directory and suggestions backlog are deliberately absent: Admin owns both (IMP-296),
 * and an owned screen has one entry point.
 *
 * The wiring is a verbatim move out of `App.tsx`, every `void` prefix included: this is a seam, not a
 * behaviour change.
 */
import type { ComponentProps } from 'react';
import { PREDEFINED_SPECIES_PRESETS } from '../domain/models';
import type { WorkspaceSnapshot } from '../domain/models';
import type { DeviceCapabilityController } from '../storage/deviceCapabilityDetector';
import type { ImportExportHubSection } from './ImportExportHubScreen';
import type { DevelopmentScreen } from './DevelopmentScreen';
import type {
  WorkspaceStoreBackupFacade,
  WorkspaceStoreDataFacade,
  WorkspaceStorePhotoFacade,
  WorkspaceStoreShellFacade,
  WorkspaceStoreSpeciesFacade,
  WorkspaceStoreSyncFacade,
} from '../hooks/workspaceStore/storeFacades';

/** What the developer console may read and write. */
type DevelopmentScreenStore = Omit<WorkspaceStoreShellFacade, 'snapshot'> &
  WorkspaceStoreBackupFacade &
  WorkspaceStoreSyncFacade &
  WorkspaceStorePhotoFacade &
  WorkspaceStoreSpeciesFacade &
  WorkspaceStoreDataFacade;

/** The store, the snapshot the shell already holds, and the shell's own callbacks. */
interface DevelopmentScreenStorePropsSources {
  store: DevelopmentScreenStore;
  snapshot: WorkspaceSnapshot;
  activeSpeciesName: string;
  deviceCapability: DeviceCapabilityController;
  openSettings: () => void;
  openImportExportHub?: ((section?: ImportExportHubSection) => void) | undefined;
}

type DevelopmentScreenStoreProps = ComponentProps<typeof DevelopmentScreen>;

/** Builds the developer console's props from the facades plus the shell callbacks. */
export function buildDevelopmentScreenProps(
  sources: DevelopmentScreenStorePropsSources
): DevelopmentScreenStoreProps {
  const { store, snapshot, activeSpeciesName, deviceCapability, openSettings, openImportExportHub } =
    sources;

  return {
    snapshot,
    engineName: store.engineName,
    storageStatus: store.storageStatus,
    opfsSupported: store.opfsSupported,
    opfsVaultBackups: store.opfsVaultBackups,
    deviceCapability,
    deviceId: store.deviceId,
    rollingBackups: store.rollingBackups,
    syncOperations: store.syncOperations,
    syncConflicts: store.syncConflicts,
    backupSyncStatus: store.backupSyncStatus,
    cloudSyncState: store.cloudSyncState,
    onSyncVaultToSyncFolderNow: store.syncVaultBackupsToSyncNow,
    onBackToSettings: openSettings,
    onOpenImportExportHub: openImportExportHub,
    onRefreshStorageStatus: store.refreshStorageStatus,
    onRequestPersistentStorage: store.triggerPersistentStorageRequest,
    onPurgeOpfsTmp: store.purgeOpfsTempWorkspace,
    onClearLocalSyncAndReminderState: store.clearLocalSyncAndBackupReminderState,
    recordBackupExport: store.recordBackupExport,
    onAnalyzePhotoFootprint: store.analyzePhotoStorageFootprint,
    onPruneOrphanPhotos: store.pruneOrphanAnimalPhotos,
    onReoptimizeOversizedPhotos: store.reoptimizeOversizedAnimalPhotos,
    onPruneFullResPhotoPayloads: store.pruneFullResPhotoPayloadsKeepingThumbnails,
    onScanDatabaseHealth: store.scanDatabaseHealth,
    onRepairDatabaseHealth: store.runHealthCheckAndRepair,
    onResetDatabaseConnection: store.resetDatabaseConnection,
    onPurgeCorruptedCaches: store.purgeCorruptedCachesAndRecover,
    onLocateConflicts: () => store.locateConflictsInHerd(activeSpeciesName),
    onHydrateSnapshotForExport: store.hydrateSnapshotForExport,
    onSaveManualOpfsVaultBackup: store.saveManualOpfsVaultBackup,
    onCreateVerifiedPreUpgradeBackup: store.createAndVerifyPreUpgradeBackup,
    // One code path with the Getting Started sample choice and the Home strip: the developer
    // console seeds through the same global sample-data action, not a second seeder.
    onSeedAllSpecies: () => {
      void store.addSampleData(PREDEFINED_SPECIES_PRESETS.map((preset) => preset.name));
    },
    onClearAllRecords: () => {
      void store.clearAllRecordsKeepSpecies();
    },
    onRestoreFactoryDefaults: () => {
      void store.restoreFactoryDefaults();
    },
  };
}
