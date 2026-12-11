/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The gentle sample-data nudges: they name a species only when real records sit beside sample
 * animals, count the whole workspace's sample animals, and change their dismissal key when the
 * numbers move.
 */

import { describe, expect, it } from 'vitest';
import { evaluateSampleDataNudges } from '../sampleDataNudges';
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
