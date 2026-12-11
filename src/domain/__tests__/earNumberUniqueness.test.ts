import { describe, expect, it } from 'vitest';
import {
  analyzeWorkspaceAnimalConflicts,
  findEarNumberCollisions,
  listEarNumberClashGroups,
} from '../animalConflicts';
import { normalizeEarNumberUniqueness } from '../models';
import { makeAnimal } from './testFixtures';

const herd = [
  makeAnimal('nz-red-buck', {
    species: 'Rabbit',
    sex: 'Male',
    breed: 'New Zealand',
    variety: 'Red',
    tattoo: 'X-1',
  }),
  makeAnimal('nz-red-doe', {
    species: 'Rabbit',
    sex: 'Female',
    breed: 'New Zealand',
    variety: 'Red',
    tattoo: 'X-1',
  }),
  makeAnimal('hl-buck', {
    species: 'Rabbit',
    sex: 'Male',
    breed: 'Holland Lop',
    variety: 'Black',
    tattoo: 'X-1',
  }),
  makeAnimal('nz-white-buck', {
    species: 'Rabbit',
    sex: 'Male',
    breed: 'New Zealand',
    variety: 'White',
    tattoo: 'X-1',
  }),
  makeAnimal('goat-buck', {
    species: 'Goat',
    sex: 'Male',
    breed: 'New Zealand',
    variety: 'Red',
    tattoo: 'X-1',
  }),
];

const base = {
  tattoo: 'x-1 ',
  species: 'Rabbit',
  sex: 'Male' as const,
  breed: 'New Zealand',
  variety: 'Red',
  animals: herd,
};

const ids = (list: { id: string }[]) => list.map((a) => a.id);

describe('ear number uniqueness levels', () => {
  it('defaults an absent or unknown level to Sex, which the owner settled on', () => {
    expect(normalizeEarNumberUniqueness(undefined)).toBe('Sex');
    expect(normalizeEarNumberUniqueness('')).toBe('Sex');
    expect(normalizeEarNumberUniqueness('Bogus')).toBe('Sex');
    expect(normalizeEarNumberUniqueness(' Species ')).toBe('Species');
  });

  it('reports every matching animal of the species at the Species level', () => {
    expect(ids(findEarNumberCollisions({ ...base, level: 'Species' }))).toEqual([
      'nz-red-buck',
      'nz-red-doe',
      'hl-buck',
      'nz-white-buck',
    ]);
  });

  it('narrows to the same breed at the Breed level', () => {
    expect(ids(findEarNumberCollisions({ ...base, level: 'Breed' }))).toEqual([
      'nz-red-buck',
      'nz-red-doe',
      'nz-white-buck',
    ]);
  });

  it('narrows to the same variety at the Variety level', () => {
    expect(ids(findEarNumberCollisions({ ...base, level: 'Variety' }))).toEqual([
      'nz-red-buck',
      'nz-red-doe',
    ]);
  });

  it('allows one number per sex at the default Sex level', () => {
    expect(ids(findEarNumberCollisions({ ...base }))).toEqual(['nz-red-buck', 'hl-buck', 'nz-white-buck']);
  });

  it('reports nothing when the level is Always Allowed', () => {
    expect(findEarNumberCollisions({ ...base, level: 'Always Allowed' })).toEqual([]);
  });

  it('never crosses a species boundary and respects excluded ids', () => {
    const withoutSelf = findEarNumberCollisions({
      ...base,
      level: 'Species',
      excludeAnimalIds: ['nz-red-buck'],
    });
    expect(ids(withoutSelf)).not.toContain('nz-red-buck');
    expect(ids(withoutSelf)).not.toContain('goat-buck');
  });

  it('reports an empty result for a blank ear number', () => {
    expect(findEarNumberCollisions({ ...base, tattoo: '   ' })).toEqual([]);
  });
});

describe('ear number clash groups and summaries', () => {
  it('groups only numbers two or more animals share at the level', () => {
    const groups = listEarNumberClashGroups(herd, 'Sex');
    expect(groups).toHaveLength(1);
    expect(groups[0].tattoo).toBe('X-1');
    expect(groups[0].animalIds.sort()).toEqual(['hl-buck', 'nz-red-buck', 'nz-white-buck']);

    expect(listEarNumberClashGroups(herd, 'Always Allowed')).toEqual([]);
    expect(listEarNumberClashGroups(herd.filter((a) => a.id === 'goat-buck'), 'Species')).toEqual([]);
  });

  it('uses the supplied level in the conflict summary and names it', () => {
    const summaries = analyzeWorkspaceAnimalConflicts(herd, {
      levelForSpecies: () => 'Sex',
    });
    const buck = summaries.get('nz-red-buck');
    expect(buck?.duplicateTattooLevel).toBe('Sex');
    expect(buck?.duplicateTattooPeers.map((p) => p.peer.id).sort()).toEqual([
      'hl-buck',
      'nz-white-buck',
    ]);

    const doe = summaries.get('nz-red-doe');
    expect(doe?.duplicateTattooPeers).toHaveLength(0);
  });

  it('keeps the species-wide grouping when no level resolver is given', () => {
    const summaries = analyzeWorkspaceAnimalConflicts(herd);
    const buck = summaries.get('nz-red-buck');
    expect(buck?.duplicateTattooLevel).toBe('Species');
    expect(buck?.duplicateTattooPeers).toHaveLength(3);
  });
});
