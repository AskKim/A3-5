import { describe, expect, it } from 'vitest';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  buildSpeciesBaseData,
  buildSpeciesCoiMap,
  buildSpeciesConflictSummary,
} from '../workspaceStore/useSpeciesSelection';
import { NON_SPECIES_ROUTES } from '../workspaceStore/workspaceRoutes';

describe('buildSpeciesBaseData', () => {
  it('returns null while no snapshot is loaded', () => {
    expect(buildSpeciesBaseData(null, 'Rabbit', false)).toBeNull();
  });

  it('returns only empty collections on a non-species route, keeping the species profile', () => {
    const snapshot = {
      ...makeEmptySnapshot(),
      animals: [makeAnimal('a1', { species: 'Rabbit' })],
    };

    const data = buildSpeciesBaseData(snapshot, 'Rabbit', true);

    expect(data).not.toBeNull();
    expect(data?.speciesProfile.name).toBe('Rabbit');
    expect(data?.animals).toHaveLength(0);
    expect(data?.totalRecordCount).toBe(0);
  });

  it('isolates the species and splits archived animals out of the active herd', () => {
    const snapshot = {
      ...makeEmptySnapshot(),
      animals: [
        makeAnimal('rabbit-active', { species: 'Rabbit' }),
        makeAnimal('rabbit-archived', { species: 'Rabbit', archived: true }),
        makeAnimal('sheep-1', { species: 'Sheep' }),
      ],
    };

    const data = buildSpeciesBaseData(snapshot, 'Rabbit', false);

    expect(data?.animals.map((a) => a.id).sort()).toEqual(['rabbit-active', 'rabbit-archived']);
    expect(data?.activeAnimals.map((a) => a.id)).toEqual(['rabbit-active']);
    expect(data?.archivedAnimals.map((a) => a.id)).toEqual(['rabbit-archived']);
    expect(data?.herdById.get('sheep-1')).toBeUndefined();
  });
});

describe('buildSpeciesConflictSummary', () => {
  it('is empty outside a species and when the species has one animal', () => {
    expect(buildSpeciesConflictSummary(null, false)).toEqual({
      map: new Map(),
      conflictedAnimalCount: 0,
      activeConflictAnimalCount: 0,
    });

    const single = buildSpeciesBaseData(
      { ...makeEmptySnapshot(), animals: [makeAnimal('a1')] },
      'Rabbit',
      false
    );
    expect(buildSpeciesConflictSummary(single, false).conflictedAnimalCount).toBe(0);
  });

  it('counts a duplicate tattoo as an active conflict on both animals', () => {
    const snapshot = {
      ...makeEmptySnapshot(),
      animals: [
        makeAnimal('a1', { tattoo: 'DUP' }),
        makeAnimal('a2', { tattoo: 'DUP' }),
        makeAnimal('a3', { tattoo: 'UNIQUE' }),
      ],
    };
    const data = buildSpeciesBaseData(snapshot, 'Rabbit', false);

    const summary = buildSpeciesConflictSummary(data, false);

    expect(summary.conflictedAnimalCount).toBe(2);
    expect(summary.activeConflictAnimalCount).toBe(2);
    expect(summary.map.get('a3')?.hasAnyConflict).toBe(false);
  });
});

describe('buildSpeciesCoiMap', () => {
  it('evaluates only the animal the pedigree screen is showing', () => {
    const snapshot = {
      ...makeEmptySnapshot(),
      animals: [makeAnimal('a1'), makeAnimal('a2')],
    };
    const data = buildSpeciesBaseData(snapshot, 'Rabbit', false);

    const pedigree = buildSpeciesCoiMap(data, false, 'pedigree', 'a2', null);
    const herd = buildSpeciesCoiMap(data, false, 'herd', null, 'a1');
    const elsewhere = buildSpeciesCoiMap(data, false, 'dashboard', null, null);

    expect([...pedigree.keys()]).toEqual(['a2']);
    expect([...herd.keys()]).toEqual(['a1']);
    expect(elsewhere.size).toBe(0);
  });

  it('opens the pedigree COI on the first live animal and honours a stored archived one', () => {
    const snapshot = {
      ...makeEmptySnapshot(),
      animals: [makeAnimal('archived-first', { archived: true }), makeAnimal('live-second')],
    };
    const data = buildSpeciesBaseData(snapshot, 'Rabbit', false);

    expect([...buildSpeciesCoiMap(data, false, 'pedigree', null, null).keys()]).toEqual([
      'live-second',
    ]);
    expect([...buildSpeciesCoiMap(data, false, 'pedigree', 'archived-first', null).keys()]).toEqual([
      'archived-first',
    ]);
  });

  it('skips non-species routes and empty herds', () => {
    const snapshot = { ...makeEmptySnapshot(), animals: [makeAnimal('a1')] };
    const data = buildSpeciesBaseData(snapshot, 'Rabbit', false);

    expect(buildSpeciesCoiMap(data, true, 'pedigree', 'a1', null).size).toBe(0);
    expect(buildSpeciesCoiMap(data, false, 'pedigree', 'missing', null).size).toBe(1);
    expect(buildSpeciesCoiMap(null, false, 'pedigree', 'a1', null).size).toBe(0);
  });
});

describe('NON_SPECIES_ROUTES', () => {
  it('treats home and settings as outside a species but dashboard as inside one', () => {
    expect(NON_SPECIES_ROUTES.has('home')).toBe(true);
    expect(NON_SPECIES_ROUTES.has('settings')).toBe(true);
    expect(NON_SPECIES_ROUTES.has('dashboard')).toBe(false);
  });
});
