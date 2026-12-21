/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Everything that replaces or wipes a whole species' dataset — seeding data,
 * deleting testing or real records, clearing the barn, restoring factory settings, exporting a
 * species backup and moving stock to another species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Species-wide data actions, extracted from `useWorkspaceStore` as a sub-hook (Q7 slice: species
 * backups and migration).
 *
 * These actions share one shape: take the safety snapshot, build the next whole snapshot with a pure
 * domain helper, `replaceSnapshot`, drop the photo-cache entries that no longer exist, clear a
 * selection that pointed at a removed animal, reload, then say what happened. Because they replace
 * the whole snapshot rather than a record, none of them records field-level outbox operations —
 * except migration, which diffs the two snapshots.
 *
 * The pure builders stay behind dynamic imports so seeding and migration code does not become part of
 * the store's eager graph.
 */
import { useCallback, useMemo, type MutableRefObject } from 'react';
import {
  isSameSpecies,
  isSampleTestingId,
  PREDEFINED_SPECIES_PRESETS,
  type PedigreeGenerationDepth,
  type WorkspaceSettings,
  type WorkspaceSnapshot,
} from '../../domain/models';
import { resolveOpeningPreviewGenerations } from '../../domain/pedigreeDepthRules';
import { nextPaint } from './paintBeforeWrite';
import type { SpeciesBackupReason } from '../../domain/syncAndExports';
import type { SpeciesMigrationOptions, SpeciesMigrationResult } from '../../domain/speciesMigration';
import { diffSnapshotsToSyncOperations } from '../../domain/syncOutbox';
import { localSaveNotice } from '../../app/localSaveNotice';
import { sanitizeSpeciesMemo } from '../../domain/speciesMemo';
import { downloadTempOpfsExport } from '../../utils/webFileActions';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import type { BackupExportFormat } from './useBackupReminderActions';
import {
  loadOffThreadWorkerClient,
  loadOnboarding,
  loadSampleData,
  loadSpeciesMigration,
  loadSyncAndExports,
  runMutation,
  type SliceCorePorts,
} from './slicePorts';
import { clearPhotoCache, forgetPhoto } from './usePhotoCache';

type PhotoCacheRef = Parameters<typeof forgetPhoto>[0];

/** The persistence call these actions need; the store's full `StorageAdapter` satisfies it. */
interface SpeciesDataAdapterPort {
  replaceSnapshot(snapshot: WorkspaceSnapshot): Promise<void>;
}

export interface SpeciesDataActionsDeps extends SliceCorePorts {
  adapterRef: MutableRefObject<SpeciesDataAdapterPort | null>;
  /** Rendered snapshot, used by the export path exactly as the store did. */
  snapshot: WorkspaceSnapshot | null;
  saveSafetyRollingBackup: (snapshot: WorkspaceSnapshot, note?: string) => Promise<void>;
  photoCacheRef: PhotoCacheRef;
  selectedAnimalId: string | null;
  pedigreeAnimalId: string | null;
  setSelectedAnimalId: (id: string | null) => void;
  setPedigreeAnimalId: (id: string | null) => void;
  clearLocalSyncAndBackupReminderState: () => Promise<void>;
  hydrateSnapshotForExport: (
    snapshot?: WorkspaceSnapshot,
    filterSpecies?: string
  ) => Promise<WorkspaceSnapshot>;
  recordBackupExport: (format: BackupExportFormat, fileName?: string) => Promise<void>;
  setPedigreeGenerations: (depth: PedigreeGenerationDepth) => void;
  setActiveSpeciesName: (name: string) => void;
  setRoute: (route: 'home') => void;
}

/** Drops the cached photo bytes for every photo the new snapshot no longer contains. */
function forgetRemovedPhotos(
  deps: SpeciesDataActionsDeps,
  previous: WorkspaceSnapshot,
  next: WorkspaceSnapshot
): void {
  const keptPhotoIds = new Set((next.animalPhotos ?? []).map((p) => p.id));
  for (const photo of previous.animalPhotos ?? []) {
    if (!keptPhotoIds.has(photo.id)) forgetPhoto(deps.photoCacheRef, photo.id);
  }
}

