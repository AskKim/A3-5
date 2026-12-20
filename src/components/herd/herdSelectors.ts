/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the herd list's counting, filtering, sorting and window maths, in one place
 * and free of React state, so the screen is only markup and handlers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The derivation half of `src/components/HerdScreen.tsx`, moved verbatim (IMP-557): the filter-tab
 * counts, the carrier-lineage analysis maps, the filter+sort pass, the virtual-window slice and the
 * COI map builder. Each function takes exactly the inputs its `useMemo` dependency array named, and
 * the screen keeps the same `useMemo` wrappers and dependency arrays, so hook order, sort stability
 * and every threshold (page size, window bounds, conflict priority) are unchanged.
 */
import { isAppRouteEnabled } from '../../app/ModuleHider';
import type { Animal, SpeciesProfile } from '../../domain/models';
import type { AnimalCarrierLineageAnalysis, HerdCarrierFilterMode } from '../../domain/carrierGenetics';
import { analyzeAnimalCarrierLineage, doesAnimalMatchCarrierFilter } from '../../domain/carrierGenetics';
import type { AnimalWithdrawalEvaluation } from '../../domain/alerts';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { HerdFilterTab, HerdStatusFilter, HerdSortOption } from './useHerdFilterState';
import { getConflictSortPriority } from '../../domain/animalConflicts';
import { createSpeciesCoiEvaluator } from '../../domain/pedigreeCalculator';
import {
  doesAnimalNeedAttention,
  isAnimalActive,
  isAnimalArchived,
  isAnimalAvailableForSale,
  isAnimalCullPending,
  isSampleRecordAnimal,
  isSampleTestingId,
  collectSampleManagedAnimalIds,
  resolveAgeStatus,
  todayDateIso,
} from '../../domain/models';

/** A species' junior-age line, or nothing when the herd screen has no profile to give. */
type JuniorAgeProfile = Pick<SpeciesProfile, 'name' | 'juniorAgeMonths'>;

/**
 * One analysis per unchanged animal, kept across renders. The herd screen derives a carrier map on
 * every render — the search box redraws it three times per keystroke — and
 * `analyzeAnimalCarrierLineage` walks the record's ancestors each time it runs (about 0.03 ms a row
 * on the 427-animal seed at 390 wide). An `Animal` is an immutable snapshot and `herdById` is
 * rebuilt whenever any record changes, so the same object with the same map can only produce the
 * same analysis: a hit is a saved walk, never a stale answer.
 */
const carrierAnalysisCache = new WeakMap<
  Animal,
  { herdById: Map<string, Animal>; analysis: AnimalCarrierLineageAnalysis }
>();

function analyzeCarrierLineageOnce(
  animal: Animal,
  herdById: Map<string, Animal>
): AnimalCarrierLineageAnalysis {
  const cached = carrierAnalysisCache.get(animal);
  if (cached && cached.herdById === herdById) return cached.analysis;
  const analysis = analyzeAnimalCarrierLineage(animal, herdById);
  carrierAnalysisCache.set(animal, { herdById, analysis });
  return analysis;
}

/**
 * The one herd-scope rule: which record belongs in the selected status scope. Every count, the list
 * and the breed chips use it, so the three scopes partition the herd and Active can never quietly
 * keep an animal that another scope also shows.
 */
function animalInHerdScope(
  animal: Pick<Animal, 'archived' | 'status' | 'culled' | 'cullKind'>,
  scope: HerdStatusFilter
): boolean {
  if (scope === 'Archived') return isAnimalArchived(animal);
  if (scope === 'Cull') return isAnimalCullPending(animal);
  return isAnimalActive(animal);
}

/**
 * The age chip an animal belongs to. Exactly one group applies to every animal, so the three age
 * chips add up to the status scope instead of overlapping it. `Junior` is the record's own status;
 * a `Kit` crosses to `Junior` on its species' junior age, the birthday-month line
 * `promoteAgedKits` writes at the next load. A record with no profile or no usable birth date
 * stays the status the keeper gave it.
 */
export type HerdAgeGroup = 'Kit' | 'Junior' | 'Adult';

/** The age dropdown's value: `all` keeps every age bracket in the list. */
export type HerdAgeFilter = 'all' | HerdAgeGroup;

