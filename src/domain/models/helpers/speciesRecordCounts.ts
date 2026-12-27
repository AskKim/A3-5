/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Per-species record counts and their all/testing/non-testing breakdown types.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/models/helpers.ts` (R10(a)); the barrel re-exports them.
 */

import type { WorkspaceSnapshot } from '../ledgerAndModules';
import { isSameSpecies } from './displayText';
import { collectSampleManagedAnimalIds, isSampleTestingId } from './sampleData';

/** Per-kind record counts for one species, used by the species dashboard and count helpers. */
export type SpeciesRecordBreakdown = {
  animals: number;
  breedings: number;
  chores: number;
  photos: number;
  cages: number;
  careLogs: number;
  shows: number;
  feedBatches: number;
  feedAllocations: number;
  ledgerEntries: number;
  processingLogs: number;
  youthProjectBooks: number;
  clientContacts: number;
  waitlistEntries: number;
  animalReservations: number;
  woolHarvests: number;
  mileageLogs: number;
  journalEntries: number;
  judgeClubs: number;
  judgeAssignments: number;
  judgeExpenses: number;
  total: number;
};

export type SpeciesRecordBreakdownMode = 'all' | 'testing' | 'non-testing';

function sumBreakdownCounts(counts: Omit<SpeciesRecordBreakdown, 'total'>): number {
  return Object.values(counts).reduce((sum, count) => sum + count, 0);
}

function buildSpeciesRecordBreakdowns(
  snapshot: WorkspaceSnapshot,
  speciesName: string
): {
  all: SpeciesRecordBreakdown;
  testing: SpeciesRecordBreakdown;
  nonTesting: SpeciesRecordBreakdown;
} {
  const sampleManagedIds = collectSampleManagedAnimalIds(snapshot.animals);
  // Keeper animals still linked to a sample parent survive both sample and non-testing purges.
  const managedNonSeedAnimals = snapshot.animals.filter(
    (a) =>
      isSameSpecies(a.species, speciesName) &&
      !isSampleTestingId(a.id) &&
      sampleManagedIds.has(a.id)
  ).length;
  const ofSpecies = (items?: readonly { species?: string }[]) =>
    (items ?? []).filter((item) => isSameSpecies(item.species, speciesName)).length;
  const ofTesting = (items?: readonly { id?: string; species?: string }[]) =>
    (items ?? []).filter(
      (item) => isSameSpecies(item.species, speciesName) && isSampleTestingId(item.id)
    ).length;

  const source = snapshot as unknown as Record<
    string,
    readonly { id?: string; species?: string }[] | undefined
  >;
  const allKeys = [
    'animals',
    'breedings',
    'chores',
    'photos',
    'cages',
    'careLogs',
    'shows',
    'feedBatches',
    'feedAllocations',
    'ledgerEntries',
    'processingLogs',
    'youthProjectBooks',
    'clientContacts',
    'waitlistEntries',
    'animalReservations',
    'woolHarvests',
    'mileageLogs',
    'journalEntries',
    'judgeClubs',
    'judgeAssignments',
    'judgeExpenses',
  ] as const;
  const allCounts = {} as Omit<SpeciesRecordBreakdown, 'total'>;
  const testingCounts = {} as Omit<SpeciesRecordBreakdown, 'total'>;
  const nonTestingCounts = {} as Omit<SpeciesRecordBreakdown, 'total'>;
  for (const key of allKeys) {
    const field = key === 'chores' ? 'tasks' : key === 'photos' ? 'animalPhotos' : key;
    allCounts[key] = ofSpecies(source[field]);
    // Only `seed-` rows are removed by the sample purge; keeper rows attached to them stay.
    testingCounts[key] = ofTesting(source[field]);
    const nonTesting = Math.max(0, allCounts[key] - testingCounts[key]);
    nonTestingCounts[key] =
      key === 'animals' ? Math.max(0, nonTesting - managedNonSeedAnimals) : nonTesting;
  }

  return {
    all: { ...allCounts, total: sumBreakdownCounts(allCounts) },
    testing: { ...testingCounts, total: sumBreakdownCounts(testingCounts) },
    nonTesting: { ...nonTestingCounts, total: sumBreakdownCounts(nonTestingCounts) },
  };
}

/**
 * Breaks down the records of one species by plain-word kind, for `all`, `testing` (sample rows the
 * sample purge removes) or `non-testing` (keeper / imported rows the non-testing purge removes).
 * A keeper animal still linked to a sample parent survives both purges, so neither removal count
 * includes it.
 */
export function countSpeciesRecordBreakdown(
  snapshot: WorkspaceSnapshot,
  speciesName: string,
  mode: SpeciesRecordBreakdownMode = 'all'
): SpeciesRecordBreakdown {
  const { all, testing, nonTesting } = buildSpeciesRecordBreakdowns(snapshot, speciesName);
  if (mode === 'all') return all;
  if (mode === 'testing') return testing;
  return nonTesting;
}

/**
 * Counts the seeded `seed-` rows sample cleanup removes for `speciesName`. Keeper rows that stay,
 * even when attached to a sample row, are not counted here.
 */
export function countSpeciesTestingRecords(
  snapshot: WorkspaceSnapshot,
  speciesName: string
): number {
  return countSpeciesRecordBreakdown(snapshot, speciesName, 'testing').total;
}

/**
 * Counts the seeded sample animals sample cleanup removes for `speciesName` (edited ones included)
 * — the animal part of `countSpeciesTestingRecords`.
 */
export function countSpeciesTestingAnimals(
  snapshot: WorkspaceSnapshot,
  speciesName: string
): number {
  return snapshot.animals.filter(
    (a) => isSameSpecies(a.species, speciesName) && isSampleTestingId(a.id)
  ).length;
}

/**
 * Counts all records scoped to `speciesName`.
 */
export function countAllSpeciesRecords(
  snapshot: WorkspaceSnapshot,
  speciesName: string
): number {
  return countSpeciesRecordBreakdown(snapshot, speciesName, 'all').total;
}

/**
 * Counts non-testing (real / imported / user-entered) records scoped to `speciesName`,
 * strictly complementary to `countSpeciesTestingRecords`.
 */
export function countSpeciesNonTestingRecords(
  snapshot: WorkspaceSnapshot,
  speciesName: string
): number {
  return countSpeciesRecordBreakdown(snapshot, speciesName, 'non-testing').total;
}