function clearSelectionForRemovedAnimals(
  deps: SpeciesDataActionsDeps,
  removedAnimalIds: Set<string>
): void {
  if (deps.selectedAnimalId && removedAnimalIds.has(deps.selectedAnimalId)) {
    deps.setSelectedAnimalId(null);
  }
  if (deps.pedigreeAnimalId && removedAnimalIds.has(deps.pedigreeAnimalId)) {
    deps.setPedigreeAnimalId(null);
  }
}

/** Writes a species-scoped backup ZIP through the existing export helpers. */
export async function exportTimestampedSpeciesBackupAction(
  deps: SpeciesDataActionsDeps,
  speciesName: string,
  reason: SpeciesBackupReason = 'manual'
): Promise<void> {
  if (!deps.snapshot) return;
  const { buildSpeciesZipBackupFileName } = await loadSyncAndExports();
  const filename = buildSpeciesZipBackupFileName(
    deps.snapshot.settings.workspaceName,
    speciesName,
    reason
  );
  const hydrated = await deps.hydrateSnapshotForExport(deps.snapshot, speciesName);
  const { buildCompleteBackupZipToOpfsTmpOffThread } = await loadOffThreadWorkerClient();
  const archive = await buildCompleteBackupZipToOpfsTmpOffThread(hydrated, speciesName, {
    backupScope: 'species',
    backupReason: reason,
    targetSpecies: speciesName,
    // A binder is a copy of the keeper's own records, not keeper data. With the binder module off this
    // archive writes none, so every backup path answers the module switch the same way (BIND-2).
    includeBinders: isAppRouteEnabled('binder-export'),
  });
  await downloadTempOpfsExport(filename, archive, 'application/zip');
  void deps.recordBackupExport('zip', filename);
  deps.notify(
    `Saved ${speciesName} backup archive: ${filename} (${archive.animalCount} animals, ${archive.photoCount} photos${
      isAppRouteEnabled('binder-export') ? ', Printable Binder included' : ''
    })`
  );
}

/**
 * Migrates one or more selected animals (or an entire species) through the pure
 * `migrateAnimalsToSpecies` engine, preserving linked family lines, photos, care logs, breedings,
 * tasks, cages and shows.
 */
