/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Everything the herd registry needs from the stored workspace, in one place.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The second consumer of `src/hooks/workspaceStore/storeFacades.ts`, after the species dashboard.
 *
 * `src/App.tsx` wired this screen with 37 attributes: store methods passed straight through, the
 * animal-editor and print paths wrapped in two-line adapters, and a settings patch hidden behind
 * `onToggleIncludePhotoOnPedigree`. The shell should not know which store key answers which prop, so
 * the mapping lives here: the input is a `Pick` intersection of the animal, photo, backup, sync,
 * species and husbandry facades (the herd registry reads no shell key — its snapshot arrives as an
 * argument), and the output is `ComponentProps<typeof HerdScreen>`, which keeps the screen's own prop
 * type authoritative.
 *
 * The wiring is a verbatim move out of `App.tsx`, `void` prefixes and the `undefined` second argument
 * of `saveAnimal` included: this is a seam, not a behaviour change.
 */
import type { ComponentProps } from 'react';
import type { WorkspaceSnapshot } from '../domain/models';
import type { ActiveSpeciesData } from '../hooks/workspaceStore/storeFacades';
import type { HerdScreen } from './HerdScreen';
import type {
  WorkspaceStoreAnimalFacade,
  WorkspaceStoreBackupFacade,
  WorkspaceStoreHusbandryFacade,
  WorkspaceStorePhotoFacade,
  WorkspaceStoreSpeciesFacade,
  WorkspaceStoreSyncFacade,
} from '../hooks/workspaceStore/storeFacades';

/** What the herd registry may read and write. */
export type HerdScreenStore = WorkspaceStoreAnimalFacade &
  WorkspaceStorePhotoFacade &
  WorkspaceStoreBackupFacade &
  WorkspaceStoreSyncFacade &
  WorkspaceStoreSpeciesFacade &
  WorkspaceStoreHusbandryFacade;

/** The store, the snapshot the shell already holds, and the shell's own navigation callbacks. */
export interface HerdScreenStorePropsSources {
  store: HerdScreenStore;
  snapshot: WorkspaceSnapshot;
  activeSpeciesData: ActiveSpeciesData;
  openPedigree: (animalId: string) => void;
  requestedWithdrawalFocusNonce: number;
  consumeWithdrawalFocus: () => void;
  openBench: () => void;
  isConstrainedDevice: boolean;
  openHealthReference?: ((section?: 'all' | 'wikis' | 'pdfs') => void) | undefined;
}

export type HerdScreenStoreProps = ComponentProps<typeof HerdScreen>;

/** Builds the herd registry's props from the facades plus the shell callbacks. */
export function buildHerdScreenProps(
  sources: HerdScreenStorePropsSources
): HerdScreenStoreProps {
  const {
    store,
    snapshot,
    activeSpeciesData,
    openPedigree,
    requestedWithdrawalFocusNonce,
    consumeWithdrawalFocus,
    openBench,
    isConstrainedDevice,
    openHealthReference,
  } = sources;

  return {
    snapshot,
    activeData: activeSpeciesData,
    allAnimals: snapshot.animals,
    speciesProfiles: snapshot.speciesProfiles,
    settings: snapshot.settings,
    selectedAnimalId: store.selectedAnimalId,
    onSelectAnimal: store.setSelectedAnimalId,
    onOpenPedigreeForAnimal: openPedigree,
    onSaveAnimal: (draft, pendingPhotos) => store.saveAnimal(draft, undefined, pendingPhotos),
    onAddAnimalPhotos: store.addOptimizedAnimalPhotos,
    onSetPrimaryAnimalPhoto: store.setPrimaryAnimalPhoto,
    onUpdateAnimalPhotoCaption: store.updateAnimalPhotoCaption,
    onDeleteAnimalPhoto: store.deleteAnimalPhoto,
    onDeleteAnimal: (animal) => {
      void store.deleteAnimal(animal);
    },
    onArchiveAnimals: (ids, archived) => store.archiveAnimals(ids, archived),
    onDeleteAnimalsBatch: (ids) => {
      void store.deleteAnimalsBatch(ids);
    },
    onMigrateAnimalsSpecies: async (ids, targetSpecies, options) => {
      await store.migrateAnimalsSpecies(ids, targetSpecies, options);
    },
    onToggleIncludePhotoOnPedigree: (include) => {
      void store.updateSettings({ includePhotoOnPedigree: include }, { silent: true });
    },
    onAddCareLog: (draft) => store.addCareLog(draft),
    onDeleteCareLog: (id) => {
      void store.deleteCareLog(id);
    },
    onIgnoreConflicts: (animalId, kinds) => {
      void store.ignoreAnimalConflicts(animalId, kinds);
    },
    onRestoreConflictAlert: (animalId, kinds) => {
      void store.restoreAnimalConflictAlert(animalId, kinds);
    },
    requestedConflictFocusNonce: store.requestedHerdConflictNonce,
    requestedWithdrawalFocusNonce,
    onConsumeWithdrawalFocus: consumeWithdrawalFocus,
    onLoadFullPhoto: store.loadAnimalPhotoDataUrl,
    onLoadFullPhotosBatch: store.loadAnimalPhotoDataUrlsBatch,
    onOffloadAnimalsToOpfsArchive: store.offloadAnimalsToOpfsArchive,
    onRestoreArchivedHerdBundle: store.restoreArchivedHerdBundle,
    onDownloadArchivedHerdBundle: store.downloadArchivedHerdBundle,
    onDeleteArchivedHerdBundle: store.deleteArchivedHerdBundle,
    onOpenBench: openBench,
    onCompareGrowthForAnimals: store.openGrowthCompareForAnimals,
    onUpdateSettings: (patch, options) => {
      void store.updateSettings(patch, options);
    },
    onSaveWoolHarvest: store.saveWoolHarvest,
    onDeleteWoolHarvest: store.deleteWoolHarvest,
    onOpenHealthReference: openHealthReference,
    isConstrainedDevice,
  };
}
