/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tells a brand-new workspace apart from somebody's barn. Sample records
 * carry `seed-` ids, so a workspace that holds only sample rows is "pristine" rather than real, and
 * only a workspace with no records at all is asked the Getting Started question. Existing sample
 * installs therefore keep working without a prompt, and a real record of any kind ends the
 * question for good.
 * PART 2 — FOR AI / DEVELOPERS: The classification the onboarding handoff asked for, kept in
 * `@domain` with no DOM so the screen, the Home strip and the tests read one definition.
 *
 * `evaluateSetupState()` is a pure read of one snapshot:
 *   - `sampleRecordCount` / `sampleSpeciesNames` come from `countSpeciesTestingRecords()`, the same
 *     predicate the per-species sample badges already use, so the strip and the badge agree;
 *   - `realRecordCount` counts non-`seed-` rows across every record collection plus photos the
 *     keeper added (a `seed-` id is the sample herd's own photo), and custom species or species
 *     carrying a memo the keeper wrote (the seeded sample memo does not count);
 *   - `isPristineWorkspace` is `!hasNonTestingWorkspaceData()` — the predicate `opfsStorage` already
 *     uses to tell sample-only from real use;
 *   - `needsGettingStarted` is true only for a workspace with no records at all, no completed setup
 *     and no onboarded workspace name. A grandfathered sample-only install has
 *     `sampleRecordCount > 0`, and an imported backup sets `workspaceNameOnboarded`, so neither is
 *     re-prompted.
 *
 * Nothing here writes; the caller persists `setupCompletedAt` and `initialWorkspaceMode`.
 */
import { hasNonTestingWorkspaceData } from './backupStatus';

import {
  collectSampleManagedAnimalIds,
  countSpeciesTestingRecords,
  isSampleSpeciesMemo,
  isSameSpecies,
  isSampleTestingId,
  PREDEFINED_SPECIES_PRESETS,
  type InitialWorkspaceMode,
  type WorkspaceSettings,
  type WorkspaceSnapshot,
} from './models';

export type { InitialWorkspaceMode };

/** What the Getting Started screen (and the Home sample strip) needs to decide what to show. */
export interface SetupState {
  /** True when the workspace holds no real records — empty or sample-only. */
  isPristineWorkspace: boolean;
  /** Seeded sample records still present, summed per species the same way the badges count them. */
  sampleRecordCount: number;
  /** Seeded sample animals still present. */
  sampleAnimalCount: number;
  /** Species that currently hold seeded sample records, in profile order. */
  sampleSpeciesNames: string[];
  /** Records the user owns: anything without a `seed-` id, plus real photos and custom species. */
  realRecordCount: number;
  /** True only for a workspace with no records at all that has never completed setup. */
  needsGettingStarted: boolean;
}

const PREDEFINED_SPECIES_LOWER = new Set(
  PREDEFINED_SPECIES_PRESETS.map((preset) => preset.name.trim().toLowerCase())
);

function countNonSeedIds(rows: readonly { id: string }[] | undefined): number {
  return (rows ?? []).filter((row) => !isSampleTestingId(row.id)).length;
}

/**
 * Classifies a snapshot for the first-run experience and the sample-data lifecycle.
 * Pure: no storage access, no clock, no side effects.
 */
export function evaluateSetupState(snapshot: WorkspaceSnapshot): SetupState {
  const sampleManagedIds = collectSampleManagedAnimalIds(snapshot.animals);
  const sampleAnimalCount = snapshot.animals.filter(
    (animal) => isSampleTestingId(animal.id) || sampleManagedIds.has(animal.id)
  ).length;

  const sampleSpeciesNames = snapshot.speciesProfiles
    .filter((profile) => countSpeciesTestingRecords(snapshot, profile.name) > 0)
    .map((profile) => profile.name);
  const sampleRecordCount = sampleSpeciesNames.reduce(
    (total, speciesName) => total + countSpeciesTestingRecords(snapshot, speciesName),
    0
  );

  // A photo the keeper added is real use even when it hangs off a sample animal; only the sample
  // herd's own photos carry `seed-` ids. This is the same rule `hasNonTestingWorkspaceData` uses,
  // so the two answers to "is this workspace pristine?" cannot disagree.
  const realPhotos = (snapshot.animalPhotos ?? []).filter((photo) => !isSampleTestingId(photo.id)).length;
  const customSpecies = snapshot.speciesProfiles.filter(
    (profile) => !PREDEFINED_SPECIES_LOWER.has(profile.name.trim().toLowerCase())
  ).length;
  // A seeded sample species carries a sample memo; only a memo the keeper wrote is their own record.
  const annotatedSpecies = snapshot.speciesProfiles.filter(
    (profile) =>
      (profile.memoText || '').trim().length > 0 &&
      !isSampleSpeciesMemo(profile.name, profile.memoText)
  ).length;

  const realRecordCount =
    snapshot.animals.length -
    sampleAnimalCount +
    countNonSeedIds(snapshot.breedings) +
    countNonSeedIds(snapshot.cages) +
    countNonSeedIds(snapshot.tasks) +
    countNonSeedIds(snapshot.careLogs) +
    countNonSeedIds(snapshot.shows) +
    countNonSeedIds(snapshot.feedBatches) +
    countNonSeedIds(snapshot.feedAllocations) +
    countNonSeedIds(snapshot.ledgerEntries) +
    countNonSeedIds(snapshot.processingLogs) +
    countNonSeedIds(snapshot.youthProjectBooks) +
    countNonSeedIds(snapshot.clientContacts) +
    countNonSeedIds(snapshot.waitlistEntries) +
    countNonSeedIds(snapshot.animalReservations) +
    countNonSeedIds(snapshot.woolHarvests) +
    countNonSeedIds(snapshot.mileageLogs) +
    countNonSeedIds(snapshot.journalEntries) +
    countNonSeedIds(snapshot.judgeClubs) +
    countNonSeedIds(snapshot.judgeAssignments) +
    countNonSeedIds(snapshot.judgeExpenses) +
    realPhotos +
    customSpecies +
    annotatedSpecies;

  const isPristineWorkspace = !hasNonTestingWorkspaceData(snapshot);
  const needsGettingStarted =
    isPristineWorkspace &&
    sampleRecordCount === 0 &&
    !snapshot.settings.setupCompletedAt &&
    !snapshot.settings.workspaceNameOnboarded;

  return {
    isPristineWorkspace,
    sampleRecordCount,
    sampleAnimalCount,
    sampleSpeciesNames,
    realRecordCount,
    needsGettingStarted,
  };}

/** Default name written when the keeper leaves the workspace-name field blank. */
export const DEFAULT_WORKSPACE_NAME = 'My Workspace';

/** True when setup finished, or when a returning or imported workspace was already onboarded. */
export function hasCompletedSetup(settings: WorkspaceSettings): boolean {
  return Boolean(settings.setupCompletedAt?.trim()) || settings.workspaceNameOnboarded === true;
}

/**
 * Counts every sample row in one pass, independent of species: seed rows themselves plus the rows
 * that hang off a seed animal, breeding or feed batch. The global remove action and the strip use
 * this so a sample row under a species that is no longer configured is still counted and removed.
 */
export function countSampleRecords(snapshot: WorkspaceSnapshot): number {
  const managedIds = collectSampleManagedAnimalIds(snapshot.animals);
  const seedAnimalIds = new Set(
    snapshot.animals
      .filter((a) => isSampleTestingId(a.id) || managedIds.has(a.id))
      .map((a) => a.id)
  );
  const seedBreedingIds = new Set(
    snapshot.breedings.filter((b) => isSampleTestingId(b.id)).map((b) => b.id)
  );
  const seedFeedBatchIds = new Set(
    (snapshot.feedBatches ?? []).filter((f) => isSampleTestingId(f.id)).map((f) => f.id)
  );

  let count = snapshot.animals.filter((a) => seedAnimalIds.has(a.id)).length;
  for (const p of snapshot.animalPhotos ?? []) {
    if (isSampleTestingId(p.id) || seedAnimalIds.has(p.animalId)) count += 1;
  }
  for (const c of snapshot.cages) if (isSampleTestingId(c.id)) count += 1;
  for (const b of snapshot.breedings) if (isSampleTestingId(b.id)) count += 1;
  for (const t of snapshot.tasks) {
    if (
      isSampleTestingId(t.id) ||
      (t.linkedAnimalId ? seedAnimalIds.has(t.linkedAnimalId) : false) ||
      (t.linkedBreedingId ? seedBreedingIds.has(t.linkedBreedingId) : false)
    ) {
      count += 1;
    }
  }
  for (const l of snapshot.careLogs) {
    if (isSampleTestingId(l.id) || seedAnimalIds.has(l.animalId)) count += 1;
  }
  for (const s of snapshot.shows) if (isSampleTestingId(s.id)) count += 1;
  for (const f of snapshot.feedBatches ?? []) if (isSampleTestingId(f.id)) count += 1;
  for (const fa of snapshot.feedAllocations ?? []) {
    if (isSampleTestingId(fa.id) || seedFeedBatchIds.has(fa.feedBatchId)) count += 1;
  }
  for (const rows of [
    snapshot.ledgerEntries ?? [],
    snapshot.processingLogs ?? [],
    snapshot.youthProjectBooks ?? [],
    snapshot.clientContacts ?? [],
    snapshot.waitlistEntries ?? [],
    snapshot.animalReservations ?? [],
    snapshot.woolHarvests ?? [],
    snapshot.mileageLogs ?? [],
    snapshot.journalEntries ?? [],
    snapshot.judgeClubs ?? [],
    snapshot.judgeAssignments ?? [],
    snapshot.judgeExpenses ?? [],
  ]) {
    for (const row of rows) if (isSampleTestingId(row.id)) count += 1;
  }
  return count;
}

/**
 * Names of species that still hold sample rows, in profile order, followed by any sample species
 * that is no longer configured. The global remove action folds its per-species purge over this list.
 */
export function collectSampleSpeciesNames(snapshot: WorkspaceSnapshot): string[] {
  const names: string[] = [];
  const seen = new Set<string>();
  const push = (name: string) => {
    const key = name.trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    names.push(name.trim());
  };

  for (const sp of snapshot.speciesProfiles) {
    if (countSpeciesTestingRecords(snapshot, sp.name) > 0) push(sp.name);
  }
  const managedIds = collectSampleManagedAnimalIds(snapshot.animals);
  for (const a of snapshot.animals) {
    if (isSampleTestingId(a.id) || managedIds.has(a.id)) push(a.species);
  }
  for (const b of snapshot.breedings) {
    if (isSampleTestingId(b.id)) push(b.species);
  }
  return names;
}

/** Whether a sample herd fits the device's recommended record budget. */
export interface SampleSizeBudget {
  overBudget: boolean;
  /** Records the sample herd adds beyond the budget; 0 when it fits or no budget exists. */
  excessRecords: number;
  /** One plain sentence when over budget, otherwise undefined. */
  message?: string;
}

/**
 * Compares the sample herd about to be seeded with the device tier's `maxRecommendedRecords`
 * (1,000 / 3,000 / 10,000 / 25,000 / none for Tiers 1–5). The 11-species sample is about 3,700
 * records (3,440 animals), so it is over Tier 1 and Tier 2 and fits Tier 3 up; a phone that would
 * crash is told before it loads. `null` or `undefined` means the tier sets no limit.
 */
export function evaluateSampleSizeBudget(
  sampleRecords: number,
  maxRecommendedRecords: number | null | undefined
): SampleSizeBudget {
  if (!maxRecommendedRecords || maxRecommendedRecords <= 0) {
    return { overBudget: false, excessRecords: 0 };
  }
  const excessRecords = Math.max(0, sampleRecords - maxRecommendedRecords);
  if (excessRecords === 0) return { overBudget: false, excessRecords: 0 };
  return {
    overBudget: true,
    excessRecords,
    message: `This sample herd is about ${sampleRecords.toLocaleString()} records, which is over this device's recommended limit of ${maxRecommendedRecords.toLocaleString()} records.`,
  };
}

/** The settings patch that records a finished Getting Started run. */
export function buildSetupCompletionPatch(choice: {
  workspaceName?: string;
  mode: InitialWorkspaceMode;
  completedAtIso: string;
}): Pick<
  WorkspaceSettings,
  'workspaceName' | 'workspaceNameOnboarded' | 'setupCompletedAt' | 'initialWorkspaceMode'
> {
  const name = (choice.workspaceName || '').replace(/\s+/g, ' ').trim();
  return {
    workspaceName: name || DEFAULT_WORKSPACE_NAME,
    workspaceNameOnboarded: true,
    setupCompletedAt: choice.completedAtIso,
    initialWorkspaceMode: choice.mode,
  };
}

/**
 * Narrows the preset species list to the keeper's selection, keeping the original order. Custom
 * species (anything not a preset) are always kept, and an empty selection keeps every preset so a
 * caller can never strand the workspace without a species to open.
 */
export function selectPresetSpeciesProfiles(
  snapshot: WorkspaceSnapshot,
  selectedNames: readonly string[]
): WorkspaceSnapshot['speciesProfiles'] {
  const wanted = selectedNames.map((name) => name.trim()).filter(Boolean);
  if (wanted.length === 0) return snapshot.speciesProfiles;
  const presetKeys = new Set(
    PREDEFINED_SPECIES_PRESETS.map((preset) => preset.name.trim().toLowerCase())
  );
  return snapshot.speciesProfiles.filter((sp) => {
    if (!presetKeys.has(sp.name.trim().toLowerCase())) return true;
    return wanted.some((name) => isSameSpecies(sp.name, name));
  });
}
