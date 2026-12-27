/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Sample cleanup removes only `seed-` animals. A keeper animal with a sample parent survives with
 * the parent link cleared, a keeper breeding keeps its pairing with removed parent ids cleared,
 * and a seeded sample memo is cleared while a keeper-edited memo stays.
 */

import { describe, expect, it } from 'vitest';
import { buildSampleSpeciesMemo } from '../models';
import { buildFullPredefinedSampleSnapshot } from '../sampleData';
import { purgeSpeciesTestingDataPure } from '../sampleDataPurge';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from './testFixtures';

const TS = '2026-12-02T09:00:00.000Z';

describe('purgeSpeciesTestingDataPure parent links', () => {
  it('keeps a keeper animal whose parents were samples, and clears its parent links', () => {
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
    const kit = result.nextSnapshot.animals.find((animal) => animal.id === 'live-kit');

    expect(result.removedAnimalIds.has('live-kit')).toBe(false);
    expect(kit).toBeDefined();
    expect(kit?.sireId).toBe('');
    expect(kit?.damId).toBe('');
    expect(result.removedAnimalIds.size).toBe(2);
    expect(result.clearedParentLinks).toBe(2);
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

describe('purgeSpeciesTestingDataPure keeper rows', () => {
  it('keeps a keeper breeding between sample parents with ids cleared and names kept', () => {
    const base = buildFullPredefinedSampleSnapshot();
    const seedBreeding = base.breedings.find((b) => b.species === 'Rabbit')!;
    const keeperBreeding = {
      ...seedBreeding,
      id: 'keeper-breeding-1',
      sireId: 'seed-rabbit-sire',
      damId: 'seed-rabbit-dam',
      sireName: 'Stored Sire Name',
      damName: 'Stored Dam Name',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [
        makeAnimal('seed-rabbit-sire', { species: 'Rabbit' }),
        makeAnimal('seed-rabbit-dam', { species: 'Rabbit' }),
      ],
      breedings: [
        {
          ...seedBreeding,
          id: 'seed-rabbit-breeding-1',
          sireId: 'seed-rabbit-sire',
          damId: 'seed-rabbit-dam',
        },
        keeperBreeding,
      ],
    });

    const result = purgeSpeciesTestingDataPure(snapshot, 'Rabbit');
    const kept = result.nextSnapshot.breedings.find((b) => b.id === 'keeper-breeding-1');

    expect(result.nextSnapshot.breedings.map((b) => b.id)).toEqual(['keeper-breeding-1']);
    expect(kept?.sireId).toBe('');
    expect(kept?.damId).toBe('');
    expect(kept?.sireName).toBe('Stored Sire Name');
    expect(kept?.damName).toBe('Stored Dam Name');
    expect(result.keptAttachedRecords).toBe(1);
    expect(result.removedTotalRecords).toBe(3);
  });

  it('clears the seeded sample memo after removal but keeps a keeper-edited memo', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [
        {
          ...makeSpeciesProfile('Rabbit'),
          memoText: buildSampleSpeciesMemo('Rabbit'),
          memoUpdatedAt: TS,
        },
        {
          ...makeSpeciesProfile('Sheep'),
          memoText: 'My keeper notes for the flock.',
          memoUpdatedAt: TS,
        },
      ],
      animals: [
        makeAnimal('seed-rabbit-1', { species: 'Rabbit' }),
        makeAnimal('seed-sheep-1', { species: 'Sheep' }),
      ],
    });

    const rabbitPurged = purgeSpeciesTestingDataPure(snapshot, 'Rabbit');
    const rabbitProfile = rabbitPurged.nextSnapshot.speciesProfiles.find(
      (p) => p.name === 'Rabbit'
    );
    expect(rabbitProfile?.memoText ?? '').toBe('');
    expect(rabbitProfile?.memoUpdatedAt ?? '').toBe('');

    const sheepPurged = purgeSpeciesTestingDataPure(snapshot, 'Sheep');
    const sheepProfile = sheepPurged.nextSnapshot.speciesProfiles.find((p) => p.name === 'Sheep');
    expect(sheepProfile?.memoText).toBe('My keeper notes for the flock.');
    expect(sheepProfile?.memoUpdatedAt).toBe(TS);
  });
});
