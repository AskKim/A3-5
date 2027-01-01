/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor's save, validation and conflict-reload step handlers.
 * PART 2 — FOR AI / DEVELOPERS: Moved out of `AnimalEditorModal`; the controller hook calls this factory.
 */
import type { FormEvent } from 'react';
import {
  resolveHerdBreedSpelling, buildLittermateDraft, isValidCalendarIsoDate, deceasedBeforeBirthDateMessage,
  duplicateTattooMessage, futureBirthDateMessage, parentBirthOrderMessage, grandChampionEntryMessage,
  missingIdentityMessage, showLegsEntryMessage, hasShowWithJudgeResult, ConcurrentEditConflictError,
  evaluateWithdrawalDispositionWarning, reconcileCarrierTraitLists, parseGenotypeString, sanitizeAnimalCustomFields,
} from '../animalEditorModalDomainRules';
import { parseWeightInputToGrams } from '../../domain/models/weightInput';
import { moneyInputError } from '../../domain/models';
import { clearFormDraft } from '../../domain/models/helpers';
import { save } from './Ownership';
import { parseMoneyToCents } from './shared';
import type { AnimalEditorModalProps } from './shared';
import { customFieldsToDraftMap, type CustomFieldDraftMap } from './AnimalEditorCustomFieldsSection';
import type { useAnimalEditorForm } from './useAnimalEditorForm';
import type { useAnimalEditorModalState } from './useAnimalEditorModalState';
import type { useAnimalEditorRules } from './useAnimalEditorRules';
type Form = ReturnType<typeof useAnimalEditorForm>;
type State = ReturnType<typeof useAnimalEditorModalState>['state'];
type Rules = ReturnType<typeof useAnimalEditorRules>;
export interface AnimalEditorSaveContext {
  props: AnimalEditorModalProps; form: Form; state: State; rules: Rules;
  customFieldDraft: CustomFieldDraftMap; setCustomFieldDraft: (value: CustomFieldDraftMap) => void;
  setCustomFieldErrors: (value: Record<string, string>) => void; cloneAfterSaveRef: { current: boolean };
  setCloneStatusMessage: (value: string) => void; draftKey: string; birthDateError: string | null; todayIso: string;
  newAnimalId?: string | undefined;
}