export async function migrateAnimalsSpeciesAction(
  deps: SpeciesDataActionsDeps,
  animalIds: string[],
  targetSpeciesName: string,
  options?: SpeciesMigrationOptions
): Promise<SpeciesMigrationResult | null> {
  if (!options?.migrateEntireSpecies && animalIds.length === 0) return null;
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return null;

    try {
      await deps.saveSafetyRollingBackup(currentSnapshot);
      const movingCount = options?.migrateEntireSpecies
        ? animalIds.length || currentSnapshot.animals.length
        : animalIds.length;
      deps.notify(
        `Moving ${movingCount} animal${movingCount === 1 ? '' : 's'} to ${targetSpeciesName}…`
      );
      // Paint the note before the migration takes the main thread.
      await nextPaint();
      const { migrateAnimalsToSpecies } = await loadSpeciesMigration();
      const result = migrateAnimalsToSpecies(
        currentSnapshot,
        animalIds,
        targetSpeciesName,
        options
      );
      await deps.adapterRef.current!.replaceSnapshot(result.snapshot);
      await deps.recordOutboxOps(
        diffSnapshotsToSyncOperations({
          previous: currentSnapshot,
          next: result.snapshot,
          deviceId: deps.deviceId,
          nextCounter: deps.allocateNextLogicalCounter,
          timestamp: deps.nowIsoUtc(),
        })
      );

      const prevSpeciesById = new Map(currentSnapshot.animals.map((a) => [a.id, a.species]));
      const movedSet = new Set(
        result.snapshot.animals
          .filter((a) => {
            const prevSpecies = prevSpeciesById.get(a.id);
            return prevSpecies !== undefined && !isSameSpecies(prevSpecies, a.species);
          })
          .map((a) => a.id)
      );
      clearSelectionForRemovedAnimals(deps, movedSet);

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

/** Loads the six-generation testing dataset for one species. */
async function seedSpeciesSampleDataAction(
  deps: SpeciesDataActionsDeps,
  speciesName: string
): Promise<void> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const existingProfile = currentSnapshot.speciesProfiles.find((sp) =>
      isSameSpecies(sp.name, speciesName)
    );
    const { buildSampleDataForSpecies } = await loadSampleData();
    const bundle = buildSampleDataForSpecies(speciesName, existingProfile);
    if (!bundle) {
      deps.notify(
        'No sample herd for this species yet. Enter your first animal, or load a sample herd for a species that has one.'
      );
      return;
    }
    try {
      const spKey = speciesName.trim().toLowerCase();
      const seedTaskIds = new Set(bundle.tasks.map((t) => t.id));
      const nextIgnored = (currentSnapshot.settings.ignoredTaskIds || []).filter(
        (id) => !seedTaskIds.has(id)
      );
      const nextDismissed = { ...(currentSnapshot.settings.dismissedTaskGroupKeys || {}) };
      delete nextDismissed[spKey];
      const refreshedSettings: WorkspaceSettings = {
        ...currentSnapshot.settings,
        ignoredTaskIds: nextIgnored,
        dismissedTaskGroupKeys: nextDismissed,
        updatedAt: deps.nowIsoUtc(),
      };
      const { mergeWorkspaceSnapshots } = await loadSyncAndExports();
      const report = mergeWorkspaceSnapshots(
        { ...currentSnapshot, settings: refreshedSettings },
        {
          settings: refreshedSettings,
          speciesProfiles: [bundle.speciesProfile],
          animals: bundle.animals,
          animalPhotos: bundle.animalPhotos,
          cages: bundle.cages,
          breedings: bundle.breedings,
          tasks: bundle.tasks,
          careLogs: bundle.careLogs,
          shows: bundle.shows,
          // Feed rows follow the module switch: a hidden feed screen gets no sample rows.
          feedBatches: isAppRouteEnabled('feed') ? bundle.feedBatches : [],
          feedAllocations: isAppRouteEnabled('feed') ? bundle.feedAllocations : [],
          ledgerEntries: [],
          processingLogs: [],
          youthProjectBooks: [],
          clientContacts: [],
          waitlistEntries: [],
          animalReservations: [],
          woolHarvests: bundle.woolHarvests,
          mileageLogs: [],
          journalEntries: [],
          judgeClubs: [],
          judgeAssignments: [],
          judgeExpenses: [],
        }
      );
      await deps.adapterRef.current!.replaceSnapshot(report.snapshot);
      await deps.reloadFromAdapter();
      deps.notify(`Loaded 6-generation testing dataset for ${speciesName}.`);
    } catch (err) {
      deps.reportPersistenceFailure(`load ${speciesName} testing dataset`, err);
    }
  });
}

/** Replaces the workspace with the six-generation testing herds for every predefined species. */
export async function seedAllPredefinedSpeciesAction(deps: SpeciesDataActionsDeps): Promise<void> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    try {
      const cleanedSettings: Partial<WorkspaceSettings> | undefined = currentSnapshot?.settings
        ? {
            ...currentSnapshot.settings,
            ignoredTaskIds: (currentSnapshot.settings.ignoredTaskIds || []).filter(
              (id) => !isSampleTestingId(id)
            ),
            dismissedTaskGroupKeys: {},
          }
        : undefined;
      const { buildFullPredefinedSampleSnapshot } = await loadSampleData();
      const full = buildFullPredefinedSampleSnapshot(cleanedSettings, undefined, {
        includeFeed: isAppRouteEnabled('feed'),
      });
      const memoBySpeciesKey = new Map(
        (currentSnapshot?.speciesProfiles || []).map((sp) => [
          sp.name.trim().toLowerCase(),
          {
            memoText: sanitizeSpeciesMemo(sp.memoText ?? ''),
            memoUpdatedAt: sp.memoUpdatedAt || '',
          },
        ])
      );
      full.speciesProfiles = full.speciesProfiles.map((sp) => {
        const prevMemo = memoBySpeciesKey.get(sp.name.trim().toLowerCase());
        return prevMemo && prevMemo.memoText
          ? { ...sp, memoText: prevMemo.memoText, memoUpdatedAt: prevMemo.memoUpdatedAt }
          : sp;
      });
      await deps.adapterRef.current!.replaceSnapshot(full);
      await deps.reloadFromAdapter();
      deps.notify(
        `Loaded 6-generation testing herds across all ${PREDEFINED_SPECIES_PRESETS.length} predefined species.`
      );
    } catch (err) {
      deps.reportPersistenceFailure('load predefined testing herds', err);
    }
  });
}

