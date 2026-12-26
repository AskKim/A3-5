/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Everything that replaces or wipes a whole species' dataset — seeding data,
 * deleting testing or real records, clearing the barn, restoring factory settings, exporting a
 * species backup and moving stock to another species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Thin composer of the species-wide data actions: sample and Getting Started actions live in
 * `speciesDataActionUnits.ts`, purge/clear/reset actions in `speciesDataActionUnits.ts`, and the backup
 * and migration actions in `useSpeciesBackupAndMigration.ts`. Every public export name and the
 * returned key set and order are unchanged, so callers and tests import the same door.
 */

import { useCallback, useMemo } from 'react';
import {
  loadOnboarding,
  loadSampleData,
  runMutation,
} from './slicePorts';
import { editedSampleAnimalsSentence } from '../../domain/models';
import {
  exportTimestampedSpeciesBackupActionForSpeciesData as exportTimestampedSpeciesBackupAction,
  migrateAnimalsSpeciesActionForSpeciesData as migrateAnimalsSpeciesAction,
} from './useSpeciesBackupAndMigration';
import {
  addSampleDataForSpeciesAction,
  completeGettingStartedAction,
  seedAllPredefinedSpeciesAction,
  seedSpeciesSampleDataAction,
} from './speciesDataActionUnits';
import {
  clearAllRecordsKeepSpeciesAction,
  deleteAllSpeciesRecordsAction,
  deleteSpeciesNonTestingDataAction,
  deleteSpeciesTestingDataAction,
  restoreFactoryDefaultsAction,
} from './speciesDataActionUnits';
import {
  clearedParentLinksSentence,
  writePurgedSnapshot,
} from './speciesDataActionUnits';
import type {
  GettingStartedChoice,
  SpeciesBackupReason,
  SpeciesDataActions,
  SpeciesDataActionsDeps,
  SpeciesMigrationOptions,
  SpeciesMigrationResult,
} from './speciesDataTypes';

export type {
  GettingStartedChoice,
  SpeciesDataActions,
  SpeciesDataActionsDeps,
} from './speciesDataTypes';
export { exportTimestampedSpeciesBackupAction, migrateAnimalsSpeciesAction };
export {
  addSampleDataForSpeciesAction,
  completeGettingStartedAction,
  seedAllPredefinedSpeciesAction,
  seedSpeciesSampleDataAction,
} from './speciesDataActionUnits';
export {
  clearAllRecordsKeepSpeciesAction,
  deleteAllSpeciesRecordsAction,
  deleteSpeciesNonTestingDataAction,
  deleteSpeciesTestingDataAction,
  restoreFactoryDefaultsAction,
} from './speciesDataActionUnits';

/**
 * Removes every sample row in the workspace in one write. Folds the per-species purge over each
 * species that still holds sample records; only `seed-` rows and the rows hanging off them are ever
 * touched, so the keeper's own and imported records stay exactly as they were.
 */
export async function removeAllSampleDataAction(deps: SpeciesDataActionsDeps): Promise<void> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const { collectSampleSpeciesNames } = await loadOnboarding();
    const { purgeAllSampleDataPure } = await loadSampleData();
    // One pass with the sample-managed set computed once: a cross-species child of a sample
    // parent is removed whatever order the species are visited in.
    const result = purgeAllSampleDataPure(
      currentSnapshot,
      collectSampleSpeciesNames(currentSnapshot)
    );
    if (result.removedTotalRecords === 0) {
      deps.notify('No sample records found to remove.');
      return;
    }
    await writePurgedSnapshot(
      deps,
      currentSnapshot,
      result,
      `Removed ${result.removedAnimals} sample animals and ${result.removedTotalRecords} sample records across ${result.removedSpecies.length} species.` +
          (result.keptAttachedRecords > 0
            ? ` ${result.keptAttachedRecords} attached record${result.keptAttachedRecords === 1 ? ' was' : 's were'} kept, link cleared.`
            : ' Your own records ' + 'were not touched.') +
          editedSampleAnimalsSentence(result.removedEditedAnimals) +
          clearedParentLinksSentence(result.clearedParentLinks),
      'remove all sample data'
    );
  });
}

export function useSpeciesDataActions(deps: SpeciesDataActionsDeps): SpeciesDataActions {
  // One dependency per capability: the store builds this object from stable identities, so the
  // memo only recomputes when a capability (or the snapshot it reads) changes.
  const ports = useMemo<typeof deps>(() => deps, Object.values(deps));

  const exportTimestampedSpeciesBackup = useCallback(
    (speciesName: string, reason?: SpeciesBackupReason) =>
      exportTimestampedSpeciesBackupAction(ports, speciesName, reason),
    [ports]
  );

  const migrateAnimalsSpecies = useCallback(
    (animalIds: string[], targetSpeciesName: string, options?: SpeciesMigrationOptions) =>
      migrateAnimalsSpeciesAction(ports, animalIds, targetSpeciesName, options),
    [ports]
  );

  const seedSpeciesSampleData = useCallback(
    (speciesName: string) => seedSpeciesSampleDataAction(ports, speciesName),
    [ports]
  );

  const seedAllPredefinedSpecies = useCallback(
    () => seedAllPredefinedSpeciesAction(ports),
    [ports]
  );

  const addSampleData = useCallback(
    (speciesNames: string[]) => addSampleDataForSpeciesAction(ports, speciesNames),
    [ports]
  );

  const removeAllSampleData = useCallback(
    () => removeAllSampleDataAction(ports),
    [ports]
  );

  const completeGettingStarted = useCallback(
    (choice: GettingStartedChoice) => completeGettingStartedAction(ports, choice),
    [ports]
  );

  const deleteSpeciesTestingData = useCallback(
    (speciesName: string) => deleteSpeciesTestingDataAction(ports, speciesName),
    [ports]
  );

  const deleteSpeciesNonTestingData = useCallback(
    (speciesName: string) => deleteSpeciesNonTestingDataAction(ports, speciesName),
    [ports]
  );

  const deleteAllSpeciesRecords = useCallback(
    (speciesName: string) => deleteAllSpeciesRecordsAction(ports, speciesName),
    [ports]
  );

  const clearAllRecordsKeepSpecies = useCallback(
    () => clearAllRecordsKeepSpeciesAction(ports),
    [ports]
  );

  const restoreFactoryDefaults = useCallback(
    () => restoreFactoryDefaultsAction(ports),
    [ports]
  );

  return {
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

export type { SpeciesMigrationResult };
