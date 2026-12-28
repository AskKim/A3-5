/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lists the animals for the active species, with search, filters, bulk actions and a full profile page for each animal.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Herd registry and single-animal profile screen for one species: multi-select and bulk actions,
 * status-filtered counts, the dedicated profile page, and the primary-photo print option.
 * Strictly shows ONLY animals where `animal.species === activeData.speciesProfile.name`.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useHerdFilterState } from './herd/useHerdFilterState';
import { isAppRouteEnabled } from '../app/ModuleHider';
import { evaluateSetupState } from '../domain/onboarding';
import { resolveSavedViewsScope } from '../domain/savedViews';
import { useHerdBreedFilters } from './herd/useHerdBreedFilters';
import { useHerdCareLogForm } from './herd/useHerdCareLogForm';
import { useHerdPrintState } from './herd/useHerdPrintState';
import { useHerdViewData } from './herd/useHerdViewData';
import { useHerdPhotoHydration } from './herd/useHerdPhotoHydration';
import { useHerdScreenInteraction } from './herd/useHerdScreenInteraction';
import { useSpeciesReset } from '../hooks/useSpeciesReset';
import { bindHerdScreenActions } from './herdScreenStoreProps';
import type { HerdScreenStore } from './herdScreenStoreProps';
import {
  countSpeciesTestingRecords,
  collectSampleManagedAnimalIds,
  resolveSpeciesHerdView,
  resolveSpeciesWeightUnit,
  WorkspaceSnapshot,
} from '../domain/models';
import type { ActiveSpeciesData } from '../hooks/workspaceStore/storeFacades';
import { renderHerdScreenView } from './herd/HerdScreenView';

interface HerdScreenProps {
  store: HerdScreenStore;
  snapshot: WorkspaceSnapshot;
  activeData: ActiveSpeciesData;
  onOpenPedigreeForAnimal: (animalId: string) => void;
  onStartBreedingForAnimal?: ((animalId: string) => void) | undefined;
  requestedWithdrawalFocusNonce?: number | undefined;
  onConsumeWithdrawalFocus?: (() => void) | undefined;
  onOpenBench: () => void;
  onOpenELegs?: (() => void) | undefined;
  isConstrainedDevice?: boolean | undefined;
  onOpenHealthReference?: ((section?: 'all' | 'wikis' | 'pdfs') => void) | undefined;
  onOpenImportExportHub?: ((section?: import('./ImportExportHubScreen').ImportExportHubSection) => void) | undefined;
}