export interface HerdAgeBracket {
  key: HerdAgeGroup;
  /** Plural label the age dropdown shows for this bracket. */
  label: string;
}

/**
 * Age brackets in dropdown order, oldest first. A future Intermediate bracket slots into this
 * list between Adults and Juniors; the screen builds its options from this array.
 */
export const HERD_AGE_BRACKETS: readonly HerdAgeBracket[] = [
  { key: 'Adult', label: 'Adults' },
  { key: 'Junior', label: 'Juniors' },
  { key: 'Kit', label: 'Kits' },
];

export function resolveHerdAgeGroup(
  animal: Pick<Animal, 'status' | 'birthDateIso'>,
  speciesProfile?: JuniorAgeProfile | null,
  referenceDateIso: string = todayDateIso()
): HerdAgeGroup {
  if (animal.status === 'Junior') return 'Junior';
  if (animal.status !== 'Kit') return 'Adult';
  if (!speciesProfile) return 'Kit';
  return resolveAgeStatus(animal.birthDateIso, speciesProfile, referenceDateIso) === 'Junior'
    ? 'Junior'
    : 'Kit';
}

/** One breed in a species herd, with how many animals carry it. */
export interface HerdBreedOption {
  /** The breed text exactly as the herd spells it, used as the filter value. */
  breed: string;
  count: number;
}

/**
 * The named breeds present in a herd, A–Z, with a count each, so a rabbitry that runs two breeds
 * side by side can pick one. An animal with no breed text is not in this list; the Herd breed view
 * adds the no-breed group separately with `countHerdNoBreedAnimals`.
 */
function normalizeHerdBreedLabel(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (!trimmed.includes('×')) return trimmed;
  const parts = trimmed
    .replace(/[()]/g, '')
    .split(/\s*×\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const part of parts) {
    const key = part.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(part);
  }
  return unique.join(' × ');
}

export function listHerdBreeds(animals: Animal[]): HerdBreedOption[] {
  const byKey = new Map<string, { breed: string; count: number }>();
  for (const a of animals) {
    const breed = normalizeHerdBreedLabel(a.breed || '');
    if (!breed) continue;
    const key = breed.toLowerCase();
    const found = byKey.get(key);
    if (found) found.count += 1;
    else byKey.set(key, { breed, count: 1 });
  }
  return [...byKey.values()].sort((a, b) => a.breed.localeCompare(b.breed));
}

/** The breed filter value that scopes the Herd list to animals with no breed text. */
export const HERD_NO_BREED_FILTER = '__herd_no_breed__';

/** Count the animals whose breed text is empty or only spaces. */
export function countHerdNoBreedAnimals(animals: Animal[]): number {
  let count = 0;
  for (const a of animals) {
    if (!(a.breed || '').trim()) count += 1;
  }
  return count;
}

export interface HerdFilterTabCounts {
  maleCount: number;
  femaleCount: number;
  kitCount: number;
  juniorCount: number;
  adultCount: number;
  activeCount: number;
  cullCount: number;
  forSaleCount: number;
  archivedCount: number;
  /** The archived kinds, so the Active option can name what it leaves out. */
  retiredCount: number;
  soldCount: number;
  deceasedCount: number;
  needsAttentionCount: number;
  needsFixCount: number;
  withdrawalCount: number;
}

