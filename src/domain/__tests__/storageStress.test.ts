/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Admin storage-stress generator: the same seed gives the same rows, the counts match the button,
 * and Clear removes only marked rows.
 */

import { describe, expect, it } from 'vitest';
import {
  STORAGE_STRESS_GROWTH,
  STORAGE_STRESS_PRESETS,
  STRESS_ID_PREFIX,
  STRESS_SPECIES,
  buildStorageStressDataset,
  buildStorageStressGrowthDataset,
  classifyStorageStressFailure,
  clearStorageStressRows,
  countClearableRows,
  countKeeperRowsInStressWorkspace,
  countStorageStressRows,
  findStorageStressPreset,
  formatDeviceLine,
  isStorageStressRowId,
  selectStorageStressIds,
  selectStorageStressWorkspace,
  storageStressGrowthBatches,
  storageStressGrowthTotalRows,
} from '../storageStress';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from './testFixtures';

const small = () => buildStorageStressDataset('small');

describe('storage stress generator', () => {
  it('gives the same rows for the same seed', () => {
    const first = buildStorageStressDataset('small');
    const second = buildStorageStressDataset('small');
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    expect(second?.animals).toEqual(first?.animals);
    expect(second?.breedings).toEqual(first?.breedings);
    expect(second?.photos).toEqual(first?.photos);
  });

  it('gives different rows for a different seed', () => {
    const seeded = buildStorageStressDataset('small', 999);
    expect(seeded?.animals[0]?.name).not.toEqual(small()?.animals[0]?.name);
  });

  it('writes the counts each button promises', () => {
    for (const preset of STORAGE_STRESS_PRESETS) {
      const dataset = buildStorageStressDataset(preset.id);
      expect(dataset).not.toBeNull();
      expect(dataset?.animals.length).toBe(preset.counts.animals);
      expect(dataset?.breedings.length).toBe(preset.counts.breedings);
      expect(dataset?.photos.length).toBe(preset.counts.photos);
      expect(dataset?.counts).toEqual(preset.counts);
      expect(countStorageStressRows(dataset!)).toBe(
        preset.counts.animals + preset.counts.breedings + preset.counts.photos + 1
      );
    }
  });

  it('counts rows the way Clear counts them, so the page never prints two totals', () => {
    for (const preset of STORAGE_STRESS_PRESETS) {
      const dataset = buildStorageStressDataset(preset.id)!;
      const marked = selectStorageStressIds(
        makeEmptySnapshot({
          animals: [...dataset.animals],
          breedings: [...dataset.breedings],
          animalPhotos: [...dataset.photos],
          speciesProfiles: [...makeEmptySnapshot().speciesProfiles, dataset.speciesProfile],
        })
      );
      const clearable =
        marked.animalIds.length + marked.breedingIds.length + marked.photoIds.length + marked.profileIds.length;
      expect(countStorageStressRows(dataset)).toBe(clearable);
    }
  });

  it('puts three weigh-ins in every breeding, so the weigh-in count is real', () => {
    const dataset = small();
    const weighIns = (dataset?.breedings ?? []).reduce(
      (total, row) => total + (row.litterWeightMilestones?.length ?? 0),
      0
    );
    expect(weighIns).toBe(dataset?.counts.weighIns);
  });

  it('marks every row with the id prefix and the stress species', () => {
    const dataset = small();
    for (const row of dataset?.animals ?? []) {
      expect(isStorageStressRowId(row.id)).toBe(true);
      expect(row.species).toBe(STRESS_SPECIES);
    }
    for (const row of dataset?.breedings ?? []) {
      expect(isStorageStressRowId(row.id)).toBe(true);
      expect(row.species).toBe(STRESS_SPECIES);
    }
    for (const row of dataset?.photos ?? []) {
      expect(isStorageStressRowId(row.id)).toBe(true);
      expect(row.species).toBe(STRESS_SPECIES);
    }
    expect(isStorageStressRowId(dataset?.speciesProfile.id ?? '')).toBe(true);
  });

  it('rejects an id this build does not carry', () => {
    expect(buildStorageStressDataset('huge')).toBeNull();
    expect(findStorageStressPreset('huge')).toBeNull();
  });
});