export function HerdScreen({
  store,
  snapshot,
  activeData,
  requestedWithdrawalFocusNonce = 0,
  onConsumeWithdrawalFocus,
  isConstrainedDevice = false,
  ...viewProps
}: HerdScreenProps) {
  const herdActions = bindHerdScreenActions(store);
  const settings = snapshot.settings;
  const allAnimals = snapshot.animals;
  const selectedAnimalId = store.selectedAnimalId;
  const requestedConflictFocusNonce = store.requestedHerdConflictNonce;
  const {
    speciesProfile,
    animals,
    photosByAnimalId,
    primaryPhotoByAnimalId,
    herdById,
    conflictsByAnimalId,
    coiByAnimalId,
    careLogs,
    shows,
    woolHarvests = [],
  } = activeData;
  const [comparePair, setComparePair] = useState<[string, string] | null>(null);
  const compareTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [qrScannerOpen, setQrScannerOpen] = useState(false);
  const qrTriggerRef = useRef<HTMLButtonElement | null>(null);

  // The species' herd view setting: every breed in one list, or a breed picker that opens already
  // sorted by breed. The Bench and the other screens keep their own behavior until this is proven.
  const herdViewMode = resolveSpeciesHerdView(settings, speciesProfile.name);
  const breedState = useHerdBreedFilters();
  const [
    breedFilter, setBreedFilter, sexFilter, setSexFilter, ageFilter, setAgeFilter, breedMenuOpen,
    setBreedMenuOpen, breedMenuRef, breedMenuButtonRef,
  ] = breedState;

  const effectiveWeightUnit = resolveSpeciesWeightUnit(speciesProfile, settings);

  // A workspace that holds only sample records opens on the live herd: the sample data ships
  // archived ancestors and opening on `all` would show them before the keeper's own records.
  const sampleOnlyWorkspace = useMemo(() => {
    const setup = evaluateSetupState(snapshot);
    return setup.sampleRecordCount > 0 && setup.realRecordCount === 0;
  }, [snapshot]);
  const speciesSampleRecordCount = useMemo(
    () => countSpeciesTestingRecords(snapshot, speciesProfile.name),
    [snapshot, speciesProfile.name]
  );
  // Sample animals are always sample animals: the chip stays after an edit, and descendants of a
  // sample parent carry it too.
  const sampleManagedIds = useMemo(
    () => collectSampleManagedAnimalIds(snapshot.animals),
    [snapshot.animals]
  );
  const isSampleAnimal = (animal: { id: string }) => sampleManagedIds.has(animal.id);
  const herdViewsScope = resolveSavedViewsScope(speciesProfile.name, sampleOnlyWorkspace);
  const {
    query, setQuery, statusFilter, setStatusFilter, filterKey, setFilterKey, sortBy, setSortBy,
    carrierFilterMode, setCarrierFilterMode, carrierTraitQuery, setCarrierTraitQuery,
    missingPhotoOnly, setMissingPhotoOnly, pendingPedigreeOnly, setPendingPedigreeOnly, checkedIds,
    setCheckedIds, confirmBatchDelete, setConfirmBatchDelete,
    savedPresets, activePresetId, savedViewWarning, saveCurrentAsPreset, applyPreset, deletePreset,
  } = useHerdFilterState('all', herdViewMode === 'by-breed' ? 'breed' : 'default', herdViewsScope);
  const [migrationModalState, setMigrationModalState] = useState<{
    mode: 'single' | 'multi-select';
    animalIds: string[];
  } | null>(null);

  useSpeciesReset(speciesProfile.name, () => {
    setCheckedIds([]);
    setConfirmBatchDelete(false);
    setMigrationModalState(null);
    printState[21](null);
    printState[25]({});
    printState[27](false);
    setCarrierFilterMode('all');
    setCarrierTraitQuery('');
    setMissingPhotoOnly(false);
    setPendingPedigreeOnly(false);
    setBreedFilter('');
    setSexFilter('all');
    setAgeFilter('all');
    setBreedMenuOpen(false);
  });

  const resetHerdFilters = () => {
    setStatusFilter('Active');
    setFilterKey('all');
    setBreedFilter('');
    setSexFilter('all');
    setAgeFilter('all');
    setCarrierFilterMode('all');
    setCarrierTraitQuery('');
    setMissingPhotoOnly(false);
    setPendingPedigreeOnly(false);
    setQuery('');
    setBreedMenuOpen(false);
  };

  const hasActiveHerdFilters =
    statusFilter !== 'Active' ||
    filterKey !== 'all' ||
    breedFilter !== '' ||
    sexFilter !== 'all' ||
    ageFilter !== 'all' ||
    carrierFilterMode !== 'all' ||
    carrierTraitQuery.trim().length > 0 ||
    missingPhotoOnly ||
    pendingPedigreeOnly;

  useEffect(() => {
    if (speciesSampleRecordCount === 0 && filterKey === 'Sample') setFilterKey('all');
  }, [speciesSampleRecordCount, filterKey, setFilterKey]);

  useEffect(() => {
    if (!breedMenuOpen) return;
    const handleHerdKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setBreedMenuOpen(false);
      breedMenuButtonRef.current?.focus();
    };
    const handleHerdPointerDown = (event: PointerEvent) => {
      if (!breedMenuRef.current?.contains(event.target as Node | null)) {
        setBreedMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleHerdKeyDown);
    document.addEventListener('pointerdown', handleHerdPointerDown);
    return () => {
      document.removeEventListener('keydown', handleHerdKeyDown);
      document.removeEventListener('pointerdown', handleHerdPointerDown);
    };
  }, [breedMenuOpen]);

  useEffect(() => {
    if (requestedConflictFocusNonce && requestedConflictFocusNonce > 0) {
      setFilterKey('Conflicts');
      setSortBy('conflicts_first');
    }
  }, [requestedConflictFocusNonce]);

  useEffect(() => {
    if (requestedWithdrawalFocusNonce && requestedWithdrawalFocusNonce > 0) {
      setFilterKey('Withdrawal');
      setSortBy('withdrawal_soonest');
      onConsumeWithdrawalFocus?.();
    }
  }, [requestedWithdrawalFocusNonce, onConsumeWithdrawalFocus]);

  const interaction = useHerdScreenInteraction(
    store,
    animals,
    speciesProfile,
    speciesSampleRecordCount,
    settings.lastRestoreMeta?.restoredAtIso
  );

  const printState = useHerdPrintState(settings);

  useHerdPhotoHydration(
    printState,
    store,
    primaryPhotoByAnimalId,
    allAnimals,
    isConstrainedDevice,
    snapshot,
    speciesProfile
  );

  const careLogForm = useHerdCareLogForm(effectiveWeightUnit);

  const viewData = useHerdViewData(
    careLogs, shows, woolHarvests, animals, herdById, coiByAnimalId, photosByAnimalId, conflictsByAnimalId, sampleManagedIds, speciesProfile, statusFilter, filterKey, sortBy, breedFilter, sexFilter, ageFilter, query, carrierFilterMode, carrierTraitQuery, missingPhotoOnly, pendingPedigreeOnly, herdViewMode, setBreedMenuOpen, selectedAnimalId, interaction[0], checkedIds, confirmBatchDelete, isConstrainedDevice, setCheckedIds, setConfirmBatchDelete, careLogForm[0], careLogForm[1], careLogForm[35], careLogForm[3]
  );
  const [saleSheetOpen, setSaleSheetOpen] = useState(false);
  return renderHerdScreenView(
    breedState,
    interaction,
    printState,
    careLogForm,
    viewData,
    herdActions,
    allAnimals,
    effectiveWeightUnit,
    activeData.breedings,
    setMigrationModalState,
    settings,
    speciesProfile,
    herdById,
    conflictsByAnimalId,
    photosByAnimalId,
    primaryPhotoByAnimalId,
    snapshot.speciesProfiles,
    store,
    query,
    setQuery,
    statusFilter,
    setStatusFilter,
    filterKey,
    setFilterKey,
    speciesSampleRecordCount,
    sortBy,
    setSortBy,
    herdViewMode,
    animals,
    carrierFilterMode,
    setCarrierFilterMode,
    carrierTraitQuery,
    setCarrierTraitQuery,
    confirmBatchDelete,
    setConfirmBatchDelete,
    isSampleAnimal,
    activeData.cages,
    shows,
    careLogs,
    woolHarvests,
    isConstrainedDevice,
    migrationModalState,
    setCheckedIds,
    snapshot,
    saleSheetOpen,
    setSaleSheetOpen,
    hasActiveHerdFilters,
    resetHerdFilters,
    viewProps,
    {
      herdViewsScope,
      missingPhotoOnly,
      setMissingPhotoOnly,
      pendingPedigreeOnly,
      setPendingPedigreeOnly,
      savedPresets,
      activePresetId,
      savedViewWarning,
      saveCurrentAsPreset,
      applyPreset,
      deletePreset,
      comparePair,
      setComparePair,
      compareTriggerRef,
      qrScannerOpen,
      setQrScannerOpen,
      qrTriggerRef,
    },
  );
}
