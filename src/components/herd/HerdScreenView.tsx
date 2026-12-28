/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd screen's render and its care-log, show-leg and print-preview actions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Render markup and action bodies moved verbatim from `HerdScreen.tsx` (SWEEP-2026-12-27 R10(a)).
 * The screen owns every hook and passes its state in; this module only renders the same tree and
 * closes over the same callbacks.
 */

import React, { useMemo, type ComponentProps } from 'react';
import { ChevronDown, ClipboardCheck, Plus, QrCode, Search, Tag, X } from 'lucide-react';
import { AnimalProfileView } from './AnimalProfileView';
import { SaveFailureNotice } from '../SaveFailureNotice';
import { ModuleOwned } from '../ModuleOwned';
import { HerdCarrierFilter } from './HerdCarrierFilter';
import { HerdBulkActionBar } from './HerdBulkActionBar';
import { HerdSaleSheetModal } from './HerdSaleSheetModal';
import { HerdListCard } from './HerdListCard';
import { HerdOverlays } from './HerdOverlays';
import { HerdSavedViewsBar } from './HerdSavedViewsBar';
import { CompareTwoAnimalsModal } from './CompareTwoAnimalsModal';
import { LegEntryButton } from './LegEntryButton';
import { HERD_AGE_BRACKETS, HERD_NO_BREED_FILTER } from './herdSelectors';
import { countThreeGenKnownSlots } from '../../domain/pedigreeCalculator';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { lazyNamedRoute } from '@utils/lazyRoute';
import { buildPetBirthCertificateFileName, generatePetBirthCertificateHtml } from '../../domain/alternativeCertificates';
import { buildBreederShowcaseFileName, generateBreederShowcaseHtml } from '../../domain/breederShowcase';
import { buildShareablePedigreeCardFileName, generateShareablePedigreeCardHtml } from '../../domain/shareablePedigreeCard';
import { buildDefaultBreederContactLine, generateFormalPedigreeHtml, generateThermalCageCardHtml } from '../../domain/syncAndExports';
import { resolveBatchPrintAnimals } from '../../domain/batchPrint';
import { buildStockSheetPrintHtml } from '../../domain/stockSheetPrint';
import { computeAnimalShowSummary } from '../../domain/showResults';
import { NEW_BODY_CONDITION_SCALE } from '../../domain/bodyConditionScale';
import { formatWeightInputValue, parseWeightInputToGrams } from '../../domain/models/weightInput';
import { addDaysIso, getSpeciesIdentifierLabels, safeNonNegNumber, todayDateIso } from '../../domain/models';
import { getWeightInputMeta } from '../../domain/models/weightInput';
import type { Animal, CareLog, SpeciesHerdViewMode, SpeciesProfile, WorkspaceSettings, WorkspaceSnapshot } from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { HerdScreenStore } from '../herdScreenStoreProps';
import type { ShowLegRecordResult } from './HerdCareJournal';
import type { HerdOverlaysDeps } from './HerdOverlays';
import type { AnimalProfileViewDeps } from './animalProfile/types';
import type { HerdAgeFilter } from './herdSelectors';
import type { HerdSortOption, HerdStatusFilter } from './useHerdFilterState';

type ViewData = ReturnType<typeof import('./useHerdViewData').useHerdViewData>;
type Interaction = ReturnType<typeof import('./useHerdScreenInteraction').useHerdScreenInteraction>;
type PrintState = ReturnType<typeof import('./useHerdPrintState').useHerdPrintState>;
type CareLogForm = ReturnType<typeof import('./useHerdCareLogForm').useHerdCareLogForm>;
type BreedState = ReturnType<typeof import('./useHerdBreedFilters').useHerdBreedFilters>;
type FilterState = ReturnType<typeof import('./useHerdFilterState').useHerdFilterState>;
type HerdActions = ReturnType<typeof import('../herdScreenStoreProps').bindHerdScreenActions>;

export interface HerdScreenExtras {
  herdViewsScope: string;
  missingPhotoOnly: FilterState['missingPhotoOnly'];
  setMissingPhotoOnly: FilterState['setMissingPhotoOnly'];
  pendingPedigreeOnly: FilterState['pendingPedigreeOnly'];
  setPendingPedigreeOnly: FilterState['setPendingPedigreeOnly'];
  savedPresets: FilterState['savedPresets'];
  activePresetId: FilterState['activePresetId'];
  savedViewWarning: FilterState['savedViewWarning'];
  saveCurrentAsPreset: FilterState['saveCurrentAsPreset'];
  applyPreset: FilterState['applyPreset'];
  deletePreset: FilterState['deletePreset'];
  comparePair: [string, string] | null;
  setComparePair: React.Dispatch<React.SetStateAction<[string, string] | null>>;
  compareTriggerRef: React.MutableRefObject<HTMLButtonElement | null>;
  qrScannerOpen: boolean;
  setQrScannerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  qrTriggerRef: React.MutableRefObject<HTMLButtonElement | null>;
}

const SHARED_CLASS_1 = 'min-h-11 max-w-full px-2 py-0.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-[11px] font-medium shrink-0';
const SHARED_CLASS_2 = 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]';
const SHARED_CLASS_3 = 'min-h-11 max-w-full px-3 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium shrink-0';
const SHARED_CLASS_4 = 'hover:bg-[var(--workspace-subtle)]';
const SHARED_CLASS_5 = 'w-4 h-4 text-[var(--workspace-sage)] shrink-0';

const QrCardScannerModal = lazyNamedRoute<
  ComponentProps<typeof import('../common/QrCardScannerModal')['QrCardScannerModal']>
>(() => import('../common/QrCardScannerModal'), 'QrCardScannerModal', 'QR Card Scanner');

const WoolHarvestPanel = lazyNamedRoute<
  ComponentProps<typeof import('../WoolHarvestPanel')['WoolHarvestPanel']>
>(() => import('../WoolHarvestPanel'), 'WoolHarvestPanel', 'Wool & Fiber Panel');

