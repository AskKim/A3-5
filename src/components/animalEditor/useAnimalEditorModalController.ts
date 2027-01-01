/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor modal's remaining state, draft recovery and composed handlers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `AnimalEditorModal`; combines the existing state/rules hooks with the
 * save-handler step factory and returns the modal model used by the host and view parts.
 */
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useAnimalEditorModalState } from './useAnimalEditorModalState';
import { useAnimalEditorRules } from './useAnimalEditorRules';
import { customFieldsToDraftMap, type CustomFieldDraftMap } from './AnimalEditorCustomFieldsSection';
import {
  ANIMAL_EDITOR_DRAFT_FIELD_COUNT, ANIMAL_EDITOR_LEGACY_DRAFT_FIELD_COUNT,
  ANIMAL_EDITOR_PEDIGREE_DRAFT_FIELD_COUNT, ANIMAL_EDITOR_PRE_PEDIGREE_DRAFT_FIELD_COUNT,
  getAnimalEditorSavedFields, getAnimalEditorSavedSnapshot,
} from './useAnimalEditorForm';
import { animalEditorDraftKey, clearFormDraft, readFormDraft, writeFormDraft } from '../../domain/models/helpers';
import { findSimilarExistingAnimals } from '../../domain/duplicateAnimalHint';
import { useTodayDateIso } from '../../hooks/useTodayDateIso';
import { createAnimalEditorSaveHandlers } from './animalEditorSaveHandlers';
import { generateUuid, type WeightUnit } from '../../domain/models';
import type { AnimalEditorModalProps } from './shared';

