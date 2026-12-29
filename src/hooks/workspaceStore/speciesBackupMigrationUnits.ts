/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Downloading a dated backup of one species — the animals, photos and binder files as a ZIP.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The species ZIP backup actions, split out of `useSpeciesBackupAndMigration.ts`. The backup export
 * hydrates the rendered snapshot's photos off-thread into a ZIP and drops it in the downloads
 * folder; it reads the *rendered* snapshot (not the ref) so the file matches what the breeder is
 * looking at. The ZIP builder stays on its dynamic import to keep the boot chunk graph unchanged.
 */
import type { SpeciesBackupReason } from '../../domain/syncAndExports';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { loadOffThreadWorkerClient, loadSyncAndExports, loadSpeciesMigration, runMutation, storageNotReadyError } from './slicePorts';
import type { SpeciesBackupAndMigrationDeps, SpeciesBackupLabelStyle } from './speciesBackupMigrationTypes';
import { isSameSpecies } from '../../domain/models';
import type { SpeciesMigrationOptions, SpeciesMigrationResult } from '../../domain/speciesMigration';
import { diffSnapshotsToSyncOperations } from '../../domain/syncOutbox';
import { getAdjustedNowIsoUtc } from '../../storage/storageProtection';
import { localSaveNotice } from '../../app/localSaveNotice';
import { nextPaint } from './paintBeforeWrite';

const BACKUP_AND_MIGRATION_LABELS: SpeciesBackupLabelStyle = {
  recordsCsvLabel: true,
  binderLabelNeedsFiles: true,
};

/** The species-data slice keeps its plain counts and module-only binder label. */
const SPECIES_DATA_LABELS: SpeciesBackupLabelStyle = {
  recordsCsvLabel: false,
  binderLabelNeedsFiles: false,
};

async function runExportTimestampedSpeciesBackup(
  deps: SpeciesBackupAndMigrationDeps,
  speciesName: string,
  reason: SpeciesBackupReason,
  labels: SpeciesBackupLabelStyle
): Promise<void> {
  const snapshot = deps.snapshot;
  if (!snapshot) return;
  const { buildSpeciesZipBackupFileName } = await loadSyncAndExports();
  const filename = buildSpeciesZipBackupFileName(
    snapshot.settings.workspaceName,
    speciesName,
    reason
  );
  const hydrated = await deps.hydrateSnapshotForExport(snapshot, speciesName);
  const { buildCompleteBackupZipToOpfsTmpOffThread } = await loadOffThreadWorkerClient();
  const binderEnabled = isAppRouteEnabled('binder-export');
  const archive = await buildCompleteBackupZipToOpfsTmpOffThread(hydrated, speciesName, {
    backupScope: 'species',
    backupReason: reason,
    targetSpecies: speciesName,
    includeBinders: binderEnabled,
  });
  const { downloadTempOpfsExport } = await import('@utils/webFileActions');
  await downloadTempOpfsExport(filename, archive, 'application/zip');
  void deps.recordBackupExport('zip', filename);
  const recordsCsvLabel = labels.recordsCsvLabel ? ', records CSV' : '';
  const binderLabel =
    binderEnabled && (!labels.binderLabelNeedsFiles || archive.binderCount > 0)
      ? ', Printable Binder included'
      : '';
  deps.notify(
    `Saved ${speciesName} backup archive: ${filename} (${archive.animalCount} animals, ${archive.photoCount} photos${recordsCsvLabel}${binderLabel})`
  );
}

/** Builds and downloads a species-scoped ZIP backup, then records the export for the reminder. */
export async function exportTimestampedSpeciesBackupAction(
  deps: SpeciesBackupAndMigrationDeps,
  speciesName: string,
  reason: SpeciesBackupReason = 'manual'
): Promise<void> {
  return runExportTimestampedSpeciesBackup(deps, speciesName, reason, BACKUP_AND_MIGRATION_LABELS);
}

/** Species-data slice variant: the labels that slice has always used. */
export async function exportTimestampedSpeciesBackupActionForSpeciesData(
  deps: SpeciesBackupAndMigrationDeps,
  speciesName: string,
  reason: SpeciesBackupReason = 'manual'
): Promise<void> {
  return runExportTimestampedSpeciesBackup(deps, speciesName, reason, SPECIES_DATA_LABELS);
}