/** Deletes only the sample/testing records for one species. */
/** One sentence for both removal toasts: how many edited sample animals the purge kept. */
const keptSampleNote = (n: number) =>
  n > 0 ? ` ${n} edited sample animal${n === 1 ? '' : 's'} kept.` : '';

export async function deleteSpeciesTestingDataAction(
  deps: SpeciesDataActionsDeps,
  speciesName: string
): Promise<void> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const { purgeSpeciesTestingDataPure } = await loadSampleData();
    const {
      nextSnapshot,
      removedAnimals,
      removedTotalRecords,
      removedAnimalIds,
      clearedParentLinks,
      keptEditedAnimals,
    } = purgeSpeciesTestingDataPure(currentSnapshot, speciesName);
    if (removedTotalRecords === 0) {
      deps.notify(`No testing records found in ${speciesName}.`);
      return;
    }
    try {
      await deps.saveSafetyRollingBackup(currentSnapshot);
      await deps.adapterRef.current!.replaceSnapshot(nextSnapshot);
      forgetRemovedPhotos(deps, currentSnapshot, nextSnapshot);
      clearSelectionForRemovedAnimals(deps, removedAnimalIds);
      await deps.reloadFromAdapter();
      deps.notify(
        `Deleted ${speciesName} testing data (${removedAnimals} sample animals, ${removedTotalRecords} total testing records).` +
          keptSampleNote(keptEditedAnimals) +
          (clearedParentLinks > 0
            ? ` Cleared ${clearedParentLinks} sample parent link${clearedParentLinks === 1 ? '' : 's'} on real animals.`
            : '')
      );
    } catch (err) {
      deps.reportPersistenceFailure(`delete ${speciesName} testing data`, err);
    }
  });
}

/** Deletes every non-testing record for one species, keeping its testing dataset. */
export async function deleteSpeciesNonTestingDataAction(
  deps: SpeciesDataActionsDeps,
  speciesName: string
): Promise<void> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const { purgeSpeciesNonTestingDataPure } = await loadSampleData();
    const { nextSnapshot, removedAnimals, removedTotalRecords, removedAnimalIds } =
      purgeSpeciesNonTestingDataPure(currentSnapshot, speciesName);
    if (removedTotalRecords === 0) {
      deps.notify(`No non-testing records found in ${speciesName}.`);
      return;
    }
    try {
      await deps.saveSafetyRollingBackup(currentSnapshot);
      await deps.adapterRef.current!.replaceSnapshot(nextSnapshot);
      forgetRemovedPhotos(deps, currentSnapshot, nextSnapshot);
      clearSelectionForRemovedAnimals(deps, removedAnimalIds);
      await deps.reloadFromAdapter();
      deps.notify(
        `Removed ${speciesName} non-testing data (${removedAnimals} animals, ${removedTotalRecords} total records).`
      );
    } catch (err) {
      deps.reportPersistenceFailure(`remove ${speciesName} non-testing data`, err);
    }
  });
}

