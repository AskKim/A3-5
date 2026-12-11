/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The one hard sample-data rule: a real animal never keeps a sample animal as sire or dam after the
 * purge, whatever its species, and the purge reports how many links it cleared.
 */

import { describe, expect, it } from 'vitest';
import { purgeSpeciesTestingDataPure } from '../sampleDataPurge';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from './testFixtures';

describe('purgeSpeciesTestingDataPure parent links', () => {
  it('keeps a real animal whose parents were samples and clears both links', () => {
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

    expect(result.clearedParentLinks).toBe(2);
    const kept = result.nextSnapshot.animals.find((animal) => animal.id === 'live-kit');
    expect(kept).toBeDefined();
    expect(kept?.sireId).toBe('');
    expect(kept?.damId).toBe('');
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
