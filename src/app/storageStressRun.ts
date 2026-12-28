/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: How a Storage Stress run puts its rows on disk, and how Clear takes them off.
 * Both write one table at a time, so the cost of a run grows with its rows and not with the square
 * of them.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The write half of `StorageStressPage`, kept out of the component so a test can drive the exact
 * sequence the page runs.
 *
 * Why it exists: the browser database is held as one SQLite image in IndexedDB, and every adapter
 * write exports that whole image and stores it again (`persistToDiskLocked`). A per-row loop
 * therefore cost the square of the row count: measured on this tree, one row cost 45 KB at 100 rows
 * and 275 KB at 10,000 through a breeding-per-row loop. A run now issues one write per table — the
 * species row, the animals, the litters, the photos — so the bytes written for one row are flat as
 * the set grows.
 *
 * Order matters: the photos are the largest write and the one a full phone refuses first, so they
 * go last, after every cheap row is safely on disk. A failure there leaves a readable partial set
 * that Clear can remove.
 */

import type { Animal, AnimalPhoto, BreedingRecord, SpeciesProfile } from '../domain/models';
import type { StorageStressRowSet } from '../domain/storageStress';

/** The adapter methods a write needs. The batch forms are used when the host adapter has them. */
interface StressRunWriteAdapter {
  saveSpeciesProfile(profile: SpeciesProfile): Promise<void>;
  saveAnimalsBatch(rows: Animal[]): Promise<void>;
  saveBreeding(row: BreedingRecord): Promise<void>;
  saveBreedingsBatch?(rows: BreedingRecord[]): Promise<void>;
  saveAnimalPhotosBatch(rows: AnimalPhoto[]): Promise<void>;
}

/** The adapter methods a Clear needs. Every batch form is optional, with a per-row fallback. */
interface StressRunRemoveAdapter {
  deleteAnimalPhoto(id: string): Promise<void>;
  deleteAnimalPhotosBatch?(ids: string[]): Promise<void>;
  deleteAnimalsBatch(ids: string[]): Promise<void>;
  deleteBreeding(id: string): Promise<void>;
  deleteBreedingsBatch?(ids: string[]): Promise<void>;
  deleteSpeciesProfile(id: string): Promise<void>;
}

/** Rows done so far, called after each table write. */
type StressRunProgress = (rowsDone: number) => void;

/** The rows Clear removes, by table. */
interface StressRunRowIds {
  readonly animalIds: readonly string[];
  readonly breedingIds: readonly string[];
  readonly photoIds: readonly string[];
  readonly profileIds: readonly string[];
}

/** The live reader's per-collection row cap, repeated here so this pure module imports no storage code. */
const MAX_STRESS_COLLECTION_ROWS = 25_000;

function assertStressRunWithinReadLimits(dataset: StorageStressRowSet): void {
  const collections: ReadonlyArray<readonly [string, number]> = [
    ['animals', dataset.animals.length],
    ['breedings', dataset.breedings.length],
    ['animal_photos', dataset.photos.length],
  ];
  for (const [table, count] of collections) {
    if (count > MAX_STRESS_COLLECTION_ROWS) {
      throw new Error(
        `This herd's ${table} records (${count.toLocaleString('en-US')}) exceed the ${MAX_STRESS_COLLECTION_ROWS.toLocaleString('en-US')} per-collection limit, so it was not opened and nothing was changed. Download a backup or raw database file, then split the herd or remove old ${table} records.`
      );
    }
  }
}

/**
 * Writes one dataset. Four writes at any size, so the cost of a row does not grow with the set.
 * Returns the rows written, which is the same total the page promised before the run.
 *
 * Takes a plain row set, not a preset dataset, so a growth batch writes through the same path as a
 * named size: one code path, one order, one place a failure is named.
 */
export async function writeStressRun(
  adapter: StressRunWriteAdapter,
  dataset: StorageStressRowSet,
  onProgress?: StressRunProgress
): Promise<number> {
  assertStressRunWithinReadLimits(dataset);
  let done = 0;
  const step = (rows: number) => {
    done += rows;
    onProgress?.(done);
  };

  await adapter.saveSpeciesProfile(dataset.speciesProfile);
  step(1);

  if (dataset.animals.length > 0) {
    await adapter.saveAnimalsBatch([...dataset.animals]);
    step(dataset.animals.length);
  }

  if (dataset.breedings.length > 0) {
    if (adapter.saveBreedingsBatch) {
      await adapter.saveBreedingsBatch([...dataset.breedings]);
    } else {
      // Old hosts: correct, only slower. The phone build has the batch form.
      for (const row of dataset.breedings) await adapter.saveBreeding(row);
    }
    step(dataset.breedings.length);
  }

  if (dataset.photos.length > 0) {
    await adapter.saveAnimalPhotosBatch([...dataset.photos]);
    step(dataset.photos.length);
  }

  return done;
}

/**
 * The part of a row set that was really written when `rowsDone` rows were reported by
 * `writeStressRun`, or `null` when the first write (the species profile) did not finish.
 *
 * `writeStressRun` writes one table at a time and never reports a table until its whole write
 * succeeded, so `rowsDone` is a list of exact table boundaries. A refused batch therefore leaves
 * only the tables it already saved in the marked set; a photo write that failed is not counted or
 * named by Clear.
 */
export function stressRowSetWritten(
  dataset: StorageStressRowSet,
  rowsDone: number
): StorageStressRowSet | null {
  if (!Number.isFinite(rowsDone) || rowsDone < 1) return null;
  const afterAnimals = 1 + dataset.animals.length;
  const afterBreedings = afterAnimals + dataset.breedings.length;
  const afterPhotos = afterBreedings + dataset.photos.length;
  return {
    speciesProfile: dataset.speciesProfile,
    animals: rowsDone >= afterAnimals ? [...dataset.animals] : [],
    breedings: rowsDone >= afterBreedings ? [...dataset.breedings] : [],
    photos: rowsDone >= afterPhotos ? [...dataset.photos] : [],
  };
}

/**
 * Removes one run's rows, one write per table, and reports the rows removed. Photos go first: they
 * are the bytes, and a delete refused partway should have already freed the largest rows.
 */
export async function removeStressRun(
  adapter: StressRunRemoveAdapter,
  ids: StressRunRowIds,
  onProgress?: StressRunProgress
): Promise<number> {
  let done = 0;
  const step = (rows: number) => {
    done += rows;
    onProgress?.(done);
  };

  if (ids.photoIds.length > 0) {
    if (adapter.deleteAnimalPhotosBatch) {
      await adapter.deleteAnimalPhotosBatch([...ids.photoIds]);
    } else {
      for (const id of ids.photoIds) await adapter.deleteAnimalPhoto(id);
    }
    step(ids.photoIds.length);
  }

  if (ids.animalIds.length > 0) {
    await adapter.deleteAnimalsBatch([...ids.animalIds]);
    step(ids.animalIds.length);
  }

  if (ids.breedingIds.length > 0) {
    if (adapter.deleteBreedingsBatch) {
      await adapter.deleteBreedingsBatch([...ids.breedingIds]);
    } else {
      for (const id of ids.breedingIds) await adapter.deleteBreeding(id);
    }
    step(ids.breedingIds.length);
  }

  for (const id of ids.profileIds) {
    await adapter.deleteSpeciesProfile(id);
  }
  step(ids.profileIds.length);

  return done;
}
