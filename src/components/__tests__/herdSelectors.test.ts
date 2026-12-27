/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Durable coverage for the herd list's derivation module: the filter-tab counts, the carrier maps,
 * the filter+sort pass, the virtual-window slice and the COI map builder.
 */
import { describe, expect, it, vi } from 'vitest';
import { makeAnimal } from '../../domain/__tests__/testFixtures';
import {
  buildCarrierAnalysisById,
  buildFullCarrierAnalysisById,
  buildVisibleCoiByAnimalId,
  countHerdFilterTabCounts,
  countHerdNoBreedAnimals,
  countHerdVisibleFacets,
  filterAndSortHerdAnimals,
  resolveHerdAgeGroup,
  HERD_NO_BREED_FILTER,
  listHerdBreeds,
  sliceVisibleHerdAnimals,
} from '../herd/herdSelectors';
import type { AnimalWithdrawalEvaluation } from '../../domain/alerts';

// Cage location is part of the Cages module, hidden in the keeper build; this suite's full-field
// search still covers that indexed field, so the module is forced on here.
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      id === 'cages' ? true : actual.isModuleEnabled(config, id),
  };
});

const willow = makeAnimal('a-doe', {
  name: 'Willow',
  sex: 'Female',
  status: 'Active',
  tattoo: 'A-9',
  breed: 'New Zealand',
  variety: 'Red',
  cageLocation: 'R-1',
  birthDateIso: '2025-03-01',
  forSale: true,
});
const cedar = makeAnimal('a-buck', {
  name: 'Cedar',
  sex: 'Male',
  status: 'Active',
  tattoo: 'C-2',
  cageLocation: 'R-2',
  birthDateIso: '2024-06-01',
  needsAttention: true,
});
const pip = makeAnimal('a-junior', {
  name: 'Pip',
  sex: 'Female',
  status: 'Junior',
  tattoo: 'P-3',
  variety: 'Blue',
  cageLocation: 'R-3',
  birthDateIso: '2026-01-05',
});
const hazel = makeAnimal('a-arch', {
  name: 'Hazel',
  sex: 'Female',
  tattoo: 'H-4',
  cageLocation: 'R-4',
  birthDateIso: '2023-02-02',
  status: 'Archived',
});
const juniper = makeAnimal('a-kin', {
  name: 'Juniper',
  sex: 'Male',
  status: 'Active',
  tattoo: 'J-5',
  variety: 'Black',
  cageLocation: 'S-1',
  birthDateIso: '2025-11-11',
  sireId: 'a-buck',
  damId: 'a-doe',
});

const roster = [willow, cedar, pip, hazel, juniper];
const herdById = new Map(roster.map((a) => [a.id, a]));
const noConflicts = new Map<string, never>();
const withdrawals = new Map<string, AnimalWithdrawalEvaluation>([
  [
    'a-doe',
    {
      animalId: 'a-doe',
      isActive: true,
      daysRemaining: 3,
      clearDateIso: '2026-01-18',
      medications: [],
    } as unknown as AnimalWithdrawalEvaluation,
  ],
  [
    'a-buck',
    {
      animalId: 'a-buck',
      isActive: true,
      daysRemaining: 0,
      clearDateIso: '2026-01-15',
      medications: [],
    } as unknown as AnimalWithdrawalEvaluation,
  ],
]);

function ids(animals: { id: string }[]) {
  return animals.map((a) => a.id);
}

function filterInputs(overrides: Partial<Parameters<typeof filterAndSortHerdAnimals>[0]> = {}) {
  return {
    animals: roster,
    query: '',
    statusFilter: 'Active' as const,
    filterKey: 'all' as const,
    sortBy: 'default' as const,
    hasCarrierFilter: false,
    carrierFilterMode: 'all' as const,
    carrierTraitQuery: '',
    fullCarrierAnalysisById: new Map(),
    conflictsByAnimalId: noConflicts as unknown as Parameters<
      typeof filterAndSortHerdAnimals
    >[0]['conflictsByAnimalId'],
    withdrawalByAnimalId: withdrawals,
    ...overrides,
  };
}

