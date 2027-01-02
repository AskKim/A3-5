/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Actions that load, purge or restore sample herds and delete testing or
 * non-testing records.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Every action here loads `domain/sampleData` (the lazy `sample-tools` chunk), so this module
 * joins that already-excluded chunk and loads on first use. Offline-capable species actions and
 * purge helpers stay in `speciesDataActionUnits.ts`.
 */
import { requireAdapter } from '../../domain/models/helpers';
import {
  isSameSpecies,
  isSampleTestingId,
  PREDEFINED_SPECIES_PRESETS,
  type WorkspaceSettings,
  type WorkspaceSnapshot,
  editedSampleAnimalsSentence,
} from '../../domain/models';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { localSaveNotice } from '../../app/localSaveNotice';
import { loadOnboarding, loadSampleData, runMutation } from './slicePorts';
import type { SpeciesDataActionsDeps } from './speciesDataTypes';
import { hasNonTestingWorkspaceData } from '../../domain/backupStatus';
import {
  buildFilteredSampleBundles,
  clearedParentLinksSentence,
  mergeSampleBundles,
  writePurgedSnapshot,
} from './speciesDataActionUnits';
import { resolveOpeningPreviewGenerations } from '../../domain/pedigreeDepthRules';

type SampleBundle = NonNullable<
  ReturnType<Awaited<ReturnType<typeof loadSampleData>>['buildSampleDataForSpecies']>
>;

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
  const addsNewSpecies = bundles.some(
    (bundle) =>
      !current.speciesProfiles.some((sp) =>
        isSameSpecies(sp.name, bundle.speciesProfile.name)
      )
  );
  return {
    ...current.settings,
    ...(addsNewSpecies ? { pinnedLandingSpecies: '' } : {}),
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
    // A sample-only workspace holds nothing a keeper needs to recover, so loading again skips the
    // extra safety copy. Keeper records still need the backup first; it throws when none landed.
    if (hasNonTestingWorkspaceData(current)) await deps.saveSafetyRollingBackup(current);
    const next = await mergeSampleBundles({ ...current, settings }, bundles, includeFeed);
    await requireAdapter(deps.adapterRef).replaceSnapshot(next);
    await deps.reloadFromAdapter();
    deps.notify(localSaveNotice(message));
  } catch (err) {
    deps.reportPersistenceFailure(failLabel, err);
  }
}

/** Loads the six-generation testing dataset for one species. */
export async function seedSpeciesSampleDataAction(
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

/**
 * Loads the predefined sample herd for each named species in a single write. This is the one code
 * path behind the Getting Started "sample herd" choice, the Home strip's "Load a sample herd" and
 * the Development screen's seed action, so the 11 per-species buttons stay a fine-grained extra.
 */
export async function addSampleDataForSpeciesAction(
  deps: SpeciesDataActionsDeps,
  speciesNames: readonly string[]
): Promise<void> {
  const { notify } = deps;
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const names = speciesNames.map((name) => name.trim()).filter(Boolean);
    if (names.length === 0) {
      notify('Choose at least one species before loading sample data.');
      return;
    }
    const { bundles, preservedAnimals } = await buildFilteredSampleBundles(currentSnapshot, names);
    if (bundles.length === 0) {
      notify(NO_SAMPLE_HERD);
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


/** Restores the factory workspace: default palettes, settings and the nine starter herds. */
export async function restoreFactoryDefaultsAction(
  deps: SpeciesDataActionsDeps
): Promise<boolean> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    try {
      if (currentSnapshot) {
        await deps.saveSafetyRollingBackup(currentSnapshot);
      }
      const { buildFullPredefinedSampleSnapshot } = await loadSampleData();
      const factorySnapshot = buildFullPredefinedSampleSnapshot();
      await requireAdapter(deps.adapterRef).replaceSnapshot(factorySnapshot);
      deps.photoCacheRef.current.clear();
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
      return true;
    } catch (err) {
      deps.reportPersistenceFailure('restore factory defaults', err);
      return false;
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


