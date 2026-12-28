/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Gentle reminders about sample data. On Home they name each species that
 * holds real records beside sample animals; before a backup or export they say that sample animals
 * will be in it. They never block anything.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure @domain: reads a `WorkspaceSnapshot` and counts rows, so both the Home strip and the
 * import/export hub render the same numbers. No DOM, no storage, no clock.
 *
 * The nudges are advisory only. The one hard rule lives in `sampleDataPurge.ts` — a real animal
 * never keeps a sample animal as sire or dam.
 */

import {
  collectSampleManagedAnimalIds,
  isSampleTestingId,
  isSameSpecies,
  type WorkspaceSnapshot,
} from './models';

interface SampleDataNudgeRow {
  speciesName: string;
  /** Seeded `seed-` animals in this species. */
  sampleAnimalCount: number;
  /** Real (and imported) animals in this species. */
  realAnimalCount: number;
  /** Every real record in this species: animals, breedings, chores, cages, care logs and shows. */
  realRecordCount: number;
}

interface SampleDataNudgeState {
  /** Species that hold both sample animals and real records. */
  rows: SampleDataNudgeRow[];
  /** Sample animals in the whole workspace, across every species. */
  sampleAnimalCount: number;
  /** Real records that sit beside sample animals, summed over `rows`. */
  realRecordCountBesideSamples: number;
  /**
   * Changes whenever the counts change, so a dismissal sticks for one set of numbers only and a
   * later purge or import brings the nudge back.
   */
  dismissKey: string;
  /** Rows the sample-data removal deletes, so the confirm can name them. */
  removalCounts: { animals: number; breedings: number; tasks: number; photos: number };
}

function countRealRecordsInSpecies(
  snapshot: WorkspaceSnapshot,
  speciesName: string,
  sampleManagedIds: Set<string>
): number {
  const countSampleRows = (rows: readonly { id: string; species?: string }[] | undefined): number =>
    (rows ?? []).filter(
      (row) =>
        isSameSpecies(row.species ?? '', speciesName) &&
        !isSampleTestingId(row.id) &&
        !sampleManagedIds.has(row.id)
    ).length;

  return (
    countSampleRows(snapshot.animals) +
    countSampleRows(snapshot.breedings) +
    countSampleRows(snapshot.tasks) +
    countSampleRows(snapshot.cages) +
    countSampleRows(snapshot.careLogs) +
    countSampleRows(snapshot.shows)
  );
}

/** Plain-word list of what sample-data removal deletes, e.g. "3 sample animals, 1 breeding". */
export function formatSampleDataRemoval(counts: {
  animals: number;
  breedings: number;
  tasks: number;
  photos: number;
}): string {
  const parts: string[] = [];
  const add = (count: number, label: string) => {
    if (count > 0) parts.push(`${count.toLocaleString()} ${label}${count === 1 ? '' : 's'}`);
  };
  add(counts.animals, 'sample animal');
  add(counts.breedings, 'breeding');
  add(counts.tasks, 'task');
  add(counts.photos, 'photo');
  return parts.length < 2
    ? parts[0] ?? 'no sample data'
    : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/** Classifies sample animals against the real records beside them. Pure. */
export function evaluateSampleDataNudges(snapshot: WorkspaceSnapshot): SampleDataNudgeState {
  const sampleManagedIds = collectSampleManagedAnimalIds(snapshot.animals);
  const rows: SampleDataNudgeRow[] = [];
  let sampleAnimalCount = 0;

  for (const profile of snapshot.speciesProfiles) {
    const speciesName = profile.name;
    const sampleAnimalCountInSpecies = snapshot.animals.filter(
      (animal) => isSameSpecies(animal.species, speciesName) && sampleManagedIds.has(animal.id)
    ).length;
    sampleAnimalCount += sampleAnimalCountInSpecies;
    if (sampleAnimalCountInSpecies === 0) continue;

    const realAnimalCount = snapshot.animals.filter(
      (animal) =>
        isSameSpecies(animal.species, speciesName) &&
        !isSampleTestingId(animal.id) &&
        !sampleManagedIds.has(animal.id)
    ).length;
    const realRecordCount = countRealRecordsInSpecies(snapshot, speciesName, sampleManagedIds);
    if (realRecordCount === 0) continue;

    rows.push({ speciesName, sampleAnimalCount: sampleAnimalCountInSpecies, realAnimalCount, realRecordCount });
  }

  const realRecordCountBesideSamples = rows.reduce((total, row) => total + row.realRecordCount, 0);
  const dismissKey = [
    sampleAnimalCount,
    ...rows.map((row) => `${row.speciesName.trim().toLowerCase()}:${row.realRecordCount}`),
  ].join('|');
  const seedCount = (items: readonly { id: string }[] | undefined) =>
    (items || []).filter((row) => isSampleTestingId(row.id)).length;
  const removalCounts = {
    animals: seedCount(snapshot.animals),
    breedings: seedCount(snapshot.breedings),
    tasks: seedCount(snapshot.tasks),
    photos: seedCount(snapshot.animalPhotos),
  };

  return { rows, sampleAnimalCount, realRecordCountBesideSamples, dismissKey, removalCounts };
}