export function renderHerdScreenView(
  [
    breedFilter, setBreedFilter, sexFilter, setSexFilter, ageFilter, setAgeFilter, breedMenuOpen,
    setBreedMenuOpen, breedMenuRef, breedMenuButtonRef,
  ]: BreedState,
  [
    editingAnimal, setEditingAnimal, showAnimalModal, setShowAnimalModal, pendingAnimalDraft,
    showSampleBeforeAdd, setShowSampleBeforeAdd, beginAddAnimal, openPendingAnimalDraft,
    finishSampleAsk, showColdStoreModal, setShowColdStoreModal, showSpeciesSettings,
    setShowSpeciesSettings,
  ]: Interaction,
  [
    pedigreeDocMode, setPedigreeDocMode, pedigreePrintOptions, setPedigreePrintOptions,
    previewDoc, setPreviewDoc, showcaseOptions, setShowcaseOptions, showcaseHydratedPhotos,
    , birthCertOptions, setBirthCertOptions,
    familyPortraitPhotosByAnimalId, setFamilyPortraitPhotosByAnimalId, includeThermalCageCardQr,
    setIncludeThermalCageCardQr, pedigreeIncludePhotoOverride, setPedigreeIncludePhotoOverride,
    hydratedPedigreePhoto, setHydratedPedigreePhoto, batchPrintSubjects, setBatchPrintSubjects,
    batchPrintOptions, setBatchPrintOptions, batchHydratedPhotos, setBatchHydratedPhotos,
    batchPhotoHydrating, setBatchPhotoHydrating,
  ]: PrintState,
  [
    showLogForm, setShowLogForm, editingCareLogId, setEditingCareLogId, editingCareLogBaseRevRef,
    logType, setLogType, logTitle, setLogTitle, logDateIso, setLogDateIso, logWeightInput,
    setLogWeightInput, logWeightUnit, setLogWeightUnit, logNotes, setLogNotes, logMedicationName,
    setLogMedicationName, logDosage, setLogDosage, logAdministrationRoute,
    setLogAdministrationRoute, logWithdrawalDays, setLogWithdrawalDays, logBodyConditionScore,
    setLogBodyConditionScore, logFamachaScore, setLogFamachaScore, logFecalEggCount,
    setLogFecalEggCount, logUltrasoundResult, setLogUltrasoundResult, logUltrasoundFetalCount,
    setLogUltrasoundFetalCount, resetLogFields,
  ]: CareLogForm,
  [
    withdrawalByAnimalId, hiddenFromActiveLabel, speciesGeneticsSpec, carrierSuggestions,
    filteredAnimals, breedScopedAnimals, herdBreeds, noBreedCount, breedGroupCount,
    breedChoiceLabel, ageCountByGroup, activeCount, cullCount, archivedOptionCount, maleCount,
    femaleCount, , , , forSaleCount, sampleCount, withdrawalCount,
    needsAttentionCount, needsFixCount, conflictsCount, missingPhotoCount, pendingPedigreeCount,
    activeAnimal, activeAnimalLogs,
    activeAnimalWithdrawal, activeAnimalShowSummary, woolModuleVisible, activeAnimalWoolHarvests,
    eLegLightbox, setELegLightbox, closeELegLightbox, eLegLightboxRef, editingAnimalCareLogs,
    visibleCareLogCount, setVisibleCareLogCount, careLogSubmitLock, inlineAnimalLock, weightPoints,
    offspring, alleleInference, activeAlleleProvenance, activeCarriers, herdVirtual, visibleAnimals,
    carrierAnalysisById, activeLineageAnalysis, visibleCoiByAnimalId, checkedIdSet,
    visibleCheckedIds, allShownChecked, toggleChecked, toggleSelectAllShown,
  ]: ViewData,
  {
    onSaveAnimal, onDeleteAnimal, onDeleteAnimalsBatch, onMigrateAnimalsSpecies,
    onToggleIncludePhotoOnPedigree, onDeleteCareLog, onIgnoreConflicts, onRestoreConflictAlert,
    onUpdateSettings,
  }: HerdActions,
  allAnimals: Animal[],
  effectiveWeightUnit: AnimalProfileViewDeps['effectiveWeightUnit'],
  breedings: AnimalProfileViewDeps['breedings'],
  setMigrationModalState: HerdOverlaysDeps['setMigrationModalState'],
  settings: WorkspaceSettings,
  speciesProfile: ActiveSpeciesData['speciesProfile'],
  herdById: AnimalProfileViewDeps['herdById'],
  conflictsByAnimalId: AnimalProfileViewDeps['conflictsByAnimalId'],
  photosByAnimalId: AnimalProfileViewDeps['photosByAnimalId'],
  primaryPhotoByAnimalId: HerdOverlaysDeps['primaryPhotoByAnimalId'],
  speciesProfiles: SpeciesProfile[],
  store: HerdScreenStore,
  query: FilterState['query'],
  setQuery: FilterState['setQuery'],
  statusFilter: FilterState['statusFilter'],
  setStatusFilter: FilterState['setStatusFilter'],
  filterKey: FilterState['filterKey'],
  setFilterKey: FilterState['setFilterKey'],
  speciesSampleRecordCount: number,
  sortBy: FilterState['sortBy'],
  setSortBy: FilterState['setSortBy'],
  herdViewMode: import('../../domain/models').SpeciesHerdViewMode,
  animals: Animal[],
  carrierFilterMode: FilterState['carrierFilterMode'],
  setCarrierFilterMode: FilterState['setCarrierFilterMode'],
  carrierTraitQuery: FilterState['carrierTraitQuery'],
  setCarrierTraitQuery: FilterState['setCarrierTraitQuery'],
  confirmBatchDelete: FilterState['confirmBatchDelete'],
  setConfirmBatchDelete: FilterState['setConfirmBatchDelete'],
  isSampleAnimal: ComponentProps<typeof HerdListCard>['isSampleAnimal'],
  cages: ActiveSpeciesData['cages'],
  shows: ActiveSpeciesData['shows'],
  careLogs: ActiveSpeciesData['careLogs'],
  woolHarvests: HerdOverlaysDeps['woolHarvests'],
  isConstrainedDevice: boolean,
  migrationModalState: HerdOverlaysDeps['migrationModalState'],
  setCheckedIds: FilterState['setCheckedIds'],
  snapshot: WorkspaceSnapshot,
  saleSheetOpen: boolean,
  setSaleSheetOpen: (open: boolean) => void,
  hasActiveHerdFilters: boolean,
  resetHerdFilters: () => void,

  {
    onOpenPedigreeForAnimal,
    onStartBreedingForAnimal,
    onOpenBench,
    onOpenELegs,
    onOpenHealthReference,
    onOpenImportExportHub,
  }: {
    onOpenPedigreeForAnimal: AnimalProfileViewDeps['onOpenPedigreeForAnimal'];
    onStartBreedingForAnimal?: AnimalProfileViewDeps['onStartBreedingForAnimal'];
    onOpenBench: () => void;
    onOpenELegs?: (() => void) | undefined;
    onOpenHealthReference?: AnimalProfileViewDeps['onOpenHealthReference'];
    onOpenImportExportHub?: HerdOverlaysDeps['onOpenImportExportHub'];
  },
  herdExtras: HerdScreenExtras,
) {
  const {
    herdViewsScope, missingPhotoOnly, setMissingPhotoOnly, pendingPedigreeOnly,
    setPendingPedigreeOnly, savedPresets, activePresetId, savedViewWarning,
    saveCurrentAsPreset, applyPreset, deletePreset,
    comparePair, setComparePair, compareTriggerRef, qrScannerOpen, setQrScannerOpen, qrTriggerRef,
  } = herdExtras;
  const qrCodesEnabled = isAppRouteEnabled('qr-codes');
  const weightMeta = getWeightInputMeta(effectiveWeightUnit);
  const idLabels = getSpeciesIdentifierLabels(speciesProfile.name);
  // The species' identifier has one name in speech: the first term of its short label. "Ear Tattoo
  // / ID" is the header a printed table needs; a search sentence says "Ear Tattoo" once.
  const identifierSearchTerm = (idLabels.shortLabel.split('/')[0] ?? '').trim() || 'ID';
  const filteredIds = useMemo(() => filteredAnimals.map((a) => a.id), [filteredAnimals]);
  const pedigreeRouteEnabled = isAppRouteEnabled('pedigree');
  const showPedigreeCompleteness = pedigreeRouteEnabled && settings.showShowBreederTerms !== false;
  const pedigreeCompletenessCache = useMemo(
    () => new Map<string, number>(),
    [herdById, speciesProfile]
  );
  const pedigreeKnown3GenById = useMemo(() => {
    if (!showPedigreeCompleteness) return undefined;
    const map = new Map<string, number>();
    for (const animal of visibleAnimals) {
      let known = pedigreeCompletenessCache.get(animal.id);
      if (known === undefined) {
        known = countThreeGenKnownSlots(animal, herdById, speciesProfile).known;
        pedigreeCompletenessCache.set(animal.id, known);
      }
      map.set(animal.id, known);
    }
    return map;
  }, [showPedigreeCompleteness, visibleAnimals, herdById, speciesProfile, pedigreeCompletenessCache]);

  const startEditCareLog = (log: CareLog) => {
    setEditingCareLogId(log.id);
    editingCareLogBaseRevRef.current = typeof log._rev === 'number' ? log._rev : null;
    setLogType(log.type);
    setLogDateIso(log.dateIso);
    setLogTitle(log.title || '');
    setLogWeightUnit(null);
    setLogWeightInput(
      log.weightGrams > 0 ? formatWeightInputValue(log.weightGrams, effectiveWeightUnit) : ''
    );
    setLogNotes(log.notes || '');
    setLogMedicationName(log.medicationName || '');
    setLogDosage(log.dosage || '');
    setLogAdministrationRoute(log.administrationRoute || '');
    setLogWithdrawalDays((log.withdrawalDays ?? 0) > 0 ? String(log.withdrawalDays) : '');
    setLogBodyConditionScore((log.bodyConditionScore ?? 0) > 0 ? String(log.bodyConditionScore) : '');
    setLogFamachaScore((log.famachaScore ?? 0) > 0 ? String(log.famachaScore) : '');
    setLogFecalEggCount((log.fecalEggCount ?? 0) > 0 ? String(log.fecalEggCount) : '');
    setLogUltrasoundResult(log.ultrasoundResult || '');
    setLogUltrasoundFetalCount(
      (log.ultrasoundFetalCount ?? 0) > 0 ? String(log.ultrasoundFetalCount) : ''
    );
    setShowLogForm(true);
  };

  const submitCareLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAnimal) return;
    await careLogSubmitLock.runLocked(async () => {
      const effectiveDate = logDateIso || todayDateIso();
      const withdrawalDays =
        logType === 'Health / Vet' ? safeNonNegNumber(logWithdrawalDays, true, 3650) : 0;
      const withdrawalClearDateIso =
        withdrawalDays > 0 ? addDaysIso(effectiveDate, withdrawalDays) : '';
      const isHealthScore = logType === 'Health Score / BCS';
      const isScan = logType === 'Ultrasound' || logType === 'Palpation';
      const parsedWeight = parseWeightInputToGrams(logWeightInput, logWeightUnit);
      const previousLog = editingCareLogId
        ? careLogs.find((log) => log.id === editingCareLogId)
        : undefined;
      const draft = {
        species: speciesProfile.name,
        animalId: activeAnimal.id,
        dateIso: effectiveDate,
        type: logType,
        title: logTitle.trim() || logType,
        weightGrams: Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : 0,
        showLegEarned: previousLog?.showLegEarned ?? false,
        medicationName: logType === 'Health / Vet' ? logMedicationName.trim() : '',
        dosage: logType === 'Health / Vet' ? logDosage.trim() : '',
        administrationRoute: logType === 'Health / Vet' ? logAdministrationRoute.trim() : '',
        withdrawalDays,
        withdrawalClearDateIso,
        bodyConditionScore: isHealthScore ? safeNonNegNumber(logBodyConditionScore, false, 20) : 0,
        bodyConditionScale: isHealthScore ? NEW_BODY_CONDITION_SCALE : undefined,
        famachaScore: isHealthScore ? safeNonNegNumber(logFamachaScore, true, 5) : 0,
        fecalEggCount: isHealthScore ? safeNonNegNumber(logFecalEggCount, true, 1_000_000) : 0,
        ultrasoundResult: isScan ? logUltrasoundResult : '',
        ultrasoundFetalCount: isScan ? safeNonNegNumber(logUltrasoundFetalCount, true, 100) : 0,
        notes: logNotes.trim(),
      };
      const saved = editingCareLogId
        ? await store.updateCareLog(
            { ...draft, id: editingCareLogId },
            editingCareLogBaseRevRef.current ?? undefined
          )
        : await store.addCareLog(draft);
      if (saved !== false) {
        resetLogFields();
        setShowLogForm(false);
      }
    });
  };

  const recordHerdShowLeg = async (): Promise<ShowLegRecordResult> => {
    if (!activeAnimal) {
      return { ok: false, reason: 'No animal is open. The leg was not added.' };
    }
    if (!activeAnimal.breed.trim()) {
      return {
        ok: false,
        reason: `${activeAnimal.name} has no breed recorded, so the leg was not added.`,
      };
    }
    const dateIso = todayDateIso();
    const saved = await store.addCareLog({
      species: speciesProfile.name,
      animalId: activeAnimal.id,
      dateIso,
      type: 'Show / Leg',
      title: `Show leg — ${activeAnimal.name}`,
      weightGrams: 0,
      showLegEarned: true,
      notes: '',
    });
    if (!saved) {
      return { ok: false, reason: 'Storage refused the save. The leg was not added.' };
    }
    const pendingLog: CareLog = {
      id: 'pending-show-leg',
      species: speciesProfile.name,
      animalId: activeAnimal.id,
      dateIso,
      type: 'Show / Leg',
      title: `Show leg — ${activeAnimal.name}`,
      weightGrams: 0,
      showLegEarned: true,
      notes: '',
      createdAt: '',
      updatedAt: '',
    };
    const legCount = computeAnimalShowSummary(activeAnimal, shows, [
      ...activeAnimalLogs,
      pendingLog,
    ]).effectiveLegs;
    return { ok: true, legCount };
  };

  const openFormalPedigreePreview = (subject: Animal) => {
    const initialIncludePhoto = Boolean(settings.includePhotoOnPedigree);
    setPedigreeIncludePhotoOverride(initialIncludePhoto);
    const effectiveContactLine =
      pedigreePrintOptions.breederContactLine || buildDefaultBreederContactLine(settings);
    if (effectiveContactLine && !pedigreePrintOptions.breederContactLine) {
      setPedigreePrintOptions((prev) => ({
        ...prev,
        breederContactLine: effectiveContactLine,
      }));
    }
    const primaryPhotoRecord = initialIncludePhoto
      ? primaryPhotoByAnimalId.get(subject.id)
      : undefined;
    const primaryPhoto = primaryPhotoRecord
      ? primaryPhotoRecord.dataUrl ||
        (hydratedPedigreePhoto?.photoId === primaryPhotoRecord.id
          ? hydratedPedigreePhoto.dataUrl
          : primaryPhotoRecord.thumbnailDataUrl)
      : undefined;
    setBatchPrintSubjects(null);
    setBatchHydratedPhotos({});
    setPedigreeDocMode('formal_certificate');
    setPreviewDoc({
      title: `Formal Pedigree (.HTM / PDF) — ${subject.name}`,
      filename: `pedigree-${subject.tattoo || subject.id}.htm`,
      isPedigree: true,
      pedigreeSubject: subject,
      html: generateFormalPedigreeHtml(
        subject,
        allAnimals,
        speciesProfiles,
        settings,
        settings.defaultGenerations,
        primaryPhoto,
        {
          ...pedigreePrintOptions,
          breederContactLine: effectiveContactLine,
          shows,
          careLogs,
          woolHarvests: woolModuleVisible ? woolHarvests : [],
          woolModuleVisible,
          ancestorPhotosByAnimalId:
            pedigreePrintOptions.layoutPreset === 'family_portrait'
              ? familyPortraitPhotosByAnimalId
              : undefined,
        }
      ),
    });
  };

  const openBirthCertificatePreview = (subject: Animal) => {
    setBatchPrintSubjects(null);
    setBatchHydratedPhotos({});
    setBirthCertOptions((prev) => ({
      ...prev,
      companionFamilyName: subject.buyerName || prev.companionFamilyName || '',
    }));
    const primaryRec = primaryPhotoByAnimalId.get(subject.id);
    const photoUrl =
      primaryRec && birthCertOptions.includePrimaryPhoto
        ? primaryRec.dataUrl || primaryRec.thumbnailDataUrl
        : undefined;
    setPreviewDoc({
      title: `Pet Birth Certificate — ${subject.name}`,
      filename: buildPetBirthCertificateFileName(subject),
      birthCertSubject: subject,
      html: generatePetBirthCertificateHtml(subject, allAnimals, speciesProfiles, settings, {
        primaryPhotoDataUrl: photoUrl,
        companionFamilyName: subject.buyerName || birthCertOptions.companionFamilyName,
        keepsakeMessage: birthCertOptions.keepsakeMessage,
      }),
    });
  };

  const openBatchPrintPreview = () => {
    const resolved = resolveBatchPrintAnimals(
      visibleCheckedIds,
      filteredAnimals,
      animals,
      speciesProfile.name
    );
    if (resolved.length === 0) return;
    setPreviewDoc(null);
    setHydratedPedigreePhoto(null);
    setBatchHydratedPhotos({});
    setBatchPrintSubjects(resolved);
  };

  /** The tick sheet rides the herd's own selection and the shared print preview: no picker, no state. */
  const openStockSheetPreview = () => {
    const resolved = resolveBatchPrintAnimals(
      visibleCheckedIds,
      filteredAnimals,
      animals,
      speciesProfile.name
    );
    if (resolved.length === 0) return;
    const sheet = buildStockSheetPrintHtml({
      animals: resolved,
      speciesName: speciesProfile.name,
      workspaceName: settings.workspaceName,
      naming: settings.calendarImport?.identifierField,
    });
    setBatchPrintSubjects(null);
    setPreviewDoc({ title: sheet.title, filename: sheet.filename, html: sheet.html });
  };

  /** Sale-ready showcase sheet: an offline .html page for 2 to 8 ticked animals. */
  const openSaleSheetPreview = () => {
    if (visibleCheckedIds.length < 2 || visibleCheckedIds.length > 8) return;
    setSaleSheetOpen(true);
  };

  const appBaseUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';

  return (
    <div className="space-y-0.5 sm:space-y-5 max-sm:-mt-[15px] max-sm:flex max-sm:flex-col max-sm:gap-2 max-sm:space-y-0">
      {pendingAnimalDraft && !showAnimalModal && !showSampleBeforeAdd && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs text-[var(--workspace-ink)]"
        >
          <span>
            {pendingAnimalDraft.name
              ? `Draft waiting: ${pendingAnimalDraft.name} (${pendingAnimalDraft.species}).`
              : `Draft waiting for your ${pendingAnimalDraft.species}.`}
          </span>
          <button
            type="button"
            onClick={openPendingAnimalDraft}
            className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
          >
            Open draft
          </button>
        </div>
      )}
      {activeAnimal ? (
        <AnimalProfileView
          deps={{
            WoolHarvestPanel,
            activeAlleleProvenance,
            activeAnimal,
            activeAnimalLogs,
            activeAnimalShowSummary,
            activeAnimalWithdrawal,
            activeAnimalWoolHarvests,
            activeCarriers,
            activeLineageAnalysis,
            allAnimals,
            alleleInference,
            appBaseUrl,
            careLogSubmitLock,
            effectiveWeightUnit,
            idLabels,
            includeThermalCageCardQr,
            inlineAnimalLock,
            logAdministrationRoute,
            logBodyConditionScore,
            logDateIso,
            logDosage,
            logFamachaScore,
            logFecalEggCount,
            logMedicationName,
            logNotes,
            editingCareLogId,
            onEditCareLog: startEditCareLog,
            onRecordShowLeg: recordHerdShowLeg,
            logTitle,
            logType,
            logUltrasoundFetalCount,
            logUltrasoundResult,
            logWeightInput,
            logWeightUnit,
            logWithdrawalDays,
            offspring,
            onDeleteCareLog,
            onIgnoreConflicts,
            onOpenHealthReference,
            onOpenPedigreeForAnimal,
            onStartBreedingForAnimal,
            onRestoreConflictAlert,
            breedings,
            onSaveAnimal,
            onToggleIncludePhotoOnPedigree,
            openBirthCertificatePreview,
            openFormalPedigreePreview,
            resetLogFields,
            setELegLightbox,
            setEditingAnimal,
            setLogAdministrationRoute,
            setLogBodyConditionScore,
            setLogDateIso,
            setLogDosage,
            setLogFamachaScore,
            setLogFecalEggCount,
            setLogMedicationName,
            setLogNotes,
            setLogTitle,
            setLogType,
            setLogUltrasoundFetalCount,
            setLogUltrasoundResult,
            setLogWeightInput,
            setLogWeightUnit,
            setLogWithdrawalDays,
            setMigrationModalState,
            setPreviewDoc,
            setShowAnimalModal,
            setShowColdStoreModal,
            setShowLogForm,
            setVisibleCareLogCount,
            settings,
            showLogForm,
            speciesGeneticsSpec,
            speciesProfile,
            herdById,
            conflictsByAnimalId,
            photosByAnimalId,
            primaryPhotoByAnimalId,
            speciesProfiles,
            store,
            submitCareLog,
            visibleCareLogCount,
            visibleCoiByAnimalId,
            weightMeta,
            weightPoints,
            orderedAnimalIds: filteredIds,
          }}
        />
      ) : (
        <>
          <div className="max-sm:contents flex flex-col lg:flex-row lg:flex-wrap lg:items-center justify-between gap-2 lg:gap-3">
            <div className="herd-search max-sm:order-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 min-w-[220px]">
              {/* The desktop row has free space beside this field, so it grows there; the
                  placeholder itself stays short enough for the 356 px phone field. */}
              <div className="relative flex-1 min-w-[220px] max-w-md lg:max-w-lg">
                <Search
                  className="w-4 h-4 text-[var(--workspace-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  // One clean phrase: each field the search covers is named once. The species'
                  // identifier keeps its own first name (for a rabbit, "Ear Number") and the
                  // generic "ID" that used to lead the sentence is gone, because it said the
                  // same field twice. The visible hint is what a 356 px field holds.
                  aria-label={`Search ${speciesProfile.name} by name, ${identifierSearchTerm}, registration, GC number, breed, variety, notes${isAppRouteEnabled('cages') ? ', or cage' : ''}`}
                  placeholder={`Name, ${identifierSearchTerm}, reg, breed…`}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full min-h-11 pl-9 pr-9 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear herd search"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-11 min-w-11 rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            <HerdSavedViewsBar
              scopeKey={herdViewsScope}
              presets={savedPresets}
              activePresetId={activePresetId}
              currentQuery={query}
              warning={savedViewWarning}
              onSavePreset={saveCurrentAsPreset}
              onApplyPreset={applyPreset}
              onDeletePreset={deletePreset}
            />

            <div className="max-sm:order-2 max-sm:gap-2 max-sm:p-0 w-full lg:w-auto flex flex-wrap items-center gap-2 p-0.5 sm:p-1 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)]">
                <label htmlFor="herd-status-select" className="sr-only">
                  Herd Status
                </label>
                <select
                  id="herd-status-select"
                  aria-label="Herd Status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as HerdStatusFilter)}
                  className="min-h-11 px-2 py-0.5 rounded-lg bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] text-[11px] font-medium shrink-0 tabular-nums"
                >
                  <option value="Active">Active ({activeCount})</option>
                  {cullCount > 0 || statusFilter === 'Cull' ? (
                    <option value="Cull">Cull list ({cullCount})</option>
                  ) : null}
                  <option value="Archived">Archived ({archivedOptionCount})</option>
                </select>
                {/* Sex and age are unlabelled compact dropdowns: the closed value names the
                    current choice, and the counts still follow the selected status scope. */}
                <select
                  id="herd-sex-select"
                  aria-label="Sex"
                  value={sexFilter}
                  onChange={(e) =>
                    setSexFilter(e.target.value as 'all' | 'Male' | 'Female')
                  }
                  className={SHARED_CLASS_1}
                >
                  <option value="all">All</option>
                  <option value="Male">{`${speciesProfile.maleLabel}s (${maleCount})`}</option>
                  <option value="Female">{`${speciesProfile.femaleLabel}s (${femaleCount})`}</option>
                </select>
                <select
                  id="herd-age-select"
                  aria-label="Age"
                  value={ageFilter}
                  onChange={(e) => setAgeFilter(e.target.value as HerdAgeFilter)}
                  className={SHARED_CLASS_1}
                >
                  <option value="all">All ages</option>
                  {HERD_AGE_BRACKETS.map((bracket) => (
                    <option key={bracket.key} value={bracket.key}>
                      {`${bracket.label} (${ageCountByGroup[bracket.key]})`}
                    </option>
                  ))}
                </select>
                {(
                  [
                    ...(forSaleCount > 0 || filterKey === 'ForSale'
                      ? ([['ForSale', `For Sale (${forSaleCount})`]] as const)
                      : []),
                    ...(speciesSampleRecordCount > 0
                      ? ([['Sample', `Sample only (${sampleCount})`]] as const)
                      : []),
                    ...(withdrawalCount > 0 || filterKey === 'Withdrawal'
                      ? ([['Withdrawal', `Withdrawal (${withdrawalCount})`]] as const)
                      : []),
                    ...(needsAttentionCount > 0 || filterKey === 'NeedsAttention'
                      ? ([['NeedsAttention', `Needs Attention (${needsAttentionCount})`]] as const)
                      : []),
                    ...(needsFixCount > 0 || filterKey === 'NeedsFix'
                      ? ([['NeedsFix', `Needs Fix (${needsFixCount})`]] as const)
                      : []),
                    ...(conflictsCount > 0 || filterKey === 'Conflicts'
                      ? ([['Conflicts', `Conflicts (${conflictsCount})`]] as const)
                      : []),
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={filterKey === key}
                    onClick={() => setFilterKey(filterKey === key ? 'all' : key)}
                    className={`min-h-11 px-2 py-0.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      filterKey === key
                        ? SHARED_CLASS_2
                        : key === 'Withdrawal' || key === 'NeedsAttention' || key === 'NeedsFix' || key === 'Conflicts'
                        ? 'text-[var(--workspace-terracotta)] hover:bg-[var(--workspace-terracotta-tint)]'
                        : key === 'ForSale'
                        ? 'text-[var(--workspace-sage)] hover:bg-[var(--workspace-sage-tint)]'
                        : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
                {(missingPhotoCount > 0 || missingPhotoOnly) && (
                  <button
                    type="button"
                    aria-pressed={missingPhotoOnly}
                    onClick={() => setMissingPhotoOnly((prev) => !prev)}
                    className={`min-h-11 px-2 py-0.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] ${
                      missingPhotoOnly
                        ? SHARED_CLASS_2
                        : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                    }`}
                  >
                    {`No Photo Yet (${missingPhotoCount})`}
                  </button>
                )}
                <span role="status" aria-live="polite" className="sr-only">
                  {missingPhotoOnly
                    ? `Showing ${filteredAnimals.length} ${filteredAnimals.length === 1 ? 'animal' : 'animals'} with no photo yet.`
                    : ''}
                </span>
                {(pendingPedigreeCount > 0 || pendingPedigreeOnly) && (
                  <button
                    type="button"
                    aria-pressed={pendingPedigreeOnly}
                    onClick={() => setPendingPedigreeOnly((prev) => !prev)}
                    className={`min-h-11 px-2 py-0.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] ${
                      pendingPedigreeOnly
                        ? SHARED_CLASS_2
                        : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                    }`}
                  >
                    {`Pending Pedigree (${pendingPedigreeCount})`}
                  </button>
                )}
                {pendingPedigreeOnly && (
                  <span role="status" aria-live="polite" className="sr-only">
                    {`Showing ${filteredAnimals.length} ${filteredAnimals.length === 1 ? 'animal' : 'animals'} waiting on a paper pedigree.`}
                  </span>
                )}
            </div>

            {/* Phone: sort/view controls sit above the list (order 3) alongside Add so keepers
                do not scroll past the whole herd to sort or group by breed. */}
            <div className="max-sm:contents flex flex-wrap items-center gap-2 max-w-full">
              <div className="max-sm:order-3 flex flex-wrap items-center gap-2 sm:contents max-w-full">
              <label htmlFor="herd-sort-select" className="sr-only">
                Sort Herd Animals
              </label>
              <select
                id="herd-sort-select"
                aria-label="Sort herd list"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as HerdSortOption)}
                className={SHARED_CLASS_3}
              >
                <option value="default">Sort: Default Order</option>
                <option value="conflicts_first">Sort: Conflicts First</option>
                <option value="withdrawal_soonest">Sort: Withdrawal Clear Date</option>
                <option value="name">Sort: Name (A–Z)</option>
                <option value="tattoo">Sort: {idLabels.shortLabel}</option>
                <option value="newest_dob">Sort: Newest Birth Date</option>
                <option value="breed">Sort: Breed (A–Z)</option>
              </select>

              <label htmlFor="herd-breed-view-select" className="sr-only">
                Herd breed view
              </label>
              <select
                id="herd-breed-view-select"
                aria-label="Herd breed view"
                value={herdViewMode}
                onChange={(e) => {
                  const mode = e.target.value as SpeciesHerdViewMode;
                  setBreedFilter('');
                  setSortBy(mode === 'by-breed' ? 'breed' : 'default');
                  onUpdateSettings(
                    {
                      speciesHerdView: {
                        ...(settings.speciesHerdView ?? {}),
                        [speciesProfile.name]: mode,
                      },
                    },
                    { silent: true }
                  );
                }}
                title={`Saved for ${speciesProfile.name}: another species keeps its own choice`}
                className={SHARED_CLASS_3}
              >
                <option value="together">Herd view: All breeds together</option>
                <option value="by-breed">Herd view: One breed at a time</option>
              </select>

              {herdViewMode === 'by-breed' && breedGroupCount > 1 && (
                <>
                  <div ref={breedMenuRef} className="relative max-w-full">
                    <button
                      ref={breedMenuButtonRef}
                      type="button"
                      aria-haspopup="listbox"
                      aria-expanded={breedMenuOpen}
                      aria-controls={breedMenuOpen ? 'herd-breed-filter-listbox' : undefined}
                      onClick={() => setBreedMenuOpen((open) => !open)}
                      className="min-h-11 max-w-full px-3 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
                    >
                      <span>{breedChoiceLabel}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 shrink-0 transition-transform ${breedMenuOpen ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    {breedMenuOpen && (
                      <div
                        id="herd-breed-filter-listbox"
                        role="listbox"
                        aria-label="Breed filter"
                        className="absolute left-0 z-(--z-chrome) max-sm:bottom-full max-sm:mb-1 min-w-full max-w-[min(18rem,calc(100vw-2rem))] max-h-56 overflow-y-auto rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] shadow-lg py-1 scrollbar-themed sm:mt-1"
                      >
                        <button
                          type="button"
                          role="option"
                          aria-selected={breedFilter === ''}
                          onClick={() => {
                            setBreedFilter('');
                            setBreedMenuOpen(false);
                            breedMenuButtonRef.current?.focus();
                          }}
                          className={`w-full min-h-11 px-3 py-1.5 text-left text-xs font-medium whitespace-nowrap ${
                            breedFilter === ''
                              ? SHARED_CLASS_2
                              : SHARED_CLASS_4
                          }`}
                        >
                          All breeds ({breedScopedAnimals.length})
                        </button>
                        {herdBreeds.map((group) => (
                          <button
                            key={group.breed}
                            type="button"
                            role="option"
                            aria-selected={breedFilter === group.breed}
                            onClick={() => {
                              setBreedFilter(group.breed);
                              setBreedMenuOpen(false);
                              breedMenuButtonRef.current?.focus();
                            }}
                            className={`w-full min-h-11 px-3 py-1.5 text-left text-xs font-medium whitespace-nowrap ${
                              breedFilter === group.breed
                                ? SHARED_CLASS_2
                                : SHARED_CLASS_4
                            }`}
                          >
                            {group.breed} ({group.count})
                          </button>
                        ))}
                        {noBreedCount > 0 && (
                          <button
                            type="button"
                            role="option"
                            aria-selected={breedFilter === HERD_NO_BREED_FILTER}
                            onClick={() => {
                              setBreedFilter(HERD_NO_BREED_FILTER);
                              setBreedMenuOpen(false);
                              breedMenuButtonRef.current?.focus();
                            }}
                            className={`w-full min-h-11 px-3 py-1.5 text-left text-xs font-medium whitespace-nowrap ${
                              breedFilter === HERD_NO_BREED_FILTER
                                ? SHARED_CLASS_2
                                : SHARED_CLASS_4
                            }`}
                          >
                            No breed ({noBreedCount})
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <span className="text-[11px] text-[var(--workspace-muted)] min-w-0">
                    Not a herd boundary: every animal stays in this {speciesProfile.name} herd.
                  </span>
                </>
              )}

              {forSaleCount > 0 && isAppRouteEnabled('pedigree-cards') && (
                <button
                  type="button"
                  onClick={() =>
                    setPreviewDoc({
                      title: `For-Sale Catalog — ${speciesProfile.name} (${forSaleCount})`,
                      filename: buildBreederShowcaseFileName(
                        settings.workspaceName,
                        speciesProfile.name
                      ),
                      html: '',
                      isShowcase: true,
                    })
                  }
                  title="Preview, print stock sheet, or export a zero-server HTML For-Sale Catalog"
                  className="min-h-11 max-w-full px-3.5 py-2 rounded-xl border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)]/55 text-[var(--workspace-ink)] hover:brightness-105 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Tag className={SHARED_CLASS_5} aria-hidden="true" />
                  <span>For-Sale Catalog ({forSaleCount})</span>
                </button>
              )}

              {isAppRouteEnabled('bench') && onOpenBench && (
                <button
                  type="button"
                  onClick={onOpenBench}
                  title="Open fast sequential Bench entry mode (Shortcut: K)"
                  className="min-h-11 max-w-full px-3.5 py-2 rounded-xl border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)] hover:brightness-105 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <ClipboardCheck className={SHARED_CLASS_5} aria-hidden="true" />
                  <span>Bench</span>
                </button>
              )}

              {qrCodesEnabled && (
                <button
                  ref={qrTriggerRef}
                  type="button"
                  onClick={() => setQrScannerOpen(true)}
                  className="min-h-11 max-w-full px-3.5 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <QrCode className={SHARED_CLASS_5} aria-hidden="true" />
                  <span>Scan Card</span>
                </button>
              )}

              {/* The button belongs to the `e-legs` module, which is hidden today; one switch
                  turns on the E-Legs screen and this Herd door together. */}
              {onOpenELegs && (
                <ModuleOwned moduleId="e-legs" label="E-Legs">
                  <LegEntryButton onOpen={onOpenELegs} />
                </ModuleOwned>
              )}

              </div>

              {/* An empty herd already shows its own Register First door in the list card; a
                  second Add button here only repeats the same form. The empty Archived view keeps
                  this toolbar button because its card has no Register First door. */}
              {!(animals.length === 0 && statusFilter !== 'Archived') && (
                <div className="max-sm:order-3 max-w-full">
                  <button
                    type="button"
                    onClick={beginAddAnimal}
                    className="min-h-11 max-w-full px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Add {speciesProfile.name}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <SaveFailureNotice scope="settings" />

          {hiddenFromActiveLabel && (
            <p className="max-sm:order-5 text-[11px] text-[var(--workspace-muted)] px-0.5" data-testid="herd-active-hint">
              {hiddenFromActiveLabel}
            </p>
          )}

          <ModuleOwned moduleId="genetics" label="Herd Carrier Filter">
            <HerdCarrierFilter
              {...{
              carrierFilterMode,
              setCarrierFilterMode,
              carrierTraitQuery,
              setCarrierTraitQuery,
              carrierSuggestions,
              filteredAnimals,
              }}
            />
          </ModuleOwned>

          <HerdBulkActionBar
            {...{
            checkedIds: visibleCheckedIds,
            setCheckedIds,
            confirmBatchDelete,
            setConfirmBatchDelete,
            statusFilter,
            speciesProfile,
            store,
            openBatchPrintPreview,
            openStockSheetPreview,
            openSaleSheetPreview,
            onDeleteAnimalsBatch,
            setMigrationModalState,
            onCompareTwo: (firstId, secondId, triggerEl) => {
              compareTriggerRef.current = triggerEl ?? null;
              setComparePair([firstId, secondId]);
            },
            animals,
            weightUnit: effectiveWeightUnit,
            }}
          />

          <HerdListCard
            {...{
            allShownChecked,
            animals,
            carrierAnalysisById,
            checkedIdSet,
            conflictsByAnimalId,
            effectiveWeightUnit,
            filteredAnimals,
            hasActiveHerdFilters,
            herdVirtual,
            pedigreeKnown3GenById,
            photosByAnimalId,
            primaryPhotoByAnimalId,
            query,
            setQuery,
            settings,
            speciesProfile,
            statusFilter,
            onResetHerdFilters: resetHerdFilters,
            store,
            toggleChecked,
            toggleSelectAllShown,
            visibleAnimals,
            visibleCoiByAnimalId,
            withdrawalByAnimalId,
            isSampleAnimal,
            setEditingAnimal,
            setShowAnimalModal,
            }}
          />
        </>
      )}

      <HerdOverlays
        deps={{
            allAnimals,
            animals,
            cages,
            shows,
            careLogs,
            woolHarvests,
            speciesProfile,
            primaryPhotoByAnimalId,
            isConstrainedDevice,
            appBaseUrl,
            batchHydratedPhotos,
            batchPhotoHydrating,
            batchPrintOptions,
            batchPrintSubjects,
            birthCertOptions,
            buildBreederShowcaseFileName,
            buildShareablePedigreeCardFileName,
            closeELegLightbox,
            eLegLightbox,
            eLegLightboxRef,
            editingAnimal,
            editingAnimalCareLogs,
            effectiveWeightUnit,
            familyPortraitPhotosByAnimalId,
            finishSampleAsk,
            generateBreederShowcaseHtml,
            generateFormalPedigreeHtml,
            generatePetBirthCertificateHtml,
            generateShareablePedigreeCardHtml,
            generateThermalCageCardHtml,
            hydratedPedigreePhoto,
            includeThermalCageCardQr,
            migrationModalState,
            onDeleteAnimal,
            onDismissSampleBeforeAdd: () => setShowSampleBeforeAdd(false),
            onMigrateAnimalsSpecies,
            onOpenImportExportHub,
            onSaveAnimal,
            onUpdateSettings,
            pedigreeDocMode,
            pedigreeIncludePhotoOverride,
            pedigreePrintOptions,
            previewDoc,
            setBatchHydratedPhotos,
            setBatchPhotoHydrating,
            setBatchPrintOptions,
            setBatchPrintSubjects,
            setBirthCertOptions,
            setCheckedIds,
            setFamilyPortraitPhotosByAnimalId,
            setHydratedPedigreePhoto,
            setIncludeThermalCageCardQr,
            setMigrationModalState,
            setPedigreeDocMode,
            setPedigreeIncludePhotoOverride,
            setPedigreePrintOptions,
            setPreviewDoc,
            setShowAnimalModal,
            setShowColdStoreModal,
            setShowcaseOptions,
            settings,
            showAnimalModal,
            showColdStoreModal,
            showSampleBeforeAdd,
            showSpeciesSettings,
            setShowSpeciesSettings,
            showcaseHydratedPhotos,
            showcaseOptions,
            snapshot,
            speciesProfiles,
            speciesSampleRecordCount,
            store,
        }}
      />

      <CompareTwoAnimalsModal
        open={comparePair !== null}
        onClose={() => {
          setComparePair(null);
          queueMicrotask(() => compareTriggerRef.current?.focus());
        }}
        animalA={comparePair ? herdById.get(comparePair[0]) ?? null : null}
        animalB={comparePair ? herdById.get(comparePair[1]) ?? null : null}
        herdById={herdById}
        photosByAnimalId={photosByAnimalId}
        primaryPhotoByAnimalId={primaryPhotoByAnimalId}
        effectiveWeightUnit={effectiveWeightUnit}
        todayIso={todayDateIso()}
        speciesProfile={speciesProfile}
      />

      {qrCodesEnabled && qrScannerOpen && (
        <QrCardScannerModal
          open={qrScannerOpen}
          onClose={() => {
            setQrScannerOpen(false);
            queueMicrotask(() => qrTriggerRef.current?.focus());
          }}
          animals={animals}
          cages={cages}
          onSelectAnimal={(animalId) => store.setSelectedAnimalId(animalId)}
        />
      )}

      {saleSheetOpen && (
        <HerdSaleSheetModal
          snapshot={snapshot}
          selectedIds={visibleCheckedIds}
          onClose={() => setSaleSheetOpen(false)}
        />
      )}
    </div>
  );
}
