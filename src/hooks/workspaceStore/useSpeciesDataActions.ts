/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Everything that replaces or wipes a whole species' dataset — seeding data,
 * deleting testing or real records, clearing the barn, restoring factory settings, exporting a
 * species backup and moving stock to another species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Thin composer of the species-wide data actions: sample and purge actions live in
 * `speciesSampleActionUnits.ts`, the offline-capable complete/clear actions and purge helpers in
 * `speciesDataActionUnits.ts`, and the backup and migration actions in
 * `useSpeciesBackupAndMigration.ts`. Every public export name and the returned key set and order
 * are unchanged, so callers and tests import the same door.
 *
 * The sample-only action bodies load on demand through the existing excluded `sample-tools`
 * chunk (they already load sampleData there), so the first screen carries only these wrappers and
 * pays no request.
 */

import { useCallback, useMemo } from 'react';
import type { SpeciesBackupReason } from '../../domain/syncAndExports';
import type {
  SpeciesMigrationOptions,
  SpeciesMigrationResult,
} from '../../domain/speciesMigration';
import {
  exportTimestampedSpeciesBackupActionForSpeciesData,
  migrateAnimalsSpeciesActionForSpeciesData,
} from './useSpeciesBackupAndMigration';
import {
  clearAllRecordsKeepSpeciesAction,
  completeGettingStartedAction,
} from './speciesDataActionUnits';
import type {
  GettingStartedChoice,
  SpeciesDataActions,
  SpeciesDataActionsDeps,
} from './speciesDataTypes';

export type {
  GettingStartedChoice,
  SpeciesDataActions,
  SpeciesDataActionsDeps,
} from './speciesDataTypes';
export {
  exportTimestampedSpeciesBackupActionForSpeciesData as exportTimestampedSpeciesBackupAction,
  migrateAnimalsSpeciesActionForSpeciesData as migrateAnimalsSpeciesAction,
};
export { clearAllRecordsKeepSpeciesAction, completeGettingStartedAction };

type SpeciesSampleActionExports = typeof import('./speciesSampleActionUnits');

/** Loads the sample-only action bodies once, on the first sample action that needs them. */
const loadSpeciesSampleActions = () => import('./speciesSampleActionUnits');

const lazySpeciesSampleAction = <T extends (...args: never[]) => unknown>(
  name: keyof SpeciesSampleActionExports
): T =>
  ((...args: unknown[]) =>
    loadSpeciesSampleActions().then((actions) =>
      (actions[name] as unknown as (...input: unknown[]) => unknown)(...args)
    )) as unknown as T;

export const seedSpeciesSampleDataAction = lazySpeciesSampleAction<
  SpeciesSampleActionExports['seedSpeciesSampleDataAction']
>('seedSpeciesSampleDataAction');
export const seedAllPredefinedSpeciesAction = lazySpeciesSampleAction<
  SpeciesSampleActionExports['seedAllPredefinedSpeciesAction']
>('seedAllPredefinedSpeciesAction');
export const addSampleDataForSpeciesAction = lazySpeciesSampleAction<
  SpeciesSampleActionExports['addSampleDataForSpeciesAction']
>('addSampleDataForSpeciesAction');
export const removeAllSampleDataAction = lazySpeciesSampleAction<
  SpeciesSampleActionExports['removeAllSampleDataAction']
>('removeAllSampleDataAction');
export const deleteSpeciesTestingDataAction = lazySpeciesSampleAction<
  SpeciesSampleActionExports['deleteSpeciesTestingDataAction']
>('deleteSpeciesTestingDataAction');
export const deleteSpeciesNonTestingDataAction = lazySpeciesSampleAction<
  SpeciesSampleActionExports['deleteSpeciesNonTestingDataAction']
>('deleteSpeciesNonTestingDataAction');
export const deleteAllSpeciesRecordsAction = lazySpeciesSampleAction<
  SpeciesSampleActionExports['deleteAllSpeciesRecordsAction']
>('deleteAllSpeciesRecordsAction');
export const restoreFactoryDefaultsAction = lazySpeciesSampleAction<
  SpeciesSampleActionExports['restoreFactoryDefaultsAction']
>('restoreFactoryDefaultsAction');

export function useSpeciesDataActions(deps: SpeciesDataActionsDeps): SpeciesDataActions {
  // One dependency per capability: the store builds this object from stable identities, so the
  // memo only recomputes when a capability (or the snapshot it reads) changes.
  const ports = useMemo<typeof deps>(() => deps, Object.values(deps));

  const exportTimestampedSpeciesBackup = useCallback(
    (speciesName: string, reason?: SpeciesBackupReason) =>
      exportTimestampedSpeciesBackupActionForSpeciesData(ports, speciesName, reason),
    [ports]
  );

  const migrateAnimalsSpecies = useCallback(
    (animalIds: string[], targetSpeciesName: string, options?: SpeciesMigrationOptions) =>
      migrateAnimalsSpeciesActionForSpeciesData(ports, animalIds, targetSpeciesName, options),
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

  const removeAllSampleData = useCallback(() => removeAllSampleDataAction(ports), [ports]);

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
