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
import type { Animal } from '../../domain/models';
import type { AnimalCarrierLineageAnalysis, HerdCarrierFilterMode } from '../../domain/carrierGenetics';
import { analyzeAnimalCarrierLineage, doesAnimalMatchCarrierFilter } from '../../domain/carrierGenetics';
import type { AnimalWithdrawalEvaluation } from '../../domain/alerts';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { HerdFilterTab, HerdStatusFilter, HerdSortOption } from './useHerdFilterState';
import { getConflictSortPriority } from '../../domain/animalConflicts';
import { createSpeciesCoiEvaluator } from '../../domain/pedigreeCalculator';
import {
  doesAnimalNeedAttention,
  isAnimalArchived,
  isAnimalAvailableForSale,
  isSampleTestingId,
} from '../../domain/models';

export interface HerdFilterTabCounts {
  maleCount: number;
  femaleCount: number;
  juniorCount: number;
  activeCount: number;
  forSaleCount: number;
  archivedCount: number;
  needsAttentionCount: number;
  needsFixCount: number;
  withdrawalCount: number;
}

export function countHerdFilterTabCounts(
  animals: Animal[],
  withdrawalByAnimalId: Map<string, AnimalWithdrawalEvaluation>,
  statusFilter: HerdStatusFilter
): HerdFilterTabCounts {
  let male = 0;
  let female = 0;
  let junior = 0;
  let active = 0;
  let forSale = 0;
  let archived = 0;
  let needsAttention = 0;
  let needsFix = 0;
  let withdrawal = 0;
  for (const a of animals) {
    const isArchived = isAnimalArchived(a);
    // The two status totals label the dropdown, so they always count the whole herd; every
    // category total counts only the records in the selected status.
    if (isArchived) archived++;
    else active++;
    if ((statusFilter === 'Archived') !== isArchived) continue;
    if (a.sex === 'Male') male++;
    else if (a.sex === 'Female') female++;
    if (a.status === 'Junior') junior++;
    if (isAnimalAvailableForSale(a)) forSale++;
    if (doesAnimalNeedAttention(a)) needsAttention++;
    if (a.needsFixLater) needsFix++;
    if (withdrawalByAnimalId.get(a.id)?.isActive) withdrawal++;
  }
  return {
    maleCount: male,
    femaleCount: female,
    juniorCount: junior,
    activeCount: active,
    forSaleCount: forSale,
    archivedCount: archived,
    needsAttentionCount: needsAttention,
    needsFixCount: needsFix,
    withdrawalCount: withdrawal,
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
      map.set(a.id, analyzeAnimalCarrierLineage(a, herdById));
    }
    return map;
}

export interface HerdFilterAndSortInputs {
  animals: Animal[];
  query: string;
  statusFilter: HerdStatusFilter;
  filterKey: HerdFilterTab;
  sortBy: HerdSortOption;
  hasCarrierFilter: boolean;
  carrierFilterMode: HerdCarrierFilterMode;
  carrierTraitQuery: string;
  fullCarrierAnalysisById: Map<string, AnimalCarrierLineageAnalysis>;
  conflictsByAnimalId: ActiveSpeciesData['conflictsByAnimalId'];
  withdrawalByAnimalId: Map<string, AnimalWithdrawalEvaluation>;
}

export function filterAndSortHerdAnimals(inputs: HerdFilterAndSortInputs): Animal[] {
  const {
    animals,
    query,
    statusFilter,
    filterKey,
    sortBy,
    hasCarrierFilter,
    carrierFilterMode,
    carrierTraitQuery,
    fullCarrierAnalysisById,
    conflictsByAnimalId,
    withdrawalByAnimalId,
  } = inputs;
  const q = query.trim().toLowerCase();
  const filtered = animals.filter((a) => {
    if ((statusFilter === 'Archived') !== isAnimalArchived(a)) return false;
    if (filterKey === 'Male' && a.sex !== 'Male') return false;
    if (filterKey === 'Female' && a.sex !== 'Female') return false;
    if (filterKey === 'Junior' && a.status !== 'Junior') return false;
    if (filterKey === 'ForSale' && !isAnimalAvailableForSale(a)) return false;
    if (filterKey === 'Withdrawal' && !withdrawalByAnimalId.get(a.id)?.isActive) return false;
    if (filterKey === 'NeedsAttention' && !doesAnimalNeedAttention(a)) return false;
    if (filterKey === 'NeedsFix' && !a.needsFixLater) return false;
    if (filterKey === 'Sample' && !isSampleTestingId(a.id)) return false;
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
      a.id.toLowerCase().includes(q) ||
      a.tattoo.toLowerCase().includes(q) ||
      a.registrationNumber.toLowerCase().includes(q) ||
      a.grandChampionNumber.toLowerCase().includes(q) ||
      a.breed.toLowerCase().includes(q) ||
      a.variety.toLowerCase().includes(q) ||
      a.cageLocation.toLowerCase().includes(q)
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
    if (sortBy === 'name') {
      return a.name.localeCompare(b.name);
    }
    if (sortBy === 'tattoo') {
      return (a.tattoo || '').localeCompare(b.tattoo || '') || a.name.localeCompare(b.name);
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
      map.set(activeAnimal.id, analyzeAnimalCarrierLineage(activeAnimal, herdById));
    }
    for (const a of visibleAnimals) {
      if (!map.has(a.id)) {
        map.set(a.id, analyzeAnimalCarrierLineage(a, herdById));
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
