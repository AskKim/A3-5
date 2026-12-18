/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The write and remove plans behind the Storage Stress page, checked against a
 * fake adapter. A run writes each table once, and an older host without the batch methods still
 * works, one row at a time. Neither path may drop a row or touch a row outside the set.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `@app/storageStressRun` only. The adapter is a recording stub, so this suite proves the order and
 * the call count — the one write per table that keeps the cost of a row flat — without a database.
 */

import { describe, expect, it, vi } from 'vitest';
import type { Animal, AnimalPhoto, BreedingRecord, SpeciesProfile } from '../../domain/models';
import { buildStorageStressDataset, storageStressGrowthBatches } from '../../domain/storageStress';
import { removeStressRun, stressRowSetWritten, writeStressRun } from '../storageStressRun';

function row(id: string) {
  return { id } as Animal;
}

function fakeDataset() {
  const built = buildStorageStressDataset('small')!;
  return {
    ...built,
    animals: [row('stress-a-1'), row('stress-a-2')],
    breedings: [{ id: 'stress-b-1' } as BreedingRecord],
    photos: [{ id: 'stress-p-1' } as AnimalPhoto],
    speciesProfile: built.speciesProfile as SpeciesProfile,
  };
}

function recordingAdapter(withBatches: boolean) {
  const calls: string[] = [];
  const progress: number[] = [];
  const adapter = {
    saveSpeciesProfile: async (profile: SpeciesProfile) => {
      calls.push(`species:${profile.id}`);
    },
    saveAnimalsBatch: async (rows: Animal[]) => {
      calls.push(`animals:${rows.length}`);
    },
    saveBreeding: async (breeding: BreedingRecord) => {
      calls.push(`breeding:${breeding.id}`);
    },
    saveBreedingsBatch: async (rows: BreedingRecord[]) => {
      calls.push(`breedings:${rows.length}`);
    },
    saveAnimalPhotosBatch: async (rows: AnimalPhoto[]) => {
      calls.push(`photos:${rows.length}`);
    },
    deleteAnimalPhoto: async (id: string) => {
      calls.push(`delete-photo:${id}`);
    },
    deleteAnimalPhotosBatch: async (ids: string[]) => {
      calls.push(`delete-photos:${ids.length}`);
    },
    deleteAnimalsBatch: async (ids: string[]) => {
      calls.push(`delete-animals:${ids.length}`);
    },
    deleteBreeding: async (id: string) => {
      calls.push(`delete-breeding:${id}`);
    },
    deleteBreedingsBatch: async (ids: string[]) => {
      calls.push(`delete-breedings:${ids.length}`);
    },
    deleteSpeciesProfile: async (id: string) => {
      calls.push(`delete-species:${id}`);
    },
  };
  if (!withBatches) {
    delete (adapter as Partial<typeof adapter>).saveBreedingsBatch;
    delete (adapter as Partial<typeof adapter>).deleteBreedingsBatch;
    delete (adapter as Partial<typeof adapter>).deleteAnimalPhotosBatch;
  }
  return { adapter, calls, progress };
}

describe('writeStressRun', () => {
  it('writes each table once and reports the rows it wrote', async () => {
    const { adapter, calls, progress } = recordingAdapter(true);
    const dataset = fakeDataset();

    const written = await writeStressRun(adapter, dataset, (done) => progress.push(done));

    expect(written).toBe(5);
    expect(calls).toEqual([
      'species:stress-species',
      'animals:2',
      'breedings:1',
      'photos:1',
    ]);
    expect(progress).toEqual([1, 3, 4, 5]);
  });

  it('falls back to one call per litter when the adapter has no batch form', async () => {
    const { adapter, calls } = recordingAdapter(false);
    await writeStressRun(adapter, fakeDataset());
    expect(calls).toContain('breeding:stress-b-1');
    expect(calls).not.toContain('breedings:1');
  });

  it('writes nothing beyond the species row when the set has no animals, litters or photos', async () => {
    const { adapter, calls } = recordingAdapter(true);
    const dataset = { ...fakeDataset(), animals: [], breedings: [], photos: [] };
    const written = await writeStressRun(adapter, dataset);
    expect(written).toBe(1);
    expect(calls).toEqual(['species:stress-species']);
  });
});

describe('stressRowSetWritten', () => {
  it('keeps only the tables whose write finished when a later table fails', () => {
    const dataset = fakeDataset();
    // Profile only (1): a refused animal write leaves no animals, litters or photos.
    expect(stressRowSetWritten(dataset, 1)).toEqual({
      speciesProfile: dataset.speciesProfile,
      animals: [],
      breedings: [],
      photos: [],
    });
    // Profile + animals (3): a refused litter write keeps the animals, not the litter or photo.
    expect(stressRowSetWritten(dataset, 3)).toEqual({
      speciesProfile: dataset.speciesProfile,
      animals: dataset.animals,
      breedings: [],
      photos: [],
    });
    // Profile + animals + litters (4): a refused photo write keeps those tables and no photo.
    expect(stressRowSetWritten(dataset, 4)).toEqual({
      speciesProfile: dataset.speciesProfile,
      animals: dataset.animals,
      breedings: dataset.breedings,
      photos: [],
    });
    expect(stressRowSetWritten(dataset, 0)).toBeNull();
    expect(stressRowSetWritten(dataset, 5)).toEqual({
      speciesProfile: dataset.speciesProfile,
      animals: dataset.animals,
      breedings: dataset.breedings,
      photos: dataset.photos,
    });
  });
});

