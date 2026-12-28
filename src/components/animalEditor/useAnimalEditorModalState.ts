/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor modal's own state: warnings, photo picker, unsaved-changes guard, remote update banner and the form fields it wraps.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `AnimalEditorModal`; the modal still owns the save path and the JSX, and calls this hook once before its derived memos so hook order is unchanged.
 *
 * Thin composer: the photo picker, field inputs, close guard and prompt/remote-sync state live in
 * sibling unit files under this folder. The returned `{ form, state }` shape and every state key are
 * unchanged.
 */

import { useEffect, useId, useRef, useState } from 'react';
import {
  Animal,
  BiologicalSex,
  CareLog,
  SpeciesProfile,
  WeightUnit,
} from '../../domain/models';
import { ImageOptimizationPresetId } from '../../domain/imageOptimizationSpec';
import { useAnimalEditorForm } from './useAnimalEditorForm';
import { useAnimalEditorCloseGuard, useAnimalEditorPhotoPicker } from './useAnimalEditorModalUnits';
import { useAnimalEditorFieldInputs } from './useAnimalEditorFieldInputs';
import { useAnimalEditorConflictState } from './useAnimalEditorConflictState';

export { splitIsoDateParts } from './useAnimalEditorFieldInputs';

// Short option keys keep the bundle budget; the hook destructures them back to the full names.
interface AnimalEditorModalStateOptions {
  a: Animal | null;
  b?: string;
  c: SpeciesProfile;
  d: Animal[];
  e?: CareLog[];
  f: WeightUnit;
  g?: string;
  h?: ImageOptimizationPresetId;
  i: string;
  j: string;
  k?: BiologicalSex;
  l: () => void;
}

