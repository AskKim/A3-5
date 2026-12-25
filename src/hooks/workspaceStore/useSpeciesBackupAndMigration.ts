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
 */
import { useCallback, useMemo, type MutableRefObject } from 'react';
import { isSameSpecies, type WorkspaceSnapshot } from '../../domain/models';
import type { SpeciesBackupReason } from '../../domain/syncAndExports';
import type {
  SpeciesMigrationOptions,
  SpeciesMigrationResult,
} from '../../domain/speciesMigration';
import { diffSnapshotsToSyncOperations, type SyncOperation } from '../../domain/syncOutbox';
import { getAdjustedNowIsoUtc } from '../../storage/storageProtection';
import { localSaveNotice } from '../../app/localSaveNotice';
import { downloadTempOpfsExport } from '@utils/webFileActions';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { nextPaint } from './paintBeforeWrite';
import {
  loadOffThreadWorkerClient,
  loadSpeciesMigration,
  loadSyncAndExports,
  runMutation,
  storageNotReadyError,
} from './slicePorts';

/** The one persistence call migration needs; the store's full `StorageAdapter` satisfies it. */
interface SpeciesBackupAndMigrationAdapterPort {
  replaceSnapshot(snapshot: WorkspaceSnapshot): Promise<void>;
}

export interface SpeciesBackupAndMigrationDeps {
  /** Serializes writes through the store's single write queue. */
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  snapshotRef: MutableRefObject<WorkspaceSnapshot | null>;
  adapterRef: MutableRefObject<SpeciesBackupAndMigrationAdapterPort | null>;
  deviceId: string;
  allocateNextLogicalCounter: () => number;
  recordOutboxOps: (operations: SyncOperation[]) => Promise<void>;
  reloadFromAdapter: () => Promise<void>;
  notify: (message: string) => void;
  reportPersistenceFailure: (action: string, error: unknown) => void;
  /** Pre-destructive snapshot, taken before the whole-species rewrite. */
  saveSafetyRollingBackup: (snapshot: WorkspaceSnapshot, note?: string) => Promise<unknown>;
  /** The rendered snapshot: the export must match what the breeder is looking at. */
  snapshot: WorkspaceSnapshot | null;
  hydrateSnapshotForExport: (
    snapshot: WorkspaceSnapshot,
    filterSpecies?: string
  ) => Promise<WorkspaceSnapshot>;
  recordBackupExport: (format: 'zip' | 'json', fileName?: string) => Promise<void>;
  selectedAnimalId: string | null;
  pedigreeAnimalId: string | null;
  setSelectedAnimalId: (id: string | null) => void;
  setPedigreeAnimalId: (id: string | null) => void;
}

/** Label differences between the two slices that share these action bodies. */
interface SpeciesBackupLabelStyle {
  /** Name the records CSV in the saved-archive notice. */
  recordsCsvLabel: boolean;
  /** Name the binder only when the archive actually wrote binder files. */
  binderLabelNeedsFiles: boolean;
}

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
  if (!options?.migrateEntireSpecies && animalIds.length === 0) return null;
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return null;

    try {
      const movingCount = options?.migrateEntireSpecies
        ? animalIds.length || currentSnapshot.animals.length
        : animalIds.length;
      if (backupBeforeMovingNotice) {
        await deps.saveSafetyRollingBackup(currentSnapshot);
        deps.notify(
          `Moving ${movingCount} animal${movingCount === 1 ? '' : 's'} to ${targetSpeciesName}…`
        );
        await nextPaint();
      } else {
        deps.notify(
          `Moving ${movingCount} animal${movingCount === 1 ? '' : 's'} to ${targetSpeciesName}…`
        );
        // Paint the note before the first write. The safety snapshot is itself a full write, and the
        // species migration modal calls this action, not the settings-screen one.
        await nextPaint();
        await deps.saveSafetyRollingBackup(currentSnapshot);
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
      if (deps.selectedAnimalId && movedSet.has(deps.selectedAnimalId)) {
        deps.setSelectedAnimalId(null);
      }
      if (deps.pedigreeAnimalId && movedSet.has(deps.pedigreeAnimalId)) {
        deps.setPedigreeAnimalId(null);
      }

      await deps.reloadFromAdapter();
      deps.notify(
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