describe('removeStressRun', () => {
  it('removes each table in one call and reports the rows removed', async () => {
    const { adapter, calls, progress } = recordingAdapter(true);
    const removed = await removeStressRun(
      adapter,
      {
        animalIds: ['stress-a-1', 'stress-a-2'],
        breedingIds: ['stress-b-1'],
        photoIds: ['stress-p-1'],
        profileIds: ['stress-species'],
      },
      (done) => progress.push(done)
    );

    expect(removed).toBe(5);
    // Photos first: they are the bytes.
    expect(calls).toEqual([
      'delete-photos:1',
      'delete-animals:2',
      'delete-breedings:1',
      'delete-species:stress-species',
    ]);
    expect(progress).toEqual([1, 3, 4, 5]);
  });

  it('falls back to one delete per row when the adapter has no batch form', async () => {
    const { adapter, calls } = recordingAdapter(false);
    await removeStressRun(adapter, {
      animalIds: [],
      breedingIds: ['stress-b-1'],
      photoIds: ['stress-p-1'],
      profileIds: [],
    });
    expect(calls).toEqual(['delete-photo:stress-p-1', 'delete-breeding:stress-b-1']);
  });

  it('does nothing and reports zero for an empty selection', async () => {
    const { adapter, calls } = recordingAdapter(true);
    const removed = await removeStressRun(adapter, {
      animalIds: [],
      breedingIds: [],
      photoIds: [],
      profileIds: [],
    });
    expect(removed).toBe(0);
    expect(calls).toEqual([]);
  });
});

describe('removeStressRun at the new largest growth batch', () => {
  it('removes every stress row and leaves keeper rows untouched', async () => {
    const last = storageStressGrowthBatches().at(-1)!;
    expect(last).toMatchObject({ round: 13, animals: 25973, rows: 31168 });
    const sides = (last.rows - last.animals - 1) / 2;
    const animalIds = Array.from(
      { length: last.animals },
      (_, index) => `stress-a-${String(index + 1).padStart(6, '0')}`
    );
    const breedingIds = Array.from(
      { length: sides },
      (_, index) => `stress-b-${String(index + 1).padStart(5, '0')}`
    );
    const photoIds = Array.from(
      { length: sides },
      (_, index) => `stress-p-${String(index + 1).padStart(5, '0')}`
    );
    const tables = {
      animals: new Set(['keeper-a-1', ...animalIds]),
      breedings: new Set(['keeper-b-1', ...breedingIds]),
      photos: new Set(['keeper-p-1', ...photoIds]),
      profiles: new Set(['keeper-species', 'stress-species']),
    };
    const calls: string[] = [];
    const adapter = {
      saveSpeciesProfile: async () => {},
      saveAnimalsBatch: async () => {},
      saveBreeding: async () => {},
      saveAnimalPhotosBatch: async () => {},
      deleteAnimalPhoto: async () => {},
      deleteAnimalPhotosBatch: async (ids: string[]) => {
        calls.push(`photos:${ids.length}`);
        for (const id of ids) tables.photos.delete(id);
      },
      deleteAnimalsBatch: async (ids: string[]) => {
        calls.push(`animals:${ids.length}`);
        for (const id of ids) tables.animals.delete(id);
      },
      deleteBreeding: async () => {},
      deleteBreedingsBatch: async (ids: string[]) => {
        calls.push(`breedings:${ids.length}`);
        for (const id of ids) tables.breedings.delete(id);
      },
      deleteSpeciesProfile: async (id: string) => {
        tables.profiles.delete(id);
      },
    };

    const removed = await removeStressRun(adapter, {
      animalIds,
      breedingIds,
      photoIds,
      profileIds: ['stress-species'],
    });

    expect(removed).toBe(last.rows);
    expect([...tables.animals]).toEqual(['keeper-a-1']);
    expect([...tables.breedings]).toEqual(['keeper-b-1']);
    expect([...tables.photos]).toEqual(['keeper-p-1']);
    expect([...tables.profiles]).toEqual(['keeper-species']);
    expect(calls).toEqual([
      `photos:${sides}`,
      `animals:${last.animals}`,
      `breedings:${sides}`,
    ]);
  });
});

describe('the progress callback is optional', () => {
  it('writes without one', async () => {
    const { adapter } = recordingAdapter(true);
    await expect(writeStressRun(adapter, fakeDataset())).resolves.toBe(5);
    const spy = vi.fn();
    await removeStressRun(
      adapter,
      { animalIds: ['stress-a-1'], breedingIds: [], photoIds: [], profileIds: [] },
      spy
    );
    expect(spy).toHaveBeenCalledWith(1);
  });
});