/** Deletes every record for one species while keeping the species configured. */
export async function deleteAllSpeciesRecordsAction(
  deps: SpeciesDataActionsDeps,
  speciesName: string
): Promise<void> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const { purgeAllSpeciesRecordsPure } = await loadSampleData();
    const { nextSnapshot, removedAnimals, removedTotalRecords, removedAnimalIds } =
      purgeAllSpeciesRecordsPure(currentSnapshot, speciesName);
    if (removedTotalRecords === 0) {
      deps.notify(`${speciesName} already has zero records.`);
      return;
    }
    try {
      await deps.saveSafetyRollingBackup(currentSnapshot);
      await deps.adapterRef.current!.replaceSnapshot(nextSnapshot);
      forgetRemovedPhotos(deps, currentSnapshot, nextSnapshot);
      clearSelectionForRemovedAnimals(deps, removedAnimalIds);
      await deps.reloadFromAdapter();
      deps.notify(
        `Deleted all ${speciesName} records (${removedAnimals} animals, ${removedTotalRecords} total records) while keeping ${speciesName} configured.`
      );
    } catch (err) {
      deps.reportPersistenceFailure(`delete all ${speciesName} records`, err);
    }
  });
}

/** Clears every animal, photo, breeding and chore record while keeping the species profiles. */
async function clearAllRecordsKeepSpeciesAction(
  deps: SpeciesDataActionsDeps
): Promise<void> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    try {
      await deps.saveSafetyRollingBackup(currentSnapshot);
      const empty: WorkspaceSnapshot = {
        settings: {
          ...currentSnapshot.settings,
          lastBackupMeta: undefined,
          backupReminderSnoozedUntilMs: undefined,
          updatedAt: deps.nowIsoUtc(),
        },
        speciesProfiles: currentSnapshot.speciesProfiles,
        animals: [],
        animalPhotos: [],
        cages: [],
        breedings: [],
        tasks: [],
        careLogs: [],
        shows: [],
        feedBatches: [],
        feedAllocations: [],
        ledgerEntries: [],
        processingLogs: [],
        youthProjectBooks: [],
        clientContacts: [],
        waitlistEntries: [],
        animalReservations: [],
        woolHarvests: [],
        mileageLogs: [],
        journalEntries: [],
        judgeClubs: [],
        judgeAssignments: [],
        judgeExpenses: [],
      };
      await deps.adapterRef.current!.replaceSnapshot(empty);
      clearPhotoCache(deps.photoCacheRef);
      await deps.clearLocalSyncAndBackupReminderState();
      deps.setSelectedAnimalId(null);
      deps.setPedigreeAnimalId(null);
      await deps.reloadFromAdapter();
      deps.notify('Deleted all animal, photo, breeding, and task data across all species.');
    } catch (err) {
      deps.reportPersistenceFailure('clear all animal data', err);
    }
  });
}

/** Restores the factory workspace: default palettes, settings and the nine starter herds. */
async function restoreFactoryDefaultsAction(deps: SpeciesDataActionsDeps): Promise<void> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    try {
      if (currentSnapshot) {
        await deps.saveSafetyRollingBackup(currentSnapshot);
      }
      const { buildFullPredefinedSampleSnapshot } = await loadSampleData();
      const factorySnapshot = buildFullPredefinedSampleSnapshot();
      await deps.adapterRef.current!.replaceSnapshot(factorySnapshot);
      clearPhotoCache(deps.photoCacheRef);
      await deps.clearLocalSyncAndBackupReminderState();
      deps.setSelectedAnimalId(null);
      deps.setPedigreeAnimalId(null);
      deps.setPedigreeGenerations(
        resolveOpeningPreviewGenerations(factorySnapshot.settings.pedigreePreviewGenerations)
      );
      deps.setActiveSpeciesName(factorySnapshot.settings.defaultSpecies || 'Rabbit');
      deps.setRoute('home');
      await deps.reloadFromAdapter();
      deps.notify('Restored app to factory settings, theme palette, and 9 starter species herds.');
    } catch (err) {
      deps.reportPersistenceFailure('restore factory defaults', err);
    }
  });
}