describe('storage stress clear', () => {
  const dataset = small()!;

  function snapshotWithKeeperRows() {
    const keeperRabbit = makeAnimal('keeper-rabbit');
    const keeperStressSpecies = makeAnimal('keeper-stress-species', { species: STRESS_SPECIES });
    return makeEmptySnapshot({
      animals: [keeperRabbit, keeperStressSpecies, ...dataset.animals],
      animalPhotos: [...dataset.photos],
      breedings: [...dataset.breedings],
      speciesProfiles: [makeSpeciesProfile('Rabbit'), dataset.speciesProfile],
    });
  }

  it('selects only the marked ids', () => {
    const ids = selectStorageStressIds(snapshotWithKeeperRows());
    expect(ids.animalIds).toEqual(dataset.animals.map((row) => row.id));
    expect(ids.breedingIds).toEqual(dataset.breedings.map((row) => row.id));
    expect(ids.photoIds).toEqual(dataset.photos.map((row) => row.id));
    expect(ids.profileIds).toEqual([dataset.speciesProfile.id]);
  });

  it('removes exactly the marked rows and keeps every keeper row', () => {
    const cleared = clearStorageStressRows(snapshotWithKeeperRows());
    expect(cleared.animals.map((row) => row.id)).toEqual([
      'keeper-rabbit',
      'keeper-stress-species',
    ]);
    expect(cleared.breedings).toEqual([]);
    expect(cleared.animalPhotos).toEqual([]);
    expect(cleared.speciesProfiles.map((row) => row.name)).toEqual(['Rabbit']);
  });

  it('counts keeper rows in the stress species and ignores marked ones', () => {
    expect(countKeeperRowsInStressWorkspace(snapshotWithKeeperRows())).toBe(1);
    expect(
      countKeeperRowsInStressWorkspace(makeEmptySnapshot({ animals: [...dataset.animals] }))
    ).toBe(0);
  });

  it('exports only the stress workspace', () => {
    const stressOnly = selectStorageStressWorkspace(snapshotWithKeeperRows());
    expect(stressOnly.animals).toHaveLength(dataset.animals.length);
    expect(stressOnly.breedings).toHaveLength(dataset.breedings.length);
    expect(stressOnly.animalPhotos).toHaveLength(dataset.photos.length);
    expect(stressOnly.animals.every((row) => row.id.startsWith(STRESS_ID_PREFIX))).toBe(true);
  });
});

describe('storage stress clear count', () => {
  it('counts the rows a run just wrote, which the snapshot loaded at open does not hold', () => {
    expect(
      countClearableRows({ snapshotMarkedCount: 0, rowsWrittenByThisPage: 361, cleared: false })
    ).toBe(361);
  });

  it('keeps the rows the snapshot already held at open', () => {
    expect(
      countClearableRows({ snapshotMarkedCount: 361, rowsWrittenByThisPage: 0, cleared: false })
    ).toBe(361);
  });

  it('falls to zero after a Clear, so the button says there is nothing left', () => {
    expect(
      countClearableRows({ snapshotMarkedCount: 361, rowsWrittenByThisPage: 361, cleared: true })
    ).toBe(0);
  });
});

describe('storage stress device line', () => {
  it('keeps a form factor the tier label already names only once', () => {
    expect(
      formatDeviceLine(
        'Tier 5 · Desktop / Laptop',
        'Desktop/Laptop · ~16 GB browser RAM · 10 CPU threads · 4192 MB JS heap limit'
      )
    ).toBe('Tier 5 · Desktop / Laptop · ~16 GB browser RAM · 10 CPU threads · 4192 MB JS heap limit');
  });

  it('keeps a hardware summary that names no form factor the label names', () => {
    expect(formatDeviceLine('Tier 2 · Phone', '~3 GB browser RAM · 4 CPU threads')).toBe(
      'Tier 2 · Phone · ~3 GB browser RAM · 4 CPU threads'
    );
  });
});

describe('storage stress growth plan', () => {
  it('starts at the smallest batch, grows every batch, and stops after its own limit', () => {
    const batches = storageStressGrowthBatches();
    expect(batches).toHaveLength(STORAGE_STRESS_GROWTH.maxBatches);
    expect(batches[0]?.animals).toBe(STORAGE_STRESS_GROWTH.startAnimals);
    expect(batches[0]?.animalsBefore).toBe(0);
    expect(batches[1]?.animals).toBe(300);
    for (let index = 1; index < batches.length; index += 1) {
      expect(batches[index]!.animals).toBeGreaterThan(batches[index - 1]!.animals);
      expect(batches[index]!.animalsBefore).toBe(
        batches[index - 1]!.animalsBefore + batches[index - 1]!.animals
      );
    }
  });

  it('counts each batch the way Clear counts its rows', () => {
    // Three batches keep the test small: every batch carries photo text of its own.
    for (const batch of storageStressGrowthBatches().slice(0, 3)) {
      const dataset = buildStorageStressGrowthDataset(batch);
      const marked = selectStorageStressIds(
        makeEmptySnapshot({
          animals: [...dataset.animals],
          breedings: [...dataset.breedings],
          animalPhotos: [...dataset.photos],
        })
      );
      expect(
        marked.animalIds.length + marked.breedingIds.length + marked.photoIds.length + 1
      ).toBe(batch.rows);
    }
  });

  it('gives every batch its own ids, so a later batch never overwrites an earlier one', () => {
    const ids = storageStressGrowthBatches()
      .slice(0, 3)
      .flatMap((batch) => buildStorageStressGrowthDataset(batch).animals.map((row) => row.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('totals the rows of every batch for the question before the press', () => {
    const total = storageStressGrowthBatches().reduce((sum, batch) => sum + batch.rows, 0);
    expect(storageStressGrowthTotalRows()).toBe(total);
  });
});

describe('storage stress failure naming', () => {
  it('names a quota failure', () => {
    const error = new Error('The quota has been exceeded.');
    error.name = 'QuotaExceededError';
    expect(classifyStorageStressFailure(error).kind).toBe('quota');
  });

  it('names a refused contiguous block', () => {
    const failure = classifyStorageStressFailure(new RangeError('Invalid string length'));
    expect(failure.kind).toBe('contiguous');
    expect(failure.message).toBe('Invalid string length');
  });

  it('keeps the message of any other refused write', () => {
    const failure = classifyStorageStressFailure(new Error('database is locked'));
    expect(failure.kind).toBe('write');
    expect(failure.message).toBe('database is locked');
  });
});
