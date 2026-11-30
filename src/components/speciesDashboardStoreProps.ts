/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Everything the Species Dashboard needs from the stored workspace, in one place.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The first real consumer of `src/hooks/workspaceStore/storeFacades.ts`.
 *
 * The dashboard used to be wired field by field inside the boot-locked `src/App.tsx`: 46 attributes,
 * each one either a direct store method or a two-line adapter that closed over the active species. The
 * shell therefore had to know which store key feeds which callback, and the mapping was invisible to
 * everything except that one 2,483-line file.
 *
 * The mapping lives here now. The input is a `Pick` intersection of the facades — so a builder cannot
 * reach a key its screen has no business with — plus the four shell-level callbacks that belong to
 * `App` rather than the store (navigation, the import/export hub, the health reference and settings).
 * The output is `ComponentProps<typeof SpeciesDashboardScreen>`, so the screen's own prop type stays
 * the single source of truth: a prop added or narrowed there fails to compile here instead of drifting.
 *
 * The wiring is a verbatim move from `App.tsx`, `void` prefixes and `activeSpeciesName` first
 * arguments included: this is a seam, not a behaviour change.
 */
import type { ComponentProps } from 'react';
import { formatSystemTaskTitle } from '../domain/calendarExport';
import type { WorkspaceSnapshot } from '../domain/models';
import type { ActiveSpeciesData } from '../hooks/workspaceStore/storeFacades';
import type { ImportExportHubSection } from './ImportExportHubScreen';
import type { SpeciesDashboardScreen } from '../components/SpeciesDashboardScreen';
import type { WorkspaceRoute } from '../hooks/workspaceStore/workspaceRoutes';
import type {
  WorkspaceStoreAnimalFacade,
  WorkspaceStoreBackupFacade,
  WorkspaceStoreCalendarFacade,
  WorkspaceStoreHusbandryFacade,
  WorkspaceStorePhotoFacade,
  WorkspaceStoreShellFacade,
  WorkspaceStoreSpeciesFacade,
  WorkspaceStoreSyncFacade,
} from '../hooks/workspaceStore/storeFacades';

/** What the dashboard may read and write: every facade except the two keys the shell narrows. */
export type SpeciesDashboardStore =
  Omit<WorkspaceStoreShellFacade, 'snapshot' | 'activeSpeciesData'> &
    WorkspaceStoreAnimalFacade &
    WorkspaceStorePhotoFacade &
    WorkspaceStoreBackupFacade &
    WorkspaceStoreSyncFacade &
    WorkspaceStoreSpeciesFacade &
    WorkspaceStoreCalendarFacade &
    WorkspaceStoreHusbandryFacade;

/** The store, the narrowed snapshot the shell already holds, and the shell's own callbacks. */
export interface SpeciesDashboardStorePropsSources {
  store: SpeciesDashboardStore;
  snapshot: WorkspaceSnapshot;
  activeSpeciesData: ActiveSpeciesData;
  activeSpeciesName: string;
  isPinned: boolean;
  navigate: (route: WorkspaceRoute) => void;
  openAnimal: (animalId: string) => void;
  openSettings: () => void;
  openImportExportHub?: ((section?: ImportExportHubSection) => void) | undefined;
  openHealthReference?: ((section?: 'all' | 'wikis' | 'pdfs') => void) | undefined;
}

export type SpeciesDashboardStoreProps = ComponentProps<typeof SpeciesDashboardScreen>;

/** Builds the dashboard's props from the facades plus the shell callbacks. */
export function buildSpeciesDashboardScreenProps(
  sources: SpeciesDashboardStorePropsSources
): SpeciesDashboardStoreProps {
  const {
    store,
    snapshot,
    activeSpeciesData,
    activeSpeciesName,
    isPinned,
    navigate,
    openAnimal,
    openSettings,
    openImportExportHub,
    openHealthReference,
  } = sources;

  return {
    snapshot,
    activeData: activeSpeciesData,
    settings: snapshot.settings,
    isPinned,
    existingSpeciesNames: snapshot.speciesProfiles.map((sp) => sp.name),
    onNavigate: navigate,
    onOpenAnimal: openAnimal,
    onToggleTask: store.toggleTaskCompleted,
    onCompleteBreedingTask: store.completeBreedingTaskWithOutcome,
    onRecalculatePostBirthTasks: store.recalculateBreedingPostBirthTasks,
    onSaveTask: store.saveTask,
    onDeleteTask: store.deleteTask,
    onSaveCage: store.saveCage,
    onDeleteCage: store.deleteCage,
    onAssignAnimalToCage: store.assignAnimalToCage,
    onSaveShow: store.saveShow,
    onDeleteShow: store.deleteShow,
    onSeedSpeciesSample: store.seedSpeciesSampleData,
    onTogglePinSpecies: (speciesName) => {
      void store.togglePinSpeciesLanding(speciesName);
    },
    onSaveSpecies: (profile) => store.saveSpeciesProfile(profile),
    onDeleteSpecies: (profile) => {
      void store.deleteSpeciesProfile(profile);
    },
    onDeleteSpeciesTestingData: (speciesName) => {
      void store.deleteSpeciesTestingData(speciesName);
    },
    onDeleteSpeciesNonTestingData: (speciesName) => {
      void store.deleteSpeciesNonTestingData(speciesName);
    },
    onDeleteAllSpeciesRecords: (speciesName) => {
      void store.deleteAllSpeciesRecords(speciesName);
    },
    onDownloadTimestampedSpeciesBackup: store.exportTimestampedSpeciesBackup,
    onMigrateAnimalsSpecies: async (ids, targetSpecies, options) => {
      await store.migrateAnimalsSpecies(ids, targetSpecies, options);
    },
    onMoveHubBlock: (blockId, dir) => {
      void store.moveSpeciesHubBlock(activeSpeciesName, blockId, dir);
    },
    onReorderHubBlocks: (orderedIds) => {
      void store.reorderSpeciesHubBlocks(activeSpeciesName, orderedIds);
    },
    onExportTaskToCalendar: (task) => {
      store.exportTasksToCalendar(
        [task],
        formatSystemTaskTitle(task, snapshot.settings.calendarSync, snapshot)
      );
    },
    onCopyTaskAppLink: (task) => {
      void store.copyTaskAppLink(task);
    },
    highlightedTaskId: store.highlightedTaskId,
    onClearHighlightedTask: () => store.setHighlightedTaskId(null),
    highlightedCageId: store.highlightedCageId,
    onClearHighlightedCage: () => store.setHighlightedCageId(null),
    onHideSummaryGrid: () => {
      void store.updateSettings({ showHomeSummaryGrid: false }, { silent: true });
    },
    onLocateConflicts: () => store.locateConflictsInHerd(activeSpeciesName),
    onOpenSettings: openSettings,
    onOpenImportExportHub: openImportExportHub,
    onHydrateSnapshotForExport: store.hydrateSnapshotForExport,
    deviceId: store.deviceId,
    syncOperations: store.syncOperations,
    backupSyncStatus: store.backupSyncStatus,
    onRescheduleTask: store.rescheduleTask,
    onApplySmartEscalations: store.applySmartTaskEscalations,
    onReconcileOutboxOps: store.reconcileP2pOutboxOps,
    onBuildLocalDeltaJson: store.buildLocalDeltaJsonPayload,
    onOpenHealthReference: openHealthReference,
  };
}
