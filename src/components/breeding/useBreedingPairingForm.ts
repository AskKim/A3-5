/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pairing form: parent pickers, draft recovery, archived parents, edit mode, reset on species change and saving the pairing.
 * PART 2 — FOR AI / DEVELOPERS: Pairing-form concern split out of `useBreedingBindings`; returns the same state, setters, handlers and locks to the composer.
 */

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { parseMoneyToCents } from '../AnimalEditorModal';
import { useBreedingLoggerForm } from './useBreedingLoggerForm';
import { clearFormDraft, readFormDraft, writeFormDraft } from '../../domain/models/helpers';
import {
  Animal,
  BreedingRecord,
  BreedingStatus,
  EDIT_PAIRING_SESSION_KEY,
  isAnimalArchived,
  isAnimalNonAdult,
  normalizeCurrencyCode,
  normalizeServiceFeeDirection,
  ServiceFeeDirection,
  todayDateIso,
} from '../../domain/models';
import { getSafeSessionStorage } from '../../app/ports/storageProbes';
import { useSpeciesReset } from '../../hooks/useSpeciesReset';
import { useAsyncKeyedLock, useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import {
  type BreedingPairingSubmitParams,
  type BreedingScreenProps,
} from './breedingBindingsHelpers';

export function useBreedingPairingForm(props: BreedingScreenProps, onLedgerSpeciesReset: () => void) {
  const {
    activeData,
    settings,
    onLogBreeding,
    preselectedGrowthAnimalIds,
    onConsumePreselectedGrowthAnimalIds,
  } = props;

  const { speciesProfile, animals, herdById, breedings } = activeData;
  const baseId = useId();
  const loggerSectionRef = useRef<HTMLElement | null>(null);
  const scrollLoggerIntoView = () => {
    const el = loggerSectionRef.current;
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const [editingPairingId, setEditingPairingId] = useState<string | null>(null);
  const editingPairingBaseRevRef = useRef<number | null>(null);
  const editingPairing = useMemo(
    () => (editingPairingId ? breedings.find((b) => b.id === editingPairingId) ?? null : null),
    [breedings, editingPairingId]
  );
  const [includeArchivedParents, setIncludeArchivedParents] = useState(false);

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
  const [
    sireId, setSireId, damId, setDamId, quickAddSire, setQuickAddSire, quickSireName,
    setQuickSireName, quickAddDam, setQuickAddDam, quickDamName, setQuickDamName, bredDateIso,
    setBredDateIso, status, setStatus, serviceFeeDirection, setServiceFeeDirection,
    serviceFeeInput, setServiceFeeInput, autoCascade, setAutoCascade, notes, setNotes,
  ] = useBreedingLoggerForm(males.length === 0, females.length === 0);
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
    onLedgerSpeciesReset();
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

  const breedingSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 300 });
  const recalcTasksLock = useAsyncKeyedLock();

  const usingQuickSire = quickAddSire || (males.length === 0 && !sireId);
  const usingQuickDam = quickAddDam || (females.length === 0 && !damId);

  const selectedSire = !usingQuickSire && sireId ? herdById.get(sireId) : undefined;
  const selectedDam = !usingQuickDam && damId ? herdById.get(damId) : undefined;

  const canSubmitBreeding =
    (usingQuickSire ? Boolean(quickSireName.trim()) : Boolean(selectedSire)) &&
    (usingQuickDam ? Boolean(quickDamName.trim()) : Boolean(selectedDam)) &&
    Boolean(bredDateIso);

  const handleLogSubmit = async (e: FormEvent): Promise<boolean | null> => {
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
    archivedCount,
    archivedDamSelection,
    archivedSireSelection,
    autoCascade,
    baseId,
    bredDateIso,
    breedingDraftRestored,
    breedingSubmitLock,
    canSubmitBreeding,
    cancelEditPairing,
    damId,
    editingPairing,
    females,
    handleLoadPairingFromMatrix,
    handleLogSubmit,
    includeArchivedParents,
    loggerSectionRef,
    males,
    notes,
    quickDamName,
    quickSireName,
    recalcTasksLock,
    resolvedCurrency,
    selectedDam,
    selectedSire,
    serviceFeeDirection,
    serviceFeeInput,
    setAutoCascade,
    setBredDateIso,
    setDamId,
    setIncludeArchivedParents,
    setNotes,
    setQuickAddDam,
    setQuickAddSire,
    setQuickDamName,
    setQuickSireName,
    setServiceFeeDirection,
    setServiceFeeInput,
    setSireId,
    setStatus,
    sireId,
    status,
    usingQuickDam,
    usingQuickSire,
  };
}