describe('countHerdFilterTabCounts', () => {
  it('counts each tab in a single pass with the same predicates the list uses', () => {
    expect(countHerdFilterTabCounts(roster, withdrawals, 'Active')).toEqual({
      maleCount: 2,
      femaleCount: 2,
      kitCount: 0,
      juniorCount: 1,
      adultCount: 3,
      activeCount: 4,
      cullCount: 0,
      forSaleCount: 1,
      archivedCount: 1,
      retiredCount: 0,
      soldCount: 0,
      deceasedCount: 0,
      needsAttentionCount: 1,
      needsFixCount: 0,
      withdrawalCount: 2,
    });
  });

  it('scopes the category totals to the selected status and keeps the status totals whole', () => {
    expect(countHerdFilterTabCounts(roster, withdrawals, 'Archived')).toEqual({
      maleCount: 0,
      femaleCount: 1,
      kitCount: 0,
      juniorCount: 0,
      adultCount: 1,
      activeCount: 4,
      cullCount: 0,
      forSaleCount: 0,
      archivedCount: 1,
      retiredCount: 0,
      soldCount: 0,
      deceasedCount: 0,
      needsAttentionCount: 0,
      needsFixCount: 0,
      withdrawalCount: 0,
    });
  });

  it('puts every scoped animal in one age chip, and the age chips add up to the scope', () => {
    const rabbit = { name: 'Rabbit', juniorAgeMonths: 6 };
    // Today is 2026-12-15. A kit crosses on its junior-age birthday, so the June kit is a Junior
    // and the September kit is still a Kit.
    const herd = [
      makeAnimal('k-young', { name: 'Kit Young', status: 'Kit', birthDateIso: '2026-09-20' }),
      makeAnimal('k-crossed', { name: 'Kit Crossed', status: 'Kit', birthDateIso: '2026-06-15' }),
      makeAnimal('j-record', {
        name: 'Junior Record',
        status: 'Junior',
        birthDateIso: '2025-01-01',
      }),
      makeAnimal('a-adult', { name: 'Adult One', status: 'Active', birthDateIso: '2024-01-01' }),
      makeAnimal('a-adult-two', { name: 'Adult Two', status: 'Active', birthDateIso: '2025-12-15' }),
      makeAnimal('z-sold', { name: 'Sold Adult', status: 'Sold', archived: true }),
      makeAnimal('z-cull', {
        name: 'Cull Kit',
        status: 'Kit',
        birthDateIso: '2026-12-01',
        culled: true,
        cullKind: 'Soft',
      }),
    ];
    const counts = countHerdFilterTabCounts(herd, new Map(), 'Active', rabbit, '2026-12-15');

    expect(counts.kitCount).toBe(1);
    expect(counts.juniorCount).toBe(2);
    expect(counts.adultCount).toBe(2);
    expect(counts.kitCount + counts.juniorCount + counts.adultCount).toBe(counts.activeCount);

    // Each chip opens exactly the rows it counted, and no animal is in two age chips.
    const rowsFor = (filterKey: 'Kit' | 'Junior' | 'Adult') =>
      ids(
        filterAndSortHerdAnimals(
          filterInputs({ animals: herd, filterKey, speciesProfile: rabbit, todayIso: '2026-12-15' })
        )
      );
    const kits = rowsFor('Kit');
    const juniors = rowsFor('Junior');
    const adults = rowsFor('Adult');
    expect(kits).toEqual(['k-young']);
    expect(juniors).toEqual(['k-crossed', 'j-record']);
    expect(adults).toEqual(['a-adult', 'a-adult-two']);
    expect(new Set([...kits, ...juniors, ...adults]).size).toBe(counts.activeCount);

    // The threshold is the species' own: a 4-month kit is a Kit for a rabbit and a Junior for a
    // cavy, the same line `promoteAgedKits` uses on every load.
    const fourMonths = makeAnimal('k-four', { status: 'Kit', birthDateIso: '2026-08-15' });
    expect(resolveHerdAgeGroup(fourMonths, rabbit, '2026-12-15')).toBe('Kit');
    expect(
      resolveHerdAgeGroup(fourMonths, { name: 'Cavy', juniorAgeMonths: 4 }, '2026-12-15')
    ).toBe('Junior');
  });

  it('counts every visible facet to the rows the active filters can show', () => {
    const rabbit = { name: 'Rabbit', juniorAgeMonths: 6 };
    const allAges = countHerdVisibleFacets(
      filterInputs({ speciesProfile: rabbit, todayIso: '2026-12-15', ageFilter: 'all' })
    );
    expect(allAges.activeCount).toBe(4);
    expect(allAges.maleCount + allAges.femaleCount).toBe(4);
    expect(allAges.juniorCount).toBe(1);
    expect(allAges.adultCount).toBe(3);

    const juniors = countHerdVisibleFacets(
      filterInputs({ speciesProfile: rabbit, todayIso: '2026-12-15', ageFilter: 'Junior' })
    );
    expect(juniors.activeCount).toBe(1);
    expect(juniors.maleCount + juniors.femaleCount).toBe(1);
    expect(juniors.forSaleCount).toBe(0);
    expect(
      ids(
        filterAndSortHerdAnimals(
          filterInputs({ speciesProfile: rabbit, todayIso: '2026-12-15', ageFilter: 'all' })
        )
      )
    ).toHaveLength(4);
  });

  it('counts nothing for an empty herd', () => {
    expect(countHerdFilterTabCounts([], new Map(), 'Active')).toEqual({
      maleCount: 0,
      femaleCount: 0,
      kitCount: 0,
      juniorCount: 0,
      adultCount: 0,
      activeCount: 0,
      cullCount: 0,
      forSaleCount: 0,
      archivedCount: 0,
      retiredCount: 0,
      soldCount: 0,
      deceasedCount: 0,
      needsAttentionCount: 0,
      needsFixCount: 0,
      withdrawalCount: 0,
    });
  });

  it('keeps a retired animal Active until it is archived, and the three scopes partition the herd', () => {
    const retired = makeAnimal('a-ret', { name: 'Sorrel', status: 'Retired' });
    const archivedRetired = makeAnimal('a-ret-arch', {
      name: 'Sorrel Archived',
      status: 'Retired',
      archived: true,
    });
    const soft = makeAnimal('a-soft', { name: 'Juniper Soft', status: 'Active', culled: true, cullKind: 'Soft' });
    const hard = makeAnimal('a-hard', { name: 'Juniper Hard', status: 'Active', culled: true, cullKind: 'Hard' });
    const herd = [...roster, retired, archivedRetired, soft, hard];

    const active = countHerdFilterTabCounts(herd, withdrawals, 'Active');
    const cull = countHerdFilterTabCounts(herd, withdrawals, 'Cull');
    const archived = countHerdFilterTabCounts(herd, withdrawals, 'Archived');

    expect(active.activeCount).toBe(5);
    expect(active.cullCount).toBe(2);
    expect(active.archivedCount).toBe(2);
    expect(active.retiredCount).toBe(1);
    expect(active.activeCount + active.cullCount + active.archivedCount).toBe(herd.length);
    expect(cull.cullCount).toBe(2);
    expect(archived.retiredCount).toBe(1);
    expect(archived.activeCount).toBe(active.activeCount);
    expect(ids(filterAndSortHerdAnimals(filterInputs({ animals: herd })))).toContain('a-ret');
    expect(
      ids(filterAndSortHerdAnimals(filterInputs({ animals: herd, statusFilter: 'Archived' })))
    ).toContain('a-ret-arch');
  });

  it('counts the animals flagged for an ear-number fix inside the selected status', () => {
    const flagged = [...roster, makeAnimal('a-fix', { name: 'Clover', status: 'Active', needsFixLater: true })];
    expect(countHerdFilterTabCounts(flagged, withdrawals, 'Active').needsFixCount).toBe(1);
    expect(
      countHerdFilterTabCounts([...flagged, { ...hazel, needsFixLater: true }], withdrawals, 'Archived')
        .needsFixCount
    ).toBe(1);
  });
});

