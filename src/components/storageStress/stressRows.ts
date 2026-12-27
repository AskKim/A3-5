/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Gather and merge the stress rows from the snapshot, the last fixed run and every growth batch.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/StorageStressPage.tsx` (R10(a)); the run hook uses these for Export, Clear and the marked count.
 */

import {
  isStorageStressAnimal,
  isStorageStressBreeding,
  isStorageStressPhoto,
  isStorageStressSpeciesProfile,
  type StorageStressRowSet,
} from '@domain/storageStress';
import type {
  Animal,
  AnimalPhoto,
  BreedingRecord,
  WorkspaceSnapshot,
} from '../../domain/models';

/** The dataset's rows as the tables they belong to, for write and delete alike. */
export interface StressRows {
  readonly animals: readonly Animal[];
  readonly breedings: readonly BreedingRecord[];
  readonly photos: readonly AnimalPhoto[];
}

export function rowsFromDataset(dataset: StorageStressRowSet): StressRows {
  return {
    animals: dataset.animals.filter(isStorageStressAnimal),
    breedings: dataset.breedings.filter(isStorageStressBreeding),
    photos: dataset.photos.filter(isStorageStressPhoto),
  };
}

/** Rows the live snapshot already holds for this tool, gathered for Export and Clear. */
export function rowsFromSnapshot(snapshot: WorkspaceSnapshot | null): StressRows {
  if (!snapshot) return { animals: [], breedings: [], photos: [] };
  return {
    animals: snapshot.animals.filter(isStorageStressAnimal),
    breedings: snapshot.breedings.filter(isStorageStressBreeding),
    photos: (snapshot.animalPhotos ?? []).filter(isStorageStressPhoto),
  };
}

/**
 * Every marked row this page can name: the snapshot's, the last fixed run's, and every growth
 * batch's. A growth run writes through the adapter, so the snapshot the page was handed may not hold
 * its later batches yet; without them Clear would leave rows behind.
 */
export function gatherStressRows(
  snapshot: WorkspaceSnapshot | null,
  lastDataset: StorageStressRowSet | null,
  edgeDatasets: readonly StorageStressRowSet[]
): StressRows {
  let merged = rowsFromSnapshot(snapshot);
  if (lastDataset) merged = mergeRows(merged, rowsFromDataset(lastDataset));
  for (const dataset of edgeDatasets) merged = mergeRows(merged, rowsFromDataset(dataset));
  return merged;
}

/** The marked species-profile ids Clear removes, from the same three sources. */
export function gatherStressProfileIds(
  snapshot: WorkspaceSnapshot | null,
  lastDataset: StorageStressRowSet | null,
  edgeDatasets: readonly StorageStressRowSet[]
): string[] {
  const ids: string[] = (snapshot?.speciesProfiles ?? [])
    .filter(isStorageStressSpeciesProfile)
    .map((row) => row.id);
  for (const dataset of [lastDataset, ...edgeDatasets]) {
    if (!dataset || !isStorageStressSpeciesProfile(dataset.speciesProfile)) continue;
    const id = dataset.speciesProfile.id;
    if (!ids.includes(id)) ids.push(id);
  }
  return ids;
}

export function mergeRows(primary: StressRows, extra: StressRows): StressRows {
  const seenAnimals = new Set(primary.animals.map((row) => row.id));
  const seenBreedings = new Set(primary.breedings.map((row) => row.id));
  const seenPhotos = new Set(primary.photos.map((row) => row.id));
  return {
    animals: [
      ...primary.animals,
      ...extra.animals.filter((row) => !seenAnimals.has(row.id)),
    ],
    breedings: [
      ...primary.breedings,
      ...extra.breedings.filter((row) => !seenBreedings.has(row.id)),
    ],
    photos: [...primary.photos, ...extra.photos.filter((row) => !seenPhotos.has(row.id))],
  };
}