/**
 * Loads the predefined sample herd for each named species in a single write. This is the one code
 * path behind the Getting Started "sample herd" choice, the Home strip's "Load a sample herd" and
 * the Development screen's seed action, so the 11 per-species buttons stay a fine-grained extra.
 */
export async function addSampleDataForSpeciesAction(
  deps: SpeciesDataActionsDeps,
  speciesNames: readonly string[]
): Promise<void> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const names = speciesNames.map((name) => name.trim()).filter(Boolean);
    if (names.length === 0) {
      deps.notify('Choose at least one species before loading sample data.');
      return;
    }
    const { buildSampleDataForSpecies } = await loadSampleData();
    // One species per turn of the event loop: loading all eleven in a single task freezes a
    // throttled phone for most of a second, and the busy state would never paint.
    const bundles: NonNullable<ReturnType<typeof buildSampleDataForSpecies>>[] = [];
    for (const name of names) {
      const profile = currentSnapshot.speciesProfiles.find((sp) => isSameSpecies(sp.name, name));
      const bundle = buildSampleDataForSpecies(name, profile);
      if (bundle) bundles.push(bundle);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    if (bundles.length === 0) {
      deps.notify(
        'No sample herd for this species yet. Enter your first animal, or load a sample herd for a species that has one.'
      );
      return;
    }
    try {
      const seedTaskIds = new Set(bundles.flatMap((bundle) => bundle.tasks.map((t) => t.id)));
      const nextIgnored = (currentSnapshot.settings.ignoredTaskIds || []).filter(
        (id) => !seedTaskIds.has(id)
      );
      const nextDismissed = { ...(currentSnapshot.settings.dismissedTaskGroupKeys || {}) };
      for (const bundle of bundles) {
        delete nextDismissed[bundle.speciesProfile.name.trim().toLowerCase()];
      }
      const refreshedSettings: WorkspaceSettings = {
        ...currentSnapshot.settings,
        ignoredTaskIds: nextIgnored,
        dismissedTaskGroupKeys: nextDismissed,
        updatedAt: deps.nowIsoUtc(),
      };
      const { mergeWorkspaceSnapshots } = await loadSyncAndExports();
      const report = mergeWorkspaceSnapshots(
        { ...currentSnapshot, settings: refreshedSettings },
        {
          settings: refreshedSettings,
          speciesProfiles: bundles.map((bundle) => bundle.speciesProfile),
          animals: bundles.flatMap((bundle) => bundle.animals),
          // The photo and the fleece belong to this door too: Getting Started counts them in the
          // sample herd it offers, so dropping them left the count one short (two for Alpaca).
          animalPhotos: bundles.flatMap((bundle) => bundle.animalPhotos),
          cages: bundles.flatMap((bundle) => bundle.cages),
          breedings: bundles.flatMap((bundle) => bundle.breedings),
          tasks: bundles.flatMap((bundle) => bundle.tasks),
          careLogs: bundles.flatMap((bundle) => bundle.careLogs),
          shows: bundles.flatMap((bundle) => bundle.shows),
          feedBatches: [],
          feedAllocations: [],
          ledgerEntries: [],
          processingLogs: [],
          youthProjectBooks: [],
          clientContacts: [],
          waitlistEntries: [],
          animalReservations: [],
          woolHarvests: bundles.flatMap((bundle) => bundle.woolHarvests),
          mileageLogs: [],
          journalEntries: [],
          judgeClubs: [],
          judgeAssignments: [],
          judgeExpenses: [],
        }
      );
      await deps.adapterRef.current!.replaceSnapshot(report.snapshot);
      await deps.reloadFromAdapter();
      const animalCount = bundles.reduce((sum, bundle) => sum + bundle.animals.length, 0);
      deps.notify(
        `Loaded sample data for ${bundles
          .map((bundle) => bundle.speciesProfile.name)
          .join(', ')} (${animalCount} sample animals).`
      );
    } catch (err) {
      deps.reportPersistenceFailure('load sample data', err);
    }
  });
}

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
    const { purgeSpeciesTestingDataPure } = await loadSampleData();
    const speciesNames = collectSampleSpeciesNames(currentSnapshot);
    let nextSnapshot = currentSnapshot;
    const removedAnimalIds = new Set<string>();
    const removedSpecies: string[] = [];
    let removedAnimals = 0;
    let removedRecords = 0;
    let keptAttachedRecords = 0;
    let keptEditedAnimals = 0;
    let clearedParentLinks = 0;
    for (const name of speciesNames) {
      const result = purgeSpeciesTestingDataPure(nextSnapshot, name);
      // One species per turn of the event loop, so a throttled phone paints the "Removing…" state
      // instead of freezing for the whole purge.
      await new Promise((resolve) => setTimeout(resolve, 0));
      if (result.removedTotalRecords === 0) continue;
      nextSnapshot = result.nextSnapshot;
      removedSpecies.push(name);
      removedAnimals += result.removedAnimals;
      removedRecords += result.removedTotalRecords;
      keptAttachedRecords += result.keptAttachedRecords;
      keptEditedAnimals += result.keptEditedAnimals;
      clearedParentLinks += result.clearedParentLinks;
      for (const id of result.removedAnimalIds) removedAnimalIds.add(id);
    }
    if (removedRecords === 0) {
      deps.notify('No sample records found to remove.');
      return;
    }
    try {
      await deps.saveSafetyRollingBackup(currentSnapshot);
      await deps.adapterRef.current!.replaceSnapshot(nextSnapshot);
      forgetRemovedPhotos(deps, currentSnapshot, nextSnapshot);
      clearSelectionForRemovedAnimals(deps, removedAnimalIds);
      await deps.reloadFromAdapter();
      deps.notify(
        `Removed ${removedAnimals} sample animals and ${removedRecords} sample records across ${removedSpecies.length} species.` +
          (keptAttachedRecords > 0
            ? ` ${keptAttachedRecords} record${keptAttachedRecords === 1 ? ' you had' : 's you had'} attached to sample animals ${keptAttachedRecords === 1 ? 'was' : 'were'} kept, with the link cleared.`
            : ' Your own records were not touched.') +
          keptSampleNote(keptEditedAnimals) +
          (clearedParentLinks > 0
            ? ` Cleared ${clearedParentLinks} sample parent link${clearedParentLinks === 1 ? '' : 's'} on real animals.`
            : '')
      );
    } catch (err) {
      deps.reportPersistenceFailure('remove all sample data', err);
    }
  });
}

