import { describe, expect, it } from 'vitest';
import {
  countHerdVisibleFacets,
  filterAndSortHerdAnimals,
  listHerdBreeds,
  type HerdFilterAndSortInputs,
} from '../herdSelectors';
import {
  createEmptyAnimal,
  PREDEFINED_SPECIES_PRESETS,
  type Animal,
  type BreedingRecord,
  type SpeciesProfile,
} from '../../../domain/models';
import {
  completePreBirthTasksForBreeding,
  generateCascadedTasksForBreeding,
} from '../../../domain/taskMaster';

function makeAnimal(overrides: Partial<Animal> & Pick<Animal, 'id' | 'name'>): Animal {
  return createEmptyAnimal({
    species: 'Rabbit',
    sex: 'Female',
    ...overrides,
  });
}

function idsOf(animals: Animal[]): string[] {
  return animals.map((a) => a.id);
}

function baseInputs(
  animals: Animal[],
  overrides: Partial<HerdFilterAndSortInputs> = {}
): HerdFilterAndSortInputs {
  return {
    animals,
    query: '',
    statusFilter: 'Active',
    filterKey: 'all',
    sortBy: 'default',
    hasCarrierFilter: false,
    carrierFilterMode: 'all',
    carrierTraitQuery: '',
    fullCarrierAnalysisById: new Map(),
    conflictsByAnimalId: new Map(),
    withdrawalByAnimalId: new Map(),
    ...overrides,
  };
}

describe('keeper-walk fixes (HERD-KEEP-9, 11, 15, 16 & TASKS-KEEP-7)', () => {
  it('HERD-KEEP-9: Sort by ID (tattoo) pushes blank IDs last', () => {
    const aBlank = makeAnimal({ id: 'a1', name: 'Alpha Blank', tattoo: '' });
    const aZed = makeAnimal({ id: 'a2', name: 'Zed', tattoo: 'B-02' });
    const aFirst = makeAnimal({ id: 'a3', name: 'First', tattoo: 'A-01' });

    const sorted = filterAndSortHerdAnimals(
      baseInputs([aBlank, aZed, aFirst], { sortBy: 'tattoo' })
    );
    expect(sorted.map((a) => a.id)).toEqual(['a3', 'a2', 'a1']);
  });

  it('HERD-KEEP-11: Search matches visible fields and excludes internal record id', () => {
    const ivy = makeAnimal({
      id: 'seed-rabbit-linebred-dam',
      name: 'Ivy',
      tattoo: 'NZR-407',
      registrationNumber: 'REG-NZR-9426',
      breed: 'Californian',
    });

    expect(filterAndSortHerdAnimals(baseInputs([ivy], { query: 'REG-NZR-9426' }))).toHaveLength(1);
    expect(
      filterAndSortHerdAnimals(baseInputs([ivy], { query: 'seed-rabbit-linebred-dam' }))
    ).toHaveLength(0);
  });

  it('BIG-HERD-1: Herd search matches a keeper-typed word in the animal notes', () => {
    const ivy = makeAnimal({
      id: 'a-notes',
      name: 'Ivy',
      notes: 'From Cedar Hollow x Topaz Grove litter; weaned at 42 days.',
    });
    const other = makeAnimal({ id: 'a-other', name: 'Juniper', notes: 'Shy around new people.' });

    expect(
      idsOf(filterAndSortHerdAnimals(baseInputs([ivy, other], { query: 'weaned' })))
    ).toEqual(['a-notes']);
    expect(
      idsOf(filterAndSortHerdAnimals(baseInputs([ivy, other], { query: 'TOPAZ' })))
    ).toEqual(['a-notes']);
  });

  it('HERD-KEEP-15: Normalizes parenthesized crossbreed labels in listHerdBreeds and breed filter', () => {
    const a1 = makeAnimal({
      id: 'x1',
      name: 'Cross1',
      breed: 'Californian × (New Zealand × Californian)',
    });
    const a2 = makeAnimal({ id: 'x2', name: 'Cross2', breed: 'Californian × New Zealand' });

    const breeds = listHerdBreeds([a1, a2]);
    expect(breeds).toEqual([{ breed: 'Californian × New Zealand', count: 2 }]);

    const filtered = filterAndSortHerdAnimals(
      baseInputs([a1, a2], { breedFilter: 'Californian × New Zealand' })
    );
    expect(filtered).toHaveLength(2);
  });

  it('HERD-KEEP-16: Exposes sampleCount in countHerdVisibleFacets', () => {
    const sample = makeAnimal({ id: 'seed-rabbit-1', name: 'Sample' });
    const user = makeAnimal({ id: 'user-rabbit-1', name: 'User Own' });

    const facets = countHerdVisibleFacets(
      baseInputs([sample, user], { sampleManagedIds: new Set(['seed-rabbit-1']) })
    );
    expect(facets.sampleCount).toBe(1);
  });

  it('TASKS-KEEP-7: completePreBirthTasksForBreeding closes pre-birth and expected-birth tasks while leaving post-birth tasks open', () => {
    const preset = PREDEFINED_SPECIES_PRESETS.find((p) => p.name === 'Rabbit')!;
    const rabbit: SpeciesProfile = {
      ...preset,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const breeding: BreedingRecord = {
      id: 'b-1',
      species: 'Rabbit',
      sireId: 's1',
      sireName: 'Bramble',
      damId: 'd1',
      damName: 'Clover',
      bredDateIso: '2026-12-01',
      expectedDueDateIso: '2027-01-01',
      actualBirthDateIso: '2026-12-19',
      status: 'Born',
      liveCount: 6,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      offspringCreated: false,
      projectedCoiPercent: 0,
      notes: '',
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-19T00:00:00.000Z',
    };
    const tasks = generateCascadedTasksForBreeding(breeding, rabbit);
    const closed = completePreBirthTasksForBreeding(
      tasks,
      breeding,
      rabbit,
      '2026-12-19T12:00:00.000Z'
    );
    const closedTitles = closed.map((t) => t.title.toLowerCase());

    expect(closed.length).toBeGreaterThanOrEqual(3);
    expect(closed.every((t) => t.completed)).toBe(true);
    expect(closedTitles.some((t) => t.startsWith('palpation check:'))).toBe(true);
    expect(closedTitles.some((t) => t.startsWith('place nestbox:'))).toBe(true);
    expect(closedTitles.some((t) => t.startsWith('expected kindling'))).toBe(true);
    expect(closedTitles.some((t) => t.startsWith('wean '))).toBe(false);
  });
});
