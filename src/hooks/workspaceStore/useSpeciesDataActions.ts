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

import { requireAdapter } from '../../domain/models/helpers';
import { useCallback, useMemo, type MutableRefObject } from 'react';
import {
  isSameSpecies,
  editedSampleAnimalsSentence,
  isSampleTestingId,
  PREDEFINED_SPECIES_PRESETS,
  type PedigreeGenerationDepth,
  type SpeciesProfile,
  type WorkspaceSettings,
  type WorkspaceSnapshot,
} from '../../domain/models';
import { resolveOpeningPreviewGenerations } from '../../domain/pedigreeDepthRules';
import type { SpeciesBackupReason } from '../../domain/syncAndExports';
import type { SpeciesMigrationOptions, SpeciesMigrationResult } from '../../domain/speciesMigration';
import { UI_YIELD_MS } from '@utils/timingConstants';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { localSaveNotice } from '../../app/localSaveNotice';
import type { BackupExportFormat } from './useBackupReminderActions';
import type { GettingStartedSaveOutcome } from '../../domain/onboarding';
import { isStorageFullError } from '@engine/storage/storageWatch';
import {
  exportTimestampedSpeciesBackupActionForSpeciesData as exportTimestampedSpeciesBackupAction,
  migrateAnimalsSpeciesActionForSpeciesData as migrateAnimalsSpeciesAction,
} from './useSpeciesBackupAndMigration';
import {
  loadOnboarding,
  loadSampleData,
  loadSyncAndExports,
  runMutation,
  type SliceCorePorts,
} from './slicePorts';
import { clearPhotoCache, forgetPhoto } from './usePhotoCache';
import type { WorkspaceRoute } from './workspaceRoutes';

type PhotoCacheRef = Parameters<typeof forgetPhoto>[0];

/** The persistence call these actions need; the store's full `StorageAdapter` satisfies it. */
interface SpeciesDataAdapterPort {
  replaceSnapshot(snapshot: WorkspaceSnapshot): Promise<void>;
}