async function runMigrateAnimalsSpecies(
  deps: SpeciesBackupAndMigrationDeps,
  animalIds: string[],
  targetSpeciesName: string,
  options: SpeciesMigrationOptions | undefined,
  nowIsoUtc: () => string,
  backupBeforeMovingNotice: boolean
): Promise<SpeciesMigrationResult | null> {
  const { notify, pedigreeAnimalId, saveSafetyRollingBackup, selectedAnimalId } = deps;
  if (!options?.migrateEntireSpecies && animalIds.length === 0) return null;
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return null;

    try {
      const movingCount = options?.migrateEntireSpecies
        ? animalIds.length || currentSnapshot.animals.length
        : animalIds.length;
      if (backupBeforeMovingNotice) {
        await saveSafetyRollingBackup(currentSnapshot);
        notify(
          `Moving ${movingCount} animal${movingCount === 1 ? '' : 's'} to ${targetSpeciesName}…`
        );
        await nextPaint();
      } else {
        notify(
          `Moving ${movingCount} animal${movingCount === 1 ? '' : 's'} to ${targetSpeciesName}…`
        );
        // Paint the note before the first write. The safety snapshot is itself a full write, and the
        // species migration modal calls this action, not the settings-screen one.
        await nextPaint();
        await saveSafetyRollingBackup(currentSnapshot);
      }
      const { migrateAnimalsToSpecies } = await loadSpeciesMigration();
      const result = migrateAnimalsToSpecies(
        currentSnapshot,
        animalIds,
        targetSpeciesName,
        options
      );
      const adapter = deps.adapterRef.current;
      if (!adapter) throw storageNotReadyError();
      await adapter.replaceSnapshot(result.snapshot);
      const migrationOps = diffSnapshotsToSyncOperations({
        previous: currentSnapshot,
        next: result.snapshot,
        deviceId: deps.deviceId,
        nextCounter: deps.allocateNextLogicalCounter,
        timestamp: nowIsoUtc(),
      });
      await deps.recordOutboxOps(migrationOps);

      const prevSpeciesById = new Map(currentSnapshot.animals.map((a) => [a.id, a.species]));
      const movedSet = new Set(
        result.snapshot.animals
          .filter((a) => {
            const prevSpecies = prevSpeciesById.get(a.id);
            return prevSpecies !== undefined && !isSameSpecies(prevSpecies, a.species);
          })
          .map((a) => a.id)
      );
      if (selectedAnimalId && movedSet.has(selectedAnimalId)) {
        deps.setSelectedAnimalId(null);
      }
      if (pedigreeAnimalId && movedSet.has(pedigreeAnimalId)) {
        deps.setPedigreeAnimalId(null);
      }

      await deps.reloadFromAdapter();
      notify(
        localSaveNotice(
          `Moved ${result.animalsMigrated} animal${result.animalsMigrated === 1 ? '' : 's'} to ${result.targetSpecies}.`
        )
      );
      return result;
    } catch (err) {
      deps.reportPersistenceFailure(`migrate stock to ${targetSpeciesName}`, err);
      return null;
    }
  });
}

/**
 * Migrates one or more selected animals (or an entire species) via the pure `migrateAnimalsToSpecies`
 * engine, preserving linked family lines, photos, care logs, breedings, tasks, cages, and shows.
 */
export async function migrateAnimalsSpeciesAction(
  deps: SpeciesBackupAndMigrationDeps,
  animalIds: string[],
  targetSpeciesName: string,
  options?: SpeciesMigrationOptions
): Promise<SpeciesMigrationResult | null> {
  return runMigrateAnimalsSpecies(
    deps,
    animalIds,
    targetSpeciesName,
    options,
    getAdjustedNowIsoUtc,
    false
  );
}

/** Species-data slice variant: injected store clock and the safety backup before the busy note. */
export async function migrateAnimalsSpeciesActionForSpeciesData(
  deps: SpeciesBackupAndMigrationDeps & { nowIsoUtc: () => string },
  animalIds: string[],
  targetSpeciesName: string,
  options?: SpeciesMigrationOptions
): Promise<SpeciesMigrationResult | null> {
  return runMigrateAnimalsSpecies(
    deps,
    animalIds,
    targetSpeciesName,
    options,
    deps.nowIsoUtc,
    true
  );
}


