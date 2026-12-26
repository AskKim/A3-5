/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Downloading a dated backup of one species, and moving animals (or a whole species) to another species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Species backup and migration actions, extracted from `useWorkspaceStore` as a sub-hook.
 *
 * Both actions operate on a whole species at once. The backup export hydrates the rendered snapshot's
 * photos off-thread into a ZIP and drops it in the downloads folder; it reads the *rendered* snapshot
 * (not the ref) so the file matches what the breeder is looking at. Migration delegates the rewrite to
 * `domain/speciesMigration`, replaces the snapshot in one write, records the whole field-level delta,
 * and clears any selection that pointed at an animal which changed species.
 *
 * Migration takes a pre-destructive safety snapshot first: a species rewrite touches every collection
 * at once, so the rolling backup is the only way back. The ZIP builder and the migration engine stay on
 * their dynamic imports to keep the boot chunk graph unchanged.
 *
 * The type and action bodies live in `speciesBackupMigrationTypes.ts`, `speciesBackupMigrationUnits.ts`
 * and `speciesBackupMigrationUnits.ts`.
 */
import { useCallback, useMemo } from 'react';
import type { SpeciesBackupReason } from '../../domain/syncAndExports';
import type {
  SpeciesMigrationOptions,
  SpeciesMigrationResult,
} from '../../domain/speciesMigration';
import type { SpeciesBackupAndMigrationDeps } from './speciesBackupMigrationTypes';
import { exportTimestampedSpeciesBackupAction } from './speciesBackupMigrationUnits';
import { migrateAnimalsSpeciesAction } from './speciesBackupMigrationUnits';

export type { SpeciesBackupAndMigrationDeps } from './speciesBackupMigrationTypes';
export {
  exportTimestampedSpeciesBackupAction,
  exportTimestampedSpeciesBackupActionForSpeciesData,
} from './speciesBackupMigrationUnits';
export {
  migrateAnimalsSpeciesAction,
  migrateAnimalsSpeciesActionForSpeciesData,
} from './speciesBackupMigrationUnits';

interface SpeciesBackupAndMigrationActions {
  exportTimestampedSpeciesBackup: (
    speciesName: string,
    reason?: SpeciesBackupReason
  ) => Promise<void>;
  migrateAnimalsSpecies: (
    animalIds: string[],
    targetSpeciesName: string,
    options?: SpeciesMigrationOptions
  ) => Promise<SpeciesMigrationResult | null>;
}

export function useSpeciesBackupAndMigration(
  deps: SpeciesBackupAndMigrationDeps
): SpeciesBackupAndMigrationActions {
  const { enqueueStoreMutation, snapshotRef, adapterRef, deviceId } = deps;
  const { allocateNextLogicalCounter, recordOutboxOps, reloadFromAdapter } = deps;
  const { notify, reportPersistenceFailure, saveSafetyRollingBackup, snapshot } = deps;
  const { hydrateSnapshotForExport, recordBackupExport } = deps;
  const { selectedAnimalId, pedigreeAnimalId, setSelectedAnimalId, setPedigreeAnimalId } = deps;

  const ports = useMemo<SpeciesBackupAndMigrationDeps>(
    () => ({
      enqueueStoreMutation,
      snapshotRef,
      adapterRef,
      deviceId,
      allocateNextLogicalCounter,
      recordOutboxOps,
      reloadFromAdapter,
      notify,
      reportPersistenceFailure,
      saveSafetyRollingBackup,
      snapshot,
      hydrateSnapshotForExport,
      recordBackupExport,
      selectedAnimalId,
      pedigreeAnimalId,
      setSelectedAnimalId,
      setPedigreeAnimalId,
    }),
    [
      enqueueStoreMutation,
      snapshotRef,
      adapterRef,
      deviceId,
      allocateNextLogicalCounter,
      recordOutboxOps,
      reloadFromAdapter,
      notify,
      reportPersistenceFailure,
      saveSafetyRollingBackup,
      snapshot,
      hydrateSnapshotForExport,
      recordBackupExport,
      selectedAnimalId,
      pedigreeAnimalId,
      setSelectedAnimalId,
      setPedigreeAnimalId,
    ]
  );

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

  return { exportTimestampedSpeciesBackup, migrateAnimalsSpecies };
}