export interface SpeciesDataActionsDeps extends SliceCorePorts {
  adapterRef: MutableRefObject<SpeciesDataAdapterPort | null>;
  /** Rendered snapshot, used by the export path exactly as the store did. */
  snapshot: WorkspaceSnapshot | null;
  saveSafetyRollingBackup: (snapshot: WorkspaceSnapshot, note?: string) => Promise<unknown>;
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
  setRoute: (route: WorkspaceRoute) => void;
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

/** Safety backup, one write, photo/selection cleanup and the toast — every purge door's ending. */
async function writePurgedSnapshot(
  deps: SpeciesDataActionsDeps,
  current: WorkspaceSnapshot,
  result: { nextSnapshot: WorkspaceSnapshot; removedAnimalIds: Set<string> },
  message: string,
  failLabel: string
): Promise<void> {
  try {
    await deps.saveSafetyRollingBackup(current);
    await requireAdapter(deps.adapterRef).replaceSnapshot(result.nextSnapshot);
    forgetRemovedPhotos(deps, current, result.nextSnapshot);
    clearSelectionForRemovedAnimals(deps, result.removedAnimalIds);
    await deps.reloadFromAdapter();
    deps.notify(localSaveNotice(message));
  } catch (err) {
    deps.reportPersistenceFailure(failLabel, err);
  }
}

/**
 * The backup and migration action bodies live once in `useSpeciesBackupAndMigration.ts`. This
 * slice re-exports its behavior-preserving variants under the names the store and tests use.
 */
export { exportTimestampedSpeciesBackupAction, migrateAnimalsSpeciesAction };


type SampleBundle = NonNullable<
  ReturnType<Awaited<ReturnType<typeof loadSampleData>>['buildSampleDataForSpecies']>
>;

/**
 * Merges sample bundles over a base snapshot in one shape for every load door. Feed rows follow
 * the module switch where the door offers them; a hidden feed screen gets no sample rows.
 */
async function mergeSampleBundles(
  base: WorkspaceSnapshot,
  bundles: readonly SampleBundle[],
  includeFeed: boolean
): Promise<WorkspaceSnapshot> {
  const { mergeWorkspaceSnapshots } = await loadSyncAndExports();
  const bundleKeys = Object.keys(bundles[0] ?? {}).filter((key) => key !== 'speciesProfile');
  const emptyKeys = Object.keys(base).filter(
    (key) => key !== 'settings' && key !== 'speciesProfiles' && !bundleKeys.includes(key)
  );
  return mergeWorkspaceSnapshots(base, {
    settings: base.settings,
    speciesProfiles: bundles.map((bundle) => bundle.speciesProfile),
    ...Object.fromEntries([
      ...bundleKeys.map((key) => [
        key,
        includeFeed || !key.startsWith('feed')
          ? bundles.flatMap(
              (bundle) => bundle[key as keyof SampleBundle] as unknown[]
            )
          : [],
      ]),
      ...emptyKeys.map((key) => [key, []]),
    ]),
  } as WorkspaceSnapshot).snapshot;
}


/**
 * Builds reload-safe sample bundles for the named species (or profiles), one per turn of the
 * event loop so a throttled phone paints its busy state. Seed rows already here are preserved.
 */
async function buildFilteredSampleBundles(
  current: WorkspaceSnapshot,
  entries: readonly (string | SpeciesProfile)[]
): Promise<{ bundles: SampleBundle[]; preservedAnimals: number }> {
  const { buildSampleDataForSpecies, filterSampleBundleForReload } = await loadSampleData();
  const bundles: SampleBundle[] = [];
  let preservedAnimals = 0;
  for (const entry of entries) {
    const name = typeof entry === 'string' ? entry : entry.name;
    const profile =
      typeof entry === 'string'
        ? current.speciesProfiles.find((sp) => isSameSpecies(sp.name, name))
        : entry;
    const built = buildSampleDataForSpecies(name, profile);
    if (built) {
      const bundle = filterSampleBundleForReload(current, built);
      preservedAnimals += built.animals.length - bundle.animals.length;
      bundles.push(bundle);
    }
    await new Promise((resolve) => setTimeout(resolve, UI_YIELD_MS));
  }
  return { bundles, preservedAnimals };
}


/** Settings after a sample load: seed chores un-ignored, sample task groups un-dismissed. */
function sampleLoadSettings(
  deps: SpeciesDataActionsDeps,
  current: WorkspaceSnapshot,
  bundles: readonly SampleBundle[],
  allSpecies = false
): WorkspaceSettings {
  const seedTaskIds = new Set(bundles.flatMap((bundle) => bundle.tasks.map((t) => t.id)));
  const dismissed = allSpecies
    ? {}
    : { ...(current.settings.dismissedTaskGroupKeys || {}) };
  for (const bundle of bundles) delete dismissed[bundle.speciesProfile.name.trim().toLowerCase()];
  return {
    ...current.settings,
    ignoredTaskIds: (current.settings.ignoredTaskIds || []).filter((id) =>
      allSpecies ? !isSampleTestingId(id) : !seedTaskIds.has(id)
    ),
    dismissedTaskGroupKeys: dismissed,
    updatedAt: deps.nowIsoUtc(),
  };
}

const NO_SAMPLE_HERD =
  'No sample herd for this species yet. Enter your first animal, or pick a species that has one.';

/** Settings, safety backup, merge, one write and the toast — every sample load door's ending. */
async function writeSampleLoad(
  deps: SpeciesDataActionsDeps,
  current: WorkspaceSnapshot,
  bundles: readonly SampleBundle[],
  includeFeed: boolean,
  allSpecies: boolean,
  message: string,
  failLabel: string
): Promise<void> {
  try {
    const settings = sampleLoadSettings(deps, current, bundles, allSpecies);
    // Safety backup first; it throws when copies were needed and none landed, stopping the load.
    await deps.saveSafetyRollingBackup(current);
    const next = await mergeSampleBundles({ ...current, settings }, bundles, includeFeed);
    await requireAdapter(deps.adapterRef).replaceSnapshot(next);
    await deps.reloadFromAdapter();
    deps.notify(localSaveNotice(message));
  } catch (err) {
    deps.reportPersistenceFailure(failLabel, err);
  }
}

const clearedParentLinksSentence = (n: number) =>
  n > 0 ? ` Cleared ${n} sample parent link${n === 1 ? '' : 's'} on real animals.` : '';

/** Loads the six-generation testing dataset for one species. */
async function seedSpeciesSampleDataAction(
  deps: SpeciesDataActionsDeps,
  speciesName: string
): Promise<void> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const { bundles } = await buildFilteredSampleBundles(currentSnapshot, [speciesName]);
    const bundle = bundles[0] ?? null;
    if (!bundle) {
      deps.notify(NO_SAMPLE_HERD);
      return;
    }
    await writeSampleLoad(
      deps,
      currentSnapshot,
      [bundle],
      isAppRouteEnabled('feed'),
      false,
      `Loaded 6-generation testing dataset for ${speciesName}.`,
      `load ${speciesName} testing dataset`
    );
  });
}