describe('filterAndSortHerdAnimals', () => {
  it('returns the filtered array untouched for the default sort', () => {
    const result = filterAndSortHerdAnimals(filterInputs());
    expect(ids(result)).toEqual(['a-doe', 'a-buck', 'a-junior', 'a-kin']);
  });

  it('scopes the list to the status before the category', () => {
    expect(ids(filterAndSortHerdAnimals(filterInputs({ statusFilter: 'Archived' })))).toEqual([
      'a-arch',
    ]);
    expect(
      filterAndSortHerdAnimals(filterInputs({ statusFilter: 'Archived', filterKey: 'Male' }))
    ).toEqual([]);
  });

  it('scopes the Cull list to the animals waiting on a cull, soft or hard', () => {
    const soft = makeAnimal('a-soft', { name: 'Soft', status: 'Active', culled: true });
    const hard = makeAnimal('a-hard', {
      name: 'Hard',
      status: 'Active',
      culled: true,
      cullKind: 'Hard',
    });
    const retired = makeAnimal('a-ret', { name: 'Retired', status: 'Retired' });
    const herd = [...roster, soft, hard, retired];

    expect(ids(filterAndSortHerdAnimals(filterInputs({ animals: herd, statusFilter: 'Cull' })))).toEqual([
      'a-soft',
      'a-hard',
    ]);
    // A culled animal is never in Active, and a retired animal stays Active and never in Cull.
    expect(ids(filterAndSortHerdAnimals(filterInputs({ animals: herd })))).not.toContain('a-soft');
    expect(ids(filterAndSortHerdAnimals(filterInputs({ animals: herd })))).toContain('a-ret');
    expect(
      ids(filterAndSortHerdAnimals(filterInputs({ animals: herd, statusFilter: 'Cull' })))
    ).not.toContain('a-ret');
  });

  it('applies every filter tab', () => {
    expect(ids(filterAndSortHerdAnimals(filterInputs({ filterKey: 'Male' })))).toEqual([
      'a-buck',
      'a-kin',
    ]);
    expect(ids(filterAndSortHerdAnimals(filterInputs({ filterKey: 'Junior' })))).toEqual([
      'a-junior',
    ]);
    expect(ids(filterAndSortHerdAnimals(filterInputs({ filterKey: 'ForSale' })))).toEqual([
      'a-doe',
    ]);
    expect(ids(filterAndSortHerdAnimals(filterInputs({ filterKey: 'Withdrawal' })))).toEqual([
      'a-doe',
      'a-buck',
    ]);
    expect(
      ids(filterAndSortHerdAnimals(filterInputs({ filterKey: 'NeedsAttention' })))
    ).toEqual(['a-buck']);
    expect(ids(filterAndSortHerdAnimals(filterInputs({ filterKey: 'NeedsFix' })))).toEqual([]);
    const flagged = [...roster, makeAnimal('a-fix', { name: 'Clover', status: 'Active', needsFixLater: true })];
    expect(
      ids(filterAndSortHerdAnimals(filterInputs({ animals: flagged, filterKey: 'NeedsFix' })))
    ).toEqual(['a-fix']);
  });

  it('searches every indexed field case-insensitively', () => {
    for (const [query, expected] of [
      ['will', ['a-doe']],
      ['juniper', ['a-kin']],
      ['p-3', ['a-junior']],
      ['blue', ['a-junior']],
      ['s-1', ['a-kin']],
      ['new zealand', ['a-doe', 'a-buck', 'a-junior', 'a-kin']],
    ] as const) {
      expect(ids(filterAndSortHerdAnimals(filterInputs({ query })))).toEqual([...expected]);
    }
    expect(filterAndSortHerdAnimals(filterInputs({ query: 'zzz' }))).toEqual([]);
  });

  it('sorts by name, tattoo, newest birth date and namesake fallbacks', () => {
    expect(
      ids(filterAndSortHerdAnimals(filterInputs({ sortBy: 'name' })))
    ).toEqual(['a-buck', 'a-kin', 'a-junior', 'a-doe']);
    expect(
      ids(filterAndSortHerdAnimals(filterInputs({ sortBy: 'tattoo' })))
    ).toEqual(['a-doe', 'a-buck', 'a-kin', 'a-junior']);
    expect(
      ids(filterAndSortHerdAnimals(filterInputs({ sortBy: 'newest_dob' })))
    ).toEqual(['a-junior', 'a-kin', 'a-doe', 'a-buck']);
    expect(
      ids(filterAndSortHerdAnimals(filterInputs({ sortBy: 'withdrawal_soonest' })))
    ).toEqual(['a-buck', 'a-doe', 'a-kin', 'a-junior']);
  });

  it('breaks equal keys by id so the order is stable', () => {
    const twins = [
      makeAnimal('twin-b', { name: 'Aster', tattoo: '' }),
      makeAnimal('twin-a', { name: 'Aster', tattoo: '' }),
    ];
    const result = filterAndSortHerdAnimals(
      filterInputs({ animals: twins, sortBy: 'tattoo' })
    );
    expect(ids(result)).toEqual(['twin-a', 'twin-b']);
  });

  it('sorts by breed A–Z and puts an empty breed last', () => {
    const herd = [
      makeAnimal('b-rex', { name: 'Rex Doe', breed: 'Rex' }),
      makeAnimal('b-nz', { name: 'Zed', breed: 'new zealand' }),
      makeAnimal('b-empty', { name: 'Unnamed Breed', breed: '' }),
    ];
    expect(
      ids(filterAndSortHerdAnimals(filterInputs({ animals: herd, sortBy: 'breed' })))
    ).toEqual(['b-nz', 'b-rex', 'b-empty']);
  });

  it('scopes the list to one breed, ignoring case and outer spaces', () => {
    const herd = [
      makeAnimal('b-nz', { name: 'Zed', breed: 'New Zealand' }),
      makeAnimal('b-rex', { name: 'Rex Doe', breed: 'Rex' }),
    ];
    expect(
      ids(filterAndSortHerdAnimals(filterInputs({ animals: herd, breedFilter: ' rex ' })))
    ).toEqual(['b-rex']);
    expect(
      ids(filterAndSortHerdAnimals(filterInputs({ animals: herd, breedFilter: '' })))
    ).toEqual(['b-nz', 'b-rex']);
  });

  it('scopes the list to only the animals with no breed text', () => {
    const herd = [
      makeAnimal('b-nz', { name: 'Zed', breed: 'New Zealand' }),
      makeAnimal('b-rex', { name: 'Rex Doe', breed: 'Rex' }),
      makeAnimal('b-empty', { name: 'No Breed Doe', breed: '' }),
      makeAnimal('b-spaces', { name: 'Blank Breed Doe', breed: '   ' }),
    ];
    expect(
      ids(
        filterAndSortHerdAnimals(
          filterInputs({ animals: herd, breedFilter: HERD_NO_BREED_FILTER })
        )
      )
    ).toEqual(['b-empty', 'b-spaces']);
    expect(
      ids(filterAndSortHerdAnimals(filterInputs({ animals: herd, breedFilter: 'rex' })))
    ).toEqual(['b-rex']);
    expect(
      ids(filterAndSortHerdAnimals(filterInputs({ animals: herd, breedFilter: '' })))
    ).toEqual(['b-nz', 'b-rex', 'b-empty', 'b-spaces']);
  });

  it('drops animals that fail an active carrier filter', () => {
    const full = buildFullCarrierAnalysisById(roster, herdById, true);
    const filtered = filterAndSortHerdAnimals(
      filterInputs({
        hasCarrierFilter: true,
        carrierFilterMode: 'cleared',
        carrierTraitQuery: 'no-such-trait',
        fullCarrierAnalysisById: full,
      })
    );
    expect(filtered).toEqual([]);
  });
});