export function countHerdFilterTabCounts(
  animals: Animal[],
  withdrawalByAnimalId: Map<string, AnimalWithdrawalEvaluation>,
  statusFilter: HerdStatusFilter,
  speciesProfile?: JuniorAgeProfile | null,
  todayIso: string = todayDateIso()
): HerdFilterTabCounts {
  let male = 0;
  let female = 0;
  let kit = 0;
  let junior = 0;
  let adult = 0;
  let active = 0;
  let cull = 0;
  let forSale = 0;
  let archived = 0;
  let retired = 0;
  let sold = 0;
  let deceased = 0;
  let needsAttention = 0;
  let needsFix = 0;
  let withdrawal = 0;
  for (const a of animals) {
    // The three status totals label the dropdown, so they always count the whole herd; every
    // category total counts only the records in the selected status.
    if (isAnimalArchived(a)) {
      archived++;
      if (a.status === 'Retired') retired++;
      else if (a.status === 'Sold') sold++;
      else if (a.status === 'Deceased') deceased++;
    } else if (isAnimalCullPending(a)) {
      cull++;
    }
    if (isAnimalActive(a)) active++;
    if (!animalInHerdScope(a, statusFilter)) continue;
    if (a.sex === 'Male') male++;
    else if (a.sex === 'Female') female++;
    const age = resolveHerdAgeGroup(a, speciesProfile, todayIso);
    if (age === 'Kit') kit++;
    else if (age === 'Junior') junior++;
    else adult++;
    if (isAnimalAvailableForSale(a)) forSale++;
    if (doesAnimalNeedAttention(a)) needsAttention++;
    if (a.needsFixLater) needsFix++;
    if (withdrawalByAnimalId.get(a.id)?.isActive) withdrawal++;
  }
  return {
    maleCount: male,
    femaleCount: female,
    kitCount: kit,
    juniorCount: junior,
    adultCount: adult,
    activeCount: active,
    cullCount: cull,
    forSaleCount: forSale,
    archivedCount: archived,
    retiredCount: retired,
    soldCount: sold,
    deceasedCount: deceased,
    needsAttentionCount: needsAttention,
    needsFixCount: needsFix,
    withdrawalCount: withdrawal,
  };
}

export interface HerdVisibleFacetCounts {
  activeCount: number;
  cullCount: number;
  archivedCount: number;
  maleCount: number;
  femaleCount: number;
  allAgesCount: number;
  kitCount: number;
  juniorCount: number;
  adultCount: number;
  forSaleCount: number;
  sampleCount: number;
  withdrawalCount: number;
  needsAttentionCount: number;
  needsFixCount: number;
  conflictsCount: number;
}

/**
 * The counts a keeper reads beside the filters, each counting the rows the list would show for
 * that choice while every other active filter stays in force. The status choices exclude the
 * status scope, the sex choices exclude the sex scope, the age choices exclude the age scope, and
 * the flag chips exclude the chip scope, so the selected choice and the footer always agree.
 */
export function countHerdVisibleFacets(
  inputs: HerdFilterAndSortInputs
): HerdVisibleFacetCounts {
  const base: HerdFilterAndSortInputs = { ...inputs, sortBy: 'default' };
  const countFor = (overrides: Partial<HerdFilterAndSortInputs>): number =>
    filterAndSortHerdAnimals({ ...base, ...overrides }).length;
  return {
    activeCount: countFor({ statusFilter: 'Active' }),
    cullCount: countFor({ statusFilter: 'Cull' }),
    archivedCount: countFor({ statusFilter: 'Archived' }),
    maleCount: countFor({ sexFilter: 'Male' }),
    femaleCount: countFor({ sexFilter: 'Female' }),
    allAgesCount: countFor({ ageFilter: 'all' }),
    kitCount: countFor({ ageFilter: 'Kit' }),
    juniorCount: countFor({ ageFilter: 'Junior' }),
    adultCount: countFor({ ageFilter: 'Adult' }),
    forSaleCount: countFor({ filterKey: 'ForSale' }),
    sampleCount: countFor({ filterKey: 'Sample' }),
    withdrawalCount: countFor({ filterKey: 'Withdrawal' }),
    needsAttentionCount: countFor({ filterKey: 'NeedsAttention' }),
    needsFixCount: countFor({ filterKey: 'NeedsFix' }),
    conflictsCount: countFor({ filterKey: 'Conflicts' }),
  };
}

export function buildFullCarrierAnalysisById(
  animals: Animal[],
  herdById: Map<string, Animal>,
  hasCarrierFilter: boolean
): Map<string, AnimalCarrierLineageAnalysis> {
    const map = new Map<string, AnimalCarrierLineageAnalysis>();
    if (!hasCarrierFilter) return map;
    for (const a of animals) {
      map.set(a.id, analyzeCarrierLineageOnce(a, herdById));
    }
    return map;
}