export function useAnimalEditorModalState({
  a: initialAnimal,
  b: workspaceRestoreAtIso,
  c: speciesProfile,
  d: speciesAnimals,
  e: animalCareLogs,
  f: preferredUnit,
  g: currencyCode,
  h: optimizationPresetId,
  i: defaultBreederName,
  j: defaultOwnerName,
  k: forcedSex,
  l: onClose,
}: AnimalEditorModalStateOptions) {
  const isEditing = Boolean(initialAnimal?.id);
  const defaultPrefix = (speciesProfile.defaultAnimalPrefix || '').trim();

  const form = useAnimalEditorForm({
    initialAnimal,
    speciesProfile,
    speciesAnimals,
    forcedSex,
    defaultPrefix,
    defaultBreederName,
    defaultOwnerName,
    preferredUnit,
  });
  const { status, archived, birthDateIso } = form;

  const [submitGuardError, setSubmitGuardError] = useState<string | null>(null);
  const saveFailureAlertRef = useRef<HTMLDivElement | null>(null);
  // A failed save shows its message at the end of the long form; bring it into view when it appears
  // so a phone keeper sees the kept-entries sentence without hunting for it.
  useEffect(() => {
    if (!submitGuardError) return;
    saveFailureAlertRef.current?.scrollIntoView?.({ block: 'center', inline: 'nearest' });
  }, [submitGuardError]);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pendingEarNumberCollisions, setPendingEarNumberCollisions] = useState<Animal[] | null>(
    null
  );
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  // Field-level refusals, shown next to the field that is wrong (see `animalEditorGuards`).
  const [nameFieldError, setNameFieldError] = useState<string | null>(null);
  const [grandChampionFieldError, setGrandChampionFieldError] = useState<string | null>(null);
  const [legsFieldError, setLegsFieldError] = useState<string | null>(null);
  const [pendingDuplicateTattoo, setPendingDuplicateTattoo] = useState<string | null>(null);
  const duplicateTattooAlertRef = useRef<HTMLDivElement | null>(null);
  const duplicateTattooSaveAnywayRef = useRef<HTMLButtonElement | null>(null);
  // The duplicate ear-number warning shows near the top of the form, away from Save Rabbit;
  // bring it into view and put focus on its Save anyway choice when it appears.
  useEffect(() => {
    if (!pendingDuplicateTattoo) return;
    duplicateTattooAlertRef.current?.scrollIntoView?.({ block: 'center', inline: 'nearest' });
    duplicateTattooSaveAnywayRef.current?.focus({ preventScroll: true });
  }, [pendingDuplicateTattoo]);
  const baseId = useId();

  const [
    pendingOffloadPrompt,
    setPendingOffloadPrompt,
    pendingWithdrawalWarning,
    setPendingWithdrawalWarning,
    pendingCapacityWarning,
    setPendingCapacityWarning,
    rememberAutoOffload,
    setRememberAutoOffload,
    offloadingNow,
    setOffloadingNow,
    submitLock,
    activeWithdrawal,
    concurrentConflict,
    setConcurrentConflict,
    openedAnimalBaseRef,
    openedRestoreAtIsoRef,
    openedAnimalBaseForSave,
    remoteUpdatedWhileOpen,
    sampleManagedIds,
    applyLatestRemoteAnimalToForm,
  ] = useAnimalEditorConflictState(
    initialAnimal,
    workspaceRestoreAtIso,
    animalCareLogs,
    speciesAnimals,
    forcedSex,
    preferredUnit,
    defaultBreederName,
    defaultOwnerName,
    form,
    () => setSubmitGuardError(null)
  );

  const [
    weightUnit,
    setWeightUnit,
    weightMeta,
    weightError,
    birthDateParts,
    setBirthDateParts,
    lastEmittedBirthDateIsoRef,
    birthPickerInputRef,
    birthMonthInputRef,
    birthDayInputRef,
    birthYearInputRef,
    selectBirthDatePart,
    handleBirthDatePartChange,
    openBirthDatePicker,
    showsEnabled,
    idLabels,
    resolvedCurrency,
    ageWarning,
  ] = useAnimalEditorFieldInputs(
    birthDateIso,
    form.setBirthDateIso,
    form.weightInput,
    preferredUnit,
    speciesProfile,
    archived,
    status,
    currencyCode
  );

  const [
    stagedPhotos,
    setStagedPhotos,
    photosOffNotice,
    isOptimizingPhotos,
    photoError,
    photoInputRef,
    activePreset,
    handleSelectModalPhotos,
  ] = useAnimalEditorPhotoPicker(optimizationPresetId);

  const [
    confirmDiscard,
    setConfirmDiscard,
    deletedNotice,
    setDeletedNotice,
    confirmDiscardRowRef,
    lastEditedFieldRef,
    returnToEditedField,
    requestClose,
    dialogRef,
  ] = useAnimalEditorCloseGuard(form, onClose, nameInputRef, stagedPhotos.length);

  // Short keys keep the bundle budget: every caller aliases them back to the full names.
  const state = {
    a: isEditing,
    b: pendingOffloadPrompt,
    c: setPendingOffloadPrompt,
    d: pendingWithdrawalWarning,
    e: setPendingWithdrawalWarning,
    f: pendingCapacityWarning,
    g: setPendingCapacityWarning,
    h: rememberAutoOffload,
    i: setRememberAutoOffload,
    j: offloadingNow,
    k: setOffloadingNow,
    l: submitLock,
    m: activeWithdrawal,
    n: weightUnit,
    o: setWeightUnit,
    p: weightMeta,
    q: weightError,
    r: birthDateParts,
    s: setBirthDateParts,
    t: lastEmittedBirthDateIsoRef,
    u: birthPickerInputRef,
    v: birthMonthInputRef,
    w: birthDayInputRef,
    x: birthYearInputRef,
    y: selectBirthDatePart,
    z: handleBirthDatePartChange,
    A: openBirthDatePicker,
    B: showsEnabled,
    C: idLabels,
    D: resolvedCurrency,
    E: confirmDelete,
    F: setConfirmDelete,
    G: pendingEarNumberCollisions,
    H: setPendingEarNumberCollisions,
    I: submitGuardError,
    J: setSubmitGuardError,
    K: saveFailureAlertRef,
    L: concurrentConflict,
    M: setConcurrentConflict,
    N: nameInputRef,
    O: nameFieldError,
    P: setNameFieldError,
    Q: grandChampionFieldError,
    R: setGrandChampionFieldError,
    S: legsFieldError,
    T: setLegsFieldError,
    U: pendingDuplicateTattoo,
    V: setPendingDuplicateTattoo,
    W: duplicateTattooAlertRef,
    X: duplicateTattooSaveAnywayRef,
    Y: ageWarning,
    Z: openedAnimalBaseRef,
    a1: openedRestoreAtIsoRef,
    b1: openedAnimalBaseForSave,
    c1: remoteUpdatedWhileOpen,
    d1: sampleManagedIds,
    e1: applyLatestRemoteAnimalToForm,
    f1: stagedPhotos,
    g1: setStagedPhotos,
    h1: photosOffNotice,
    i1: isOptimizingPhotos,
    j1: photoError,
    k1: photoInputRef,
    l1: activePreset,
    m1: baseId,
    n1: confirmDiscard,
    o1: setConfirmDiscard,
    p1: deletedNotice,
    q1: setDeletedNotice,
    r1: confirmDiscardRowRef,
    s1: lastEditedFieldRef,
    t1: returnToEditedField,
    u1: requestClose,
    v1: dialogRef,
    w1: handleSelectModalPhotos,
  };

  return { form, state };
}
