/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breeding workspace's state, handlers and locks: parent selection, the pairing form, the litter outcome dialog, the ledger filters and the certificate preview.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `BreedingScreen` so the screen can stay a composition shell. Every hook,
 * handler, effect, probe, lock and override gate lives here and is returned as one typed bindings
 * object; the extracted panels take `Pick<BreedingBindings, …>` slices of it, so none of them owns
 * state and the behavior stays in one place. Nothing here changed behavior when it moved.
 */

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';

import { parseMoneyToCents } from '../AnimalEditorModal';
import { clearFormDraft, readFormDraft, writeFormDraft } from '../../domain/models/helpers';

import {
  findLitterOffspringTattooConflicts,
  isOverrideConfirmationValid,
  listBreedingLitterKits,
  LitterOffspringDraft,
} from '../../domain/animalConflicts';
import { litterKitCount } from '../../domain/litterKitCount';

import {
  dueBeforeBredError,
  kindlingAfterTodayError,
  kindlingBeforeBreedingError,
  weaningBeforeKindlingError,
} from '../../domain/models/breedingDateRules';

import { formatSystemTaskTitle } from '../../domain/calendarExport';

import { analyzeAlleleProvenance, analyzePairingCarrierRisks } from '../../domain/carrierGenetics';


import { simulatePairingGenetics } from '../../domain/genetics/pairingSimulation';

import {
  addDaysIso,
  Animal,
  applyAnimalNamePrefix,
  WorkspaceSettings,
  BreedingRecord,
  BreedingStatus,
  getSpeciesIdentifierLabels,
  isAnimalArchived,
  isAnimalNonAdult,
  LitterWeightMilestone,
  normalizeCurrencyCode,
  normalizeLitterWeightMilestones,
  normalizeServiceFeeDirection,
  normalizeUltrasoundResult,
  resolveSpeciesWeightUnit,
  ServiceFeeDirection,
  TargetWeightPoint,
  todayDateIso,
  UltrasoundResult,
  createEmptyAnimal,
  WeightUnit,
} from '../../domain/models';
import {
  formatWeightInputValue,
  getWeightInputMeta,
  parseWeightInputToGrams,
} from '../../domain/models/weightInput';

import { calculatePairingCoi } from '../../domain/pedigreeCalculator';
import { getSafeSessionStorage } from '../../app/ports/storageProbes';

import {
  evaluateStalePostBirthTasksForBreeding,
  generateCascadedTasksForBreeding,
  getPendingBreedingCleanupTasks,
  resolveEffectiveSpeciesProfileForBreeding,
} from '../../domain/taskMaster';

import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';

import { useSpeciesReset } from '../../hooks/useSpeciesReset';

import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { EDIT_PAIRING_SESSION_KEY } from '../../domain/models';