describe('listHerdBreeds', () => {
  it('lists each breed once, A–Z, with its count and the herd spelling', () => {
    const herd = [
      makeAnimal('b-1', { breed: 'Rex' }),
      makeAnimal('b-2', { breed: 'new zealand' }),
      makeAnimal('b-3', { breed: 'New Zealand' }),
      makeAnimal('b-4', { breed: '' }),
    ];
    // The first spelling the herd uses is the label, so a keeper's own casing survives.
    expect(listHerdBreeds(herd)).toEqual([
      { breed: 'new zealand', count: 2 },
      { breed: 'Rex', count: 1 },
    ]);
  });

  it('returns nothing for an empty herd or a herd with no breed text', () => {
    expect(listHerdBreeds([])).toEqual([]);
    expect(listHerdBreeds([makeAnimal('b-1', { breed: '  ' })])).toEqual([]);
  });

  it('counts animals whose breed text is empty or only spaces', () => {
    const herd = [
      makeAnimal('b-1', { breed: 'Rex' }),
      makeAnimal('b-2', { breed: '' }),
      makeAnimal('b-3', { breed: '  ' }),
    ];
    expect(countHerdNoBreedAnimals(herd)).toBe(2);
    expect(countHerdNoBreedAnimals([])).toBe(0);
  });
});

