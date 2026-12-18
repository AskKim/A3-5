/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Plain-word breakdowns of a species' records, such as "2 rabbits, 1 breeding,
 * 1 chore", for the clear-data buttons and prompts. Loaded with the species dashboard, not the
 * entry screen, so the breakdown wording does not grow the startup bundle.
 * PART 2 — FOR AI / DEVELOPERS: Per-kind all/testing/non-testing counts; non-testing is the exact
 * complement of testing, and the totals match the count helpers in models/helpers.
 */

import type { WorkspaceSnapshot } from './models';
import {
  collectSampleManagedAnimalIds,
  isSameSpecies,
  isSampleTestingId,
  pluralizeSpeciesLabel,
} from './models/helpers';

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
): { all: SpeciesRecordBreakdown; testing: SpeciesRecordBreakdown } {
  const sampleManagedIds = collectSampleManagedAnimalIds(snapshot.animals);
  const seedAnimalIds = new Set(
    snapshot.animals
      .filter((a) => isSameSpecies(a.species, speciesName) && sampleManagedIds.has(a.id))
      .map((a) => a.id)
  );
  const seedBreedingIds = new Set(
    snapshot.breedings
      .filter((b) => isSameSpecies(b.species, speciesName) && isSampleTestingId(b.id))
      .map((b) => b.id)
  );
  const seedFeedBatchIds = new Set(
    (snapshot.feedBatches ?? [])
      .filter((f) => isSameSpecies(f.species, speciesName) && isSampleTestingId(f.id))
      .map((f) => f.id)
  );

  const allCounts: Omit<SpeciesRecordBreakdown, 'total'> = {
    animals: snapshot.animals.filter((a) => isSameSpecies(a.species, speciesName)).length,
    breedings: snapshot.breedings.filter((b) => isSameSpecies(b.species, speciesName)).length,
    chores: snapshot.tasks.filter((t) => isSameSpecies(t.species, speciesName)).length,
    photos: (snapshot.animalPhotos ?? []).filter((p) =>
      isSameSpecies(p.species, speciesName)
    ).length,
    cages: snapshot.cages.filter((c) => isSameSpecies(c.species, speciesName)).length,
    careLogs: snapshot.careLogs.filter((l) => isSameSpecies(l.species, speciesName)).length,
    shows: snapshot.shows.filter((s) => isSameSpecies(s.species, speciesName)).length,
    feedBatches: (snapshot.feedBatches ?? []).filter((f) =>
      isSameSpecies(f.species, speciesName)
    ).length,
    feedAllocations: (snapshot.feedAllocations ?? []).filter((fa) =>
      isSameSpecies(fa.species, speciesName)
    ).length,
    ledgerEntries: (snapshot.ledgerEntries ?? []).filter((le) =>
      isSameSpecies(le.species, speciesName)
    ).length,
    processingLogs: (snapshot.processingLogs ?? []).filter((pl) =>
      isSameSpecies(pl.species, speciesName)
    ).length,
    youthProjectBooks: (snapshot.youthProjectBooks ?? []).filter((yp) =>
      isSameSpecies(yp.species, speciesName)
    ).length,
    clientContacts: (snapshot.clientContacts ?? []).filter((cc) =>
      isSameSpecies(cc.species, speciesName)
    ).length,
    waitlistEntries: (snapshot.waitlistEntries ?? []).filter((wl) =>
      isSameSpecies(wl.species, speciesName)
    ).length,
    animalReservations: (snapshot.animalReservations ?? []).filter((ar) =>
      isSameSpecies(ar.species, speciesName)
    ).length,
    woolHarvests: (snapshot.woolHarvests ?? []).filter((wh) =>
      isSameSpecies(wh.species, speciesName)
    ).length,
    mileageLogs: (snapshot.mileageLogs ?? []).filter((ml) =>
      isSameSpecies(ml.species, speciesName)
    ).length,
    journalEntries: (snapshot.journalEntries ?? []).filter((je) =>
      isSameSpecies(je.species, speciesName)
    ).length,
    judgeClubs: (snapshot.judgeClubs ?? []).filter((jc) =>
      isSameSpecies(jc.species, speciesName)
    ).length,
    judgeAssignments: (snapshot.judgeAssignments ?? []).filter((ja) =>
      isSameSpecies(ja.species, speciesName)
    ).length,
    judgeExpenses: (snapshot.judgeExpenses ?? []).filter((jx) =>
      isSameSpecies(jx.species, speciesName)
    ).length,
  };

  const testingCounts: Omit<SpeciesRecordBreakdown, 'total'> = {
    // Only the sample animals the purge will actually remove: an animal the keeper has saved is
    // theirs, so it is not counted here and the "Remove N sample records" number stays true.
    animals: seedAnimalIds.size,
    breedings: seedBreedingIds.size,
    chores: snapshot.tasks.filter(
      (t) =>
        isSameSpecies(t.species, speciesName) &&
        (isSampleTestingId(t.id) ||
          seedAnimalIds.has(t.linkedAnimalId) ||
          seedBreedingIds.has(t.linkedBreedingId))
    ).length,
    photos: (snapshot.animalPhotos ?? []).filter(
      (p) =>
        isSameSpecies(p.species, speciesName) &&
        (isSampleTestingId(p.id) || seedAnimalIds.has(p.animalId))
    ).length,
    cages: snapshot.cages.filter(
      (c) => isSameSpecies(c.species, speciesName) && isSampleTestingId(c.id)
    ).length,
    careLogs: snapshot.careLogs.filter(
      (l) =>
        isSameSpecies(l.species, speciesName) &&
        (isSampleTestingId(l.id) || seedAnimalIds.has(l.animalId))
    ).length,
    shows: snapshot.shows.filter(
      (s) => isSameSpecies(s.species, speciesName) && isSampleTestingId(s.id)
    ).length,
    feedBatches: seedFeedBatchIds.size,
    feedAllocations: (snapshot.feedAllocations ?? []).filter(
      (fa) =>
        isSameSpecies(fa.species, speciesName) &&
        (isSampleTestingId(fa.id) || seedFeedBatchIds.has(fa.feedBatchId))
    ).length,
    ledgerEntries: (snapshot.ledgerEntries ?? []).filter(
      (le) => isSameSpecies(le.species, speciesName) && isSampleTestingId(le.id)
    ).length,
    processingLogs: (snapshot.processingLogs ?? []).filter(
      (pl) => isSameSpecies(pl.species, speciesName) && isSampleTestingId(pl.id)
    ).length,
    youthProjectBooks: (snapshot.youthProjectBooks ?? []).filter(
      (yp) => isSameSpecies(yp.species, speciesName) && isSampleTestingId(yp.id)
    ).length,
    clientContacts: (snapshot.clientContacts ?? []).filter(
      (cc) => isSameSpecies(cc.species, speciesName) && isSampleTestingId(cc.id)
    ).length,
    waitlistEntries: (snapshot.waitlistEntries ?? []).filter(
      (wl) => isSameSpecies(wl.species, speciesName) && isSampleTestingId(wl.id)
    ).length,
    animalReservations: (snapshot.animalReservations ?? []).filter(
      (ar) => isSameSpecies(ar.species, speciesName) && isSampleTestingId(ar.id)
    ).length,
    woolHarvests: (snapshot.woolHarvests ?? []).filter(
      (wh) => isSameSpecies(wh.species, speciesName) && isSampleTestingId(wh.id)
    ).length,
    mileageLogs: (snapshot.mileageLogs ?? []).filter(
      (ml) => isSameSpecies(ml.species, speciesName) && isSampleTestingId(ml.id)
    ).length,
    journalEntries: (snapshot.journalEntries ?? []).filter(
      (je) => isSameSpecies(je.species, speciesName) && isSampleTestingId(je.id)
    ).length,
    judgeClubs: (snapshot.judgeClubs ?? []).filter(
      (jc) => isSameSpecies(jc.species, speciesName) && isSampleTestingId(jc.id)
    ).length,
    judgeAssignments: (snapshot.judgeAssignments ?? []).filter(
      (ja) => isSameSpecies(ja.species, speciesName) && isSampleTestingId(ja.id)
    ).length,
    judgeExpenses: (snapshot.judgeExpenses ?? []).filter(
      (jx) => isSameSpecies(jx.species, speciesName) && isSampleTestingId(jx.id)
    ).length,
  };

  return {
    all: { ...allCounts, total: sumBreakdownCounts(allCounts) },
    testing: { ...testingCounts, total: sumBreakdownCounts(testingCounts) },
  };
}