import { useAsyncKeyedLock, useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';

import { useVirtualWindow } from '@utils/useVirtualWindow';

interface BreedingPairingSubmitParams {
  sire?: Animal;
  quickSireName?: string;
  dam?: Animal;
  quickDamName?: string;
  bredDateIso: string;
  status: BreedingStatus;
  serviceFeeCents?: number;
  serviceFeeDirection?: ServiceFeeDirection;
  notes: string;
  autoScheduleChores: boolean;
  suppressStatusMessage?: boolean;
  editBreedingBaseRev?: number;
}

export interface BreedingScreenProps {
  activeData: ActiveSpeciesData;
  settings?: WorkspaceSettings;
  onLogBreeding: (params: {
    sire?: Animal;
    quickSireName?: string;
    dam?: Animal;
    quickDamName?: string;
    bredDateIso: string;
    status: BreedingStatus;
    serviceFeeCents?: number;
    serviceFeeDirection?: ServiceFeeDirection;
    notes: string;
    autoScheduleChores: boolean;
    suppressStatusMessage?: boolean;
    editBreeding?: BreedingRecord;
    editBreedingBaseRev?: number;
  }) => Promise<boolean | void> | void;
  onSaveImportedBreedings?: (records: import('../../domain/models').BreedingRecord[]) => Promise<void>;
  onUpdateOutcome: (
    existing: BreedingRecord,
    patch: {
      status: BreedingStatus;
      actualBirthDateIso: string;
      liveCount: number;
      stillbornCount: number;
      fosteredCount: number;
      weanedCount: number;
      weanedDateIso?: string;
      serviceFeeCents?: number;
      serviceFeeDirection?: ServiceFeeDirection;
      ultrasoundDateIso?: string;
      ultrasoundResult?: UltrasoundResult;
      ultrasoundFetalCount?: number;
      ultrasoundProjectedDueIso?: string;
      litterWeightMilestones?: LitterWeightMilestone[];
      notes: string;
      registerJuniorCount: number;
      registerWeanedKitCount?: number;
      offspringDrafts?: Array<Pick<LitterOffspringDraft, 'name' | 'tattoo' | 'sex'>>;
      shiftPostBirthTasksToActualDate?: boolean;
    }
  ) => Promise<boolean | void> | void;
  onGoToHerd?: () => void;
  onRecalculatePostBirthTasks?: (breedingId: string) => Promise<boolean | void> | void;
  onDeleteBreeding: (id: string) => void;
  preselectedGrowthAnimalIds?: string[] | null;
  onConsumePreselectedGrowthAnimalIds?: () => void;
  onSaveTargetWeightCurve?: (
    speciesId: string,
    curve: TargetWeightPoint[]
  ) => Promise<boolean> | boolean;
  onOpenGrowthLab?: () => void;
  onUpdateSettings?: (
    patch: Partial<WorkspaceSettings>,
    options?: { silent?: boolean }
  ) => Promise<void> | void;
}

/**
 * Explains the inheritance the litter creator already applies: breed from the dam then the sire,
 * color / variety from the dam then the sire.
 */
function describeKitInheritance(dam?: Animal, sire?: Animal, offspringLabel = 'Kit'): string {
  const young = (offspringLabel || 'kit').trim().toLowerCase() || 'kit';
  const damBreed = (dam?.breed || '').trim();
  const sireBreed = (sire?.breed || '').trim();
  const damVariety = (dam?.variety || '').trim();
  const sireVariety = (sire?.variety || '').trim();
  const breedPart = damBreed
    ? `breed from the dam (${damBreed})`
    : sireBreed
      ? `breed from the sire (${sireBreed})`
      : '';
  const varietyPart = damVariety
    ? `color / variety from the dam (${damVariety})`
    : sireVariety
      ? `color / variety from the sire (${sireVariety})`
      : '';
  if (breedPart && varietyPart) {
    return `Each ${young} inherits ${breedPart} and ${varietyPart}.`;
  }
  if (breedPart) {
    return `Each ${young} inherits ${breedPart}. No color / variety is recorded on the parents yet.`;
  }
  if (varietyPart) {
    return `Each ${young} inherits ${varietyPart}. No breed is recorded on the parents yet.`;
  }
  return `No breed or color / variety is recorded on the parents yet — finish these on the Herd page.`;
}

export type BreedingBindings = ReturnType<typeof useBreedingBindings>;

export function useBreedingBindings(props: BreedingScreenProps) {
  const {
    activeData,
    settings,
    onGoToHerd,
    onLogBreeding,
    onUpdateOutcome,
    onRecalculatePostBirthTasks,
    onDeleteBreeding,
    preselectedGrowthAnimalIds,
    onConsumePreselectedGrowthAnimalIds,
    onSaveImportedBreedings,
    onSaveTargetWeightCurve,
    onUpdateSettings,
  } = props;

  const { speciesProfile, animals, herdById, breedings, tasks, shows } = activeData;
  const baseId = useId();
  const loggerSectionRef = useRef<HTMLElement | null>(null);
  const scrollLoggerIntoView = () => {
    const el = loggerSectionRef.current;
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };
  const isBornOrWeaned = (value: BreedingStatus) => value === 'Born' || value === 'Weaned';

  const parseLitterKitCount = (rawValue: string) =>
    Math.min(16, Math.max(0, Math.round(Number(rawValue) || 0)));

  const nonNegativeCount = (raw: string) => Math.max(0, Number(raw) || 0);
  const numericOrZero = (raw: string) => Number(raw) || 0;
  const breedingProfileFor = (dam: Animal | undefined, sire: Animal | undefined) =>
    resolveEffectiveSpeciesProfileForBreeding(speciesProfile, dam, sire).profile;

  const [editingPairingId, setEditingPairingId] = useState<string | null>(null);
  const editingPairingBaseRevRef = useRef<number | null>(null);
  const editingPairing = useMemo(
    () => (editingPairingId ? breedings.find((b) => b.id === editingPairingId) ?? null : null),
    [breedings, editingPairingId]
  );
  const [includeArchivedParents, setIncludeArchivedParents] = useState(false);
  const [ledgerQuery, setLedgerQuery] = useState('');
  const [ledgerStatusFilter, setLedgerStatusFilter] = useState<'all' | BreedingStatus>('all');
  /** Two-press delete: the first press arms, the second removes. A mis-tap must not lose a litter. */
  const [pendingDeleteBreedingId, setPendingDeleteBreedingId] = useState<string | null>(null);
  const [breedingCertPreview, setBreedingCertPreview] = useState<{
    breeding: BreedingRecord;
    customNotes: string;
  } | null>(null);

  const archivedCount = useMemo(
    () => animals.filter((a) => isAnimalArchived(a)).length,
    [animals]
  );

  // Only a retired animal is out of breeding, and only an archived one is out of the herd. A cull
  // flag alone keeps the animal in the pool until the cull is done: breeders keep using an animal
  // they have flagged for sale, and sometimes one flagged for a terminal cull. A per-user setting
  // for whether cull-flagged animals are offered may come later; today they always are.
  // An animal too young to breed is not offered at all (DEFECT "A KIT COULD BE A PARENT", keeper
  // walk 2026-12-13): a kit from the last litter was listed as a buck and as a doe, so a keeper could
  // record a litter's own sibling as its parent. This is a picker filter, not a submit block: an
  // early breeding that a keeper types in around the app still only warns.
  const isParentCandidate = useCallback(
    (a: (typeof animals)[number]) =>
      a.status !== 'Retired' &&
      (!isAnimalArchived(a) || includeArchivedParents) &&
      !isAnimalNonAdult(a, speciesProfile),
    [includeArchivedParents, speciesProfile]
  );

  const parentCandidates = (sex: 'Male' | 'Female') =>
    animals.filter((a) => a.sex === sex && isParentCandidate(a));

  const males = useMemo(() => parentCandidates('Male'), [animals, isParentCandidate]);
  const females = useMemo(() => parentCandidates('Female'), [animals, isParentCandidate]);

  // No silent default: a blank pair is the honest first-run state, because a wrong sire writes the
  // wrong father into the record and its chores. `canSubmitBreeding` keeps the submit button
  // disabled until the user picks both parents.
  const [sireId, setSireId] = useState<string>('');
  const [damId, setDamId] = useState<string>('');
  const [quickAddSire, setQuickAddSire] = useState<boolean>(males.length === 0);
  const [quickSireName, setQuickSireName] = useState<string>('');
  const [quickAddDam, setQuickAddDam] = useState<boolean>(females.length === 0);
  const [quickDamName, setQuickDamName] = useState<string>('');
  const [bredDateIso, setBredDateIso] = useState<string>(todayDateIso());
  const [status, setStatus] = useState<BreedingStatus>('Bred');
  const [serviceFeeDirection, setServiceFeeDirection] = useState<ServiceFeeDirection>('none');
  const [serviceFeeInput, setServiceFeeInput] = useState<string>('');
  const [autoCascade, setAutoCascade] = useState<boolean>(true);
  const [notes, setNotes] = useState<string>('');
  const resolvedCurrency = normalizeCurrencyCode(settings?.currencyCode, 'USD');
  // Draft recovery for a half-typed pairing (not for editing a saved record).
  const breedingDraftKey = `breeding-logger:${speciesProfile.name}`;
  const [breedingDraftRestored, setBreedingDraftRestored] = useState(false);
  const breedingDraftCheckedRef = useRef(false);
  useEffect(() => {
    if (breedingDraftCheckedRef.current) return;
    breedingDraftCheckedRef.current = true;
    const draft = readFormDraft<{
      sireId: string; damId: string; quickSireName: string; quickDamName: string;
      bredDateIso: string; status: BreedingStatus; notes: string;
      serviceFeeDirection: ServiceFeeDirection; serviceFeeInput: string; autoCascade: boolean;
    }>(breedingDraftKey);
    if (!draft || (!draft.sireId && !draft.damId && !draft.quickSireName && !draft.quickDamName && !draft.notes)) return;
    setSireId(draft.sireId || '');
    setDamId(draft.damId || '');
    setQuickAddSire(Boolean(draft.quickSireName));
    setQuickSireName(draft.quickSireName || '');
    setQuickAddDam(Boolean(draft.quickDamName));
    setQuickDamName(draft.quickDamName || '');
    if (draft.bredDateIso) setBredDateIso(draft.bredDateIso);
    if (draft.status) setStatus(draft.status);
    setNotes(draft.notes || '');
    setServiceFeeDirection(draft.serviceFeeDirection ?? 'none');
    setServiceFeeInput(draft.serviceFeeInput || '');
    setAutoCascade(draft.autoCascade !== false);
    setBreedingDraftRestored(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!breedingDraftCheckedRef.current || editingPairingId) return;
    if (!sireId && !damId && !quickSireName && !quickDamName && !notes) {
      clearFormDraft(breedingDraftKey);
      return;
    }
    writeFormDraft(breedingDraftKey, {
      sireId, damId, quickSireName, quickDamName, bredDateIso, status, notes,
      serviceFeeDirection, serviceFeeInput, autoCascade,
    });
  }, [breedingDraftKey, editingPairingId, sireId, damId, quickSireName, quickDamName, bredDateIso, status, notes, serviceFeeDirection, serviceFeeInput, autoCascade]);

  // A parent picked while "Include Archived" was on stays selected (and labeled) after the
  // toggle goes off. Dropping it would silently re-point the form at a different animal.
  const archivedSelection = (id: string, sex: 'Male' | 'Female', candidates: Animal[]): Animal | null =>
    animals.find((a) => a.id === id && a.sex === sex && !candidates.some((c) => c.id === a.id)) ?? null;

  const archivedSireSelection = useMemo(
    () => archivedSelection(sireId, 'Male', males),
    [animals, males, sireId]
  );
  const archivedDamSelection = useMemo(
    () => archivedSelection(damId, 'Female', females),
    [animals, females, damId]
  );

  // Clear a parent that left the candidate list (species switch, Include Archived off) instead of
  // re-pointing the form at the first animal: only a choice the user made may fill a select.
  useEffect(() => {
    if (sireId && !males.some((m) => m.id === sireId) && !archivedSireSelection) {
      setSireId('');
    }
    if (males.length === 0 && !sireId) {
      setQuickAddSire(true);
    }
    if (damId && !females.some((f) => f.id === damId) && !archivedDamSelection) {
      setDamId('');
    }
    if (females.length === 0 && !damId) {
      setQuickAddDam(true);
    }
  }, [males, females, sireId, damId, archivedSireSelection, archivedDamSelection]);

  const clearParentSelection = (clearQuickSire: boolean, clearQuickDam: boolean) => {
    setSireId('');
    setDamId('');
    setQuickAddSire(males.length === 0);
    if (clearQuickSire) setQuickSireName('');
    setQuickAddDam(females.length === 0);
    if (clearQuickDam) setQuickDamName('');
  };

  useSpeciesReset(speciesProfile.name, () => {
    setEditingPairingId(null);
    clearParentSelection(true, true);
    setLedgerQuery('');
    setLedgerStatusFilter('all');
  });

  // A doe's record hands her here so the keeper does not pick her again from the dropdown.
  useEffect(() => {
    if (!preselectedGrowthAnimalIds || preselectedGrowthAnimalIds.length !== 1) return;
    const target = herdById.get(preselectedGrowthAnimalIds[0]);
    if (target && target.sex === 'Female') {
      if (!females.some((f) => f.id === target.id)) setIncludeArchivedParents(true);
      setQuickAddDam(false);
      setDamId(target.id);
      scrollLoggerIntoView();
    }
    onConsumePreselectedGrowthAnimalIds?.();
  }, [preselectedGrowthAnimalIds, herdById, females, onConsumePreselectedGrowthAnimalIds]);

  const loadPairingIntoLogger = useCallback((rec: BreedingRecord) => {
    setEditingPairingId(rec.id);
    editingPairingBaseRevRef.current = typeof rec._rev === 'number' ? rec._rev : null;
    setQuickAddSire(false);
    setQuickSireName('');
    setSireId(rec.sireId);
    setQuickAddDam(false);
    setQuickDamName('');
    setDamId(rec.damId);
    setBredDateIso(rec.bredDateIso);
    setStatus(rec.status);
    setServiceFeeDirection(normalizeServiceFeeDirection(rec.serviceFeeDirection));
    setServiceFeeInput(
      rec.serviceFeeCents && rec.serviceFeeCents > 0
        ? (rec.serviceFeeCents / 100).toFixed(2)
        : ''
    );
    setNotes(rec.notes || '');
    setAutoCascade(true);
  }, []);

  const cancelEditPairing = useCallback(() => {
    setEditingPairingId(null);
    clearParentSelection(true, true);
    setBredDateIso(todayDateIso());
    setStatus('Bred');
    setServiceFeeDirection('none');
    setServiceFeeInput('');
    setNotes('');
    setAutoCascade(true);
  }, [males.length, females.length]);

  const consumedPreselectedBreedingRef = useRef(false);
  useEffect(() => {
    if (consumedPreselectedBreedingRef.current) return;
    consumedPreselectedBreedingRef.current = true;
    let targetId: string | null = null;
    try {
      const ss = getSafeSessionStorage();
      targetId = ss?.getItem(EDIT_PAIRING_SESSION_KEY) ?? null;
      if (targetId) ss?.removeItem(EDIT_PAIRING_SESSION_KEY);
    } catch {
      // Blocked storage: no pairing target; the breeding page opens at the top as before.
      targetId = null;
    }
    if (!targetId) return;
    const target = breedings.find((b) => b.id === targetId);
    if (!target) return;
    loadPairingIntoLogger(target);
    scrollLoggerIntoView()
  }, [breedings, loadPairingIntoLogger]);

  useEffect(() => {
    if (editingPairingId && !breedings.some((b) => b.id === editingPairingId)) {
      setEditingPairingId(null);
    }
  }, [breedings, editingPairingId]);

  const filteredBreedings = useMemo(() => {
    const q = ledgerQuery.trim().toLowerCase();
    return breedings.filter((b) => {
      if (ledgerStatusFilter !== 'all' && b.status !== ledgerStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        b.damName.toLowerCase().includes(q) ||
        b.sireName.toLowerCase().includes(q) ||
        b.status.toLowerCase().includes(q) ||
        b.bredDateIso.toLowerCase().includes(q) ||
        (b.notes || '').toLowerCase().includes(q)
      );
    });
  }, [breedings, ledgerStatusFilter, ledgerQuery]);

  const breedingVirtual = useVirtualWindow({
    itemCount: filteredBreedings.length,
    estimateSize: 96,
    overscan: 6,
    initialFallbackCount: 25,
    resetKey: `${speciesProfile.name}::${ledgerStatusFilter}::${ledgerQuery}`,
  });
  const windowedBreedings = useMemo(
    () =>
      filteredBreedings.length > 0 &&
      breedingVirtual.windowRange.endIndex >= breedingVirtual.windowRange.startIndex
        ? filteredBreedings.slice(
            breedingVirtual.windowRange.startIndex,
            breedingVirtual.windowRange.endIndex + 1
          )
        : [],
    [
      filteredBreedings,
      breedingVirtual.windowRange.startIndex,
      breedingVirtual.windowRange.endIndex,
    ]
  );

  // Outcome modal state
  const [editingRecord, setEditingRecord] = useState<BreedingRecord | null>(null);
  const outcomeSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 250 });
  const { isLockedNow: isOutcomeLockedNow } = outcomeSubmitLock;
  const closeOutcomeModal = useCallback(() => {
    if (!isOutcomeLockedNow()) {
      setEditingRecord(null);
    }
  }, [isOutcomeLockedNow]);
  const outcomeDialogRef = useAccessibleDialog({
    isOpen: Boolean(editingRecord),
    onClose: closeOutcomeModal,
  });
  const [outStatus, setOutStatus] = useState<BreedingStatus>('Born');
  const [outBirthIso, setOutBirthIso] = useState('');
  const [outLive, setOutLive] = useState('0');
  const [outStillborn, setOutStillborn] = useState('0');
  const [outFostered, setOutFostered] = useState('0');
  const [outWeaned, setOutWeaned] = useState('0');
  const [outWeanedDateIso, setOutWeanedDateIso] = useState('');
  const [outRegisterCount, setOutRegisterCount] = useState('0');
  // On by default: a kindling of live kits should leave kits in the herd without a second number.
  const [outAddKitsToHerd, setOutAddKitsToHerd] = useState(true);
  const [outUltrasoundDateIso, setOutUltrasoundDateIso] = useState('');
  const [outUltrasoundResult, setOutUltrasoundResult] = useState<UltrasoundResult>('');
  const [outUltrasoundFetalCount, setOutUltrasoundFetalCount] = useState('');
  const [outUltrasoundProjectedDueIso, setOutUltrasoundProjectedDueIso] = useState('');
  const [outNotes, setOutNotes] = useState('');
  const [outMilestones, setOutMilestones] = useState<
    Array<{
      id: string;
      ageDaysInput: string;
      label: string;
      liveCountInput: string;
      weightInput: string;
      weightUnit: WeightUnit;
      entryMode: 'total' | 'avg';
    }>
  >([]);
  const [outOffspringDrafts, setOutOffspringDrafts] = useState<LitterOffspringDraft[]>([]);
  const [outOverrideInput, setOutOverrideInput] = useState('');
  const [outConflictError, setOutConflictError] = useState<string | null>(null);
  const [outShiftPostBirthTasks, setOutShiftPostBirthTasks] = useState(true);
  const [weanedKitBusyId, setWeanedKitBusyId] = useState<string | null>(null);
  const [weanedKitsResultByBreedingId, setWeanedKitsResultByBreedingId] = useState<
    Record<string, { added: number; existingBefore: number }>
  >({});
  const [kindlingKitsResultByBreedingId, setKindlingKitsResultByBreedingId] = useState<
    Record<string, { added: number; existingBefore: number }>
  >({});
  const breedingSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 300 });
  const recalcTasksLock = useAsyncKeyedLock();

  const effectiveWeightUnit = useMemo(
    () =>
      resolveSpeciesWeightUnit(
        speciesProfile,
        settings ?? { preferredUnit: speciesProfile.preferredUnit || 'lbs_oz' }
      ),
    [speciesProfile, settings]
  );
  const weightInputMeta = useMemo(
    () => getWeightInputMeta(effectiveWeightUnit),
    [effectiveWeightUnit]
  );

  const idLabels = useMemo(
    () => getSpeciesIdentifierLabels(speciesProfile.name),
    [speciesProfile.name]
  );

  const existingLitterKits = useMemo(
    () => (editingRecord ? listBreedingLitterKits(editingRecord, animals) : []),
    [editingRecord, animals]
  );

  const outKitInheritance = useMemo(() => {
    if (!editingRecord) return '';
    const dam = herdById.get(editingRecord.damId);
    const sire = herdById.get(editingRecord.sireId);
    return describeKitInheritance(dam, sire, speciesProfile.offspringLabel);
  }, [editingRecord, herdById, speciesProfile.offspringLabel]);

  const addWeanedKitsToHerd = useCallback(
    async (rec: BreedingRecord) => {
      const existingKits = listBreedingLitterKits(rec, animals);
      const kitCount = litterKitCount(
        rec.liveCount,
        rec.stillbornCount,
        rec.weanedCount,
        rec.fosteredCount,
        existingKits
      );
      if (kitCount.recordCount === null) return;
      const target = Math.min(16, kitCount.recordCount);
      if (target <= existingKits.length) return;
      setWeanedKitBusyId(rec.id);
      try {
        const ok = await onUpdateOutcome(rec, {
          status: rec.status,
          actualBirthDateIso: rec.actualBirthDateIso,
          liveCount: rec.liveCount,
          stillbornCount: rec.stillbornCount,
          fosteredCount: rec.fosteredCount,
          weanedCount: rec.weanedCount,
          weanedDateIso: rec.weanedDateIso || '',
          serviceFeeCents: rec.serviceFeeCents,
          serviceFeeDirection: rec.serviceFeeDirection,
          ultrasoundDateIso: rec.ultrasoundDateIso,
          ultrasoundResult: rec.ultrasoundResult,
          ultrasoundFetalCount: rec.ultrasoundFetalCount,
          ultrasoundProjectedDueIso: rec.ultrasoundProjectedDueIso,
          litterWeightMilestones: rec.litterWeightMilestones,
          notes: rec.notes,
          registerJuniorCount: 0,
          registerWeanedKitCount: target,
          shiftPostBirthTasksToActualDate: false,
        });
        if (ok !== false) {
          setWeanedKitsResultByBreedingId((prev) => ({
            ...prev,
            [rec.id]: { added: target - existingKits.length, existingBefore: existingKits.length },
          }));
        }
      } finally {
        setWeanedKitBusyId(null);
      }
    },
    [animals, onUpdateOutcome]
  );

  const litterTattooConflicts = useMemo(() => {
    if (outOffspringDrafts.length === 0) return [];
    // The litter's own kit records are being updated, not duplicated, so they are not clashes.
    const ownKitIds = new Set(
      editingRecord ? listBreedingLitterKits(editingRecord, animals).map((a) => a.id) : []
    );
    const existingAnimals =
      ownKitIds.size > 0 ? animals.filter((a) => !ownKitIds.has(a.id)) : animals;
    const dam = herdById.get(editingRecord?.damId ?? damId);
    return findLitterOffspringTattooConflicts(
      outOffspringDrafts,
      speciesProfile.name,
      existingAnimals,
      {
        level: speciesProfile.earNumberUniqueness,
        breed: dam?.breed,
        variety: dam?.variety,
      }
    );
  }, [outOffspringDrafts, speciesProfile.name, speciesProfile.earNumberUniqueness, animals, editingRecord, herdById, damId]);

  const hasLitterTattooConflict = litterTattooConflicts.length > 0;

  const usingQuickSire = quickAddSire || (males.length === 0 && !sireId);
  const usingQuickDam = quickAddDam || (females.length === 0 && !damId);

  const selectedSire = !usingQuickSire && sireId ? herdById.get(sireId) : undefined;
  const selectedDam = !usingQuickDam && damId ? herdById.get(damId) : undefined;

  const quickParent = (
    usingQuick: boolean, selected: Animal | undefined, rawName: string, id: string, sex: 'Male' | 'Female'
  ): Animal | undefined => {
    if (!usingQuick) return selected;
    const trimmed = rawName.trim();
    if (!trimmed) return undefined;
    return createEmptyAnimal({
      id,
      name: trimmed,
      species: speciesProfile.name,
      sex,
      needsAttention: true,
    });
  };

  const effectiveSire = useMemo<Animal | undefined>(
    () => quickParent(usingQuickSire, selectedSire, quickSireName, '__quick_sire__', 'Male'),
    [usingQuickSire, selectedSire, quickSireName, speciesProfile.name]
  );
  const effectiveDam = useMemo<Animal | undefined>(
    () => quickParent(usingQuickDam, selectedDam, quickDamName, '__quick_dam__', 'Female'),
    [usingQuickDam, selectedDam, quickDamName, speciesProfile.name]
  );

  const coiAnalysis = useMemo(() => {
    if (!selectedSire || !selectedDam) return null;
    return calculatePairingCoi(selectedSire.id, selectedDam.id, herdById);
  }, [selectedSire, selectedDam, herdById]);

  const geneticsPreview = useMemo(() => {
    if (!selectedSire || !selectedDam) return null;
    return simulatePairingGenetics(selectedSire, selectedDam, speciesProfile.name);
  }, [selectedSire, selectedDam, speciesProfile.name]);

  const provenanceFor = (animal: Animal | undefined) =>
    animal ? analyzeAlleleProvenance(animal, herdById, animals, speciesProfile.name) : null;
  const sireProvenance = useMemo(() => provenanceFor(selectedSire), [selectedSire, herdById, animals, speciesProfile.name]);
  const damProvenance = useMemo(() => provenanceFor(selectedDam), [selectedDam, herdById, animals, speciesProfile.name]);

  const pairingCarrierRisks = useMemo(() => {
    if (!selectedSire || !selectedDam) return [];
    return analyzePairingCarrierRisks(selectedSire, selectedDam, herdById);
  }, [selectedSire, selectedDam, herdById]);

  const resolvedSchedule = useMemo(
    () => resolveEffectiveSpeciesProfileForBreeding(speciesProfile, effectiveDam, effectiveSire),
    [speciesProfile, effectiveDam, effectiveSire]
  );

  const previewTasks = useMemo(() => {
    if (!effectiveSire || !effectiveDam || !bredDateIso) return [];
    const effectiveProfile = resolvedSchedule.profile;
    const mockBreeding: BreedingRecord = {
      id: 'preview',
      species: speciesProfile.name,
      sireId: effectiveSire.id,
      damId: effectiveDam.id,
      sireName: effectiveSire.name,
      damName: effectiveDam.name,
      bredDateIso,
      expectedDueDateIso: addDaysIso(bredDateIso, effectiveProfile.gestationDays),
      actualBirthDateIso: editingPairing?.actualBirthDateIso ?? '',
      projectedCoiPercent: coiAnalysis?.coiPercent ?? 0,
      liveCount: 0,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      offspringCreated: false,
      status,
      notes: '',
      createdAt: '',
      updatedAt: '',
    };
    const rawTasks = generateCascadedTasksForBreeding(mockBreeding, effectiveProfile);
    return rawTasks.map((pt) => ({
      ...pt,
      displayTitle: formatSystemTaskTitle(pt, settings?.calendarSync, {
        animals: [effectiveSire, effectiveDam],
        breedings: [mockBreeding],
        speciesProfiles: [effectiveProfile],
      }),
    }));
  }, [
    effectiveSire,
    effectiveDam,
    bredDateIso,
    speciesProfile.name,
    resolvedSchedule.profile,
    coiAnalysis,
    status,
    settings,
    editingPairing,
  ]);

  const stalePostBirthByBreedingId = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of breedings) {
      if (!b.actualBirthDateIso || b.status === 'Missed') continue;
      const dam = herdById.get(b.damId);
      const sire = herdById.get(b.sireId);
      const effectiveSp = breedingProfileFor(dam, sire);
      const { staleEntries } = evaluateStalePostBirthTasksForBreeding(tasks, b, effectiveSp);
      if (staleEntries.length > 0) {
        counts.set(b.id, staleEntries.length);
      }
    }
    return counts;
  }, [breedings, herdById, speciesProfile, tasks]);

  const editingEffectiveProfile = useMemo(() => {
    if (!editingRecord) return speciesProfile;
    const dam = herdById.get(editingRecord.damId);
    const sire = herdById.get(editingRecord.sireId);
    return breedingProfileFor(dam, sire);
  }, [editingRecord, herdById, speciesProfile]);

  const outcomeStalePostBirth = useMemo(() => {
    if (!editingRecord || (outStatus !== 'Born' && outStatus !== 'Weaned') || !outBirthIso) {
      return { anchorDateIso: '', staleEntries: [] };
    }
    return evaluateStalePostBirthTasksForBreeding(
      tasks,
      editingRecord,
      editingEffectiveProfile,
      outBirthIso
    );
  }, [editingRecord, outStatus, outBirthIso, tasks, editingEffectiveProfile]);

  const outcomeMissedCleanupCount = useMemo(() => {
    if (!editingRecord || outStatus !== 'Missed') return 0;
    return getPendingBreedingCleanupTasks(
      tasks,
      editingRecord.id,
      editingEffectiveProfile
    ).length;
  }, [editingRecord, outStatus, tasks, editingEffectiveProfile]);

  const canSubmitBreeding =
    (usingQuickSire ? Boolean(quickSireName.trim()) : Boolean(selectedSire)) &&
    (usingQuickDam ? Boolean(quickDamName.trim()) : Boolean(selectedDam)) &&
    Boolean(bredDateIso);

  const handleLogSubmit = async (e: React.FormEvent): Promise<boolean | null> => {
    e.preventDefault();
    if (!canSubmitBreeding) return null;
    let result: boolean | null = null;
    await breedingSubmitLock.runLocked(async () => {
      const params: BreedingPairingSubmitParams = {
        sire: usingQuickSire ? undefined : selectedSire,
        quickSireName: usingQuickSire ? quickSireName.trim() : undefined,
        dam: usingQuickDam ? undefined : selectedDam,
        quickDamName: usingQuickDam ? quickDamName.trim() : undefined,
        bredDateIso,
        status,
        serviceFeeDirection,
        serviceFeeCents: serviceFeeDirection === 'none' ? 0 : parseMoneyToCents(serviceFeeInput),
        notes,
        autoScheduleChores: autoCascade,
        suppressStatusMessage: true,
      };
      if (editingPairing) {
        const updated = await onLogBreeding({
          ...params,
          editBreeding: editingPairing,
          editBreedingBaseRev: editingPairingBaseRevRef.current ?? undefined,
        });
        result = updated !== false;
        if (result) editingPairingBaseRevRef.current = null;
        return;
      }
      const ok = await onLogBreeding(params);
      if (ok === false) {
        result = false;
        return;
      }
      result = true;
      clearFormDraft(breedingDraftKey);
      setBreedingDraftRestored(false);
      setNotes('');
      setServiceFeeDirection('none');
      setServiceFeeInput('');
      // Clear the logged pair, date and status too, so the next tap logs a new pairing instead of
      // a duplicate of the one just saved.
      clearParentSelection(usingQuickSire, usingQuickDam);
      setBredDateIso(todayDateIso());
      setStatus('Bred');
    });
    return result;
  };

  const buildLitterDraftRows = (
    rec: BreedingRecord,
    rawValue: string,
    prev: LitterOffspringDraft[],
    existingKits: Animal[]
  ): LitterOffspringDraft[] => {
    const parsed = parseLitterKitCount(rawValue);
    if (parsed === 0) return [];
    const dam = herdById.get(rec.damId);
    const tatPrefix = (dam?.tattoo || speciesProfile.name.slice(0, 3).toUpperCase()).slice(0, 6);
    const next: LitterOffspringDraft[] = [];
    for (let i = 1; i <= parsed; i++) {
      const existingRow = prev[i - 1];
      const savedKit = existingKits[i - 1];
      if (existingRow) {
        next.push({ ...existingRow, index: i - 1 });
      } else if (savedKit) {
        next.push({
          index: i - 1,
          name: savedKit.name,
          tattoo: savedKit.tattoo,
          sex: savedKit.sex,
        });
      } else {
        next.push({
          index: i - 1,
          name: applyAnimalNamePrefix(
            `${rec.damName} ${speciesProfile.offspringLabel} #${i}`,
            speciesProfile.defaultAnimalPrefix
          ),
          tattoo: `${tatPrefix}-K${i}`,
          sex: i % 2 === 0 ? 'Male' : 'Female',
        });
      }
    }
    return next;
  };

  const openOutcomeModal = (rec: BreedingRecord) => {
    setEditingRecord(rec);
    setOutStatus(rec.status === 'Bred' || rec.status === 'Palpated Positive' ? 'Born' : rec.status);
    // A future due date is a wrong date, not a helpful guess: blank until the user says when.
    setOutBirthIso(rec.actualBirthDateIso || '');
    setOutLive(String(rec.liveCount || 0));
    setOutStillborn(String(rec.stillbornCount || 0));
    setOutFostered(String(rec.fosteredCount || 0));
    setOutWeaned(String(rec.weanedCount || 0));
    setOutWeanedDateIso(rec.weanedDateIso || '');
    const existingKits = listBreedingLitterKits(rec, animals);
    const kitCount = litterKitCount(
      rec.liveCount,
      rec.stillbornCount,
      rec.weanedCount,
      rec.fosteredCount,
      existingKits
    );
    const offeredKits = kitCount.recordCount ?? kitCount.expectedKitCount;
    setOutRegisterCount(String(offeredKits));
    setOutUltrasoundDateIso(rec.ultrasoundDateIso || '');
    setOutUltrasoundResult(normalizeUltrasoundResult(rec.ultrasoundResult));
    setOutUltrasoundFetalCount(
      rec.ultrasoundFetalCount && rec.ultrasoundFetalCount > 0
        ? String(rec.ultrasoundFetalCount)
        : ''
    );
    setOutUltrasoundProjectedDueIso(rec.ultrasoundProjectedDueIso || '');
    const existingMilestones = normalizeLitterWeightMilestones(rec.litterWeightMilestones);
    setOutMilestones(
      existingMilestones.map((m) => ({
        id: m.id,
        ageDaysInput: String(m.ageDays),
        label: m.label,
        liveCountInput:
          m.liveCount !== undefined ? String(m.liveCount) : String(rec.liveCount || ''),
        weightInput: formatWeightInputValue(m.totalWeightGrams, effectiveWeightUnit),
        weightUnit: effectiveWeightUnit,
        entryMode: 'total',
      }))
    );
    setOutNotes(rec.notes || '');
    setOutAddKitsToHerd(true);
    // A kindled litter reopens with its own kit records already in the review rows, plus blank rows
    // for any kits the survivors need that do not exist yet.
    setOutOffspringDrafts(buildLitterDraftRows(rec, String(offeredKits), [], existingKits));
    setOutOverrideInput('');
    setOutConflictError(null);
    setOutShiftPostBirthTasks(true);
  };

  const outKitCount = litterKitCount(
    numericOrZero(outLive),
    numericOrZero(outStillborn),
    numericOrZero(outWeaned),
    numericOrZero(outFostered),
    existingLitterKits
  );

  const clearOffspringReview = () => {
    setOutConflictError(null);
    setOutOffspringDrafts([]);
    setOutOverrideInput('');
  };

  const syncOffspringDraftCount = (rawValue: string) => {
    setOutRegisterCount(rawValue);
    const parsed = parseLitterKitCount(rawValue);
    if (!editingRecord || parsed === 0) {
      clearOffspringReview();
      return;
    }
    setOutConflictError(null);
    const existingKits = listBreedingLitterKits(editingRecord, animals);
    setOutOffspringDrafts((prev) =>
      buildLitterDraftRows(editingRecord, rawValue, prev, existingKits)
    );
  };

  /** Counts typed in the dialog keep the review rows in step until the keeper saves. */
  useEffect(() => {
    if (!editingRecord) return;
    if (!outAddKitsToHerd) {
      setOutRegisterCount('0');
      clearOffspringReview();
      return;
    }
    syncOffspringDraftCount(String(outKitCount.recordCount ?? outKitCount.expectedKitCount));
  }, [outKitCount.recordCount, outKitCount.expectedKitCount, outAddKitsToHerd, editingRecord?.id]);

  const rejectOutcome = (message: string): void => {
    setOutConflictError(message);
  };

  const submitOutcome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord) return;
    if (hasLitterTattooConflict && !isOverrideConfirmationValid(outOverrideInput)) {
      setOutConflictError(
        `One or more ${speciesProfile.offspringLabel.toLowerCase()} records reuse an existing ${idLabels.shortLabel.toLowerCase()} for the same sex within ${speciesProfile.name}. Type "override" below or change the duplicate ID(s) before saving.`
      );
      return;
    }
    // A Born/Weaned outcome without a real date is a record no chore can anchor to: refuse it
    // instead of saving a kindling whose date is blank.
    if (isBornOrWeaned(outStatus) && !outBirthIso) {
      setOutConflictError(
        `Pick the actual ${speciesProfile.birthEventLabel.toLowerCase()} date before saving.`
      );
      return;
    }
    // A litter cannot arrive before the pairing that made it, and a due date cannot land before the
    // day of breeding. Neither can happen, so both refuse the save instead of warning.
    const kindlingDateError = kindlingBeforeBreedingError(editingRecord.bredDateIso, outBirthIso);
    if (kindlingDateError) return rejectOutcome(kindlingDateError);
    // A kindling cannot be dated after today: that would invent a future birth date for the kits.
    const kindlingFutureError = kindlingAfterTodayError(outBirthIso, todayDateIso());
    if (kindlingFutureError) return rejectOutcome(kindlingFutureError);
    const projectedDueError = dueBeforeBredError(
      editingRecord.bredDateIso,
      outUltrasoundProjectedDueIso
    );
    if (projectedDueError) return rejectOutcome(projectedDueError);
    const weaningDateError = weaningBeforeKindlingError(outBirthIso, outWeanedDateIso);
    if (weaningDateError) return rejectOutcome(weaningDateError);
    if (outKitCount.needsAnswer) return;
    await outcomeSubmitLock.runLocked(async () => {
      // The ticked box means one animal per kit the single litter count rule decides. Stillborn
      // young never become animals here unless the species setting opts in on the store side.
      const survivorKits = Math.min(16, outKitCount.recordCount ?? 0);
      const regCount = outAddKitsToHerd ? survivorKits : 0;
      const normalizedOutMilestones: LitterWeightMilestone[] = outMilestones
        .map((row): LitterWeightMilestone | null => {
          const ageDays = Number(row.ageDaysInput);
          const grams = parseWeightInputToGrams(row.weightInput, row.weightUnit);
          if (!Number.isFinite(ageDays) || ageDays < 0 || grams <= 0) return null;
          const liveNum = Number(row.liveCountInput);
          const liveCount =
            Number.isFinite(liveNum) && liveNum > 0
              ? Math.round(liveNum)
              : Math.max(1, Number(outLive) || 0);
          const totalWeightGrams =
            row.entryMode === 'avg' ? Math.round(grams * liveCount) : grams;
          const avgWeightGrams =
            row.entryMode === 'avg' ? grams : Math.round(totalWeightGrams / Math.max(1, liveCount));
          const roundedAge = Math.round(ageDays);
          return {
            id: row.id,
            ageDays: roundedAge,
            ...(outBirthIso ? { dateIso: addDaysIso(outBirthIso, roundedAge) } : {}),
            label: row.label.trim() || `${roundedAge}-Day Weigh-In`,
            liveCount,
            totalWeightGrams,
            avgWeightGrams,
          };
        })
        .filter((x): x is LitterWeightMilestone => x !== null);
      const ok = await onUpdateOutcome(editingRecord, {
        status: outStatus,
        actualBirthDateIso:
          isBornOrWeaned(outStatus) || editingRecord.actualBirthDateIso
            ? outBirthIso
            : '',
        liveCount: nonNegativeCount(outLive),
        stillbornCount: nonNegativeCount(outStillborn),
        fosteredCount: Number(outFostered) || 0,
        weanedCount: nonNegativeCount(outWeaned),
        weanedDateIso: outWeanedDateIso,
        ultrasoundDateIso: outUltrasoundDateIso,
        ultrasoundResult: outUltrasoundResult,
        ultrasoundFetalCount: Math.max(0, Math.round(Number(outUltrasoundFetalCount) || 0)),
        ultrasoundProjectedDueIso: outUltrasoundProjectedDueIso,
        litterWeightMilestones: normalizedOutMilestones,
        notes: outNotes,
        registerJuniorCount: regCount,
        offspringDrafts:
          regCount > 0 && outOffspringDrafts.length > 0
            ? outOffspringDrafts
                .slice(0, regCount)
                .map(({ name, tattoo, sex }) => ({ name, tattoo, sex }))
            : undefined,
        shiftPostBirthTasksToActualDate:
          outShiftPostBirthTasks && outcomeStalePostBirth.staleEntries.length > 0,
      });
      if (ok === false) {
        setOutConflictError(
          'Could not save outcome to local storage — your entries have been kept intact. Check storage space and retry.'
        );
        return;
      }
      const addedKits = Math.max(0, regCount - existingLitterKits.length);
      const savedBreedingId = editingRecord.id;
      const existingBefore = existingLitterKits.length;
      setEditingRecord(null);
      if (addedKits > 0) {
        setKindlingKitsResultByBreedingId((prev) => ({
          ...prev,
          [savedBreedingId]: { added: addedKits, existingBefore },
        }));
      }
    });
  };

  const handleLoadPairingFromMatrix = useCallback(
    (nextSireId: string, nextDamId: string) => {
      setQuickAddSire(false);
      setQuickAddDam(false);
      setSireId(nextSireId);
      setDamId(nextDamId);
      scrollLoggerIntoView()
    },
    []
  );

  return {
    activeData,
    addWeanedKitsToHerd,
    animals,
    archivedCount,
    autoCascade,
    baseId,
    bredDateIso,
    breedingCertPreview,
    breedingDraftRestored,
    breedingSubmitLock,
    breedingVirtual,
    breedings,
    canSubmitBreeding,
    closeOutcomeModal,
    coiAnalysis,
    damId,
    damProvenance,
    cancelEditPairing,
    editingPairing,
    editingRecord,
    effectiveWeightUnit,
    females,
    filteredBreedings,
    geneticsPreview,
    handleLoadPairingFromMatrix,
    handleLogSubmit,
    hasLitterTattooConflict,
    herdById,
    idLabels,
    includeArchivedParents,
    kindlingKitsResultByBreedingId,
    ledgerQuery,
    ledgerStatusFilter,
    litterTattooConflicts,
    loggerSectionRef,
    males,
    notes,
    onConsumePreselectedGrowthAnimalIds,
    onDeleteBreeding,
    onGoToHerd,
    onLogBreeding,
    onRecalculatePostBirthTasks,
    onSaveImportedBreedings,
    onSaveTargetWeightCurve,
    onUpdateOutcome,
    onUpdateSettings,
    openOutcomeModal,
    outKitCount,
    outAddKitsToHerd,
    setAddKitsToHerd: setOutAddKitsToHerd,
    outBirthIso,
    outExistingLitterKitCount: existingLitterKits.length,
    outKitInheritance,
    outConflictError,
    outFostered,
    outLive,
    outMilestones,
    outNotes,
    outOffspringDrafts,
    outOverrideInput,
    outRegisterCount,
    outShiftPostBirthTasks,
    outStatus,
    outStillborn,
    outUltrasoundDateIso,
    outUltrasoundFetalCount,
    outUltrasoundProjectedDueIso,
    outUltrasoundResult,
    outWeaned,
    outWeanedDateIso,
    outcomeDialogRef,
    outcomeMissedCleanupCount,
    outcomeStalePostBirth,
    outcomeSubmitLock,
    pairingCarrierRisks,
    pendingDeleteBreedingId,
    preselectedGrowthAnimalIds,
    previewTasks,
    quickDamName,
    quickSireName,
    recalcTasksLock,
    resolvedCurrency,
    resolvedSchedule,
    selectedDam,
    selectedSire,
    serviceFeeDirection,
    serviceFeeInput,
    setAutoCascade,
    setBredDateIso,
    setBreedingCertPreview,
    setDamId,
    setIncludeArchivedParents,
    setLedgerQuery,
    setLedgerStatusFilter,
    setNotes,
    setOutBirthIso,
    setOutConflictError,
    setOutFostered,
    setOutLive,
    setOutMilestones,
    setOutNotes,
    setOutOffspringDrafts,
    setOutOverrideInput,
    setOutShiftPostBirthTasks,
    setOutStatus,
    setOutStillborn,
    setOutUltrasoundDateIso,
    setOutUltrasoundFetalCount,
    setOutUltrasoundProjectedDueIso,
    setOutUltrasoundResult,
    setOutWeaned,
    setOutWeanedDateIso,
    setPendingDeleteBreedingId,
    setQuickAddDam,
    setQuickAddSire,
    setQuickDamName,
    setQuickSireName,
    setServiceFeeDirection,
    setServiceFeeInput,
    setSireId,
    setStatus,
    settings,
    shows,
    sireId,
    archivedSireSelection,
    archivedDamSelection,
    sireProvenance,
    speciesProfile,
    stalePostBirthByBreedingId,
    status,
    submitOutcome,
    syncOffspringDraftCount,
    tasks,
    usingQuickDam,
    usingQuickSire,
    weanedKitBusyId,
    weanedKitsResultByBreedingId,
    weightInputMeta,
    windowedBreedings,
  };
}