export interface HerdFilterAndSortInputs {
  animals: Animal[];
  query: string;
  statusFilter: HerdStatusFilter;
  filterKey: HerdFilterTab;
  sortBy: HerdSortOption;
  /** Exact breed text to scope to, `HERD_NO_BREED_FILTER` for no breed, or `''` for every breed. */
  breedFilter?: string;
  /** Dropdown sex scope: `all` or one sex. */
  sexFilter?: 'all' | 'Male' | 'Female';
  /** Dropdown age scope, or `all`/absent for every age bracket. */
  ageFilter?: HerdAgeFilter;
  /** The species' junior-age line and today, so an age chip's rows match its count. */
  speciesProfile?: JuniorAgeProfile | null;
  todayIso?: string;
  hasCarrierFilter: boolean;
  carrierFilterMode: HerdCarrierFilterMode;
  carrierTraitQuery: string;
  fullCarrierAnalysisById: Map<string, AnimalCarrierLineageAnalysis>;
  conflictsByAnimalId: ActiveSpeciesData['conflictsByAnimalId'];
  withdrawalByAnimalId: Map<string, AnimalWithdrawalEvaluation>;
  sampleManagedIds?: ReadonlySet<string>;
}

export function filterAndSortHerdAnimals(inputs: HerdFilterAndSortInputs): Animal[] {
  const {
    animals,
    sampleManagedIds = collectSampleManagedAnimalIds(animals),
    query,
    statusFilter,
    filterKey,
    sortBy,
    breedFilter = '',
    sexFilter = 'all',
    ageFilter,
    speciesProfile = null,
    todayIso = todayDateIso(),
    hasCarrierFilter,
    carrierFilterMode,
    carrierTraitQuery,
    fullCarrierAnalysisById,
    conflictsByAnimalId,
    withdrawalByAnimalId,
  } = inputs;
  const q = query.trim().toLowerCase();
  const rawBreedFilter = breedFilter.trim();
  const noBreedFilter = rawBreedFilter === HERD_NO_BREED_FILTER;
  const breedKey = noBreedFilter ? '' : normalizeHerdBreedLabel(rawBreedFilter).toLowerCase();
  const filtered = animals.filter((a) => {
    if (!animalInHerdScope(a, statusFilter)) return false;
    if (noBreedFilter) {
      if ((a.breed || '').trim() !== '') return false;
    } else if (breedKey && normalizeHerdBreedLabel(a.breed || '').toLowerCase() !== breedKey) {
      return false;
    }
    if (sexFilter !== 'all' && a.sex !== sexFilter) return false;
    if (
      ageFilter &&
      ageFilter !== 'all' &&
      resolveHerdAgeGroup(a, speciesProfile, todayIso) !== ageFilter
    ) {
      return false;
    }
    if (filterKey === 'Male' && a.sex !== 'Male') return false;
    if (filterKey === 'Female' && a.sex !== 'Female') return false;
    // The three age chips share one rule with their counts, so no two chips hold one animal and
    // no scoped animal sits outside them.
    if (
      (filterKey === 'Kit' || filterKey === 'Junior' || filterKey === 'Adult') &&
      resolveHerdAgeGroup(a, speciesProfile, todayIso) !== filterKey
    ) {
      return false;
    }
    if (filterKey === 'ForSale' && !isAnimalAvailableForSale(a)) return false;
    if (filterKey === 'Withdrawal' && !withdrawalByAnimalId.get(a.id)?.isActive) return false;
    if (filterKey === 'NeedsAttention' && !doesAnimalNeedAttention(a)) return false;
    if (filterKey === 'NeedsFix' && !a.needsFixLater) return false;
    // The filter matches the chip: built-in sample rows plus sample-managed animals.
    if (
      filterKey === 'Sample' &&
      !(isSampleTestingId(a.id) ? isSampleRecordAnimal(a) : sampleManagedIds.has(a.id))
    ) {
      return false;
    }
    if (filterKey === 'Conflicts' && !conflictsByAnimalId.get(a.id)?.hasAnyConflict) {
      return false;
    }

    if (hasCarrierFilter) {
      const analysis = fullCarrierAnalysisById.get(a.id);
      if (!analysis || !doesAnimalMatchCarrierFilter(analysis, carrierFilterMode, carrierTraitQuery)) {
        return false;
      }
    }

    if (!q) return true;
    return (
      a.name.toLowerCase().includes(q) ||
      a.tattoo.toLowerCase().includes(q) ||
      a.registrationNumber.toLowerCase().includes(q) ||
      a.grandChampionNumber.toLowerCase().includes(q) ||
      a.breed.toLowerCase().includes(q) ||
      a.variety.toLowerCase().includes(q) ||
      (isAppRouteEnabled('cages') && a.cageLocation.toLowerCase().includes(q))
    );
  });

  if (sortBy === 'default') return filtered;

  return [...filtered].sort((a, b) => {
    if (sortBy === 'conflicts_first') {
      const pa = getConflictSortPriority(conflictsByAnimalId.get(a.id));
      const pb = getConflictSortPriority(conflictsByAnimalId.get(b.id));
      if (pa !== pb) return pa - pb;
      return a.name.localeCompare(b.name);
    }
    if (sortBy === 'withdrawal_soonest') {
      const wa = withdrawalByAnimalId.get(a.id)?.daysRemaining ?? Number.POSITIVE_INFINITY;
      const wb = withdrawalByAnimalId.get(b.id)?.daysRemaining ?? Number.POSITIVE_INFINITY;
      if (wa !== wb) return wa - wb;
      return a.name.localeCompare(b.name);
    }
    if (sortBy === 'breed') {
      const ba = (a.breed || '').trim().toLowerCase();
      const bb = (b.breed || '').trim().toLowerCase();
      // A record with no breed text sorts after the named breeds rather than ahead of them.
      if (!ba !== !bb) return ba ? -1 : 1;
      return ba.localeCompare(bb) || a.name.localeCompare(b.name);
    }
    if (sortBy === 'name') {
      return a.name.localeCompare(b.name);
    }
    if (sortBy === 'tattoo') {
      const ta = (a.tattoo || '').trim();
      const tb = (b.tattoo || '').trim();
      if (!ta !== !tb) return ta ? -1 : 1;
      return ta.localeCompare(tb) || a.name.localeCompare(b.name);
    }
    if (sortBy === 'newest_dob') {
      return (b.birthDateIso || '').localeCompare(a.birthDateIso || '') || a.name.localeCompare(b.name);
    }
    return 0;
  });
}

