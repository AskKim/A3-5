/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Audit #1 findings #7/#8. Ruling: sample animals are always sample animals — editing one does
 * not make it the keeper's, and no animal with a sample parent is left unflagged.
 */

import { describe, expect, it } from 'vitest';
import { collectSampleManagedAnimalIds } from '../models';
import {
  buildSampleDataForSpecies,
  filterSampleBundleForReload,
} from '../sampleData';
import {
  purgeAllSampleDataPure,
  purgeImportedSpeciesSamplesPure,
  purgeSpeciesTestingDataPure,
} from '../sampleDataPurge';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from './testFixtures';

const EDITED = '2026-02-01T00:00:00.000Z';

describe('sample animals stay sample after editing', () => {
  it('flags an edited seed animal, with or without a sample parent', () => {
    const animals = [
      makeAnimal('seed-sire', { sex: 'Male' }),
      makeAnimal('seed-child', { sireId: 'seed-sire', updatedAt: EDITED }),
      makeAnimal('seed-lonely', { updatedAt: EDITED }),
      makeAnimal('keeper-own'),
    ];
    const managed = collectSampleManagedAnimalIds(animals);
    expect(managed.has('seed-child')).toBe(true);
    expect(managed.has('seed-lonely')).toBe(true);
    expect(managed.has('keeper-own')).toBe(false);
  });

  it('editing a sample parent does not unflag its descendants', () => {
    const animals = [
      makeAnimal('seed-sire', { sex: 'Male', updatedAt: EDITED }),
      makeAnimal('keeper-child', { sireId: 'seed-sire' }),
      makeAnimal('keeper-grandchild', { damId: 'keeper-child' }),
    ];
    const managed = collectSampleManagedAnimalIds(animals);
    expect(managed.has('keeper-child')).toBe(true);
    expect(managed.has('keeper-grandchild')).toBe(true);
  });

  it('purge removes an edited seed animal and counts it as edited-removed', () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('seed-sire', { sex: 'Male' }),
        makeAnimal('seed-child', { sireId: 'seed-sire', name: 'Renamed', updatedAt: EDITED }),
        makeAnimal('keeper-own'),
      ],
    });
    const result = purgeSpeciesTestingDataPure(snapshot, 'Rabbit');
    expect(result.nextSnapshot.animals.map((a) => a.id)).toEqual(['keeper-own']);
    expect(result.removedEditedAnimals).toBe(1);
  });

  it('remove-all is order-independent across species', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Sheep')],
      animals: [
        makeAnimal('seed-rabbit-sire', { species: 'Rabbit', sex: 'Male' }),
        makeAnimal('sheep-child', { species: 'Sheep', sireId: 'seed-rabbit-sire' }),
        makeAnimal('sheep-own', { species: 'Sheep' }),
      ],
    });
    for (const order of [
      ['Rabbit', 'Sheep'],
      ['Sheep', 'Rabbit'],
    ]) {
      const result = purgeAllSampleDataPure(snapshot, order);
      expect(result.nextSnapshot.animals.map((a) => a.id)).toEqual(['sheep-child', 'sheep-own']);
      expect(result.removedAnimalIds.has('sheep-child')).toBe(false);
      expect(result.nextSnapshot.animals.find((a) => a.id === 'sheep-child')?.sireId).toBe('');
    }
  });
});

describe('reloading sample data preserves what is already here', () => {
  it('skips seed rows already present and keeps a non-sample memo', () => {
    const bundle = buildSampleDataForSpecies('Rabbit')!;
    const edited = { ...bundle.animals[0], name: 'My Edited Sample', updatedAt: EDITED };
    const existingTask = { ...bundle.tasks[0], title: 'My edited chore' };
    const profile = {
      ...bundle.speciesProfile,
      memoText: 'Keeper memo, do not overwrite',
      memoUpdatedAt: EDITED,
    };
    const current = makeEmptySnapshot({
      speciesProfiles: [profile],
      animals: [edited],
      tasks: [existingTask],
    });

    const filtered = filterSampleBundleForReload(current, bundle);

    expect(filtered.animals.some((a) => a.id === edited.id)).toBe(false);
    expect(filtered.animals.length).toBe(bundle.animals.length - 1);
    expect(filtered.tasks.some((t) => t.id === existingTask.id)).toBe(false);
    expect(filtered.speciesProfile.memoText).toBe('Keeper memo, do not overwrite');
    expect(filtered.speciesProfile.memoUpdatedAt).toBe(EDITED);
  });

  it('still loads the sample memo when the keeper has none', () => {
    const bundle = buildSampleDataForSpecies('Rabbit')!;
    const current = makeEmptySnapshot({
      speciesProfiles: [{ ...bundle.speciesProfile, memoText: '', memoUpdatedAt: '' }],
    });
    const filtered = filterSampleBundleForReload(current, bundle);
    expect(filtered.speciesProfile.memoText).toBe(bundle.speciesProfile.memoText);
    expect(filtered.animals.length).toBe(bundle.animals.length);
  });
});

describe('platform import never silently deletes an imported animal', () => {
  it('excludes imported animals from the sample purge and says what happened', () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('seed-rabbit-sire', { species: 'Rabbit', sex: 'Male' }),
        makeAnimal('imported-child', { species: 'Rabbit', sireId: 'seed-rabbit-sire' }),
        makeAnimal('imported-own', { species: 'Rabbit' }),
      ],
    });
    const result = purgeImportedSpeciesSamplesPure(snapshot, ['Rabbit'], [
      'imported-child',
      'imported-own',
    ]);
    const ids = result.snapshot.animals.map((a) => a.id);
    expect(ids).toContain('imported-child');
    expect(ids).toContain('imported-own');
    expect(ids).not.toContain('seed-rabbit-sire');
    // The sample parent is gone and the link cleared, so the imported animal is the keeper's;
    // the note must say so instead of claiming only starter records were removed.
    expect(result.snapshot.animals.find((a) => a.id === 'imported-child')?.sireId).toBe('');
    expect(result.note).toContain('1 imported animal');
    expect(result.note).toContain('sample parent');
  });

  it('warns when an imported animal stays sample-managed via another species', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Sheep')],
      animals: [
        makeAnimal('seed-sheep-sire', { species: 'Sheep', sex: 'Male' }),
        makeAnimal('imported-child', { species: 'Rabbit', sireId: 'seed-sheep-sire' }),
      ],
    });
    const result = purgeImportedSpeciesSamplesPure(snapshot, ['Rabbit'], ['imported-child']);
    expect(result.snapshot.animals.map((a) => a.id)).toContain('imported-child');
    expect(result.note).toContain('sample data too');
  });
});
