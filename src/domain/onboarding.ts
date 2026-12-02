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
 *   - `realRecordCount` counts non-`seed-` rows across every record collection plus photos that do
 *     not belong to a sample animal, and custom or annotated species profiles;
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
  countSpeciesTestingRecords,
  isSampleTestingId,
  PREDEFINED_SPECIES_PRESETS,
  type InitialWorkspaceMode,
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
  const sampleAnimalIds = new Set(
    snapshot.animals.filter((animal) => isSampleTestingId(animal.id)).map((animal) => animal.id)
  );
  const sampleAnimalCount = sampleAnimalIds.size;

  const sampleSpeciesNames = snapshot.speciesProfiles
    .filter((profile) => countSpeciesTestingRecords(snapshot, profile.name) > 0)
    .map((profile) => profile.name);
  const sampleRecordCount = sampleSpeciesNames.reduce(
    (total, speciesName) => total + countSpeciesTestingRecords(snapshot, speciesName),
    0
  );

  const realPhotos = (snapshot.animalPhotos ?? []).filter(
    (photo) => !isSampleTestingId(photo.id) && !sampleAnimalIds.has(photo.animalId)
  ).length;
  const customSpecies = snapshot.speciesProfiles.filter(
    (profile) => !PREDEFINED_SPECIES_LOWER.has(profile.name.trim().toLowerCase())
  ).length;
  const annotatedSpecies = snapshot.speciesProfiles.filter(
    (profile) => (profile.memoText || '').trim().length > 0
  ).length;

  const realRecordCount =
    countNonSeedIds(snapshot.animals) +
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
  };
}
