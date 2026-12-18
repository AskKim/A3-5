/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves Admin Quick Add makes fresh fake rabbits each time, marks every row
 * with a `qadd-` id and the admin quick-add tag, and clears only those marked rows.
 * PART 2 — FOR AI / DEVELOPERS: Pure generator, ownership predicate and snapshot-clear tests.
 */

import { describe, expect, it } from 'vitest';
import {
  ADMIN_QUICK_ADD_COUNT_PRESETS,
  ADMIN_QUICK_ADD_CUSTOM_MAX,
  ADMIN_QUICK_ADD_ID_PREFIX,
  ADMIN_QUICK_ADD_TAG,
  buildAdminQuickAddBatch,
  clampAdminQuickAddCount,
  isAdminQuickAddAnimal,
  isAdminQuickAddPhoto,
  selectAdminQuickAddIds,
} from '../adminQuickAdd';
import { STRESS_SPECIES, STRESS_TAG } from '../storageStress';
import { makeAnimal, makeEmptySnapshot } from './testFixtures';
import type { AnimalPhoto } from '../models';

function makePhoto(id: string, animalId: string, caption: string): AnimalPhoto {
  return {
    id,
    species: 'Rabbit',
    animalId,
    isPrimary: true,
    sortOrder: 0,
    caption,
    originalFileName: `${id}.jpg`,
    mimeType: 'image/jpeg',
    width: 320,
    height: 240,
    originalBytes: 100,
    storedBytes: 100,
    thumbnailDataUrl: 'data:image/jpeg;base64,thumb',
    dataUrl: 'data:image/jpeg;base64,full',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('admin quick-add generator', () => {
  it('uses count presets plus a custom range and clamps bad custom counts', () => {
    expect(ADMIN_QUICK_ADD_COUNT_PRESETS).toEqual([5, 10, 25, 50]);
    expect(clampAdminQuickAddCount(0)).toBe(1);
    expect(clampAdminQuickAddCount(-9)).toBe(1);
    expect(clampAdminQuickAddCount(ADMIN_QUICK_ADD_CUSTOM_MAX + 1)).toBe(
      ADMIN_QUICK_ADD_CUSTOM_MAX
    );
    expect(clampAdminQuickAddCount(7.4)).toBe(7);
  });

  it('tags every rabbit with a qadd- id and the admin quick-add marker, and mixes fields', () => {
    const batch = buildAdminQuickAddBatch({
      species: 'Rabbit',
      count: 12,
      exampleBreeds: ['New Zealand', 'Mini Rex', 'Holland Lop'],
      now: '2026-12-18T12:00:00.000Z',
      random: (() => {
        let state = 17;
        return () => {
          state = (state * 1103515245 + 12345) % 2147483648;
          return state / 2147483648;
        };
      })(),
    });

    expect(batch.animals).toHaveLength(12);
    expect(batch.photos).toEqual([]);
    expect(new Set(batch.animals.map((animal) => animal.id)).size).toBe(12);
    for (const animal of batch.animals) {
      expect(animal.id.startsWith(ADMIN_QUICK_ADD_ID_PREFIX)).toBe(true);
      expect(isAdminQuickAddAnimal(animal)).toBe(true);
      expect(animal.notes.startsWith(ADMIN_QUICK_ADD_TAG)).toBe(true);
      expect(animal.species).toBe('Rabbit');
      expect(animal.name).not.toBe(animal.id);
    }
    expect(new Set(batch.animals.map((animal) => animal.name)).size).toBeGreaterThan(1);
    expect(new Set(batch.animals.map((animal) => animal.breed)).size).toBeGreaterThan(1);
    expect(new Set(batch.animals.map((animal) => animal.variety)).size).toBeGreaterThan(1);
    expect(new Set(batch.animals.map((animal) => animal.sex)).size).toBeGreaterThan(1);
    expect(new Set(batch.animals.map((animal) => animal.birthDateIso)).size).toBeGreaterThan(1);
    expect(new Set(batch.animals.map((animal) => animal.weightGrams)).size).toBeGreaterThan(1);
    expect(new Set(batch.animals.map((animal) => animal.tattoo)).size).toBeGreaterThan(1);
  });

  it('makes a different mix on every click', () => {
    const options = {
      species: 'Rabbit',
      count: 8,
      now: '2026-12-18T12:00:00.000Z',
    };
    const first = buildAdminQuickAddBatch({
      ...options,
      random: () => 0.11,
    });
    const second = buildAdminQuickAddBatch({
      ...options,
      random: () => 0.89,
    });

    expect(first.batchId).not.toBe(second.batchId);
    expect(first.animals.map((animal) => animal.id)).not.toEqual(
      second.animals.map((animal) => animal.id)
    );
    expect(first.animals.map((animal) => animal.name)).not.toEqual(
      second.animals.map((animal) => animal.name)
    );
  });

  it('attaches cached pack photos when a pack is present, with tagged qadd photo ids', () => {
    const pack = [
      {
        id: 'pool-1',
        fileName: 'pool-1.jpg',
        mimeType: 'image/jpeg',
        width: 320,
        height: 240,
        originalBytes: 120,
        storedBytes: 120,
        thumbnailDataUrl: 'data:image/jpeg;base64,thumb-1',
        dataUrl: 'data:image/jpeg;base64,full-1',
      },
      {
        id: 'pool-2',
        fileName: 'pool-2.jpg',
        mimeType: 'image/jpeg',
        width: 640,
        height: 480,
        originalBytes: 240,
        storedBytes: 240,
        thumbnailDataUrl: 'data:image/jpeg;base64,thumb-2',
        dataUrl: 'data:image/jpeg;base64,full-2',
      },
    ];
    const batch = buildAdminQuickAddBatch({
      species: 'Rabbit',
      count: 5,
      photos: pack,
      now: '2026-12-18T12:00:00.000Z',
      random: () => 0.4,
    });

    expect(batch.animals).toHaveLength(5);
    expect(batch.photos.length).toBeGreaterThan(0);
    expect(batch.photos.length).toBeLessThanOrEqual(5);
    for (const photo of batch.photos) {
      expect(isAdminQuickAddPhoto(photo)).toBe(true);
      expect(photo.animalId).toMatch(/^qadd-a-/);
      expect(photo.caption.startsWith(ADMIN_QUICK_ADD_TAG)).toBe(true);
      expect(photo.dataUrl).toMatch(/^data:image\/jpeg;base64,/);
    }
    expect(batch.photos.some((photo) => photo.dataUrl.includes('full-1'))).toBe(true);
  });
});

describe('admin quick-add ownership and clear', () => {
  it('selects and clears only qadd animals and photos, leaving keeper, sample and stress rows alone', () => {
    const qaddAnimal = makeAnimal('qadd-a-batch1-1', {
      name: 'Clover',
      notes: `${ADMIN_QUICK_ADD_TAG} | edge row`,
    });
    const fakeIdOnly = makeAnimal('qadd-a-not-ours-1', {
      name: 'Lookalike',
      notes: 'keeper note',
    });
    const tagOnly = makeAnimal('keeper-tag-only', {
      name: 'Tag only',
      notes: ADMIN_QUICK_ADD_TAG,
    });
    const sample = makeAnimal('seed-abc', { name: 'Sample', notes: ADMIN_QUICK_ADD_TAG });
    const stress = makeAnimal('stress-a-000001', {
      name: 'Stress',
      species: STRESS_SPECIES,
      notes: STRESS_TAG,
    });
    const keeper = makeAnimal('keeper-1', { name: 'Keeper' });
    const qaddPhoto = makePhoto(
      'qadd-p-batch1-1',
      qaddAnimal.id,
      `${ADMIN_QUICK_ADD_TAG} | pool-1.jpg`
    );
    const keeperPhoto = makePhoto('keeper-photo-1', keeper.id, `${ADMIN_QUICK_ADD_TAG} looks like ours`);
    const snapshot = makeEmptySnapshot({
      animals: [qaddAnimal, fakeIdOnly, tagOnly, sample, stress, keeper],
      animalPhotos: [qaddPhoto, keeperPhoto],
    });

    expect(isAdminQuickAddAnimal(fakeIdOnly)).toBe(false);
    expect(isAdminQuickAddAnimal(tagOnly)).toBe(false);
    expect(isAdminQuickAddAnimal(sample)).toBe(false);
    expect(isAdminQuickAddAnimal(stress)).toBe(false);
    expect(isAdminQuickAddPhoto(keeperPhoto)).toBe(false);
    expect(selectAdminQuickAddIds(snapshot)).toEqual({
      animalIds: [qaddAnimal.id],
      photoIds: [qaddPhoto.id],
    });

    const clearedAnimals = snapshot.animals.filter(
      (animal) => !isAdminQuickAddAnimal(animal)
    );
    const clearedPhotos = (snapshot.animalPhotos ?? []).filter(
      (photo) => !isAdminQuickAddPhoto(photo)
    );
    expect(clearedAnimals.map((animal) => animal.id)).toEqual([
      fakeIdOnly.id,
      tagOnly.id,
      sample.id,
      stress.id,
      keeper.id,
    ]);
    expect(clearedPhotos.map((photo) => photo.id)).toEqual([keeperPhoto.id]);
  });
});