describe('sliceVisibleHerdAnimals', () => {
  it('slices the window inclusively', () => {
    expect(ids(sliceVisibleHerdAnimals(roster, 1, 3))).toEqual(['a-buck', 'a-junior', 'a-arch']);
    expect(ids(sliceVisibleHerdAnimals(roster, 0, 0))).toEqual(['a-doe']);
  });

  it('returns an empty window for an inverted range or an empty list', () => {
    expect(sliceVisibleHerdAnimals(roster, 3, 1)).toEqual([]);
    expect(sliceVisibleHerdAnimals([], 0, 0)).toEqual([]);
  });
});

describe('buildFullCarrierAnalysisById', () => {
  it('is empty without an active carrier filter', () => {
    expect(buildFullCarrierAnalysisById(roster, herdById, false).size).toBe(0);
  });

  it('analyses every animal once the filter is on', () => {
    const full = buildFullCarrierAnalysisById(roster, herdById, true);
    expect([...full.keys()].sort()).toEqual([...herdById.keys()].sort());
  });
});

describe('buildCarrierAnalysisById', () => {
  it('reuses the full map when the filter is on', () => {
    const full = buildFullCarrierAnalysisById(roster, herdById, true);
    expect(buildCarrierAnalysisById(true, full, null, roster, herdById)).toBe(full);
  });

  it('covers the active animal and the visible window only', () => {
    const map = buildCarrierAnalysisById(false, new Map(), willow, [cedar], herdById);
    expect([...map.keys()].sort()).toEqual(['a-buck', 'a-doe']);
  });

  it('computes the active animal and the visible window afresh when the filter is off', () => {
    const full = buildFullCarrierAnalysisById(roster, herdById, true);
    const map = buildCarrierAnalysisById(false, full, willow, [cedar], herdById);
    expect([...map.keys()].sort()).toEqual(['a-buck', 'a-doe']);
    expect(map.get('a-doe')).toBeDefined();
    expect(map.get('a-buck')).toBeDefined();
  });
});

