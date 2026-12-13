/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Admin storage-stress generator: the same seed gives the same rows, the counts match the button,
 * and Clear removes only marked rows.
 */

import { describe, expect, it } from 'vitest';
import {
  STORAGE_STRESS_PRESETS,
  STRESS_ID_PREFIX,
  STRESS_SPECIES,
  buildStorageStressDataset,
  classifyStorageStressFailure,
  clearStorageStressRows,
  countKeeperRowsInStressWorkspace,
  countStorageStressRows,
  findStorageStressPreset,
  isStorageStressRowId,
  selectStorageStressIds,
  selectStorageStressWorkspace,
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
        preset.counts.animals + preset.counts.breedings + preset.counts.weighIns + preset.counts.photos
      );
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