/** What the Getting Started screen hands the store when it finishes. */
export interface GettingStartedChoice {
  workspaceName: string;
  speciesNames: string[];
  mode: 'sample' | 'empty' | 'import';
}

/**
 * Records the finished Getting Started run: name, chosen species, how the keeper started and the
 * completion stamp — and seeds the sample herds only when that was the choice. One write, so a
 * crash cannot leave the stamp set with half the data in place.
 */
export async function completeGettingStartedAction(
  deps: SpeciesDataActionsDeps,
  choice: GettingStartedChoice
): Promise<void> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    try {
      const { buildSetupCompletionPatch, selectPresetSpeciesProfiles } = await loadOnboarding();
      const ts = deps.nowIsoUtc();
      const settings: WorkspaceSettings = {
        ...currentSnapshot.settings,
        ...buildSetupCompletionPatch({
          workspaceName: choice.workspaceName,
          mode: choice.mode,
          completedAtIso: ts,
        }),
        updatedAt: ts,
      };
      const speciesProfiles = selectPresetSpeciesProfiles(
        currentSnapshot,
        choice.speciesNames
      );
      let nextSnapshot: WorkspaceSnapshot = {
        ...currentSnapshot,
        settings,
        speciesProfiles,
      };

      if (choice.mode === 'sample') {
        const { buildSampleDataForSpecies } = await loadSampleData();
        // One species per turn of the event loop: all eleven in a single task is a several-hundred
        // millisecond freeze on a throttled phone, and the "Saving…" state would never paint.
        const bundles: NonNullable<ReturnType<typeof buildSampleDataForSpecies>>[] = [];
        for (const profile of speciesProfiles) {
          const bundle = buildSampleDataForSpecies(profile.name, profile);
          if (bundle) bundles.push(bundle);
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
        if (bundles.length > 0) {
          const { mergeWorkspaceSnapshots } = await loadSyncAndExports();
          nextSnapshot = mergeWorkspaceSnapshots(nextSnapshot, {
            settings,
            speciesProfiles: bundles.map((bundle) => bundle.speciesProfile),
            animals: bundles.flatMap((bundle) => bundle.animals),
            // The photo and the fleece belong to this door too: the Getting Started preview counts
            // them, so seeding without them left the guide promising a record it never wrote and the
            // animal gallery empty on the recommended path.
            animalPhotos: bundles.flatMap((bundle) => bundle.animalPhotos),
            cages: bundles.flatMap((bundle) => bundle.cages),
            breedings: bundles.flatMap((bundle) => bundle.breedings),
            tasks: bundles.flatMap((bundle) => bundle.tasks),
            careLogs: bundles.flatMap((bundle) => bundle.careLogs),
            shows: bundles.flatMap((bundle) => bundle.shows),
            // Feed rows follow the module switch here as they do on both other doors.
            feedBatches: isAppRouteEnabled('feed')
              ? bundles.flatMap((bundle) => bundle.feedBatches)
              : [],
            feedAllocations: isAppRouteEnabled('feed')
              ? bundles.flatMap((bundle) => bundle.feedAllocations)
              : [],
            ledgerEntries: [],
            processingLogs: [],
            youthProjectBooks: [],
            clientContacts: [],
            waitlistEntries: [],
            animalReservations: [],
            woolHarvests: bundles.flatMap((bundle) => bundle.woolHarvests),
            mileageLogs: [],
            journalEntries: [],
            judgeClubs: [],
            judgeAssignments: [],
            judgeExpenses: [],
          }).snapshot;
        }
      }

      await deps.adapterRef.current!.replaceSnapshot(nextSnapshot);
      await deps.reloadFromAdapter();
      if (choice.mode !== 'import' && speciesProfiles[0]) {
        deps.setActiveSpeciesName(speciesProfiles[0].name);
      }
      deps.notify(
        choice.mode === 'sample'
          ? `Workspace ready — sample herds loaded for ${nextSnapshot.speciesProfiles
              .filter((sp) => speciesProfiles.some((p) => p.id === sp.id))
              .map((sp) => sp.name)
              .join(', ')}.`
          : choice.mode === 'import'
            ? 'Workspace ready. Choose a file or platform to import your records.'
            : 'Workspace ready. Register your first animal when you are.'
      );
    } catch (err) {
      deps.reportPersistenceFailure('finish workspace setup', err);
    }
  });
}

interface SpeciesDataActions {
  exportTimestampedSpeciesBackup: (
    speciesName: string,
    reason?: SpeciesBackupReason
  ) => Promise<void>;
  migrateAnimalsSpecies: (
    animalIds: string[],
    targetSpeciesName: string,
    options?: SpeciesMigrationOptions
  ) => Promise<SpeciesMigrationResult | null>;
  seedSpeciesSampleData: (speciesName: string) => Promise<void>;
  seedAllPredefinedSpecies: () => Promise<void>;
  addSampleData: (speciesNames: string[]) => Promise<void>;
  removeAllSampleData: () => Promise<void>;
  completeGettingStarted: (choice: GettingStartedChoice) => Promise<void>;
  deleteSpeciesTestingData: (speciesName: string) => Promise<void>;
  deleteSpeciesNonTestingData: (speciesName: string) => Promise<void>;
  deleteAllSpeciesRecords: (speciesName: string) => Promise<void>;
  clearAllRecordsKeepSpecies: () => Promise<void>;
  restoreFactoryDefaults: () => Promise<void>;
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