export function useAnimalEditorModalController(props: AnimalEditorModalProps) {
  const {
    initialAnimal, workspaceRestoreAtIso, speciesProfile, speciesAnimals, speciesCages,
    animalCareLogs, animalShows = [], preferredUnit, currencyCode, optimizationPresetId,
    defaultBreederName, defaultOwnerName, forcedSex, opfsSupported = false,
    autoOffloadRetiredToOpfs = false, onSave, onOffloadRetiredAnimal, onSetAutoOffloadRetired,
    onDelete, deleteSnapshot, quickAddSnapshot, onQuickAddRefresh, onArchive,
    onOpenSpeciesSettings, onRememberWeightUnit, onOpenRecoveryBackups, onOpenExistingAnimal,
    onClose,
  } = props;
  const todayIso = useTodayDateIso();
  // A new animal gets its id once, before the first save. A retry after a partly saved record
  // then names the row that already landed, so the save updates it instead of adding a second.
  const [newAnimalId] = useState(() => generateUuid());
  const selfAnimalId = initialAnimal?.id ?? newAnimalId;
  const lastTodayRef = useRef(todayIso);
  useEffect(() => {
    const previousToday = lastTodayRef.current;
    lastTodayRef.current = todayIso;
    // A new animal's auto-filled status date follows the corrected today until the keeper edits it.
    if (!initialAnimal && previousToday !== todayIso) {
      for (const setDate of [setSoldDateIso, setDeceasedDateIso, setCullDateIso]) {
        setDate((current: string) => (current === previousToday ? todayIso : current));
      }
    }
  }, [todayIso, initialAnimal]);
  const modalState = useAnimalEditorModalState({
    a: initialAnimal, b: workspaceRestoreAtIso, c: speciesProfile, d: speciesAnimals,
    e: animalCareLogs, f: preferredUnit, g: currencyCode, h: optimizationPresetId,
    i: defaultBreederName, j: defaultOwnerName, k: forcedSex, l: onClose,
  });
  const { form, state } = modalState;
  const {
    tattoo, setTattoo, name, setName, breed, setBreed, variety, setVariety, sex, setSex, status, setStatus,
    archived, setArchived, needsAttention, setNeedsAttention, pedigreePending, pedigreeRequestedDate,
    birthDateIso, setBirthDateIso, weightInput, setWeightInput, genotypeRaw, setGenotypeRaw,
    rufusLevel, setRufusLevel, suspectedCarrierOf, setSuspectedCarrierOf, confirmedCarrierOf, setConfirmedCarrierOf,
    clearedCarrierOf, setClearedCarrierOf, registrationNumber, setRegistrationNumber, grandChampionNumber, setGrandChampionNumber,
    legsCount, setLegsCount, cageLocation, setCageLocation, breederName, setBreederName,
    ownerName, setOwnerName, ownershipType, setOwnershipType, culled, setCulled, cullKind, setCullKind,
    cullDateIso, setCullDateIso, cullReason, setCullReason, deceasedDateIso, setDeceasedDateIso,
    deathCause, setDeathCause, soldDateIso, setSoldDateIso, salePriceInput, setSalePriceInput,
    purchaseCostInput, setPurchaseCostInput, buyerName, setBuyerName, forSale, setForSale,
    askingPriceInput, setAskingPriceInput, saleNotes, setSaleNotes, sireId, setSireId, damId, setDamId, notes, setNotes,
  } = form;
  const {
    a: isEditing, l: submitLock, n: weightUnit, o: setWeightUnit, r: birthDateParts, d1: sampleManagedIds,
  } = state;

  const speciesCustomFields = speciesProfile.customFields;
  const [customFieldDraft, setCustomFieldDraft] = useState<CustomFieldDraftMap>(() =>
    customFieldsToDraftMap(speciesCustomFields, initialAnimal?.customFields)
  );
  const [customFieldErrors, setCustomFieldErrors] = useState<Record<string, string>>({});
  const [cloneStatusMessage, setCloneStatusMessage] = useState('');
  const cloneAfterSaveRef = useRef(false);
  const editorFormRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    setCustomFieldDraft(customFieldsToDraftMap(speciesCustomFields, initialAnimal?.customFields));
    setCustomFieldErrors({});
  }, [initialAnimal?.id, speciesProfile.name, speciesCustomFields]);

  const handleCustomFieldChange = (fieldId: string, value: string) => {
    setCustomFieldDraft((prev) => ({ ...prev, [fieldId]: value }));
    setCustomFieldErrors((prev) => {
      if (!prev[fieldId]) return prev;
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
  };

  const rules = useAnimalEditorRules({
    a: form, b: initialAnimal, c: speciesProfile, d: speciesAnimals, e: speciesCages, f: isEditing,
    g: selfAnimalId,
  });
  const { u: allSameSpeciesTattooPeers } = rules;

  const deferredName = useDeferredValue(name);
  const deferredTattoo = useDeferredValue(tattoo);
  const duplicateSuggestions = useMemo(() => {
    if (initialAnimal) return [];
    const matches = findSimilarExistingAnimals(
      { name: deferredName, tattoo: deferredTattoo, species: speciesProfile.name },
      speciesAnimals,
      { sampleManagedIds, excludeId: selfAnimalId }
    );
    if (allSameSpeciesTattooPeers.length === 0) return matches;
    const shownTattooPeerIds = new Set(allSameSpeciesTattooPeers.map((p) => p.id));
    return matches.filter(
      (s) => !(s.reason === 'exact_tattoo' && shownTattooPeerIds.has(s.animal.id))
    );
  }, [
    initialAnimal,     deferredName, deferredTattoo, speciesProfile.name, speciesAnimals,
    sampleManagedIds, allSameSpeciesTattooPeers, selfAnimalId,
  ]);

  // Typed birth-date parts that are partial or impossible must be named, never saved as unset.
  const birthDateTouched = Boolean(
    birthDateParts.month || birthDateParts.day || birthDateParts.year
  );
  const birthDateError =
    birthDateTouched && !birthDateIso
      ? 'That birth date could not be read. Type a real date like 03 / 14 / 2026, or clear all three boxes for no birth date.'
      : null;
  // Back and Escape must not throw away typed fields. One snapshot of everything the keeper can type
  // decides whether there is anything to lose, and the warning below names the animal.
  const typedSnapshot = getAnimalEditorSavedSnapshot(form);
  const openedSnapshotRef = useRef(typedSnapshot);
  // Draft recovery: typed fields persist on this device across a refresh or interruption, and
  // come back with a notice. Saving or discarding clears the draft; photos are not drafted.
  const draftKey = animalEditorDraftKey(workspaceRestoreAtIso, speciesProfile.name, initialAnimal?.id ?? 'new');
  const [draftRestored, setDraftRestored] = useState(false);
  const draftCheckedRef = useRef(false);
  useEffect(() => {
    if (draftCheckedRef.current) return;
    draftCheckedRef.current = true;
    const draft = readFormDraft<{ version?: number; fields: unknown[]; weightUnit?: WeightUnit }>(draftKey);
    if (!draft || !Array.isArray(draft.fields)) return;
    if (draft.version !== undefined && draft.version !== 2) return;
    const fieldCount = draft.fields.length;
    if (
      fieldCount !== ANIMAL_EDITOR_LEGACY_DRAFT_FIELD_COUNT &&
      fieldCount !== ANIMAL_EDITOR_PEDIGREE_DRAFT_FIELD_COUNT &&
      fieldCount !== ANIMAL_EDITOR_PRE_PEDIGREE_DRAFT_FIELD_COUNT &&
      fieldCount !== ANIMAL_EDITOR_DRAFT_FIELD_COUNT
    ) {
      return;
    }
    const mainExtras = [
      needsAttention, rufusLevel, suspectedCarrierOf, confirmedCarrierOf, clearedCarrierOf,
      grandChampionNumber, ownershipType,
    ];
    const fields =
      fieldCount === ANIMAL_EDITOR_LEGACY_DRAFT_FIELD_COUNT
        ? [...draft.fields, ...mainExtras, pedigreePending, pedigreeRequestedDate]
        : fieldCount === ANIMAL_EDITOR_PEDIGREE_DRAFT_FIELD_COUNT
          ? [
              ...draft.fields.slice(0, ANIMAL_EDITOR_LEGACY_DRAFT_FIELD_COUNT),
              ...mainExtras, draft.fields[31], draft.fields[32],
            ]
          : fieldCount === ANIMAL_EDITOR_PRE_PEDIGREE_DRAFT_FIELD_COUNT
            ? [...draft.fields, pedigreePending, pedigreeRequestedDate]
            : draft.fields;
    if (JSON.stringify(fields) === openedSnapshotRef.current) return;
    const f = fields as never[];
    setTattoo(f[0]); setName(f[1]); setBreed(f[2]); setVariety(f[3]); setSex(f[4]);
    setStatus(f[5]); setArchived(f[6]); setBirthDateIso(f[7]); setWeightInput(f[8]);
    setGenotypeRaw(f[9]); setRegistrationNumber(f[10]); setLegsCount(f[11]);
    setCageLocation(f[12]); setBreederName(f[13]); setOwnerName(f[14]); setCulled(f[15]);
    setCullKind(f[16]); setCullDateIso(f[17]); setCullReason(f[18]); setDeceasedDateIso(f[19]);
    setDeathCause(f[20]); setSoldDateIso(f[21]); setSalePriceInput(f[22]);
    setPurchaseCostInput(f[23]); setBuyerName(f[24]); setForSale(f[25]);
    setAskingPriceInput(f[26]); setSaleNotes(f[27]); setSireId(f[28]); setDamId(f[29]);
    setNotes(f[30]); setNeedsAttention(f[31]); setRufusLevel(f[32]);
    setSuspectedCarrierOf(f[33]); setConfirmedCarrierOf(f[34]); setClearedCarrierOf(f[35]);
    setGrandChampionNumber(f[36]); setOwnershipType(f[37]);
    form.setPedigreePending(Boolean(f[38]));
    form.setPedigreeRequestedDate(typeof f[39] === 'string' ? f[39] : '');
    if (draft.weightUnit) setWeightUnit(draft.weightUnit);
    setDraftRestored(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!draftCheckedRef.current) return;
    if (typedSnapshot === openedSnapshotRef.current) {
      clearFormDraft(draftKey);
      return;
    }
    writeFormDraft(draftKey, { version: 2, fields: getAnimalEditorSavedFields(form), weightUnit });
  }, [typedSnapshot, weightUnit, draftKey]);

  const { executeSave, checkCapacityThenSave, submitAnimalEditor, reloadConflictAnimal } =
    createAnimalEditorSaveHandlers({
      props, form, state, rules, customFieldDraft, setCustomFieldDraft, setCustomFieldErrors,
      cloneAfterSaveRef, setCloneStatusMessage, draftKey, birthDateError, todayIso,
      newAnimalId: selfAnimalId,
    });
  const handleSaveAndClone = () => {
    if (isEditing || submitLock.isSubmitting) return;
    cloneAfterSaveRef.current = true;
    editorFormRef.current?.requestSubmit();
  };

  return {
    props, form, state, rules, speciesCustomFields, customFieldDraft, customFieldErrors,
    handleCustomFieldChange, cloneStatusMessage, cloneAfterSaveRef, editorFormRef, draftKey,
    draftRestored, duplicateSuggestions, executeSave, checkCapacityThenSave, submitAnimalEditor,
    reloadConflictAnimal, handleSaveAndClone,
  };
}

export type AnimalEditorModalModel = ReturnType<typeof useAnimalEditorModalController>;
