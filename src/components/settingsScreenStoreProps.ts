/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Everything the Settings & Sync screen needs from the stored workspace, in one
 * place, instead of thirty attributes hand-wired inside the app shell.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The fourth consumer of `src/hooks/workspaceStore/storeFacades.ts`, after the species dashboard, the
 * herd registry and the developer console.
 *
 * `src/App.tsx` wired this screen with 30 attributes: store keys passed straight through, the species
 * delete wrapped to drop its promise, the settings patch wrapped in a `void`, and four shell-level
 * callbacks (the import/export hub, Developer, Admin and the health library) that belong to `App` and
 * not to the store. The shell therefore had to know which store key answers which prop, and the
 * calendar launcher had to know whether the `ics-calendar` module is on.
 *
 * The mapping lives here now: the input is a `Pick` intersection of the shell, species, calendar,
 * backup, photo and sync facades plus the shell callbacks, and the output is
 * `ComponentProps<typeof SettingsAndSyncScreen>`, so the screen's own prop type stays authoritative.
 *
 * The wiring is a verbatim move out of `App.tsx` — the `void` wrappers, the `calendarModuleEnabled`
 * gate and the optional module-launcher callbacks included. This is a seam, not a behavior change.
 */
import type { ComponentProps } from 'react';
import type { DeviceCapabilityController } from '../app/ports/deviceCapabilityDetector';
import type { WorkspaceSnapshot } from '../domain/models';
import type {
  WorkspaceStore,
  WorkspaceStoreBackupFacade,
  WorkspaceStoreCalendarFacade,
  WorkspaceStorePhotoFacade,
  WorkspaceStoreShellFacade,
  WorkspaceStoreSpeciesFacade,
  WorkspaceStoreSyncFacade,
} from '../hooks/workspaceStore/storeFacades';
import type { ImportExportHubSection } from './ImportExportHubScreen';
import type { SettingsAndSyncScreen } from './SettingsAndSyncScreen';

/** What the settings screen may read and write. */
export type SettingsScreenStore = WorkspaceStoreShellFacade &
  WorkspaceStoreSpeciesFacade &
  WorkspaceStoreCalendarFacade &
  WorkspaceStoreBackupFacade &
  WorkspaceStorePhotoFacade &
  WorkspaceStoreSyncFacade &
  // The calendar review's confirmed rows become breedings through the store's own cascade writer, so
  // the due date is the species profile's rule and no second copy of it lives in the dialog.
  Pick<WorkspaceStore, 'deleteTask' | 'logBreedingWithCascade' | 'saveAnimal'>;

/** The store, the snapshot the shell already holds, and the shell's own callbacks. */
interface SettingsScreenStorePropsSources {
  store: SettingsScreenStore;
  snapshot: WorkspaceSnapshot;
  activeSpeciesName: string;
  deviceCapability: DeviceCapabilityController;
  /** Whether the `ics-calendar` module is on; off means the calendar launcher is not offered. */
  calendarModuleEnabled: boolean;
  openImportExportHub?: ((section?: ImportExportHubSection) => void) | undefined;
  /** Optional so a caller without a shell (tests, embeds) simply gets no Back button. */
  openBackToWorkspace?: (() => void) | undefined;
  openDevelopment: () => void;
  openAdmin: () => void;
  openHealthReference?: ((section?: 'all' | 'wikis' | 'pdfs') => void) | undefined;
  openHelpDocs: () => void;
}

export type SettingsScreenStoreProps = ComponentProps<typeof SettingsAndSyncScreen>;

/** Builds the settings screen's props from the facades plus the shell callbacks. */
export function buildSettingsScreenProps(
  sources: SettingsScreenStorePropsSources
): SettingsScreenStoreProps {
  const {
    store,
    snapshot,
    activeSpeciesName,
    deviceCapability,
    calendarModuleEnabled,
    openImportExportHub,
    openBackToWorkspace,
    openDevelopment,
    openAdmin,
    openHealthReference,
    openHelpDocs,
  } = sources;

  return {
    snapshot,
    activeSpeciesName,
    storageStatus: store.storageStatus,
    backupStatus: store.backupStatus,
    openAddSpeciesOnMount: store.openAddSpeciesInSettings,
    onConsumedOpenAddSpecies: () => store.setOpenAddSpeciesInSettings(false),
    recordBackupExport: store.recordBackupExport,
    onUpdateSettings: (patch, options) => store.updateSettings(patch, options),
    onSaveSpecies: (profile) => store.saveSpeciesProfile(profile),
    onDeleteSpecies: (profile) => {
      void store.deleteSpeciesProfile(profile);
    },
    onDownloadTimestampedSpeciesBackup: store.exportTimestampedSpeciesBackup,
    onExportTasksToCalendar: calendarModuleEnabled ? store.exportTasksToCalendar : undefined,
    writeCalendarBreeding: calendarModuleEnabled ? store.logBreedingWithCascade : undefined,
    saveCalendarAnimal: calendarModuleEnabled ? store.saveAnimal : undefined,
    saveCalendarTask: calendarModuleEnabled ? store.saveTask : undefined,
    deleteCalendarTask: calendarModuleEnabled ? store.deleteTask : undefined,
    deleteCalendarTasks: calendarModuleEnabled ? store.deleteTasks : undefined,
    googleAuthConnected: store.googleAuthConnected,
    googleUserEmail: store.googleUserEmail,
    googleCalendars: store.googleCalendars,
    googleSyncBusy: store.googleSyncBusy,
    onConnectGoogleCalendar: store.connectGoogleCalendar,
    onDisconnectGoogleCalendar: store.disconnectGoogleCalendar,
    onRefreshGoogleCalendars: store.refreshGoogleCalendars,
    deviceCapability,
    onHydrateSnapshotForExport: store.hydrateSnapshotForExport,
    opfsSupported: store.opfsSupported,
    opfsVaultBackups: store.opfsVaultBackups,
    rollingBackups: store.rollingBackups,
    onOpenImportExportHub: openImportExportHub,
    onBackToWorkspace: openBackToWorkspace,
    onOpenDevelopment: openDevelopment,
    onOpenAdmin: openAdmin,
    onOpenHealthReference: openHealthReference,
    onOpenHelpDocs: openHelpDocs,
    onRemoveAllSampleData: () => store.removeAllSampleData(),
    onRemoveSpeciesSampleData: (speciesName: string) => store.deleteSpeciesTestingData(speciesName),
    onLoadSampleData: (speciesNames) => store.addSampleData(speciesNames),
    cloudSyncState: store.cloudSyncState,
    cloudSyncBusy: store.cloudSyncBusy,
    onResetAndRetryCloudSync: store.resetAndRetryCloudSync,
  };
}