export function sliceVisibleHerdAnimals(
  filteredAnimals: Animal[],
  startIndex: number,
  endIndex: number
): Animal[] {
  return filteredAnimals.length > 0 && endIndex >= startIndex
    ? filteredAnimals.slice(startIndex, endIndex + 1)
    : [];
}

export function buildCarrierAnalysisById(
  hasCarrierFilter: boolean,
  fullCarrierAnalysisById: Map<string, AnimalCarrierLineageAnalysis>,
  activeAnimal: Animal | null,
  visibleAnimals: Animal[],
  herdById: Map<string, Animal>
): Map<string, AnimalCarrierLineageAnalysis> {
    if (hasCarrierFilter) return fullCarrierAnalysisById;
    const map = new Map<string, AnimalCarrierLineageAnalysis>();
    if (activeAnimal) {
      map.set(activeAnimal.id, analyzeCarrierLineageOnce(activeAnimal, herdById));
    }
    for (const a of visibleAnimals) {
      if (!map.has(a.id)) {
        map.set(a.id, analyzeCarrierLineageOnce(a, herdById));
      }
    }
    return map;
}

export function buildVisibleCoiByAnimalId(
  activeAnimal: Animal | null,
  visibleAnimals: Animal[],
  coiByAnimalId: ActiveSpeciesData['coiByAnimalId'],
  herdById: Map<string, Animal>
): ActiveSpeciesData['coiByAnimalId'] {
    if (!activeAnimal && visibleAnimals.length === 0) return coiByAnimalId;
    const needCompute =
      (activeAnimal && !coiByAnimalId.has(activeAnimal.id)) ||
      visibleAnimals.some((a) => !coiByAnimalId.has(a.id));
    if (!needCompute) return coiByAnimalId;
    const evaluator = createSpeciesCoiEvaluator(herdById);
    const map = new Map(coiByAnimalId);
    if (activeAnimal && !map.has(activeAnimal.id)) {
      map.set(activeAnimal.id, evaluator.calculateAnimalCoi(activeAnimal));
    }
    for (const a of visibleAnimals) {
      if (!map.has(a.id)) {
        map.set(a.id, evaluator.calculateAnimalCoi(a));
      }
    }
    return map;
}