/**
 * Loads the six-generation testing herds for every predefined species, merged over the current
 * workspace: seed rows already here (edited or not) and keeper memos are preserved, real records
 * stay, and a safety backup gates the write. With no snapshot yet it installs the full sample
 * workspace, which is the first-run shape.
 */
export async function seedAllPredefinedSpeciesAction(deps: SpeciesDataActionsDeps): Promise<void> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    const loaded = `Loaded 6-generation testing herds across all ${PREDEFINED_SPECIES_PRESETS.length} predefined species.`;
    try {
      const { buildFullPredefinedSampleSnapshot } = await loadSampleData();
      if (!currentSnapshot) {
        const full = buildFullPredefinedSampleSnapshot(undefined, undefined, {
          includeFeed: isAppRouteEnabled('feed'),
        });
        await requireAdapter(deps.adapterRef).replaceSnapshot(full);
        await deps.reloadFromAdapter();
        deps.notify(loaded);
        return;
      }
      const { bundles } = await buildFilteredSampleBundles(
        currentSnapshot,
        PREDEFINED_SPECIES_PRESETS.map((preset) => preset.name)
      );
      await writeSampleLoad(
        deps,
        currentSnapshot,
        bundles,
        isAppRouteEnabled('feed'),
        true,
        loaded,
        'load predefined testing herds'
      );
    } catch (err) {
      deps.reportPersistenceFailure('load predefined testing herds', err);
    }
  });
}

