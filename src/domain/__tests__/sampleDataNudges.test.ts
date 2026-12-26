/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The gentle sample-data nudges: they name a species only when real records sit beside sample
 * animals, count the whole workspace's sample animals, and change their dismissal key when the
 * numbers move.
 */

import { describe, expect, it } from 'vitest';
import { evaluateSampleDataNudges, formatSampleDataRemoval } from '../sampleDataNudges';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from './testFixtures';

describe('evaluateSampleDataNudges', () => {
  it('names a species that holds real animals beside sample animals', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [
        makeAnimal('seed-rabbit-1', { species: 'Rabbit' }),
        makeAnimal('seed-rabbit-2', { species: 'Rabbit' }),
        makeAnimal('live-rabbit-1', { species: 'Rabbit' }),
      ],
    });

    const nudges = evaluateSampleDataNudges(snapshot);

    expect(nudges.sampleAnimalCount).toBe(2);
    expect(nudges.rows).toHaveLength(1);
    expect(nudges.rows[0]).toMatchObject({
      speciesName: 'Rabbit',
      sampleAnimalCount: 2,
      realAnimalCount: 1,
      realRecordCount: 1,
    });
    expect(nudges.realRecordCountBesideSamples).toBe(1);
  });

  it('keeps a sample-only species out of the rows but in the sample total', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
      animals: [
        makeAnimal('seed-rabbit-1', { species: 'Rabbit' }),
        makeAnimal('live-goat-1', { species: 'Goat' }),
      ],
    });

    const nudges = evaluateSampleDataNudges(snapshot);

    expect(nudges.sampleAnimalCount).toBe(1);
    expect(nudges.rows).toHaveLength(0);
  });

  it('reports the dismiss key only while the numbers hold still', () => {
    const base = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [makeAnimal('seed-rabbit-1'), makeAnimal('live-rabbit-1')],
    });
    const before = evaluateSampleDataNudges(base).dismissKey;
    const afterImport = evaluateSampleDataNudges({
      ...base,
      animals: [...base.animals, makeAnimal('live-rabbit-2')],
    }).dismissKey;

    expect(before).not.toBe(afterImport);
    expect(evaluateSampleDataNudges(base).dismissKey).toBe(before);
  });
});

describe('sample removal counts and words', () => {
  it('counts the sample animals the removal deletes', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [
        makeAnimal('seed-rabbit-1', { species: 'Rabbit' }),
        makeAnimal('seed-rabbit-2', { species: 'Rabbit' }),
        makeAnimal('live-rabbit-1', { species: 'Rabbit' }),
      ],
    });

    expect(evaluateSampleDataNudges(snapshot).removalCounts).toEqual({
      animals: 2,
      breedings: 0,
      tasks: 0,
      photos: 0,
    });
  });

  it('names every non-empty kind in plain words', () => {
    expect(
      formatSampleDataRemoval({ animals: 293, breedings: 3, tasks: 7, photos: 1 })
    ).toBe('293 sample animals, 3 breedings, 7 tasks and 1 photo');
    expect(formatSampleDataRemoval({ animals: 1, breedings: 1, tasks: 0, photos: 0 })).toBe(
      '1 sample animal and 1 breeding'
    );
    expect(formatSampleDataRemoval({ animals: 2, breedings: 0, tasks: 0, photos: 0 })).toBe(
      '2 sample animals'
    );
  });
});
