/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the starting workspace snapshot filled with example data for every predefined species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Builds the full initial workspace snapshot seeded with every predefined species.
 */

import {
  Animal,
  AnimalPhoto,
  BreedingRecord,
  CageLocation,
  CareLog,
  FeedAllocation,
  FeedBatch,
  nowIsoUtc,
  PREDEFINED_SPECIES_PRESETS,
  ShowEvent,
  SpeciesProfile,
  WorkspaceSettings,
  WorkspaceSnapshot,
  WorkspaceTask,
  WoolHarvest,
} from '../models';
import { buildSampleDataForSpecies } from './buildSampleDataForSpecies';

/**
 * Builds a complete initial `WorkspaceSnapshot` seeded with ALL predefined species
 * so every species tab has rich, strictly isolated 3-generation test data out of the box.
 */
export function buildFullPredefinedSampleSnapshot(
  existingSettings?: Partial<WorkspaceSettings>,
  referenceTodayIso?: string,
  options?: { includeFeed?: boolean }
): WorkspaceSnapshot {
  const ts = nowIsoUtc();
  const settings: WorkspaceSettings = {
    id: 'workspace_settings',
    workspaceName: existingSettings?.workspaceName || 'Copper Creek',
    breederName: existingSettings?.breederName || '',
    preferredUnit: existingSettings?.preferredUnit || 'lbs_oz',
    defaultSpecies: existingSettings?.defaultSpecies || 'Rabbit',
    pinnedLandingSpecies: existingSettings?.pinnedLandingSpecies ?? '',
    defaultGenerations: existingSettings?.defaultGenerations || 3,
    pedigreePreviewGenerations: existingSettings?.pedigreePreviewGenerations,
    themeMode: existingSettings?.themeMode || 'dark',
    customColors: existingSettings?.customColors,
    imageOptimizationPreset: existingSettings?.imageOptimizationPreset || 'balanced',
    workspaceNameOnboarded: existingSettings?.workspaceNameOnboarded ?? false,
    ignoredTaskIds: existingSettings?.ignoredTaskIds ?? [],
    dismissedTaskGroupKeys: existingSettings?.dismissedTaskGroupKeys ?? {},
    dismissedMemoAlertSignatures: existingSettings?.dismissedMemoAlertSignatures ?? {},
    allSpeciesMemoText: existingSettings?.allSpeciesMemoText ?? '',
    allSpeciesMemoUpdatedAt: existingSettings?.allSpeciesMemoUpdatedAt,
    includePhotoOnPedigree: existingSettings?.includePhotoOnPedigree ?? false,
    feedTagPurgeWindowDays: existingSettings?.feedTagPurgeWindowDays ?? 60,
    enableJudgeNotebook: existingSettings?.enableJudgeNotebook ?? false,
    updatedAt: ts,
  };

  const speciesProfiles: SpeciesProfile[] = [];
  const animals: Animal[] = [];
  const cages: CageLocation[] = [];
  const breedings: BreedingRecord[] = [];
  const tasks: WorkspaceTask[] = [];
  const careLogs: CareLog[] = [];
  const shows: ShowEvent[] = [];
  const feedBatches: FeedBatch[] = [];
  const feedAllocations: FeedAllocation[] = [];
  const animalPhotos: AnimalPhoto[] = [];
  const woolHarvests: WoolHarvest[] = [];

  PREDEFINED_SPECIES_PRESETS.forEach((preset, idx) => {
    const bundle = buildSampleDataForSpecies(preset.name, undefined, referenceTodayIso);
    if (bundle) {
      speciesProfiles.push({ ...bundle.speciesProfile, sortOrder: idx });
      animals.push(...bundle.animals);
      cages.push(...bundle.cages);
      breedings.push(...bundle.breedings);
      tasks.push(...bundle.tasks);
      careLogs.push(...bundle.careLogs);
      shows.push(...bundle.shows);
      animalPhotos.push(...bundle.animalPhotos);
      woolHarvests.push(...bundle.woolHarvests);
      // Feed records follow the module switch: the caller passes `includeFeed` from
      // `isAppRouteEnabled('feed')`, so a hidden feed screen never gets rows Home counts but nobody
      // can open. The domain layer does not read the module registry itself.
      if (options?.includeFeed) {
        feedBatches.push(...bundle.feedBatches);
        feedAllocations.push(...bundle.feedAllocations);
      }
    }
  });

  return {
    settings,
    speciesProfiles,
    animals,
    animalPhotos,
    cages,
    breedings,
    tasks,
    careLogs,
    shows,
    feedBatches,
    feedAllocations,
    ledgerEntries: [],
    processingLogs: [],
    youthProjectBooks: [],
    clientContacts: [],
    waitlistEntries: [],
    animalReservations: [],
    woolHarvests,
    mileageLogs: [],
    journalEntries: [],
    judgeClubs: [],
    judgeAssignments: [],
    judgeExpenses: [],
  };
}
