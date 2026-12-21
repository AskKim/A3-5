/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The form for adding or editing one animal, with sire and dam choices limited to the same species so a cross-species parent cannot be picked by accident.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Species-Isolated Animal Registry Editor Modal.
 *
 * Strictly filters Sire and Dam candidates to the animal's exact `species` AND validates
 * against pedigree cycles (`wouldCreateCycle`). Includes classic phenotype-to-genotype
 * baseline presets (`New Zealand Red -> A_ B_ C_ D_ ee ww`, etc.) when editing Rabbits.
 */

import { AlertCircle, AlertTriangle, CalendarDays, Loader2, ShieldAlert, X, type LucideIcon } from 'lucide-react';
import React, { useEffect, useId, useMemo, useRef, useState, type RefObject } from 'react';
import { useAnimalEditorForm } from './animalEditor/useAnimalEditorForm';
import { EarNumberCollisionDialog } from './animalEditor/EarNumberCollisionDialog';
import { AnimalEditorOffloadPrompt } from './animalEditor/AnimalEditorOffloadPrompt';
import { AnimalEditorPhotoSection } from './animalEditor/AnimalEditorPhotoSection';
import { AnimalEditorGeneticsSection } from './animalEditor/AnimalEditorGeneticsSection';
import { AnimalEditorSpeciesFields } from './animalEditor/AnimalEditorSpeciesFields';
import { DeleteAnimalDialog } from './animalEditor/DeleteAnimalDialog';
import { countAnimalUsage, type AnimalUsage } from '../domain/animalUsage';
import {
  resolveHerdBreedSpelling,
  suggestHerdBreedForTypedVariety,
} from '../domain/breedSpelling';
import type { ShowEvent, WorkspaceSnapshot } from '../domain/models';
import { ModuleOwned } from './ModuleOwned';
import { AdminQuickAddPanel } from './AdminQuickAddPanel';
import {
  duplicateTattooMessage,
  parentBirthOrderMessage,
  grandChampionEntryMessage,
  missingIdentityMessage,
  showLegsEntryMessage,
} from '../domain/models/animalEditorGuards';
import { hasShowWithJudgeResult } from '../domain/showResults';
import {
  collectSampleManagedAnimalIds,
  isSampleTestingId,
  todayDateIso,
} from '../domain/models/helpers';
import {
  AnimalConcurrentConflictField,
  AnimalSaveDraft,
  ConcurrentEditConflictError,
  findAllSpeciesDuplicateTattooPeers,
  findEarNumberCollisions,
  findOffspringRequiringParentSex,
} from '../domain/animalConflicts';
import {
  CageAssignmentCapacityWarning,
  evaluateAnimalActiveWithdrawal,
  evaluateCageAssignmentCapacityWarning,
  evaluateSpeciesCagesOccupancy,
  evaluateWithdrawalDispositionWarning,
  isCageOccupyingAnimal,
  normalizeCageLabelKey,
  WithdrawalDispositionWarning,
} from '../domain/alerts';
import {
  extractHomozygousCoatClearances,
  getAnimalCarrierDisclosures,
  getCarrierTraitSuggestionsForSpecies,
  normalizeCarrierTraitList,
  reconcileCarrierTraitLists,
} from '../domain/carrierGenetics';
import {
  buildPresetGenotypeWithConfirmations,
  getGeneticsSpecForSpecies,
  getSpeciesVarietyPresets,
  parseGenotypeString,
} from '../domain/geneticsEngine';
import {
  ImageOptimizationPresetId,
  OptimizedImagePayload,
  resolveImageOptimizationPreset,
} from '../domain/imageOptimizationSpec';
import {
  Animal,
  AnimalStatus,
  BiologicalSex,
  CageLocation,
  CareLog,
  ClearedCarrierRecord,
  doesAnimalNeedAttention,
  formatReadableDate,
  getSpeciesIdentifierLabels,
  getSpeciesParentLabels,
  isAnimalArchived,
  isSameSpecies,
  normalizeCurrencyCode,
  normalizeCullKind,
  normalizeOwnershipType,
  normalizeEarNumberUniqueness,
  normalizeRufusLevel,
  SpeciesProfile,
  speciesAgeWarning,
  WeightUnit,
} from '../domain/models';
import {
  formatWeightInputValue,
  getWeightInputError,
  getWeightInputMeta,
  parseWeightInputToGrams,
} from '../domain/models/weightInput';
import { WeightField } from './WeightUnitSelect';
import {
  buildSpeciesHerdMap,
  calculatePairingCoi,
  wouldCreateCycle,
} from '../domain/pedigreeCalculator';
import {
  MAX_PHOTO_BATCH_COUNT,
  MAX_PHOTO_UPLOAD_BYTES,
  validateUploadFileSize,
} from '../domain/inputSanitization';
import { isAppRouteEnabled } from '../app/ModuleHider';
import { detectCurrentDeviceTier, getImageOptimizerPort } from '../app/ports/imageOptimizer';
import { photoOffNoticeForAssessment } from '../domain/photoMaintenance';
import { useAccessibleDialog } from '../utils/useAccessibleDialog';
import { useAsyncSubmitLock } from '../utils/useAsyncSubmitLock';
import { DialogScrollBody, DialogShell } from './DialogShell';
import {
  AnimalEditorRemoteUpdateBanner,
  AnimalEditorIdentityFields,
  AnimalEditorDuplicateNote,
  AnimalEditorSexAndStatusFields,
  AnimalEditorOwnershipFields,
  AnimalEditorSaleDetails,
  AnimalEditorLossDetails,
  AnimalEditorVisibilityToggles,
  AnimalEditorShowcasePanel,
  AnimalEditorCullPanel,
  AnimalEditorLineageParents,
} from './herd/AnimalEditorSections';

export const parseMoneyToCents = (raw: string): number => {
  const parsed = Number.parseFloat(raw.trim());
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.round(parsed * 100);
};

function splitIsoDateParts(value: string): { month: string; day: string; year: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return { month: '', day: '', year: '' };
  return { year: match[1], month: match[2], day: match[3] };
}

function joinIsoDateParts(parts: { month: string; day: string; year: string }): string {
  const month = parts.month.trim();
  const day = parts.day.trim();
  const year = parts.year.trim();
  if (!/^\d{4}$/.test(year) || !/^\d{1,2}$/.test(month) || !/^\d{1,2}$/.test(day)) return '';
  const mm = month.padStart(2, '0');
  const dd = day.padStart(2, '0');
  const parsed = new Date(`${year}-${mm}-${dd}T00:00:00Z`);
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getUTCFullYear() !== Number(year) ||
    parsed.getUTCMonth() + 1 !== Number(mm) ||
    parsed.getUTCDate() !== Number(dd)
  ) {
    return '';
  }
  return `${year}-${mm}-${dd}`;
}

/** H4: the one line a keeper reads after a delete. Short, exact, and never a rollback claim. */
function describeDeletedAnimal(name: string, usage: AnimalUsage | null, weightGrams: number): string {
  const cleared: string[] = [];
  const linked: string[] = [];
  const add = (target: string[], count: number, one: string, many: string) => {
    if (count > 0) target.push(`${count} ${count === 1 ? one : many}`);
  };
  add(cleared, usage?.photos ?? 0, 'photo', 'photos');
  add(cleared, usage?.careRecords ?? 0, 'care log', 'care logs');
  add(cleared, weightGrams > 0 ? 1 : 0, 'weight', 'weights');
  add(linked, usage?.breedingRecords ?? 0, 'breeding record', 'breeding records');
  add(linked, usage?.ledgerEntries ?? 0, 'expense record', 'expense records');
  const descendants = (usage?.activePedigrees ?? 0) + (usage?.archivedPedigrees ?? 0);
  const below =
    descendants > 0
      ? ` ${descendants} animal${descendants === 1 ? '' : 's'} below it keep${descendants === 1 ? 's' : ''} a parent marker.`
      : '';
  return `${name} moved to Deleted. Cleared with it: ${cleared.join(', ') || 'none'}. Still linked to its marker: ${linked.join(', ') || 'none'}. Restore to Active Herd brings the row back, but cleared details stay cleared.${below} Backups: Hub → System Backup.`;
}

interface EditorWarningAction {
  label: string;
  onClick: () => void;
  primary?: boolean;
  buttonRef?: RefObject<HTMLButtonElement | null>;
}