describe('carrier analysis across redraws', () => {
  // The herd list derives this map on every render and redraws three times per keystroke, so a
  // record that has not changed must not be analysed again: the second build returns the very same
  // analysis object instead of walking the ancestors once more.
  it('keeps the analysis of an unchanged animal and the same herd', () => {
    const first = buildCarrierAnalysisById(false, new Map(), null, [willow, cedar], herdById);
    const second = buildCarrierAnalysisById(false, new Map(), null, [willow, cedar], herdById);
    expect(second.get('a-doe')).toBe(first.get('a-doe'));
    expect(second.get('a-buck')).toBe(first.get('a-buck'));
    expect(second.get('a-doe')).toEqual(first.get('a-doe'));
  });

  it('analyses again when the herd map is rebuilt, because an ancestor may have changed', () => {
    const first = buildCarrierAnalysisById(false, new Map(), null, [willow], herdById);
    const rebuilt = new Map(herdById);
    const second = buildCarrierAnalysisById(false, new Map(), null, [willow], rebuilt);
    expect(second.get('a-doe')).not.toBe(first.get('a-doe'));
    expect(second.get('a-doe')).toEqual(first.get('a-doe'));
  });

  it('keeps one analysis per animal for the full filter map too', () => {
    const first = buildFullCarrierAnalysisById(roster, herdById, true);
    const second = buildFullCarrierAnalysisById(roster, herdById, true);
    for (const animal of roster) {
      expect(second.get(animal.id)).toBe(first.get(animal.id));
    }
  });
});

describe('buildVisibleCoiByAnimalId', () => {
  it('returns the shared map untouched when there is nothing to compute', () => {
    const shared = new Map([['a-doe', { coiFraction: 0.125 } as never]]);
    expect(buildVisibleCoiByAnimalId(null, [], shared, herdById)).toBe(shared);
  });

  it('keeps known values and computes the missing ones', () => {
    const known = { coiFraction: 0.125, coiPercent: 12.5 } as never;
    const shared = new Map<string, never>([['a-doe', known]]);
    const map = buildVisibleCoiByAnimalId(
      willow,
      [cedar],
      shared as never,
      herdById
    );
    expect(map.get('a-doe')).toBe(known);
    expect(typeof map.get('a-buck')).toBe('object');
    expect(shared.has('a-buck')).toBe(false);
  });
});
