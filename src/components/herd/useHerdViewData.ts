/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd screen's derived lists, counts and animal-view data, plus the
 * e-leg lightbox and visible-care-log state and the selection, care-log-reset and scroll effects.
 * PART 2 — FOR AI / DEVELOPERS: The data/effects concern split out of HerdScreen (R9 herd child).
 */

import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import {
  HERD_NO_BREED_FILTER,
  buildCarrierAnalysisById,
  buildFullCarrierAnalysisById,
  buildVisibleCoiByAnimalId,
  countHerdFilterTabCounts,
  countHerdNoBreedAnimals,
  countHerdVisibleFacets,
  filterAndSortHerdAnimals,
  listHerdBreeds,
  sliceVisibleHerdAnimals,
  type HerdAgeFilter,
  type HerdAgeGroup,
} from './herdSelectors';
import type {
  HerdFilterTab,
  HerdSortOption,
  HerdStatusFilter,
} from './useHerdFilterState';
import { herdListScrollMemory } from '../../hooks/workspaceStore/speciesSelectors';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { Animal, SpeciesHerdViewMode } from '../../domain/models';
import { useTodayDateIso } from '../../hooks/useTodayDateIso';
import type { AnimalWithdrawalEvaluation } from '../../domain/alerts';
import { buildWithdrawalByAnimalMap } from '../../domain/alerts';
import {
  analyzeAlleleProvenance,
  getAnimalCarrierDisclosures,
  getCarrierTraitSuggestionsForSpecies,
  inferHiddenAlleles,
} from '../../domain/carrierGenetics';
import type { HerdCarrierFilterMode } from '../../domain/carrierGenetics';
import { getGeneticsSpecForSpecies } from '../../domain/geneticsEngine';
import { computeAnimalShowSummary } from '@askkim/pedigree-shows/showResults';
import { isModulePanelOn } from '../../app/moduleHiderIds';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { useAsyncKeyedLock, useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { useVirtualWindow } from '@utils/useVirtualWindow';

const HERD_PAGE_SIZE = 50;

export function useHerdViewData(
  careLogs: ActiveSpeciesData['careLogs'],
  shows: ActiveSpeciesData['shows'],
  woolHarvests: ActiveSpeciesData['woolHarvests'],
  animals: ActiveSpeciesData['animals'],
  herdById: ActiveSpeciesData['herdById'],
  coiByAnimalId: ActiveSpeciesData['coiByAnimalId'],
  photosByAnimalId: ActiveSpeciesData['photosByAnimalId'],
  conflictsByAnimalId: ActiveSpeciesData['conflictsByAnimalId'],
  sampleManagedIds: Set<string>,
  speciesProfile: ActiveSpeciesData['speciesProfile'],
  statusFilter: HerdStatusFilter,
  filterKey: HerdFilterTab,
  sortBy: HerdSortOption,
  breedFilter: string,
  sexFilter: 'all' | 'Male' | 'Female',
  ageFilter: HerdAgeFilter,
  query: string,
  carrierFilterMode: HerdCarrierFilterMode,
  carrierTraitQuery: string,
  missingPhotoOnly: boolean,
  pendingPedigreeOnly: boolean,
  herdViewMode: SpeciesHerdViewMode,
  setBreedMenuOpen: Dispatch<SetStateAction<boolean>>,
  selectedAnimalId: string | null,
  editingAnimal: Animal | null,
  checkedIds: string[],
  confirmBatchDelete: boolean,
  isConstrainedDevice: boolean,
  setCheckedIds: Dispatch<SetStateAction<string[]>>,
  setConfirmBatchDelete: Dispatch<SetStateAction<boolean>>,
  showLogForm: boolean,
  setShowLogForm: Dispatch<SetStateAction<boolean>>,
  resetLogFields: () => void,
  setEditingCareLogId: Dispatch<SetStateAction<string | null>>
) {
  const todayIso = useTodayDateIso();
  const withdrawalByAnimalId = useMemo<Map<string, AnimalWithdrawalEvaluation>>(
    () => buildWithdrawalByAnimalMap(careLogs, { todayIso }),
    [careLogs, todayIso]
  );

  // Whole-herd status totals for the sentence that names what the Active scope leaves out.
  const {
    archivedCount,
    cullCount: wholeHerdCullCount,
  } = useMemo(
    () =>
      countHerdFilterTabCounts(
        animals,
        withdrawalByAnimalId,
        statusFilter,
        speciesProfile,
        todayIso
      ),
    [animals, withdrawalByAnimalId, statusFilter, speciesProfile, todayIso]
  );

  // The Active scope is the working herd, so it says what it leaves out instead of only counting
  // what it keeps. Empty when nothing is hidden, and only printed while Active is selected.
  const hiddenFromActiveLabel = useMemo(() => {
    if (statusFilter !== 'Active') return '';
    // Every record outside Active is either in the Archived tab or waiting on a cull, and the
    // sentence below names those two states with the words the filters use.
    const parts = [
      archivedCount ? `${archivedCount} archived` : '',
      wholeHerdCullCount ? `${wholeHerdCullCount} cull-pending` : '',
    ].filter(Boolean);
    return parts.length > 0 ? `Active hides ${parts.join(', ')}.` : '';
  }, [statusFilter, archivedCount, wholeHerdCullCount]);

  const [speciesGeneticsSpec, carrierSuggestions] = useMemo(
    () =>
      [
        getGeneticsSpecForSpecies(speciesProfile.name),
        getCarrierTraitSuggestionsForSpecies(speciesProfile.name),
      ] as const,
    [speciesProfile.name]
  );

  const deferredCarrierTraitQuery = useDeferredValue(carrierTraitQuery);
  const hasCarrierFilter =
    isModulePanelOn('genetics') &&
    (carrierFilterMode !== 'all' || deferredCarrierTraitQuery.trim().length > 0);

  const fullCarrierAnalysisById = useMemo(
    () => buildFullCarrierAnalysisById(animals, herdById, hasCarrierFilter),
    [animals, herdById, hasCarrierFilter]
  );

  const deferredQuery = useDeferredValue(query);

  // Every count beside a filter follows the other active filters, so the count the keeper reads
  // beside the chosen option matches the rows in the list and the footer.
  const [filteredAnimals, breedScopedAnimals, facetCounts] = useMemo(() => {
    const inputs = {
      animals,
      sampleManagedIds,
      query: deferredQuery,
      statusFilter,
      filterKey,
      sortBy: 'default' as const,
      breedFilter,
      sexFilter,
      ageFilter,
      speciesProfile,
      todayIso,
      hasCarrierFilter,
      carrierFilterMode,
      carrierTraitQuery: deferredCarrierTraitQuery,
      fullCarrierAnalysisById,
      conflictsByAnimalId,
      withdrawalByAnimalId,
      photosByAnimalId,
      missingPhotoOnly,
      pendingPedigreeOnly,
    };
    return [
      filterAndSortHerdAnimals({ ...inputs, sortBy }),
      filterAndSortHerdAnimals({ ...inputs, breedFilter: '' }),
      countHerdVisibleFacets(inputs),
    ] as const;
  }, [
    animals,
    sampleManagedIds,
    deferredQuery,
    statusFilter,
    filterKey,
    sortBy,
    breedFilter,
    sexFilter,
    ageFilter,
    speciesProfile,
    todayIso,
    hasCarrierFilter,
    carrierFilterMode,
    deferredCarrierTraitQuery,
    fullCarrierAnalysisById,
    conflictsByAnimalId,
    withdrawalByAnimalId,
    photosByAnimalId,
    missingPhotoOnly,
    pendingPedigreeOnly,
  ]);
  const {
    activeCount,
    cullCount,
    archivedCount: archivedOptionCount,
    maleCount,
    femaleCount,
    kitCount,
    juniorCount,
    adultCount,
    forSaleCount,
    sampleCount,
    withdrawalCount,
    needsAttentionCount,
    needsFixCount,
    conflictsCount,
    missingPhotoCount,
    pendingPedigreeCount,
  } = facetCounts;
  const herdBreeds = useMemo(() => listHerdBreeds(breedScopedAnimals), [breedScopedAnimals]);
  const noBreedCount = useMemo(
    () => countHerdNoBreedAnimals(breedScopedAnimals),
    [breedScopedAnimals]
  );
  // The picker needs at least two groups to choose between: named breeds plus the no-breed group.
  const breedGroupCount = herdBreeds.length + (noBreedCount > 0 ? 1 : 0);
  const selectedBreedGroup = breedFilter
    ? herdBreeds.find((group) => group.breed === breedFilter)
    : undefined;
  const breedChoiceLabel = breedFilter
    ? breedFilter === HERD_NO_BREED_FILTER
      ? `No breed (${noBreedCount})`
      : selectedBreedGroup
        ? `${selectedBreedGroup.breed} (${selectedBreedGroup.count})`
        : breedFilter
    : `All breeds (${breedScopedAnimals.length})`;
  const ageCountByGroup: Record<HerdAgeGroup, number> = {
    Adult: adultCount,
    Junior: juniorCount,
    Kit: kitCount,
  };

  useEffect(() => {
    if (herdViewMode !== 'by-breed' || breedGroupCount <= 1) setBreedMenuOpen(false);
  }, [herdViewMode, breedGroupCount]);

  // Only show dedicated Animal Page when user explicitly opened an animal (`selectedAnimalId`)
  const activeAnimal = useMemo(() => {
    if (selectedAnimalId && herdById.has(selectedAnimalId)) {
      return herdById.get(selectedAnimalId) ?? null;
    }
    return null;
  }, [selectedAnimalId, herdById]);

  const [activeAnimalLogs, activeAnimalWithdrawal, activeAnimalShowSummary] = useMemo(
    () =>
      [
        activeAnimal ? careLogs.filter((l) => l.animalId === activeAnimal.id) : [],
        activeAnimal ? withdrawalByAnimalId.get(activeAnimal.id) ?? null : null,
        activeAnimal ? computeAnimalShowSummary(activeAnimal, shows, careLogs) : null,
      ] as const,
    [activeAnimal, careLogs, shows, withdrawalByAnimalId]
  );

  const woolModuleVisible = isModulePanelOn('wool');

  const activeAnimalWoolHarvests = useMemo(
    () =>
      activeAnimal && woolModuleVisible
        ? woolHarvests.filter((wh) => wh.animalId === activeAnimal.id)
        : [],
    [activeAnimal, woolHarvests, woolModuleVisible]
  );

  const [eLegLightbox, setELegLightbox] = useState<{
    imageUrl: string;
    title: string;
    subtitle?: string;
  } | null>(null);
  const closeELegLightbox = useCallback(() => setELegLightbox(null), []);
  const eLegLightboxRef = useAccessibleDialog({
    isOpen: Boolean(eLegLightbox),
    onClose: closeELegLightbox,
  });

  const editingAnimalCareLogs = useMemo(
    () => (editingAnimal ? careLogs.filter((l) => l.animalId === editingAnimal.id) : []),
    [careLogs, editingAnimal]
  );

  const [visibleCareLogCount, setVisibleCareLogCount] = useState(30);
  const careLogSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  const inlineAnimalLock = useAsyncKeyedLock();

  useEffect(() => {
    setVisibleCareLogCount(30);
  }, [activeAnimal?.id]);

  const weightPoints = useMemo(
    () =>
      [...activeAnimalLogs]
        .filter((l) => l.weightGrams > 0)
        .sort((a, b) => a.dateIso.localeCompare(b.dateIso)),
    [activeAnimalLogs]
  );

  const offspring = useMemo(
    () =>
      activeAnimal
        ? animals.filter((a) => a.sireId === activeAnimal.id || a.damId === activeAnimal.id)
        : [],
    [animals, activeAnimal]
  );

  const [alleleInference, activeAlleleProvenance] = useMemo(
    () =>
      activeAnimal
        ? ([
            inferHiddenAlleles(activeAnimal, herdById, animals, speciesProfile.name),
            analyzeAlleleProvenance(activeAnimal, herdById, animals, speciesProfile.name, {
              includeInferred: true,
            }),
          ] as const)
        : ([null, null] as const),
    [activeAnimal, herdById, animals, speciesProfile.name]
  );

  const activeCarriers = getAnimalCarrierDisclosures(activeAnimal);

  const herdListResetKey = `${speciesProfile.name}::${statusFilter}::${filterKey}::${sortBy}::${query}::${carrierFilterMode}::${carrierTraitQuery}::${breedFilter}::${sexFilter}::${ageFilter}::${missingPhotoOnly ? '1' : '0'}::${pendingPedigreeOnly ? '1' : '0'}`;
  const herdVirtual = useVirtualWindow({
    itemCount: filteredAnimals.length,
    estimateSize: 80,
    overscan: isConstrainedDevice ? 3 : 8,
    initialFallbackCount: isConstrainedDevice ? 20 : HERD_PAGE_SIZE,
    // The whole page is the single scroll: the list grows to its full height and windows rows
    // against the viewport, so a phone drag never scrolls a nested box under the bottom bar.
    scrollTarget: 'window',
    resetKey: herdListResetKey,
  });
  useEffect(() => {
    scrollTo(0, 0);
  }, [herdListResetKey]);

  const visibleAnimals = useMemo(
    () =>
      sliceVisibleHerdAnimals(
        filteredAnimals,
        herdVirtual.windowRange.startIndex,
        herdVirtual.windowRange.endIndex
      ),
    [
      filteredAnimals,
      herdVirtual.windowRange.startIndex,
      herdVirtual.windowRange.endIndex,
    ]
  );

  const carrierAnalysisById = useMemo(
    () =>
      buildCarrierAnalysisById(
        hasCarrierFilter,
        fullCarrierAnalysisById,
        activeAnimal,
        visibleAnimals,
        herdById
      ),
    [hasCarrierFilter, fullCarrierAnalysisById, activeAnimal, visibleAnimals, herdById]
  );
  const activeLineageAnalysis = useMemo(
    () => (activeAnimal ? carrierAnalysisById.get(activeAnimal.id) ?? null : null),
    [activeAnimal, carrierAnalysisById]
  );

  const visibleCoiByAnimalId = useMemo(
    () =>
      buildVisibleCoiByAnimalId(activeAnimal, visibleAnimals, coiByAnimalId, herdById),
    [activeAnimal, visibleAnimals, coiByAnimalId, herdById]
  );
  const checkedIdSet = useMemo(() => new Set(checkedIds), [checkedIds]);
  const [filteredIds, filteredIdSet] = useMemo(() => {
    const ids = filteredAnimals.map((a) => a.id);
    return [ids, new Set(ids)] as const;
  }, [filteredAnimals]);
  const visibleCheckedIds = useMemo(
    () => checkedIds.filter((id) => filteredIdSet.has(id)),
    [checkedIds, filteredIdSet]
  );
  const allShownChecked =
    filteredIds.length > 0 && filteredIds.every((id) => checkedIdSet.has(id));

  const toggleChecked = (id: string) => {
    setConfirmBatchDelete(false);
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllShown = () => {
    setConfirmBatchDelete(false);
    if (allShownChecked) {
      setCheckedIds([]);
    } else {
      setCheckedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  useEffect(() => {
    setCheckedIds((prev) => {
      const next = prev.filter((id) => filteredIdSet.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [filteredIdSet, setCheckedIds]);

  useEffect(() => {
    if (confirmBatchDelete && checkedIds.some((id) => !filteredIdSet.has(id))) {
      setConfirmBatchDelete(false);
    }
  }, [checkedIds, confirmBatchDelete, filteredIdSet, setConfirmBatchDelete]);

  useEffect(() => {
    setShowLogForm(false);
    resetLogFields();
  }, [speciesProfile.id, selectedAnimalId]);

  // Opening a record or tapping a parent/offspring swaps the animal on the same /herd/ route,
  // so the window would keep the herd list's scroll offset and show the record mid-page.
  // Start every animal record at the top so the ear tattoo, name and actions are on screen;
  // clearing the record puts the herd list back at the row it was opened from.
  useEffect(() => {
    if (selectedAnimalId) {
      scrollTo({ top: 0, left: 0, behavior: 'auto' });
      return;
    }
    const savedTop = herdListScrollMemory.top;
    if (savedTop) {
      herdListScrollMemory.top = 0;
      scrollTo({ top: savedTop, left: 0, behavior: 'auto' });
    }
  }, [selectedAnimalId]);

  useEffect(() => {
    if (!showLogForm) setEditingCareLogId(null);
  }, [showLogForm]);

  return [
    withdrawalByAnimalId,
    hiddenFromActiveLabel,
    speciesGeneticsSpec,
    carrierSuggestions,
    filteredAnimals,
    breedScopedAnimals,
    herdBreeds,
    noBreedCount,
    breedGroupCount,
    breedChoiceLabel,
    ageCountByGroup,
    activeCount,
    cullCount,
    archivedOptionCount,
    maleCount,
    femaleCount,
    kitCount,
    juniorCount,
    adultCount,
    forSaleCount,
    sampleCount,
    withdrawalCount,
    needsAttentionCount,
    needsFixCount,
    conflictsCount,
    missingPhotoCount,
    pendingPedigreeCount,
    activeAnimal,
    activeAnimalLogs,
    activeAnimalWithdrawal,
    activeAnimalShowSummary,
    woolModuleVisible,
    activeAnimalWoolHarvests,
    eLegLightbox,
    setELegLightbox,
    closeELegLightbox,
    eLegLightboxRef,
    editingAnimalCareLogs,
    visibleCareLogCount,
    setVisibleCareLogCount,
    careLogSubmitLock,
    inlineAnimalLock,
    weightPoints,
    offspring,
    alleleInference,
    activeAlleleProvenance,
    activeCarriers,
    herdVirtual,
    visibleAnimals,
    carrierAnalysisById,
    activeLineageAnalysis,
    visibleCoiByAnimalId,
    checkedIdSet,
    visibleCheckedIds,
    allShownChecked,
    toggleChecked,
    toggleSelectAllShown,
  ] as const;
}