/** One shared warning box for the editor's save-time alerts. */
function EditorWarning({
  icon: Icon,
  tone,
  headline,
  detail,
  actions,
  disabled,
  className = '',
  style,
}: {
  icon: LucideIcon;
  tone?: 'danger';
  headline: string;
  detail: string;
  actions: EditorWarningAction[];
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const danger = tone === 'danger';
  return (
    <div
      role="alert"
      style={style}
      className={`${className} p-4 rounded-xl bg-[var(--workspace-terracotta-tint)] border ${danger ? 'border-[var(--workspace-danger)]' : 'border-[var(--workspace-terracotta)]'} space-y-3 text-xs`}
    >
      <div className="flex items-start gap-2.5">
        <Icon
          className={`w-5 h-5 mt-0.5 shrink-0 ${danger ? 'text-[var(--workspace-danger)]' : 'text-[var(--workspace-terracotta)]'}`}
          aria-hidden="true"
        />
        <div className="space-y-1">
          <div className="font-semibold text-[var(--workspace-ink)]">{headline}</div>
          <p className="text-[var(--workspace-ink)] leading-relaxed">{detail}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {actions.map((action, index) => (
          <button
            key={index}
            ref={action.buttonRef}
            type="button"
            disabled={disabled}
            onClick={action.onClick}
            className={
              action.primary
                ? 'min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] text-xs font-semibold hover:opacity-95 disabled:opacity-55'
                : 'min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] disabled:opacity-55'
            }
          >
            {action.label}
          </button>
        ))}
      </div>
    </div>
  );
}

interface AnimalEditorModalProps {
  initialAnimal: Animal | null;
  /** The workspace restore stamp when the editor opened, so a later restore stops a stale save. */
  workspaceRestoreAtIso?: string;
  speciesProfile: SpeciesProfile;
  speciesAnimals: Animal[];
  speciesCages: CageLocation[];
  animalCareLogs?: CareLog[];
  animalShows?: ShowEvent[];
  preferredUnit: WeightUnit;
  currencyCode?: string;
  optimizationPresetId?: ImageOptimizationPresetId;
  defaultBreederName: string;
  defaultOwnerName: string;
  forcedSex?: BiologicalSex;
  opfsSupported?: boolean;
  autoOffloadRetiredToOpfs?: boolean;
  onSave: (
    draft: AnimalSaveDraft,
    pendingPhotos?: Array<OptimizedImagePayload & { caption?: string }>
  ) => Promise<string | null | void> | string | void;
  onOffloadRetiredAnimal?: (animalId: string) => Promise<void> | void;
  onSetAutoOffloadRetired?: (enabled: boolean) => void;
  onDelete?: (animal: Animal) => Promise<boolean | void> | boolean | void;
  /** The live workspace, so the delete screen counts real records (DEF-DEL-INUSE). */
  deleteSnapshot?: () => WorkspaceSnapshot;
  /** The live workspace, for the admin-owned Quick Add panel on the Add screen only. */
  quickAddSnapshot?: WorkspaceSnapshot;
  /** Refreshes the herd snapshot after Quick Add writes or clears qadd rows directly. */
  onQuickAddRefresh?: () => Promise<void> | void;
  /** Archive instead of deleting: the recommended choice on the delete screen. */
  onArchive?: (animal: Animal) => Promise<void> | void;
  /** Opens this species' settings, where the uniqueness level is changed. */
  onOpenSpeciesSettings?: () => void;
  /**
   * Saves the unit the keeper picked as this species' default, so the next animal opens in it.
   * Called once, after a save that used a different unit from the species default.
   */
  onRememberWeightUnit?: (unit: WeightUnit) => void | Promise<void>;
  /** Opens Recovery & Backups from the save-failure alert while this editor is open. */
  onOpenRecoveryBackups?: () => void;
  onClose: () => void;
}

const FIELD_LABEL_CLASS = 'block text-xs font-medium text-[var(--workspace-muted)] mb-1';

export function AnimalEditorModal({
  initialAnimal,
  workspaceRestoreAtIso,
  speciesProfile,
  speciesAnimals,
  speciesCages,
  animalCareLogs,
  animalShows = [],
  preferredUnit,
  currencyCode,
  optimizationPresetId,
  defaultBreederName,
  defaultOwnerName,
  forcedSex,
  opfsSupported = false,
  autoOffloadRetiredToOpfs = false,
  onSave,
  onOffloadRetiredAnimal,
  onSetAutoOffloadRetired,
  onDelete,
  deleteSnapshot,
  quickAddSnapshot,
  onQuickAddRefresh,
  onArchive,
  onOpenSpeciesSettings,
  onRememberWeightUnit,
  onOpenRecoveryBackups,
  onClose,
}: AnimalEditorModalProps) {
  const isEditing = Boolean(initialAnimal?.id);
  const defaultPrefix = (speciesProfile.defaultAnimalPrefix || '').trim();
  const [pendingOffloadPrompt, setPendingOffloadPrompt] = useState<{
    animalId: string;
    animalName: string;
    status: AnimalStatus;
  } | null>(null);
  const [pendingWithdrawalWarning, setPendingWithdrawalWarning] =
    useState<WithdrawalDispositionWarning | null>(null);
  const [pendingCapacityWarning, setPendingCapacityWarning] =
    useState<CageAssignmentCapacityWarning | null>(null);
  const [rememberAutoOffload, setRememberAutoOffload] = useState(false);
  const [offloadingNow, setOffloadingNow] = useState(false);
  const submitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });

  const activeWithdrawal = useMemo(
    () =>
      initialAnimal?.id && animalCareLogs && animalCareLogs.length > 0
        ? evaluateAnimalActiveWithdrawal(animalCareLogs, initialAnimal.id)
        : null,
    [initialAnimal?.id, animalCareLogs]
  );

  const {
    tattoo, setTattoo, name, setName,
    breed, setBreed, variety, setVariety,
    sex, setSex, status, setStatus,
    archived, setArchived, needsAttention, setNeedsAttention,
    includeArchivedParents, setIncludeArchivedParents, birthDateIso, setBirthDateIso,
    weightInput, setWeightInput, genotypeRaw, setGenotypeRaw,
    showLocusBuilder, setShowLocusBuilder, rufusLevel, setRufusLevel,
    stagedPreset, setStagedPreset, stagedPresetChecks, setStagedPresetChecks,
    suspectedCarrierOf, setSuspectedCarrierOf, confirmedCarrierOf, setConfirmedCarrierOf,
    clearedCarrierOf, setClearedCarrierOf, registrationNumber, setRegistrationNumber,
    grandChampionNumber, setGrandChampionNumber, legsCount, setLegsCount,
    cageLocation, setCageLocation, breederName, setBreederName,
    ownerName, setOwnerName, ownershipType, setOwnershipType,
    culled, setCulled, cullKind, setCullKind, cullDateIso, setCullDateIso,
    cullReason, setCullReason, deceasedDateIso, setDeceasedDateIso,
    deathCause, setDeathCause, soldDateIso, setSoldDateIso,
    salePriceInput, setSalePriceInput, purchaseCostInput, setPurchaseCostInput,
    buyerName, setBuyerName, forSale, setForSale,
    askingPriceInput, setAskingPriceInput, saleNotes, setSaleNotes,
    sireId, setSireId, damId, setDamId,
    notes, setNotes,
  } = useAnimalEditorForm({
    initialAnimal,
    speciesProfile,
    speciesAnimals,
    forcedSex,
    defaultPrefix,
    defaultBreederName,
    defaultOwnerName,
    preferredUnit,
  });

  // The form's own weight unit. It starts on the species' unit and the keeper can change it here,
  // because a record typed from a scale that reads kilograms should not need a Settings trip first.
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(preferredUnit);
  const weightMeta = getWeightInputMeta(weightUnit);
  const weightError = getWeightInputError(weightInput, weightUnit);
  const [birthDateParts, setBirthDateParts] = useState(() => splitIsoDateParts(birthDateIso));
  const lastEmittedBirthDateIsoRef = useRef(birthDateIso);
  const birthPickerInputRef = useRef<HTMLInputElement | null>(null);
  const birthMonthInputRef = useRef<HTMLInputElement | null>(null);
  const birthDayInputRef = useRef<HTMLInputElement | null>(null);
  const birthYearInputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (birthDateIso === lastEmittedBirthDateIsoRef.current) return;
    lastEmittedBirthDateIsoRef.current = birthDateIso;
    setBirthDateParts(splitIsoDateParts(birthDateIso));
  }, [birthDateIso]);
  // Tap/focus prehighlights the existing text in the part, so typing a new date replaces it.
  const selectBirthDatePart = (event: React.FocusEvent<HTMLInputElement>) => {
    event.currentTarget.select();
  };
  const handleBirthDatePartChange = (part: 'month' | 'day' | 'year', value: string) => {
    const next = { ...birthDateParts, [part]: value.replace(/[^\d]/g, '') };
    setBirthDateParts(next);
    const iso = joinIsoDateParts(next);
    lastEmittedBirthDateIsoRef.current = iso;
    setBirthDateIso(iso);
    const partLimit = part === 'year' ? 4 : 2;
    if (next[part].length === partLimit && birthDateParts[part].length < partLimit) {
      if (part === 'month') birthDayInputRef.current?.focus();
      else if (part === 'day') birthYearInputRef.current?.focus();
    }
  };
  const openBirthDatePicker = () => {
    const picker = birthPickerInputRef.current;
    if (!picker) return;
    const pickerWithSupport = picker as HTMLInputElement & { showPicker?: () => void };
    if (typeof pickerWithSupport.showPicker === 'function') {
      pickerWithSupport.showPicker();
    } else {
      picker.focus();
    }
  };
  const showsEnabled = isAppRouteEnabled('shows');
  const idLabels = getSpeciesIdentifierLabels(speciesProfile.name);
  const resolvedCurrency = normalizeCurrencyCode(currencyCode, 'USD');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pendingEarNumberCollisions, setPendingEarNumberCollisions] = useState<Animal[] | null>(
    null
  );
  const [submitGuardError, setSubmitGuardError] = useState<string | null>(null);
  const saveFailureAlertRef = useRef<HTMLDivElement | null>(null);
  // A failed save shows its message at the end of the long form; bring it into view when it appears
  // so a phone keeper sees the kept-entries sentence without hunting for it.
  useEffect(() => {
    if (!submitGuardError) return;
    saveFailureAlertRef.current?.scrollIntoView?.({ block: 'center', inline: 'nearest' });
  }, [submitGuardError]);
  const [concurrentConflict, setConcurrentConflict] = useState<{
    conflictingFields: AnimalConcurrentConflictField[];
    remoteAnimal: Animal | null;
    message: string;
    reloadOnly: boolean;
  } | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  // Field-level refusals, shown next to the field that is wrong (see `animalEditorGuards`).
  const [nameFieldError, setNameFieldError] = useState<string | null>(null);
  const [grandChampionFieldError, setGrandChampionFieldError] = useState<string | null>(null);
  const [legsFieldError, setLegsFieldError] = useState<string | null>(null);
  const [pendingDuplicateTattoo, setPendingDuplicateTattoo] = useState<string | null>(null);
  const [pendingBlankBreedWarning, setPendingBlankBreedWarning] = useState(false);
  const duplicateTattooAlertRef = useRef<HTMLDivElement | null>(null);
  const duplicateTattooSaveAnywayRef = useRef<HTMLButtonElement | null>(null);
  const blankBreedGoBackRef = useRef<HTMLButtonElement | null>(null);
  // The duplicate ear-number warning shows near the top of the form, away from Save Rabbit;
  // bring it into view and put focus on its Save anyway choice when it appears.
  useEffect(() => {
    if (!pendingDuplicateTattoo) return;
    duplicateTattooAlertRef.current?.scrollIntoView?.({ block: 'center', inline: 'nearest' });
    duplicateTattooSaveAnywayRef.current?.focus({ preventScroll: true });
  }, [pendingDuplicateTattoo]);
  // The blank-breed warning asks for a choice before saving; start on the safe Go Back choice.
  useEffect(() => {
    if (!pendingBlankBreedWarning) return;
    blankBreedGoBackRef.current?.focus();
  }, [pendingBlankBreedWarning]);
  const ageWarning = speciesAgeWarning(birthDateIso, speciesProfile.name, archived ? undefined : status, todayDateIso());

  const openedAnimalBaseRef = useRef<Animal | null>(initialAnimal);
  const openedRestoreAtIsoRef = useRef<string | undefined>(workspaceRestoreAtIso);
  const prevInitialAnimalIdRef = useRef<string | undefined>(initialAnimal?.id);
  if (prevInitialAnimalIdRef.current !== initialAnimal?.id) {
    prevInitialAnimalIdRef.current = initialAnimal?.id;
    openedAnimalBaseRef.current = initialAnimal;
    openedRestoreAtIsoRef.current = workspaceRestoreAtIso;
  }
  const openedAnimalBaseForSave = (): AnimalSaveDraft['_concurrentBase'] => {
    const base = openedAnimalBaseRef.current;
    return base
      ? { ...base, _openedAtRestoreIso: openedRestoreAtIsoRef.current }
      : undefined;
  };

  const remoteUpdatedWhileOpen = useMemo(() => {
    const base = openedAnimalBaseRef.current;
    if (!base || !initialAnimal || base.id !== initialAnimal.id) return false;
    return (
      initialAnimal.updatedAt !== base.updatedAt ||
      (typeof base._rev === 'number' &&
        typeof initialAnimal._rev === 'number' &&
        initialAnimal._rev !== base._rev)
    );
  }, [initialAnimal]);

  const sampleManagedIds = useMemo(
    () => collectSampleManagedAnimalIds(speciesAnimals),
    [speciesAnimals]
  );

  const applyLatestRemoteAnimalToForm = (remote: Animal) => {
    openedAnimalBaseRef.current = remote;
    openedRestoreAtIsoRef.current = workspaceRestoreAtIso;
    setTattoo(remote.tattoo || '');
    setName(remote.name || '');
    setBreed(remote.breed || '');
    setVariety(remote.variety || '');
    setSex(forcedSex || remote.sex || 'Female');
    setStatus(remote.status || 'Active');
    setArchived(isAnimalArchived(remote));
    setNeedsAttention(doesAnimalNeedAttention(remote));
    setBirthDateIso(remote.birthDateIso || '');
    setWeightInput(formatWeightInputValue(remote.weightGrams || 0, preferredUnit));
    setGenotypeRaw(remote.genotypeRaw || '');
    setRufusLevel(normalizeRufusLevel(remote.rufusLevel));
    const latestCarriers = getAnimalCarrierDisclosures(remote);
    setSuspectedCarrierOf(latestCarriers.suspected);
    setConfirmedCarrierOf(latestCarriers.confirmed);
    setClearedCarrierOf(latestCarriers.cleared);
    setRegistrationNumber(remote.registrationNumber || '');
    setGrandChampionNumber(remote.grandChampionNumber || '');
    setLegsCount(String(remote.legsCount || 0));
    setCageLocation(remote.cageLocation || '');
    setBreederName(remote.breederName ?? defaultBreederName);
    setOwnerName(remote.ownerName ?? defaultOwnerName);
    setOwnershipType(normalizeOwnershipType(remote.ownershipType, 'Owned'));
    setCulled(Boolean(remote.culled));
    setCullKind(normalizeCullKind(remote.cullKind));
    setCullDateIso(remote.cullDateIso || '');
    setCullReason(remote.cullReason || '');
    setDeceasedDateIso(remote.deceasedDateIso || '');
    setDeathCause(remote.deathCause || '');
    setSoldDateIso(remote.soldDateIso || '');
    setSalePriceInput(
      remote.salePriceCents && remote.salePriceCents > 0
        ? (remote.salePriceCents / 100).toFixed(2)
        : ''
    );
    setPurchaseCostInput(
      remote.purchaseCostCents && remote.purchaseCostCents > 0
        ? (remote.purchaseCostCents / 100).toFixed(2)
        : ''
    );
    setBuyerName(remote.buyerName || '');
    setForSale(
      Boolean(
        remote.forSale &&
          remote.status !== 'Sold' &&
          remote.status !== 'Deceased' &&
          remote.status !== 'Archived' &&
          !remote.archived
      )
    );
    setAskingPriceInput(
      remote.askingPriceCents && remote.askingPriceCents > 0
        ? (remote.askingPriceCents / 100).toFixed(2)
        : ''
    );
    setSaleNotes(remote.saleNotes || '');
    setSireId(remote.sireId || '');
    setDamId(remote.damId || '');
    setNotes(remote.notes || '');
    setConcurrentConflict(null);
    setSubmitGuardError(null);
  };

  const [stagedPhotos, setStagedPhotos] = useState<OptimizedImagePayload[]>([]);
  const photosOffNotice = photoOffNoticeForAssessment({ tier: detectCurrentDeviceTier() });
  const [isOptimizingPhotos, setIsOptimizingPhotos] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const activePreset = resolveImageOptimizationPreset(optimizationPresetId);
  const baseId = useId();
  // Back and Escape must not throw away typed fields. One snapshot of everything the keeper can type
  // decides whether there is anything to lose, and the warning below names the animal.
  const typedSnapshot = JSON.stringify([
    tattoo, name, breed, variety, sex, status, archived, birthDateIso, weightInput, genotypeRaw,
    registrationNumber, legsCount, cageLocation, breederName, ownerName, culled, cullKind,
    cullDateIso, cullReason, deceasedDateIso, deathCause, soldDateIso, salePriceInput,
    purchaseCostInput, buyerName, forSale, askingPriceInput, saleNotes, sireId, damId, notes,
  ]);
  const openedSnapshotRef = useRef(typedSnapshot);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [deletedNotice, setDeletedNotice] = useState<string | null>(null);
  const confirmDiscardRowRef = useRef<HTMLDivElement | null>(null);
  const lastEditedFieldRef = useRef<HTMLElement | null>(null);
  // The unsaved-changes ask joins the footer outside the form order; move focus into the ask row.
  useEffect(() => {
    if (!confirmDiscard) return;
    confirmDiscardRowRef.current?.focus();
  }, [confirmDiscard]);
  const returnToEditedField = () => {
    const field = lastEditedFieldRef.current;
    if (field && field.isConnected) field.focus();
  };

  const requestClose = () => {
    if (deletedNotice) {
      onClose();
      return;
    }
    if (confirmDiscard) {
      setConfirmDiscard(false);
      returnToEditedField();
      return;
    }
    if (typedSnapshot !== openedSnapshotRef.current) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  };
  const dialogRef = useAccessibleDialog({
    isOpen: true,
    onClose: requestClose,
    initialFocusRef: nameInputRef,
  });

  const handleSelectModalPhotos = async (files: FileList | null) => {
    if (photosOffNotice) return;
    // The file input clears its live FileList right after this call, so keep the chosen files
    // before the first await; otherwise the next loop pass reads `undefined.name`.
    const selectedFiles = Array.from(files ?? []).filter((file): file is File => Boolean(file));
    if (selectedFiles.length === 0) return;
    setIsOptimizingPhotos(true);
    setPhotoError(null);
    try {
      const next: OptimizedImagePayload[] = [];
      const failures: string[] = [];
      const countToProcess = Math.min(selectedFiles.length, MAX_PHOTO_BATCH_COUNT);
      if (selectedFiles.length > MAX_PHOTO_BATCH_COUNT) {
        failures.push(
          `Selected ${selectedFiles.length} photos; processing the first ${MAX_PHOTO_BATCH_COUNT} per batch.`
        );
      }
      for (let i = 0; i < countToProcess; i++) {
        const file = selectedFiles[i];
        if (!file) continue;
        const sizeCheck = validateUploadFileSize(
          file.name,
          file.size,
          MAX_PHOTO_UPLOAD_BYTES,
          'an animal photo'
        );
        if (!sizeCheck.ok) {
          failures.push(sizeCheck.error);
          continue;
        }
        try {
          const opt = await getImageOptimizerPort().optimizeImageFile(file, activePreset.id);
          next.push(opt);
        } catch {
          // Recorded in failures list surfaced to user after batch completes.
          failures.push(
            `Could not prepare "${file.name}" as a photo. Choose a JPG, PNG, or WebP image and try again.`
          );
        }
      }
      if (next.length > 0) {
        setStagedPhotos((prev) => [...prev, ...next]);
      }
      if (failures.length > 0) {
        setPhotoError(failures[0]);
      }
    } catch {
      // Shown beside the photo controls; the animal stays open for another try.
      setPhotoError(
        'Could not prepare the selected photos. Choose a JPG, PNG, or WebP image and try again.'
      );
    } finally {
      setIsOptimizingPhotos(false);
    }
  };

  const herdById = useMemo(
    () => buildSpeciesHerdMap(speciesAnimals, speciesProfile.name),
    [speciesAnimals, speciesProfile.name]
  );

  const cagesEnabled = isAppRouteEnabled('cages');
  const cagesOccupancySummary = useMemo(
    () => evaluateSpeciesCagesOccupancy(speciesCages, speciesAnimals, speciesProfile.name),
    [speciesCages, speciesAnimals, speciesProfile.name]
  );

  const matchedCageEval = useMemo(() => {
    const key = normalizeCageLabelKey(cageLocation);
    return key ? cagesOccupancySummary.byLabelKey.get(key) ?? null : null;
  }, [cagesOccupancySummary, cageLocation]);

  const wasAlreadyOccupyingTargetCage = useMemo(() => {
    if (!initialAnimal) return false;
    if (!isCageOccupyingAnimal(initialAnimal)) return false;
    const initialKey = normalizeCageLabelKey(initialAnimal.cageLocation);
    const targetKey = normalizeCageLabelKey(cageLocation);
    return Boolean(initialKey && targetKey && initialKey === targetKey);
  }, [initialAnimal, cageLocation]);

  const willOccupyAfterSave = isCageOccupyingAnimal({
    status,
    archived,
    offloadedColdKey: initialAnimal?.offloadedColdKey,
  });

  const liveCageCapacityWarning = useMemo(
    () =>
      cagesEnabled
        ? evaluateCageAssignmentCapacityWarning({
            targetCageLabel: cageLocation,
            cages: speciesCages,
            animals: speciesAnimals,
            speciesName: speciesProfile.name,
            animalId: initialAnimal?.id,
            animalName: name,
            wasAlreadyOccupyingTargetCage,
            willOccupyAfterSave,
          })
        : null,
    [
      cagesEnabled,
      cageLocation,
      speciesCages,
      speciesAnimals,
      speciesProfile.name,
      initialAnimal?.id,
      name,
      wasAlreadyOccupyingTargetCage,
      willOccupyAfterSave,
    ]
  );

  const archivedParentCount = useMemo(
    () =>
      speciesAnimals.filter(
        (c) =>
          isSameSpecies(c.species, speciesProfile.name) &&
          c.id !== initialAnimal?.id &&
          isAnimalArchived(c)
      ).length,
    [speciesAnimals, speciesProfile.name, initialAnimal?.id]
  );

  // Strictly species-isolated, sex-appropriate, cycle-safe parent options (Male only for Sire, Female only for Dam)
  const sireCandidates = useMemo(
    () =>
      speciesAnimals.filter(
        (c) =>
          isSameSpecies(c.species, speciesProfile.name) &&
          c.sex === 'Male' &&
          c.id !== initialAnimal?.id &&
          (!isAnimalArchived(c) || includeArchivedParents || c.id === sireId) &&
          (!initialAnimal?.id || !wouldCreateCycle(initialAnimal.id, c.id, herdById))
      ),
    [speciesAnimals, speciesProfile.name, initialAnimal?.id, includeArchivedParents, sireId, herdById]
  );

  const damCandidates = useMemo(
    () =>
      speciesAnimals.filter(
        (c) =>
          isSameSpecies(c.species, speciesProfile.name) &&
          c.sex === 'Female' &&
          c.id !== initialAnimal?.id &&
          (!isAnimalArchived(c) || includeArchivedParents || c.id === damId) &&
          (!initialAnimal?.id || !wouldCreateCycle(initialAnimal.id, c.id, herdById))
      ),
    [speciesAnimals, speciesProfile.name, initialAnimal?.id, includeArchivedParents, damId, herdById]
  );

  const currentSireObj = useMemo(
    () => (sireId ? speciesAnimals.find((a) => a.id === sireId) : undefined),
    [sireId, speciesAnimals]
  );
  const currentDamObj = useMemo(
    () => (damId ? speciesAnimals.find((a) => a.id === damId) : undefined),
    [damId, speciesAnimals]
  );
  const hasMismatchedCurrentSire = Boolean(currentSireObj && currentSireObj.sex !== 'Male');
  const hasMismatchedCurrentDam = Boolean(currentDamObj && currentDamObj.sex !== 'Female');

  // The Add form only: warn before saving when the typed breed is a variety of a herd breed.
  // The keeper can still save what they typed; resolveHerdBreedSpelling below keeps that text.
  const breedSpellingSuggestion = isEditing
    ? null
    : suggestHerdBreedForTypedVariety(speciesAnimals, breed);

  const offspringParentConstraints = useMemo(
    () =>
      initialAnimal?.id
        ? findOffspringRequiringParentSex(initialAnimal.id, speciesProfile.name, speciesAnimals)
        : { asSireOf: [], asDamOf: [] },
    [initialAnimal?.id, speciesProfile.name, speciesAnimals]
  );

  const sexChangeMismatchError = useMemo(() => {
    const parentLabels = getSpeciesParentLabels(speciesProfile);
    if (offspringParentConstraints.asSireOf.length > 0 && sex !== 'Male') {
      const sample = offspringParentConstraints.asSireOf
        .slice(0, 3)
        .map((k) => k.name)
        .join(', ');
      return `Cannot change sex to ${sex}: ${offspringParentConstraints.asSireOf.length} offspring (${sample}${
        offspringParentConstraints.asSireOf.length > 3 ? ', ...' : ''
      }) link this animal as ${parentLabels.sire}. Unlink them first or keep Male.`;
    }
    if (offspringParentConstraints.asDamOf.length > 0 && sex !== 'Female') {
      const sample = offspringParentConstraints.asDamOf
        .slice(0, 3)
        .map((k) => k.name)
        .join(', ');
      return `Cannot change sex to ${sex}: ${offspringParentConstraints.asDamOf.length} offspring (${sample}${
        offspringParentConstraints.asDamOf.length > 3 ? ', ...' : ''
      }) link this animal as ${parentLabels.dam}. Unlink them first or keep Female.`;
    }
    return null;
  }, [offspringParentConstraints, sex, speciesProfile]);

  const excludeSelfIds = useMemo(
    () => (initialAnimal?.id ? [initialAnimal.id] : []),
    [initialAnimal?.id]
  );

  const earNumberLevel = useMemo(
    () => normalizeEarNumberUniqueness(speciesProfile.earNumberUniqueness),
    [speciesProfile.earNumberUniqueness]
  );

  const earNumberCollisions = useMemo(
    () =>
      findEarNumberCollisions({
        tattoo,
        sex,
        breed,
        variety,
        species: speciesProfile.name,
        level: earNumberLevel,
        animals: speciesAnimals,
        excludeAnimalIds: excludeSelfIds,
      }),
    [tattoo, sex, breed, variety, speciesProfile.name, earNumberLevel, speciesAnimals, excludeSelfIds]
  );

  const allSameSpeciesTattooPeers = useMemo(
    () =>
      findAllSpeciesDuplicateTattooPeers({
        tattoo,
        species: speciesProfile.name,
        animals: speciesAnimals,
        excludeAnimalIds: excludeSelfIds,
      }),
    [tattoo, speciesProfile.name, speciesAnimals, excludeSelfIds]
  );

  const projectedCoi = useMemo(() => {
    if (!sireId || !damId) return null;
    return calculatePairingCoi(sireId, damId, herdById);
  }, [sireId, damId, herdById]);

  const speciesGeneticsSpec = useMemo(
    () => getGeneticsSpecForSpecies(speciesProfile.name),
    [speciesProfile.name]
  );

  const speciesVarietyPresets = useMemo(
    () => getSpeciesVarietyPresets(speciesProfile.name),
    [speciesProfile.name]
  );

  const parsedLocusPairsByCode = useMemo(() => {
    const map = new Map<string, { allele1: string; allele2: string }>();
    if (!speciesGeneticsSpec) return map;
    for (const pair of parseGenotypeString(genotypeRaw, speciesProfile.name)) {
      map.set(pair.locus, { allele1: pair.allele1 || '_', allele2: pair.allele2 || '_' });
    }
    return map;
  }, [speciesGeneticsSpec, genotypeRaw, speciesProfile.name]);

  const liveHomozygousClearances = useMemo(
    () =>
      extractHomozygousCoatClearances({
        species: speciesProfile.name,
        genotypeRaw,
        confirmedCarrierOf,
        suspectedCarrierOf,
        clearedCarrierOf,
      }),
    [speciesProfile.name, genotypeRaw, confirmedCarrierOf, suspectedCarrierOf, clearedCarrierOf]
  );

  const carrierTraitSuggestions = useMemo(() => {
    const presetList = getCarrierTraitSuggestionsForSpecies(speciesProfile.name);
    const herdCustom: string[] = [];
    for (const a of speciesAnimals) {
      if (a.suspectedCarrierOf) herdCustom.push(...a.suspectedCarrierOf);
      if (a.confirmedCarrierOf) herdCustom.push(...a.confirmedCarrierOf);
      if (a.clearedCarrierOf) herdCustom.push(...a.clearedCarrierOf.map((c) => c.trait));
    }
    return normalizeCarrierTraitList([...presetList, ...herdCustom]);
  }, [speciesProfile.name, speciesAnimals]);

  const handleSelectVarietyPreset = (varietyName: string) => {
    if (!varietyName) return;
    const preset = speciesVarietyPresets.find((p) => p.variety === varietyName);
    if (!preset) return;
    if (preset.optionalConfirmations && preset.optionalConfirmations.length > 0) {
      setStagedPreset(preset);
      setStagedPresetChecks({});
    } else {
      setStagedPreset(null);
      setStagedPresetChecks({});
      setGenotypeRaw(preset.conservativeGenotype);
    }
  };

  const handleApplyStagedPreset = () => {
    if (!stagedPreset) return;
    const checkedLoci = Object.entries(stagedPresetChecks)
      .filter(([, checked]) => checked)
      .map(([locus]) => locus);
    const built = buildPresetGenotypeWithConfirmations(
      stagedPreset,
      checkedLoci,
      speciesProfile.name
    );
    setGenotypeRaw(built);
    setStagedPreset(null);
    setStagedPresetChecks({});
  };

  const handleClearedTraitsChange = (nextTraits: string[]) => {
    const existingByKey = new Map(
      clearedCarrierOf.map((c) => [c.trait.trim().toLowerCase(), c])
    );
    const nextRecords: ClearedCarrierRecord[] = nextTraits.map((trait) => {
      const prev = existingByKey.get(trait.trim().toLowerCase());
      return (
        prev || {
          trait,
          proofType: 'test_bred',
          testBreedingCount: 2,
        }
      );
    });
    const reconciled = reconcileCarrierTraitLists(
      suspectedCarrierOf,
      confirmedCarrierOf,
      nextRecords,
      'cleared'
    );
    setClearedCarrierOf(reconciled.clearedCarrierOf);
    setConfirmedCarrierOf(reconciled.confirmedCarrierOf);
    setSuspectedCarrierOf(reconciled.suspectedCarrierOf);
  };

  const updateClearedProof = (
    trait: string,
    patch: Partial<Pick<ClearedCarrierRecord, 'proofType' | 'testBreedingCount'>>
  ) => {
    const lower = trait.trim().toLowerCase();
    setClearedCarrierOf((prev) =>
      prev.map((rec) =>
        rec.trait.trim().toLowerCase() === lower ? { ...rec, ...patch } : rec
      )
    );
  };

  const executeSave = async (forceConcurrentOverwrite = false, markNeedsFixLater = false) => {
    if (!markNeedsFixLater && earNumberCollisions.length > 0) {
      // Never a refused save: the dialog offers Edit, the species settings and Add anyway.
      setPendingEarNumberCollisions(earNumberCollisions);
      return;
    }
    setSubmitGuardError(null);
    setConcurrentConflict(null);
    setPendingWithdrawalWarning(null);
    setPendingCapacityWarning(null);
    setPendingBlankBreedWarning(false);
    await submitLock.runLocked(async () => {
      const reconciled = reconcileCarrierTraitLists(
        suspectedCarrierOf,
        confirmedCarrierOf,
        clearedCarrierOf
      );
      const wasRetired = Boolean(
        initialAnimal && (initialAnimal.status === 'Sold' || initialAnimal.status === 'Deceased')
      );
      const becomingRetired =
        (status === 'Sold' || status === 'Deceased') &&
        !wasRetired &&
        !initialAnimal?.offloadedColdKey;

      let savedResult: string | null | void = undefined;
      try {
        savedResult = await onSave(
          {
            id: initialAnimal?.id,
            createdAt: initialAnimal?.createdAt,
            _concurrentBase: openedAnimalBaseForSave(),
            _forceConcurrentOverwrite: forceConcurrentOverwrite || undefined,
            tattoo: tattoo.trim(),
            name: name.trim(),
            species: speciesProfile.name, // Strictly locked to active species
            breed: resolveHerdBreedSpelling(speciesAnimals, breed, initialAnimal?.breed || ''),
            variety: variety.trim(),
            sex,
            status,
            archived,
            needsAttention,
            // Add anyway sets the marker; editing the number is what clears it.
            needsFixLater:
              markNeedsFixLater ||
              (initialAnimal?.needsFixLater && tattoo.trim() === initialAnimal.tattoo)
                ? true
                : undefined,
            birthDateIso,
            weightGrams: parseWeightInputToGrams(weightInput, weightUnit),
            genotype: parseGenotypeString(genotypeRaw, speciesProfile.name),
            genotypeRaw: genotypeRaw.trim(),
            rufusLevel,
            suspectedCarrierOf: reconciled.suspectedCarrierOf,
            confirmedCarrierOf: reconciled.confirmedCarrierOf,
            clearedCarrierOf: reconciled.clearedCarrierOf,
            registrationNumber: registrationNumber.trim(),
            grandChampionNumber: grandChampionNumber.trim(),
            legsCount: Math.max(0, Number(legsCount) || 0),
            cageLocation: cageLocation.trim(),
            breederName: breederName.trim(),
            ownerName: ownerName.trim(),
            ownershipType,
            culled,
            cullKind: culled ? cullKind : undefined,
            cullDateIso: culled ? cullDateIso : '',
            cullReason: culled ? cullReason.trim() : '',
            deceasedDateIso: status === 'Deceased' ? deceasedDateIso : initialAnimal?.deceasedDateIso || '',
            deathCause: status === 'Deceased' ? deathCause.trim() : initialAnimal?.deathCause || '',
            soldDateIso: status === 'Sold' ? soldDateIso : initialAnimal?.soldDateIso || '',
            salePriceCents: status === 'Sold' ? parseMoneyToCents(salePriceInput) : initialAnimal?.salePriceCents || 0,
            purchaseCostCents: parseMoneyToCents(purchaseCostInput),
            buyerName: status === 'Sold' ? buyerName.trim() : initialAnimal?.buyerName || '',
            forSale:
              forSale &&
              status !== 'Sold' &&
              status !== 'Deceased' &&
              status !== 'Archived' &&
              !archived &&
              ownershipType !== 'Reference',
            askingPriceCents: parseMoneyToCents(askingPriceInput),
            saleNotes: saleNotes.trim(),
            sireId,
            damId,
            notes: notes.trim(),
            offloadedColdKey: initialAnimal?.offloadedColdKey,
            offloadedAtIso: initialAnimal?.offloadedAtIso,
          },
          stagedPhotos.length > 0 ? stagedPhotos : undefined
        );
      } catch (err) {
        // Surfaces concurrent-edit conflict or save error in modal UI.
        if (err instanceof ConcurrentEditConflictError) {
          setConcurrentConflict({
            conflictingFields: err.conflictingFields,
            remoteAnimal: err.remoteAnimal,
            message: err.message,
            reloadOnly: err.reloadOnly,
          });
          return;
        }
        setSubmitGuardError(
          'Could not save this record. Your typed entries are still here. Open Recovery & Backups to export a backup or free space, then try again.'
        );
        return;
      }

      if (savedResult === null) {
        setSubmitGuardError(
          'Could not save record to browser storage — your typed entries have been kept intact. Open Recovery & Backups to export or free space, then try again.'
        );
        return;
      }

      // The keeper picked a unit for this animal: keep it as the species default, so the next
      // animal opens in the same unit. The species settings still change it at any time.
      // A failed preference write never fails the save: the animal is already stored.
      if (weightUnit !== preferredUnit)
        try {
          await onRememberWeightUnit?.(weightUnit);
        } catch {
          // Not worth the keeper's attention: the animal is saved and the unit is already stored.
        }

      const savedId =
        typeof savedResult === 'string' && savedResult.trim()
          ? savedResult.trim()
          : initialAnimal?.id || '';

      if (becomingRetired && opfsSupported && onOffloadRetiredAnimal && savedId) {
        if (autoOffloadRetiredToOpfs) {
          setOffloadingNow(true);
          try {
            await onOffloadRetiredAnimal(savedId);
          } finally {
            setOffloadingNow(false);
          }
          onClose();
          return;
        }
        setPendingOffloadPrompt({
          animalId: savedId,
          animalName: name.trim(),
          status,
        });
        return;
      }

      onClose();
    });
  };

  const checkCapacityThenSave = async () => {
    setPendingWithdrawalWarning(null);
    if (liveCageCapacityWarning?.wouldExceed) {
      setSubmitGuardError(null);
      setPendingCapacityWarning(liveCageCapacityWarning);
      return;
    }
    await executeSave();
  };

  const submitAnimalForm = async (allowBlankBreed: boolean) => {
    const identityError = missingIdentityMessage(name, tattoo);
    setNameFieldError(identityError);
    if (identityError) {
      // `required` passes for whitespace, so name the blank field instead of a silent no-op.
      setSubmitGuardError(null);
      nameInputRef.current?.focus();
      return;
    }
    if (weightError) {
      document.getElementById(`${baseId}-weight`)?.focus();
      document
        .getElementById(`${baseId}-weight-error`)
        ?.scrollIntoView?.({ block: 'center', inline: 'nearest' });
      return;
    }
    const parentOrderError = parentBirthOrderMessage(birthDateIso, speciesAnimals, sireId, damId);
    if (parentOrderError) {
      setSubmitGuardError(parentOrderError);
      setPendingBlankBreedWarning(false);
      setPendingDuplicateTattoo(null);
      return;
    }
    const baseAnimal = openedAnimalBaseRef.current;
    const hasJudgeShow = hasShowWithJudgeResult(baseAnimal?.id ?? '', animalShows);
    const gcChanged =
      grandChampionNumber.trim() !== (baseAnimal?.grandChampionNumber ?? '').trim();
    const gcError = gcChanged
      ? grandChampionEntryMessage(grandChampionNumber, hasJudgeShow)
      : null;
    const nextLegsValue = Math.max(0, Number(legsCount) || 0);
    const legsChanged = nextLegsValue !== (baseAnimal?.legsCount ?? 0);
    const legsError = legsChanged ? showLegsEntryMessage(legsCount, hasJudgeShow) : null;
    setGrandChampionFieldError(gcError);
    setLegsFieldError(legsError);
    if (gcError || legsError) {
      setSubmitGuardError(null);
      document
        .getElementById(`${baseId}-${gcError ? 'gc' : 'legs'}`)
        ?.focus();
      return;
    }
    // A blank breed and variety/color is allowed (imports and unknown animals need it), but the
    // keeper is told what it costs before the save: no breed group in herd viewing and no breed
    // pedigree. Nothing is filled in for them; they choose Go Back or Save Anyway.
    if (!allowBlankBreed && !breed.trim() && !variety.trim()) {
      setSubmitGuardError(null);
      setPendingBlankBreedWarning(true);
      return;
    }
    // A reused number is a warning, never a wall: Save asks and focuses the warning, and the
    // keeper answers with Save anyway. Pressing Save again asks again instead of saving past it.
    // An ear number the species rules already flag keeps its own dialog, so it is asked first.
    if (allSameSpeciesTattooPeers.length > 0 && earNumberCollisions.length === 0) {
      setPendingDuplicateTattoo(
        duplicateTattooMessage(tattoo.trim(), allSameSpeciesTattooPeers[0]?.name || '')
      );
      setSubmitGuardError(null);
      return;
    }
    if (sexChangeMismatchError) {
      setSubmitGuardError(sexChangeMismatchError);
      return;
    }
    const dispositionWarning = evaluateWithdrawalDispositionWarning(activeWithdrawal, {
      animalName: name.trim() || initialAnimal?.name || '',
      isNewlySold: status === 'Sold' && initialAnimal?.status !== 'Sold',
      isNewlyCulled: culled && !initialAnimal?.culled,
    });
    if (dispositionWarning) {
      setSubmitGuardError(null);
      setPendingCapacityWarning(null);
      setPendingWithdrawalWarning(dispositionWarning);
      return;
    }

    await checkCapacityThenSave();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitAnimalForm(false);
  };

  return (
    <>
    <DialogShell
      dialogRef={dialogRef}
      ariaLabel={
        isEditing ? `Edit ${initialAnimal?.name}` : `Add ${speciesProfile.name}`
      }
      className="fixed inset-0 kb-overlay scrollbar-themed aad-ov z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center"
    >
      <div className="ap aad-p bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-3xl kb-sheet-90vh flex flex-col overflow-hidden">
        <div className="aad-h flex flex-wrap items-center gap-1.5 px-6 py-2 border-b border-[var(--workspace-border)]">
          <div className="aad-t" style={{ flex: 1, minWidth: 0 }}>
            <h2 className="font-display text-base font-semibold">
              {pendingOffloadPrompt
                ? `Offload photos & logs for ${pendingOffloadPrompt.animalName}`
                : isEditing
                ? `Edit ${initialAnimal?.name}`
                : `Add ${speciesProfile.name}`}
            </h2>
            <p className="text-xs text-[var(--workspace-muted)]">
              Species: {speciesProfile.name} · Parents can only be {speciesProfile.name}s in this herd
            </p>
          </div>
          {!isEditing && quickAddSnapshot && !pendingOffloadPrompt && !deletedNotice && (
            <ModuleOwned moduleId="admin" label="Admin Quick Add">
              <AdminQuickAddPanel
                speciesProfile={speciesProfile}
                snapshot={quickAddSnapshot}
                onRefreshWorkspace={onQuickAddRefresh}
              />
            </ModuleOwned>
          )}
          <button
            type="button"
            onClick={requestClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {pendingOffloadPrompt ? (
          <AnimalEditorOffloadPrompt
            prompt={pendingOffloadPrompt}
            rememberAutoOffload={rememberAutoOffload}
            onRememberAutoOffloadChange={setRememberAutoOffload}
            offloadingNow={offloadingNow}
            onOffloadingChange={setOffloadingNow}
            onSetAutoOffloadRetired={() => onSetAutoOffloadRetired?.(true)}
            onOffloadRetiredAnimal={onOffloadRetiredAnimal ?? (() => undefined)}
            onClose={onClose}
          />
        ) : deletedNotice ? (
          <div className="flex-1 overflow-y-auto p-6 space-y-3 scrollbar-themed">
            <p
              role="status"
              className="text-sm font-medium leading-relaxed text-[var(--workspace-ink)]"
            >
              {deletedNotice}
            </p>
            <button
              type="button"
              autoFocus
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
            >
              Close
            </button>
          </div>
        ) : (
        <form
          noValidate
          onSubmit={(e) => void handleSubmit(e)}
          onFocusCapture={(e) => {
            const target = e.target;
            if (
              target instanceof HTMLElement &&
              target.matches(
                'input:not([type="hidden"]):not([aria-hidden="true"]), textarea, select, [role="combobox"]'
              )
            ) {
              lastEditedFieldRef.current = target;
            }
          }}
          className="aad-f flex-1 flex flex-col min-h-0"
        >
          <DialogScrollBody className="aad-b p-6" contentClassName="space-y-5">
          {remoteUpdatedWhileOpen && initialAnimal && !concurrentConflict && (
<AnimalEditorRemoteUpdateBanner
              initialAnimal={initialAnimal}
              applyLatestRemoteAnimalToForm={applyLatestRemoteAnimalToForm}
            />
          )}
<AnimalEditorIdentityFields
              baseId={baseId}
              name={name}
              setName={setName}
              nameInputRef={nameInputRef}
              idLabels={idLabels}
              tattoo={tattoo}
              setTattoo={setTattoo}
              setSubmitGuardError={setSubmitGuardError}
              nameError={nameFieldError}
              onTattooChange={() => {
                setPendingDuplicateTattoo(null);
                setNameFieldError(null);
              }}
            />

          {allSameSpeciesTattooPeers.length > 0 && (
<AnimalEditorDuplicateNote
              tattoo={tattoo}
              allSameSpeciesTattooPeers={allSameSpeciesTattooPeers}
              speciesProfile={speciesProfile}
            />
          )}

          {pendingDuplicateTattoo && (
            <div
              ref={duplicateTattooAlertRef}
              role="alert"
              className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium text-[var(--workspace-ink)] flex flex-wrap items-center gap-2"
            >
              <span>{pendingDuplicateTattoo}</span>
              <button
                ref={duplicateTattooSaveAnywayRef}
                type="button"
                onClick={() => void checkCapacityThenSave()}
                className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-semibold hover:bg-[var(--workspace-subtle)]"
              >
                Save anyway
              </button>
            </div>
          )}

<AnimalEditorSexAndStatusFields
              baseId={baseId}
              breedingStatusesLocked={Boolean(archived) && cullKind === 'Hard'}
              sex={sex}
              setSex={setSex}
              forcedSex={forcedSex}
              speciesProfile={speciesProfile}
              sexChangeMismatchError={sexChangeMismatchError}
              setSubmitGuardError={setSubmitGuardError}
              status={status}
              setStatus={setStatus}
              setArchived={setArchived}
              setForSale={setForSale}
              setPendingWithdrawalWarning={setPendingWithdrawalWarning}
              setPendingCapacityWarning={setPendingCapacityWarning}
              soldDateIso={soldDateIso}
              setSoldDateIso={setSoldDateIso}
              deceasedDateIso={deceasedDateIso}
              setDeceasedDateIso={setDeceasedDateIso}
            />

          {/* The basics come first; paperwork a keeper may never need is folded away and labelled
              optional, so nothing is required that was not required before. */}
          <details className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/40">
            <summary className="cursor-pointer select-none px-4 py-3 text-xs font-semibold text-[var(--workspace-ink)]">
              {isAppRouteEnabled('pedigree-cards')
                ? 'More details (optional) — owner, cost, sale and removal from breeding'
                : 'More details (optional) — owner, cost and sale'}
            </summary>
            <div className="px-4 pb-4 pt-1 space-y-5">
<AnimalEditorOwnershipFields
              baseId={baseId}
              ownershipType={ownershipType}
              setOwnershipType={setOwnershipType}
              purchaseCostInput={purchaseCostInput}
              setPurchaseCostInput={setPurchaseCostInput}
              resolvedCurrency={resolvedCurrency}
            />

          {status === 'Sold' && (
<AnimalEditorSaleDetails
              baseId={baseId}
              soldDateIso={soldDateIso}
              setSoldDateIso={setSoldDateIso}
              resolvedCurrency={resolvedCurrency}
              salePriceInput={salePriceInput}
              setSalePriceInput={setSalePriceInput}
              buyerName={buyerName}
              setBuyerName={setBuyerName}
            />
          )}

          {status === 'Deceased' && (
<AnimalEditorLossDetails
              baseId={baseId}
              deceasedDateIso={deceasedDateIso}
              setDeceasedDateIso={setDeceasedDateIso}
              deathCause={deathCause}
              setDeathCause={setDeathCause}
            />
          )}

<AnimalEditorVisibilityToggles
              archived={archived}
              setArchived={setArchived}
              setForSale={setForSale}
              setPendingCapacityWarning={setPendingCapacityWarning}
              needsAttention={needsAttention}
              setNeedsAttention={setNeedsAttention}
              idLabels={idLabels}
            />

          {isAppRouteEnabled('pedigree-cards') &&
            status !== 'Sold' &&
            status !== 'Deceased' &&
            status !== 'Archived' &&
            !archived &&
            ownershipType !== 'Reference' && (
<AnimalEditorShowcasePanel
              forSale={forSale}
              setForSale={setForSale}
              activeWithdrawal={activeWithdrawal}
              baseId={baseId}
              resolvedCurrency={resolvedCurrency}
              askingPriceInput={askingPriceInput}
              setAskingPriceInput={setAskingPriceInput}
              saleNotes={saleNotes}
              setSaleNotes={setSaleNotes}
            />
            )}

<AnimalEditorCullPanel
              baseId={baseId}
              culled={culled}
              setCulled={setCulled}
              cullKind={cullKind}
              setCullKind={setCullKind}
              setPendingWithdrawalWarning={setPendingWithdrawalWarning}
              cullDateIso={cullDateIso}
              setCullDateIso={setCullDateIso}
              cullReason={cullReason}
              setCullReason={setCullReason}
            />
            </div>
          </details>

          <AnimalEditorSpeciesFields
            speciesProfile={speciesProfile}
            speciesCages={speciesCages}
            cagesOccupancySummary={cagesOccupancySummary}
            matchedCageEval={matchedCageEval}
            liveCageCapacityWarning={liveCageCapacityWarning}
            baseId={baseId}
            breed={breed}
            setBreed={setBreed}
            variety={variety}
            setVariety={setVariety}
            sireVariety={currentSireObj?.variety}
            damVariety={currentDamObj?.variety}
            cageLocation={cageLocation}
            setCageLocation={setCageLocation}
            breedSpellingSuggestion={breedSpellingSuggestion}
            setPendingCapacityWarning={setPendingCapacityWarning}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <div role="group" aria-labelledby={`${baseId}-birth-date-label`}>
                <label
                  id={`${baseId}-birth-date-label`}
                  htmlFor={`${baseId}-birth-date`}
                  className={FIELD_LABEL_CLASS}
                >
                  Birth Date
                </label>
                <div className="aad-date flex items-center w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono focus-within:ring-2 focus-within:ring-[var(--workspace-sage)]/40">
                  <input
                    id={`${baseId}-birth-date`}
                    ref={birthMonthInputRef}
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    placeholder="mm"
                    aria-label="Birth month"
                    value={birthDateParts.month}
                    onFocus={selectBirthDatePart}
                    onChange={(e) => handleBirthDatePartChange('month', e.target.value)}
                    className="w-[2.5ch] min-h-6 min-w-6 bg-transparent text-center outline-none"
                  />
                  <span aria-hidden="true" className="px-0.5 text-[var(--workspace-muted)]">
                    /
                  </span>
                  <input
                    ref={birthDayInputRef}
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    placeholder="dd"
                    aria-label="Birth day"
                    value={birthDateParts.day}
                    onFocus={selectBirthDatePart}
                    onChange={(e) => handleBirthDatePartChange('day', e.target.value)}
                    className="w-[2.5ch] min-h-6 min-w-6 bg-transparent text-center outline-none"
                  />
                  <span aria-hidden="true" className="px-0.5 text-[var(--workspace-muted)]">
                    /
                  </span>
                  <input
                    ref={birthYearInputRef}
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="yyyy"
                    aria-label="Birth year"
                    value={birthDateParts.year}
                    onFocus={selectBirthDatePart}
                    onChange={(e) => handleBirthDatePartChange('year', e.target.value)}
                    className="w-[4.5ch] min-h-6 bg-transparent outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Choose a birth date"
                    onClick={openBirthDatePicker}
                    className="ml-auto min-h-[32px] min-w-[32px] -my-1 -mr-1 flex items-center justify-center rounded-md hover:bg-[var(--workspace-subtle)]"
                  >
                    <CalendarDays className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <input
                  ref={birthPickerInputRef}
                  type="date"
                  tabIndex={-1}
                  aria-hidden="true"
                  value={birthDateIso}
                  onChange={(e) => {
                    lastEmittedBirthDateIsoRef.current = e.target.value;
                    setBirthDateIso(e.target.value);
                    setBirthDateParts(splitIsoDateParts(e.target.value));
                  }}
                  className="sr-only"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor={`${baseId}-weight`}
                className={FIELD_LABEL_CLASS}
              >
                Weight
              </label>
              <WeightField
                id={`${baseId}-weight`}
                value={weightInput}
                unit={weightUnit}
                onValueChange={setWeightInput}
                onUnitChange={setWeightUnit}
                placeholder={weightUnit === 'lbs_oz' ? 'e.g. 10.5 or 10#5' : weightMeta.placeholder}
                ariaInvalid={Boolean(weightError)}
                ariaDescribedBy={
                  weightError
                    ? `${baseId}-weight-hint ${baseId}-weight-error`
                    : `${baseId}-weight-hint`
                }
              />
              <p id={`${baseId}-weight-hint`} className="mt-1 text-[11px] text-[var(--workspace-muted)]">
                Enter weight like 10.5 or 10#5 (10 lb 5 oz).
              </p>
              {weightError && (
                <p
                  id={`${baseId}-weight-error`}
                  role="alert"
                  className="mt-1 text-[11px] font-medium text-[var(--workspace-terracotta)]"
                >
                  {weightError}
                </p>
              )}
            </div>

            {showsEnabled && (
              <div>
                <label
                  htmlFor={`${baseId}-legs`}
                  className={FIELD_LABEL_CLASS}
                >
                  Show Legs Won
                </label>
                <input
                  id={`${baseId}-legs`}
                  type="number"
                  min="0"
                  max="99"
                  value={legsCount}
                  onChange={(e) => {
                    setLegsCount(e.target.value);
                    setLegsFieldError(null);
                  }}
                  aria-invalid={legsFieldError ? true : undefined}
                  aria-describedby={legsFieldError ? `${baseId}-legs-error` : undefined}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono tabular-nums"
                />
                {legsFieldError && (
                  <p
                    id={`${baseId}-legs-error`}
                    role="alert"
                    className="mt-1 text-[11px] font-medium text-[var(--workspace-terracotta)]"
                  >
                    {legsFieldError}
                  </p>
                )}
              </div>
            )}
          </div>

          {/*
            Parents stay on the open form. They used to sit inside "More details (optional)",
            collapsed and about 1,048 px down the dialog, under a summary that never said the word
            "parent", so a keeper adding a second animal as the first one's parent could not find
            where a parent goes. The rest of that group (genetics, registry numbers and notes) stays
            folded.
          */}
          <section className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/40 px-4 pb-4 pt-3 space-y-1">
            <h3 className="text-xs font-semibold text-[var(--workspace-ink)]">Parents</h3>
            <AnimalEditorLineageParents
              baseId={baseId}
              editingSampleAnimal={Boolean(initialAnimal && isSampleTestingId(initialAnimal.id))}
              sampleManagedIds={sampleManagedIds}
              speciesProfile={speciesProfile}
              archivedParentCount={archivedParentCount}
              includeArchivedParents={includeArchivedParents}
              setIncludeArchivedParents={setIncludeArchivedParents}
              projectedCoi={projectedCoi}
              sireId={sireId}
              setSireId={setSireId}
              sireCandidates={sireCandidates}
              currentSireObj={currentSireObj}
              hasMismatchedCurrentSire={hasMismatchedCurrentSire}
              damId={damId}
              setDamId={setDamId}
              damCandidates={damCandidates}
              currentDamObj={currentDamObj}
              hasMismatchedCurrentDam={hasMismatchedCurrentDam}
            />
          </section>

          <details className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/40">
            <summary className="cursor-pointer select-none px-4 py-3 text-xs font-semibold text-[var(--workspace-ink)]">
              More details (optional) — genetics, registry numbers and notes
            </summary>
            <div className="px-4 pb-4 pt-1 space-y-5">
          <ModuleOwned moduleId="genetics" label="Animal Genetics & Carrier Records">
            <AnimalEditorGeneticsSection
              speciesProfile={speciesProfile}
              baseId={baseId}
              sex={sex}
              speciesGeneticsSpec={speciesGeneticsSpec}
              speciesVarietyPresets={speciesVarietyPresets}
              parsedLocusPairsByCode={parsedLocusPairsByCode}
              genotypeRaw={genotypeRaw}
              setGenotypeRaw={setGenotypeRaw}
              showLocusBuilder={showLocusBuilder}
              setShowLocusBuilder={setShowLocusBuilder}
              rufusLevel={rufusLevel}
              setRufusLevel={setRufusLevel}
              stagedPreset={stagedPreset}
              setStagedPreset={setStagedPreset}
              stagedPresetChecks={stagedPresetChecks}
              setStagedPresetChecks={setStagedPresetChecks}
              handleSelectVarietyPreset={handleSelectVarietyPreset}
              handleApplyStagedPreset={handleApplyStagedPreset}
              carrierTraitSuggestions={carrierTraitSuggestions}
              suspectedCarrierOf={suspectedCarrierOf}
              setSuspectedCarrierOf={setSuspectedCarrierOf}
              confirmedCarrierOf={confirmedCarrierOf}
              setConfirmedCarrierOf={setConfirmedCarrierOf}
              clearedCarrierOf={clearedCarrierOf}
              setClearedCarrierOf={setClearedCarrierOf}
              handleClearedTraitsChange={handleClearedTraitsChange}
              updateClearedProof={updateClearedProof}
              liveHomozygousClearances={liveHomozygousClearances}
            />
          </ModuleOwned>

<div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label
                htmlFor={`${baseId}-reg`}
                className={FIELD_LABEL_CLASS}
              >
                Registration #
              </label>
              <input
                id={`${baseId}-reg`}
                type="text"
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono"
              />
            </div>
            {showsEnabled && (
            <div>
              <label
                htmlFor={`${baseId}-gc`}
                className={FIELD_LABEL_CLASS}
              >
                Grand Champion #
              </label>
              <input
                id={`${baseId}-gc`}
                type="text"
                value={grandChampionNumber}
                onChange={(e) => {
                  setGrandChampionNumber(e.target.value);
                  setGrandChampionFieldError(null);
                }}
                aria-invalid={grandChampionFieldError ? true : undefined}
                aria-describedby={grandChampionFieldError ? `${baseId}-gc-error` : undefined}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-mono"
              />
              {grandChampionFieldError && (
                <p
                  id={`${baseId}-gc-error`}
                  role="alert"
                  className="mt-1 text-[11px] font-medium text-[var(--workspace-terracotta)]"
                >
                  {grandChampionFieldError}
                </p>
              )}
            </div>
            )}
            <div>
              <label
                htmlFor={`${baseId}-breeder`}
                className={FIELD_LABEL_CLASS}
              >
                Breeder
              </label>
              <input
                id={`${baseId}-breeder`}
                type="text"
                value={breederName}
                onChange={(e) => setBreederName(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm"
              />
            </div>
            <div>
              <label
                htmlFor={`${baseId}-owner`}
                className={FIELD_LABEL_CLASS}
              >
                Owner
              </label>
              <input
                id={`${baseId}-owner`}
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={`${baseId}-notes`}
              className={FIELD_LABEL_CLASS}
            >
              Memo Pad
            </label>
            <textarea
              id={`${baseId}-notes`}
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm"
            />
          </div>

            </div>
          </details>

          <AnimalEditorPhotoSection
            inputRef={photoInputRef}
            stagedPhotos={stagedPhotos}
            isOptimizingPhotos={isOptimizingPhotos}
            photoError={photoError}
            maxDimension={activePreset.maxDimension}
            onSelectFiles={handleSelectModalPhotos}
            onRemovePhoto={(idx) => setStagedPhotos((prev) => prev.filter((_, i) => i !== idx))}
            photosOff={Boolean(photosOffNotice)}
          />

          {activeWithdrawal?.isActive &&
            !pendingWithdrawalWarning &&
            ((status === 'Sold' && initialAnimal?.status !== 'Sold') ||
              (culled && !initialAnimal?.culled)) && (
              <div
                role="status"
                className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)]/75 border border-[var(--workspace-terracotta)]/70 flex items-start gap-2.5 text-xs"
              >
                <ShieldAlert
                  className="w-4 h-4 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <div className="font-semibold text-[var(--workspace-ink)] font-mono tabular-nums">
                    Active Medication Withdrawal ({activeWithdrawal.countdownLabel} · clears{' '}
                    {formatReadableDate(activeWithdrawal.clearDateIso)})
                  </div>
                  <p className="text-[var(--workspace-muted)]">
                    Medications: <strong className="text-[var(--workspace-ink)]">{activeWithdrawal.medicationSummary}</strong>.
                    You will be asked to confirm before saving this change.
                  </p>
                </div>
              </div>
            )}

          {pendingWithdrawalWarning && (
            <EditorWarning
              icon={ShieldAlert}
              headline={pendingWithdrawalWarning.headline}
              detail={pendingWithdrawalWarning.detail}
              disabled={submitLock.isSubmitting}
              actions={[
                {
                  label: 'Keep Editing',
                  onClick: () => setPendingWithdrawalWarning(null),
                },
                {
                  label: submitLock.isSubmitting
                    ? 'Saving...'
                    : 'Confirm Withdrawal Hold & Save',
                  onClick: () => void checkCapacityThenSave(),
                  primary: true,
                },
              ]}
            />
          )}

          {cagesEnabled && pendingCapacityWarning && (
            <EditorWarning
              icon={AlertTriangle}
              tone="danger"
              headline={pendingCapacityWarning.headline}
              detail={pendingCapacityWarning.detail}
              disabled={submitLock.isSubmitting}
              actions={[
                {
                  label: 'Keep Editing',
                  onClick: () => setPendingCapacityWarning(null),
                },
                {
                  label: submitLock.isSubmitting
                    ? 'Saving...'
                    : 'Confirm Over-Capacity & Save',
                  onClick: () => void executeSave(),
                  primary: true,
                },
              ]}
            />
          )}

          {concurrentConflict && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-danger)] space-y-3 text-xs"
            >
              {concurrentConflict.reloadOnly ? (
                <>
                  <div className="flex items-start gap-2.5">
                    <AlertCircle
                      className="w-5 h-5 text-[var(--workspace-danger)] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <p className="text-[var(--workspace-ink)] leading-relaxed font-semibold">
                      {concurrentConflict.message}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={submitLock.isSubmitting}
                      onClick={() => {
                        const live =
                          concurrentConflict.remoteAnimal ??
                          (initialAnimal
                            ? speciesAnimals.find((a) => a.id === initialAnimal.id) ?? null
                            : null);
                        if (live) applyLatestRemoteAnimalToForm(live);
                        else onClose();
                      }}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] disabled:opacity-55"
                    >
                      Reload This Animal
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-start gap-2.5">
                    <AlertCircle
                      className="w-5 h-5 text-[var(--workspace-danger)] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <div className="font-semibold text-[var(--workspace-ink)]">
                        This animal changed in another tab.
                      </div>
                      <p className="text-[var(--workspace-ink)] leading-relaxed">
                        Reload to see the newer version, then make your change again. Your typed
                        entries are kept.
                      </p>
                      <p className="text-[var(--workspace-muted)] leading-relaxed">
                        Changed here too:{' '}
                        <strong>
                          {concurrentConflict.conflictingFields.map((f) => f.label).join(', ')}
                        </strong>
                        .
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={submitLock.isSubmitting}
                      onClick={() => applyLatestRemoteAnimalToForm(concurrentConflict.remoteAnimal!)}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)] disabled:opacity-55"
                    >
                      Reload This Animal
                    </button>
                    <button
                      type="button"
                      disabled={submitLock.isSubmitting}
                      onClick={() => void executeSave(true)}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-xs font-semibold hover:opacity-95 disabled:opacity-55"
                    >
                      {submitLock.isSubmitting ? 'Saving...' : 'Overwrite With My Edits'}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {submitGuardError && (
            <div ref={saveFailureAlertRef} className="space-y-2">
              <div
                role="alert"
                className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium text-[var(--workspace-ink)]"
              >
                {submitGuardError}
              </div>
              {onOpenRecoveryBackups &&
                submitGuardError.includes('Open Recovery & Backups') && (
                  <button
                    type="button"
                    onClick={onOpenRecoveryBackups}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95"
                  >
                    Open Recovery &amp; Backups
                  </button>
                )}
            </div>
          )}

          </DialogScrollBody>

          <div
            data-dialog-footer=""
            className="aad-foot shrink-0 border-t border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-6 py-4 flex flex-col"
          >
            {ageWarning && (
              <p
                role="status"
                style={{ order: 1 }}
                className="mb-3 text-xs text-[var(--workspace-terracotta)]"
              >
                {ageWarning}
              </p>
            )}
            <div
              style={{ order: 3 }}
              className="flex flex-wrap items-center justify-between gap-3"
            >
            {isEditing && onDelete ? (
              confirmDelete && initialAnimal ? (
                <DeleteAnimalDialog
                  animalName={initialAnimal.name || 'this animal'}
                  animalId={initialAnimal.id}
                  snapshot={deleteSnapshot?.()}
                  busy={submitLock.isSubmitting}
                  onKeep={() => setConfirmDelete(false)}
                  onArchive={
                    onArchive
                      ? () => {
                          void submitLock.runLocked(async () => {
                            await onArchive(initialAnimal);
                            onClose();
                          });
                        }
                      : undefined
                  }
                  onDeleteAnyway={() => {
                    void submitLock.runLocked(async () => {
                      const usage = deleteSnapshot?.()
                        ? countAnimalUsage(deleteSnapshot()!, initialAnimal.id)
                        : null;
                      const finished = (await onDelete(initialAnimal)) !== false;
                      const label = initialAnimal.name || 'That animal';
                      setDeletedNotice(
                        finished
                          ? describeDeletedAnimal(label, usage, initialAnimal.weightGrams ?? 0)
                          : `The delete did not finish. ${label} may still be in the herd. Check the herd list and try again.`
                      );
                    });
                  }}
                />
              ) : (
                <button
                  type="button"
                  disabled={submitLock.isSubmitting}
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-[var(--workspace-border)] text-xs font-medium text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] disabled:opacity-55"
                >
                  Delete Animal
                </button>
              )
            ) : (
              <div />
            )}

            {confirmDiscard && (
              // The same ask row the list screens use (ConfirmDeletePrompt), drawn here so the editor
              // chunk graph gains no chunk of its own.
              <div
                ref={confirmDiscardRowRef}
                tabIndex={-1}
                className="basis-full flex flex-wrap items-center gap-2 rounded-lg border border-[var(--workspace-danger)]/60 bg-[var(--workspace-terracotta-tint)]/40 p-2 outline-none"
              >
                <span
                  role="alert"
                  className="flex-1 min-w-[180px] text-[11px] font-medium text-[var(--workspace-danger)]"
                >
                  {`Close without saving? The changes to "${name.trim() || initialAnimal?.name || `this ${speciesProfile.name}`}" will be lost.`}
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-[11px] font-semibold"
                >
                  Discard changes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDiscard(false);
                    returnToEditedField();
                  }}
                  className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px]"
                >
                  Keep editing
                </button>
              </div>
            )}
            <div className="aad-act flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={submitLock.isSubmitting}
                onClick={requestClose}
                className="min-h-[48px] px-4 py-2 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] disabled:opacity-55"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitLock.isSubmitting}
                aria-busy={submitLock.isSubmitting}
                aria-label={`Save ${speciesProfile.name}`}
                className="min-h-[48px] px-5 py-2 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
              >
                {submitLock.isSubmitting && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                )}
                {submitLock.isSubmitting
                  ? `Saving ${speciesProfile.name}...`
                  : `Save ${speciesProfile.name}`}
              </button>
            </div>
            </div>
            {pendingBlankBreedWarning && (
              // Drawn after the action row in DOM order so forward Tab from Save Rabbit reaches
              // Go Back and Save Anyway, while flex order keeps the warning above the row.
              <EditorWarning
                icon={AlertTriangle}
                className="mb-3"
                style={{ order: 2 }}
                headline="No breed or variety/color — save without a breed?"
                detail="This animal will not show under a breed in herd viewing and will be left out of breed pedigrees. Go Back to add one, or Save Anyway. Your entries are unchanged."
                disabled={submitLock.isSubmitting}
                actions={[
                  {
                    label: 'Go Back',
                    buttonRef: blankBreedGoBackRef,
                    onClick: () => {
                      setPendingBlankBreedWarning(false);
                      document.getElementById(`${baseId}-breed`)?.focus();
                    },
                  },
                  {
                    label: 'Save Anyway',
                    onClick: () => {
                      setPendingBlankBreedWarning(false);
                      void submitAnimalForm(true);
                    },
                    primary: true,
                  },
                ]}
              />
            )}
          </div>
        </form>
        )}
      </div>
    </DialogShell>
    {pendingEarNumberCollisions && (
      <EarNumberCollisionDialog
        tattoo={tattoo.trim()}
        level={earNumberLevel}
        collisions={pendingEarNumberCollisions}
        idLabel={idLabels.shortLabel}
        speciesName={speciesProfile.name}
        onEdit={() => {
          setPendingEarNumberCollisions(null);
          const field = document.getElementById(`${baseId}-tattoo`);
          if (field instanceof HTMLInputElement) field.focus();
        }}
        onOpenSpeciesSettings={
          onOpenSpeciesSettings
            ? () => {
                setPendingEarNumberCollisions(null);
                onOpenSpeciesSettings();
              }
            : undefined
        }
        onAddAnyway={() => {
          setPendingEarNumberCollisions(null);
          void executeSave(false, true);
        }}
        onClose={() => setPendingEarNumberCollisions(null)}
      />
    )}
    </>
  );
}