/** Deletes only the sample/testing records for one species. */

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
      removedEditedAnimals,
    } = purgeSpeciesTestingDataPure(currentSnapshot, speciesName);
    if (removedTotalRecords === 0) {
      deps.notify(`No testing records found in ${speciesName}.`);
      return;
    }
    await writePurgedSnapshot(
      deps,
      currentSnapshot,
      { nextSnapshot, removedAnimalIds },
      `Deleted ${speciesName} testing data (${removedAnimals} sample animals, ${removedTotalRecords} total testing records).` +
          editedSampleAnimalsSentence(removedEditedAnimals) +
          clearedParentLinksSentence(clearedParentLinks),
      `delete ${speciesName} testing data`
    );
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
    await writePurgedSnapshot(
      deps,
      currentSnapshot,
      { nextSnapshot, removedAnimalIds },
      `Removed ${speciesName} non-testing data (${removedAnimals} animals, ${removedTotalRecords} total records).`,
      `remove ${speciesName} non-testing data`
    );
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
    await writePurgedSnapshot(
      deps,
      currentSnapshot,
      { nextSnapshot, removedAnimalIds },
      `Deleted all ${speciesName} records (${removedAnimals} animals, ${removedTotalRecords} total records) while keeping ${speciesName} configured.`,
      `delete all ${speciesName} records`
    );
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
      const empty = {
        ...Object.fromEntries(
          Object.keys(currentSnapshot).map((key) => [key, []])
        ),
        settings: {
          ...currentSnapshot.settings,
          lastBackupMeta: undefined,
          backupReminderSnoozedUntilMs: undefined,
          updatedAt: deps.nowIsoUtc(),
        },
        speciesProfiles: currentSnapshot.speciesProfiles,
      } as WorkspaceSnapshot;
      await requireAdapter(deps.adapterRef).replaceSnapshot(empty);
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
      await requireAdapter(deps.adapterRef).replaceSnapshot(factorySnapshot);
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
    const { bundles, preservedAnimals } = await buildFilteredSampleBundles(currentSnapshot, names);
    if (bundles.length === 0) {
      deps.notify(NO_SAMPLE_HERD);
      return;
    }
    const animalCount = bundles.reduce((sum, bundle) => sum + bundle.animals.length, 0);
    await writeSampleLoad(
      deps,
      currentSnapshot,
      bundles,
      false,
      false,
      `Loaded sample data for ${bundles
        .map((bundle) => bundle.speciesProfile.name)
        .join(', ')} (${animalCount} sample animals).` +
        (preservedAnimals > 0 ? ` ${preservedAnimals} already here and kept unchanged.` : ''),
      'load sample data'
    );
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
            : ' Your own records were not touched.') +
          editedSampleAnimalsSentence(result.removedEditedAnimals) +
          clearedParentLinksSentence(result.clearedParentLinks),
      'remove all sample data'
    );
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
): Promise<GettingStartedSaveOutcome> {
  return runMutation(deps, async (): Promise<GettingStartedSaveOutcome> => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return 'failed';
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
        const { bundles } = await buildFilteredSampleBundles(currentSnapshot, speciesProfiles);
        if (bundles.length > 0) {
          await deps.saveSafetyRollingBackup(currentSnapshot);
          nextSnapshot = await mergeSampleBundles(
            nextSnapshot,
            bundles,
            isAppRouteEnabled('feed')
          );
        }
      }

      await requireAdapter(deps.adapterRef).replaceSnapshot(nextSnapshot);
      await deps.reloadFromAdapter();
      if (choice.mode !== 'import' && speciesProfiles[0]) {
        deps.setActiveSpeciesName(speciesProfiles[0].name);
      }
      // First run holds every launch on Home while the wizard is open. Once setup closes, open the
      // deep-linked screen the held launch asked for; otherwise stay on Home.
      const pending =
        typeof window !== 'undefined' && window.history.state
          ? (window.history.state as { pendingSetupRoute?: WorkspaceRoute }).pendingSetupRoute
          : null;
      deps.setRoute(pending ?? 'home');
      if (pending) window.history.state.pendingSetupRoute = null;
      deps.notify(
        localSaveNotice(
          choice.mode === 'sample'
            ? `Workspace ready — sample herds loaded for ${nextSnapshot.speciesProfiles
                .filter((sp) => speciesProfiles.some((p) => p.id === sp.id))
                .map((sp) => sp.name)
                .join(', ')}.`
            : choice.mode === 'import'
              ? 'Workspace ready. Choose a file or platform to import your records.'
              : 'Workspace ready. Register your first animal when you are.'
        )
      );
      return 'saved';
    } catch (err) {
      deps.reportPersistenceFailure('finish workspace setup', err);
      return isStorageFullError(err) ? 'storage-full' : 'failed';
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
  completeGettingStarted: (choice: GettingStartedChoice) => Promise<GettingStartedSaveOutcome>;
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