export function createAnimalEditorSaveHandlers(ctx: AnimalEditorSaveContext) {
  const { props, form, state, rules, customFieldDraft, setCustomFieldDraft, setCustomFieldErrors,
    cloneAfterSaveRef, setCloneStatusMessage, draftKey, birthDateError, todayIso, newAnimalId } = ctx;
  const { initialAnimal, speciesProfile, speciesAnimals, animalShows = [], preferredUnit,
    opfsSupported = false, autoOffloadRetiredToOpfs = false, onSave, onOffloadRetiredAnimal,
    onRememberWeightUnit, onClose } = props;
  const {
    tattoo, setTattoo, name, setName, breed, setBreed, variety, setVariety, sex, setSex, status, setStatus,
    archived, setArchived, needsAttention, setNeedsAttention, pedigreePending, pedigreeRequestedDate,
    birthDateIso, setBirthDateIso, weightInput, setWeightInput, genotypeRaw, setGenotypeRaw, rufusLevel,
    setRufusLevel, stagedPreset, setStagedPreset, stagedPresetChecks, setStagedPresetChecks,
    suspectedCarrierOf, setSuspectedCarrierOf, confirmedCarrierOf, setConfirmedCarrierOf,
    clearedCarrierOf, setClearedCarrierOf, registrationNumber, setRegistrationNumber,
    grandChampionNumber, setGrandChampionNumber, legsCount, setLegsCount, cageLocation, setCageLocation,
    breederName, setBreederName, ownerName, setOwnerName, ownershipType, setOwnershipType, culled, setCulled,
    cullKind, setCullKind, cullDateIso, setCullDateIso, cullReason, setCullReason, deceasedDateIso,
    setDeceasedDateIso, deathCause, setDeathCause, soldDateIso, setSoldDateIso, salePriceInput,
    setSalePriceInput, purchaseCostInput, setPurchaseCostInput, buyerName, setBuyerName, forSale, setForSale,
    askingPriceInput, setAskingPriceInput, saleNotes, setSaleNotes, sireId, setSireId, damId, setDamId, notes, setNotes,
  } = form;
  const {
    a: isEditing, c: setPendingOffloadPrompt, e: setPendingWithdrawalWarning, g: setPendingCapacityWarning,
    k: setOffloadingNow, l: submitLock, m: activeWithdrawal, n: weightUnit, q: weightError, v: birthMonthInputRef,
    H: setPendingEarNumberCollisions, J: setSubmitGuardError, L: concurrentConflict, M: setConcurrentConflict,
    N: nameInputRef, P: setNameFieldError, R: setGrandChampionFieldError, T: setLegsFieldError,
    V: setPendingDuplicateTattoo, Z: openedAnimalBaseRef, b1: openedAnimalBaseForSave,
    e1: applyLatestRemoteAnimalToForm, f1: stagedPhotos, g1: setStagedPhotos, m1: baseId,
  } = state;
  const { g: liveCageCapacityWarning, q: sexChangeMismatchError, t: earNumberCollisions,
    u: allSameSpeciesTattooPeers } = rules;
  const speciesCustomFields = speciesProfile.customFields;

  const executeSave = async (forceConcurrentOverwrite = false, markNeedsFixLater = false) => {
    if (!markNeedsFixLater && earNumberCollisions.length > 0) {
      setPendingEarNumberCollisions(earNumberCollisions); return;
    }
    const cleanRequestedDate = pedigreeRequestedDate.trim();
    if (pedigreePending && cleanRequestedDate && !isValidCalendarIsoDate(cleanRequestedDate)) {
      cloneAfterSaveRef.current = false;
      setSubmitGuardError('Enter a valid pedigree requested date (YYYY-MM-DD).'); return;
    }
    setSubmitGuardError(null); setConcurrentConflict(null);
    setPendingWithdrawalWarning(null); setPendingCapacityWarning(null);
    await submitLock.runLocked(async () => {
      const reconciled = reconcileCarrierTraitLists(suspectedCarrierOf, confirmedCarrierOf, clearedCarrierOf);
      const wasRetired = Boolean(initialAnimal && (initialAnimal.status === 'Sold' || initialAnimal.status === 'Deceased'));
      const becomingRetired = (status === 'Sold' || status === 'Deceased') && !wasRetired && !initialAnimal?.offloadedColdKey;
      const statusClearsArchived = Boolean(initialAnimal && initialAnimal.status !== status) &&
        (status === 'Active' || status === 'Junior' || status === 'Kit' || status === 'Retired');
      const nextCustomFieldErrors: Record<string, string> = {};
      const mergedCustomFieldsRaw: Record<string, string | number | boolean> = { ...(initialAnimal?.customFields ?? {}) };
      for (const def of speciesCustomFields ?? []) {
        const rawText = (customFieldDraft[def.id] ?? '').trim();
        if (!rawText) { delete mergedCustomFieldsRaw[def.id]; continue; }
        if (def.type === 'number') {
          const parsed = /^-?\d+(?:\.\d+)?$/.test(rawText) ? Number(rawText) : NaN;
          if (!Number.isFinite(parsed)) {
            nextCustomFieldErrors[def.id] = rawText.includes('#')
              ? 'Use a plain decimal number (pound#ounce weights are not converted here).'
              : 'Enter a valid number.';
            continue;
          }
          mergedCustomFieldsRaw[def.id] = parsed;
        } else if (def.type === 'yesno') {
          mergedCustomFieldsRaw[def.id] = rawText === 'Yes' || rawText === 'true';
        } else { mergedCustomFieldsRaw[def.id] = rawText; }
      }
      if (Object.keys(nextCustomFieldErrors).length > 0) {
        cloneAfterSaveRef.current = false; setCustomFieldErrors(nextCustomFieldErrors);
        setSubmitGuardError('Fix the highlighted custom field values before saving.'); return;
      }
      const nextCustomFields = sanitizeAnimalCustomFields(speciesCustomFields, mergedCustomFieldsRaw);
      let savedResult: string | null | void = undefined;
      try {
        savedResult = await onSave({
          id: initialAnimal?.id ?? newAnimalId, createdAt: initialAnimal?.createdAt,
          _concurrentBase: openedAnimalBaseForSave(),
          _forceConcurrentOverwrite: forceConcurrentOverwrite || undefined,
          tattoo: tattoo.trim(), name: name.trim(), species: speciesProfile.name,
          breed: resolveHerdBreedSpelling(speciesAnimals, breed, initialAnimal?.breed || ''),
          variety: variety.trim(), sex, status, archived: statusClearsArchived ? false : archived,
          needsAttention,
          needsFixLater: markNeedsFixLater || (initialAnimal?.needsFixLater && tattoo.trim() === initialAnimal.tattoo) ? true : undefined,
          pedigreePending: pedigreePending ? true : undefined,
          pedigreeRequestedDate: pedigreePending && isValidCalendarIsoDate(pedigreeRequestedDate.trim()) ? pedigreeRequestedDate.trim() : undefined,
          birthDateIso, weightGrams: parseWeightInputToGrams(weightInput, weightUnit),
          genotype: parseGenotypeString(genotypeRaw, speciesProfile.name), genotypeRaw: genotypeRaw.trim(),
          rufusLevel, suspectedCarrierOf: reconciled.suspectedCarrierOf,
          confirmedCarrierOf: reconciled.confirmedCarrierOf, clearedCarrierOf: reconciled.clearedCarrierOf,
          registrationNumber: registrationNumber.trim(), grandChampionNumber: grandChampionNumber.trim(),
          legsCount: Math.max(0, Number(legsCount) || 0), cageLocation: cageLocation.trim(),
          breederName: breederName.trim(), ownerName: ownerName.trim(), ownershipType,
          ...(save(baseId, initialAnimal) ?? {}), culled, cullKind: culled ? cullKind : undefined,
          cullDateIso: culled ? cullDateIso : '', cullReason: culled ? cullReason.trim() : '',
          deceasedDateIso: status === 'Deceased' ? deceasedDateIso : initialAnimal?.deceasedDateIso || '',
          deathCause: status === 'Deceased' ? deathCause.trim() : initialAnimal?.deathCause || '',
          soldDateIso: status === 'Sold' ? soldDateIso : initialAnimal?.soldDateIso || '',
          salePriceCents: status === 'Sold' ? parseMoneyToCents(salePriceInput) : initialAnimal?.salePriceCents || 0,
          purchaseCostCents: parseMoneyToCents(purchaseCostInput),
          buyerName: status === 'Sold' ? buyerName.trim() : initialAnimal?.buyerName || '',
          forSale: forSale && status !== 'Sold' && status !== 'Deceased' && status !== 'Archived' && !archived && ownershipType !== 'Reference',
          askingPriceCents: parseMoneyToCents(askingPriceInput), saleNotes: saleNotes.trim(),
          sireId, damId, notes: notes.trim(), deletedAtIso: initialAnimal?.deletedAtIso,
          weanedDateIso: initialAnimal?.weanedDateIso, importBatchId: initialAnimal?.importBatchId,
          ...(nextCustomFields ? { customFields: nextCustomFields } : {}),
          offloadedColdKey: initialAnimal?.offloadedColdKey, offloadedAtIso: initialAnimal?.offloadedAtIso,
        }, stagedPhotos.length > 0 ? stagedPhotos : undefined);
      } catch (err) {
        // Surface conflict or save error in modal UI.
        if (err instanceof ConcurrentEditConflictError) {
          cloneAfterSaveRef.current = false;
          setConcurrentConflict({
            conflictingFields: err.conflictingFields, mergedRemoteFields: err.mergedRemoteFields,
            overwriteFields: err.overwriteFields, remoteAnimal: err.remoteAnimal,
            message: err.message, reloadOnly: err.reloadOnly,
          });
          return;
        }
        cloneAfterSaveRef.current = false;
        setSubmitGuardError('Could not save this record. Your typed entries are still here. Rescue Toolbox to export a backup or free space, then try again.');
        return;
      }
      if (savedResult === null) {
        cloneAfterSaveRef.current = false;
        setSubmitGuardError('Could not save record to browser storage — your typed entries have been kept intact. Rescue Toolbox to export or free space, then try again.');
        return;
      }
      if (weightUnit !== preferredUnit) try { await onRememberWeightUnit?.(weightUnit); } catch { // preference write never fails the save
      }
      const savedId = typeof savedResult === 'string' && savedResult.trim() ? savedResult.trim() : initialAnimal?.id || '';
      if (becomingRetired && opfsSupported && onOffloadRetiredAnimal && savedId) {
        cloneAfterSaveRef.current = false;
        if (autoOffloadRetiredToOpfs) {
          setOffloadingNow(true);
          try { await onOffloadRetiredAnimal(savedId); } finally { setOffloadingNow(false); }
          clearFormDraft(draftKey); onClose(savedId); return;
        }
        clearFormDraft(draftKey);
        setPendingOffloadPrompt({ animalId: savedId, animalName: name.trim(), status }); return;
      }
      const shouldClone = cloneAfterSaveRef.current && !isEditing;
      cloneAfterSaveRef.current = false;
      const savedName = name.trim() || tattoo.trim() || speciesProfile.name;
      clearFormDraft(draftKey);
      if (shouldClone) {
        const cloned = buildLittermateDraft({
          species: speciesProfile.name, breed: resolveHerdBreedSpelling(speciesAnimals, breed, ''),
          variety: variety.trim(), birthDateIso, sireId, damId,
          cageLocation: cageLocation.trim(), breederName: breederName.trim(),
        });
        setName(cloned.name); setTattoo(cloned.tattoo); setRegistrationNumber(cloned.registrationNumber);
        setGrandChampionNumber(''); setLegsCount('0'); setBreed(cloned.breed); setVariety(cloned.variety);
        setBirthDateIso(cloned.birthDateIso); setSireId(cloned.sireId); setDamId(cloned.damId);
        setCageLocation(cloned.cageLocation); setBreederName(cloned.breederName);
        setSex('Unknown'); setStatus('Active'); setArchived(false); setNeedsAttention(false);
        setCulled(false); setCullKind('Soft'); setCullDateIso(''); setCullReason('');
        setDeceasedDateIso(''); setDeathCause(''); setSoldDateIso(''); setSalePriceInput('');
        setPurchaseCostInput(''); setBuyerName(''); setForSale(false); setAskingPriceInput('');
        setSaleNotes(''); setNotes(cloned.notes); setWeightInput(''); setGenotypeRaw('');
        setRufusLevel(''); setStagedPreset(null); setStagedPresetChecks({});
        setSuspectedCarrierOf([]); setConfirmedCarrierOf([]); setClearedCarrierOf([]); setStagedPhotos([]);
        setCustomFieldDraft(customFieldsToDraftMap(speciesCustomFields, undefined)); setCustomFieldErrors({});
        setNameFieldError(null); setGrandChampionFieldError(null); setLegsFieldError(null);
        setSubmitGuardError(null); setPendingDuplicateTattoo(null); setPendingEarNumberCollisions(null);
        setPendingCapacityWarning(null); setPendingWithdrawalWarning(null); setConcurrentConflict(null);
        setCloneStatusMessage(`Saved ${savedName}. Ready to add littermate.`);
        requestAnimationFrame(() => nameInputRef.current?.focus()); return;
      }
      onClose(savedId || undefined);
    });
  };

  const checkCapacityThenSave = async () => {
    setPendingWithdrawalWarning(null);
    if (liveCageCapacityWarning?.wouldExceed) {
      setSubmitGuardError(null); setPendingCapacityWarning(liveCageCapacityWarning); return;
    }
    await executeSave();
  };

  const submitAnimalForm = async () => {
    const identityError = missingIdentityMessage(name, tattoo);
    setNameFieldError(identityError);
    if (identityError) { cloneAfterSaveRef.current = false; setSubmitGuardError(null); nameInputRef.current?.focus(); return; }
    const futureBirthError = futureBirthDateMessage(birthDateIso, todayIso);
    if (futureBirthError || birthDateError) {
      cloneAfterSaveRef.current = false; setSubmitGuardError(futureBirthError);
      birthMonthInputRef.current?.focus(); return;
    }
    const deceasedBeforeBirthError = status === 'Deceased' ? deceasedBeforeBirthDateMessage(birthDateIso, deceasedDateIso) : null;
    if (deceasedBeforeBirthError) { cloneAfterSaveRef.current = false; setSubmitGuardError(deceasedBeforeBirthError); return; }
    if (weightError) {
      cloneAfterSaveRef.current = false;
      document.getElementById(`${baseId}-weight`)?.focus();
      document.getElementById(`${baseId}-weight-error`)?.scrollIntoView?.({ block: 'center', inline: 'nearest' });
      return;
    }
    const parentOrderError = parentBirthOrderMessage(birthDateIso, speciesAnimals, sireId, damId);
    if (parentOrderError) {
      cloneAfterSaveRef.current = false; setSubmitGuardError(parentOrderError);
      setPendingDuplicateTattoo(null); return;
    }
    const baseAnimal = openedAnimalBaseRef.current;
    const hasJudgeShow = hasShowWithJudgeResult(baseAnimal?.id ?? '', animalShows);
    const gcChanged = grandChampionNumber.trim() !== (baseAnimal?.grandChampionNumber ?? '').trim();
    const gcError = gcChanged ? grandChampionEntryMessage(grandChampionNumber, hasJudgeShow) : null;
    const nextLegsValue = Math.max(0, Number(legsCount) || 0);
    const legsChanged = nextLegsValue !== (baseAnimal?.legsCount ?? 0);
    const legsError = legsChanged ? showLegsEntryMessage(legsCount, hasJudgeShow) : null;
    setGrandChampionFieldError(gcError); setLegsFieldError(legsError);
    if (gcError || legsError) {
      cloneAfterSaveRef.current = false; setSubmitGuardError(null);
      document.getElementById(`${baseId}-${gcError ? 'gc' : 'legs'}`)?.focus(); return;
    }
    if (allSameSpeciesTattooPeers.length > 0 && earNumberCollisions.length === 0) {
      setPendingDuplicateTattoo(duplicateTattooMessage(tattoo.trim(), allSameSpeciesTattooPeers[0]?.name || ''));
      setSubmitGuardError(null); return;
    }
    if (sexChangeMismatchError) { cloneAfterSaveRef.current = false; setSubmitGuardError(sexChangeMismatchError); return; }
    const moneyError = moneyInputError(purchaseCostInput) || moneyInputError(askingPriceInput) ||
      (status === 'Sold' ? moneyInputError(salePriceInput) : null);
    if (moneyError) { setSubmitGuardError(moneyError); return; }
    const dispositionWarning = evaluateWithdrawalDispositionWarning(activeWithdrawal, {
      animalName: name.trim() || initialAnimal?.name || '',
      isNewlySold: status === 'Sold' && initialAnimal?.status !== 'Sold',
      isNewlyCulled: culled && !initialAnimal?.culled,
    });
    if (dispositionWarning) {
      setSubmitGuardError(null); setPendingCapacityWarning(null);
      setPendingWithdrawalWarning(dispositionWarning); return;
    }
    await checkCapacityThenSave();
  };

  const submitAnimalEditor = async (e: FormEvent) => { e.preventDefault(); await submitAnimalForm(); };

  const reloadConflictAnimal = () => {
    if (!concurrentConflict) return;
    if (concurrentConflict.reloadOnly) {
      const live = concurrentConflict.remoteAnimal ??
        (initialAnimal ? speciesAnimals.find((a) => a.id === initialAnimal.id) ?? null : null);
      if (live) applyLatestRemoteAnimalToForm(live); else onClose();
      return;
    }
    if (concurrentConflict.remoteAnimal) applyLatestRemoteAnimalToForm(concurrentConflict.remoteAnimal);
  };

  return { executeSave, checkCapacityThenSave, submitAnimalEditor, reloadConflictAnimal };
}
