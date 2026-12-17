/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Sample cleanup removes any non-sample animal with a sample parent (it is sample-managed), and any
 * remaining cross-species animal that pointed at a removed sample loses that link.
 */

import { describe, expect, it } from 'vitest';
import { purgeSpeciesTestingDataPure } from '../sampleDataPurge';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from './testFixtures';

describe('purgeSpeciesTestingDataPure parent links', () => {
  it('removes a non-sample animal whose parents were samples, because it is sample-managed', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [
        makeAnimal('seed-sire', { species: 'Rabbit' }),
        makeAnimal('seed-dam', { species: 'Rabbit' }),
        makeAnimal('live-kit', {
          species: 'Rabbit',
          sireId: 'seed-sire',
          damId: 'seed-dam',
        }),
      ],
    });

    const result = purgeSpeciesTestingDataPure(snapshot, 'Rabbit');

    expect(result.removedAnimalIds.has('live-kit')).toBe(true);
    expect(result.nextSnapshot.animals.find((animal) => animal.id === 'live-kit')).toBeUndefined();
    expect(result.clearedParentLinks).toBe(0);
  });

  it('clears a sample parent link on a real animal of another species too', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
      animals: [
        makeAnimal('seed-rabbit', { species: 'Rabbit' }),
        makeAnimal('live-goat', { species: 'Goat', sireId: 'seed-rabbit', damId: '' }),
      ],
    });

    const result = purgeSpeciesTestingDataPure(snapshot, 'Rabbit');

    expect(result.clearedParentLinks).toBe(1);
    const goat = result.nextSnapshot.animals.find((animal) => animal.id === 'live-goat');
    expect(goat?.sireId).toBe('');
  });

  it('reports zero cleared links when no kept animal pointed at a sample', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [makeAnimal('seed-rabbit'), makeAnimal('live-rabbit')],
    });

    expect(purgeSpeciesTestingDataPure(snapshot, 'Rabbit').clearedParentLinks).toBe(0);
  });
});