/**
 * Breaks down the records of one species by plain-word kind, for `all`, `testing` (sample) or
 * `non-testing` (keeper / imported) records. Non-testing counts are strictly complementary to the
 * sample counts, so the parts always add up to the total.
 */
export function countSpeciesRecordBreakdown(
  snapshot: WorkspaceSnapshot,
  speciesName: string,
  mode: SpeciesRecordBreakdownMode = 'all'
): SpeciesRecordBreakdown {
  const { all, testing } = buildSpeciesRecordBreakdowns(snapshot, speciesName);
  if (mode === 'all') return all;
  if (mode === 'testing') return testing;
  const nonTestingCounts = Object.fromEntries(
    (Object.keys(testing) as (keyof SpeciesRecordBreakdown)[])
      .filter((key) => key !== 'total')
      .map((key) => [key, Math.max(0, (all[key] as number) - (testing[key] as number))])
  ) as unknown as Omit<SpeciesRecordBreakdown, 'total'>;
  return { ...nonTestingCounts, total: sumBreakdownCounts(nonTestingCounts) };
}

/**
 * Formats a species record breakdown in plain keeper words, e.g. "2 rabbits, 1 breeding, 1 chore".
 */
export function formatSpeciesRecordBreakdown(
  breakdown: SpeciesRecordBreakdown,
  speciesName: string
): string {
  const singular = (speciesName || 'animal').trim().toLowerCase() || 'animal';
  const plural = pluralizeSpeciesLabel(singular);
  const parts: Array<[number, string, string]> = [
    [breakdown.animals, singular, plural],
    [breakdown.breedings, 'breeding', 'breedings'],
    [breakdown.chores, 'chore', 'chores'],
    [breakdown.photos, 'photo', 'photos'],
    [breakdown.cages, 'cage', 'cages'],
    [breakdown.careLogs, 'care log', 'care logs'],
    [breakdown.shows, 'show', 'shows'],
    [breakdown.feedBatches, 'feed batch', 'feed batches'],
    [breakdown.feedAllocations, 'feed allocation', 'feed allocations'],
    [breakdown.ledgerEntries, 'ledger entry', 'ledger entries'],
    [breakdown.processingLogs, 'processing entry', 'processing entries'],
    [breakdown.youthProjectBooks, 'project book', 'project books'],
    [breakdown.clientContacts, 'client contact', 'client contacts'],
    [breakdown.waitlistEntries, 'waitlist entry', 'waitlist entries'],
    [breakdown.animalReservations, 'reservation', 'reservations'],
    [breakdown.woolHarvests, 'wool harvest', 'wool harvests'],
    [breakdown.mileageLogs, 'mileage log', 'mileage logs'],
    [breakdown.journalEntries, 'journal entry', 'journal entries'],
    [breakdown.judgeClubs, 'judge club', 'judge clubs'],
    [breakdown.judgeAssignments, 'judge assignment', 'judge assignments'],
    [breakdown.judgeExpenses, 'judge expense', 'judge expenses'],
  ];
  const words = parts
    .filter(([count]) => count > 0)
    .map(([count, one, many]) => `${count} ${count === 1 ? one : many}`);
  return words.length > 0 ? words.join(', ') : 'no records';
}

/**
 * Counts how many seeded sample/testing records currently exist for `speciesName`
 * (including any photos, care logs, or chores attached to seeded animals/breedings).
 */
export function countSpeciesTestingRecords(
  snapshot: WorkspaceSnapshot,
  speciesName: string
): number {
  return countSpeciesRecordBreakdown(snapshot, speciesName, 'testing').total;
}

/**
 * Counts the unedited sample animals for `speciesName` — the animal part of
 * `countSpeciesTestingRecords`, so a sentence can say how many records are animals.
 */
export function countSpeciesTestingAnimals(
  snapshot: WorkspaceSnapshot,
  speciesName: string
): number {
  const sampleManagedIds = collectSampleManagedAnimalIds(snapshot.animals);
  return snapshot.animals.filter(
    (a) => isSameSpecies(a.species, speciesName) && sampleManagedIds.has(a.id)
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
