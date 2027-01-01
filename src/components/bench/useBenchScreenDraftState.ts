/**
 * PART 1 — FOR HUMANS: Draft state for the bench screen.
 * PART 2 — FOR AI / DEVELOPERS: Draft state for the bench screen.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { useEffect, useMemo, useState } from 'react';
import { resolveAnimalAgeBadge } from '../../domain/ageBadge';
import {
  evaluateCageAssignmentCapacityWarning,
} from '../../domain/alerts';
import {
  getWeightInputError,
  getWeightInputMeta,
  parseWeightInputToGrams,
} from '../../domain/models/weightInput';
import { computeWeightDeltaSummary, findPreviousWeightEntry } from '../../domain/benchSession';
import { buildWithdrawalByAnimalMap } from '../../domain/alerts';
import type { BenchScreenProps } from '../bench/benchScreenTypes';
import { BENCH_SECTION_ALL } from '../../domain/bench';
import type { BenchScreenQueueState } from './useBenchScreenQueueState';

export function useBenchScreenDraftState(props: BenchScreenProps, core: BenchScreenQueueState) {
  const {
    speciesProfile, cages, animals, careLogs, primaryPhotoByAnimalId,
    cagesEnabled, sortedCages, activeRow, activeAnimal, queue, activeAnimalId,
    weightUnit, entryDateIso, focusMode, weightInputRef, activeSpeciesNameRef,
    todayKey, withdrawalByAnimalId: _w, // placeholder, recomputed below
  } = core as any;

  // Re-derive withdrawal map (core already has it; alias for clarity)
  const withdrawalByAnimalId = core.withdrawalByAnimalId;

  const [qrScannerOpen, setQrScannerOpen] = useState(false);
  const [weightInput, setWeightInput] = useState<string>('');
  const [selectedBcs, setSelectedBcs] = useState<number | null>(null);
  const [customBcsInput, setCustomBcsInput] = useState<string>('');
  const [nailTrimDone, setNailTrimDone] = useState<boolean>(false);
  const [targetCageLocation, setTargetCageLocation] = useState<string>('');
  const [customCageMode, setCustomCageMode] = useState<boolean>(false);
  const [notesInput, setNotesInput] = useState<string>('');
  const [confirmOverCapacity, setConfirmOverCapacity] = useState<boolean>(false);

  const weightMeta = getWeightInputMeta(weightUnit);

  useEffect(() => {
    setConfirmOverCapacity(false);
  }, [targetCageLocation]);

  useEffect(() => {
    if (!activeRow) {
      setWeightInput('');
      setSelectedBcs(null);
      setCustomBcsInput('');
      setNailTrimDone(false);
      setTargetCageLocation('');
      setCustomCageMode(false);
      setNotesInput('');
      setConfirmOverCapacity(false);
      return;
    }
    const existingCageLabel = activeRow.cageLabel;
    const isKnownCage =
      !existingCageLabel ||
      sortedCages.some((c: any) => c.label.trim().toLowerCase() === existingCageLabel.toLowerCase());
    setWeightInput('');
    setSelectedBcs(null);
    setCustomBcsInput('');
    setNailTrimDone(false);
    setTargetCageLocation(existingCageLabel);
    setCustomCageMode(!isKnownCage);
    setNotesInput('');
    setConfirmOverCapacity(false);
  }, [activeRow?.animal?.id, core.defaultWeightUnit]);

  useEffect(() => {
    core.setWeightUnit(core.defaultWeightUnit);
  }, [core.defaultWeightUnit]);

  const parsedWeightGrams = useMemo(
    () => parseWeightInputToGrams(weightInput, weightUnit),
    [weightInput, weightUnit]
  );
  const weightError = getWeightInputError(weightInput, weightUnit);

  const effectiveBcs = useMemo(() => {
    const customTrimmed = customBcsInput.trim();
    if (customTrimmed) {
      const parsed = Number(customTrimmed);
      return Number.isFinite(parsed) && parsed > 0 ? Math.min(20, Math.round(parsed * 10) / 10) : 0;
    }
    return selectedBcs && selectedBcs > 0 ? selectedBcs : 0;
  }, [customBcsInput, selectedBcs]);

  const cageChanged = useMemo(() => {
    if (!cagesEnabled || !activeRow) return false;
    return targetCageLocation.trim() !== activeRow.cageLabel.trim();
  }, [cagesEnabled, activeRow, targetCageLocation]);

  const cageCapacityWarning = useMemo(() => {
    if (!cagesEnabled || !activeRow || !cageChanged || !targetCageLocation.trim()) return null;
    return evaluateCageAssignmentCapacityWarning({
      targetCageLabel: targetCageLocation,
      cages,
      animals,
      speciesName: speciesProfile.name,
      animalId: activeRow.animal.id,
      animalName: activeRow.animal.name,
      wasAlreadyOccupyingTargetCage: false,
      willOccupyAfterSave: true,
    });
  }, [cagesEnabled, activeRow, cageChanged, targetCageLocation, cages, animals, speciesProfile.name]);

  const hasDraftChanges = Boolean(
    activeRow &&
      (parsedWeightGrams > 0 ||
        effectiveBcs > 0 ||
        nailTrimDone ||
        cageChanged ||
        notesInput.trim().length > 0)
  );

  const needsCapacityConfirm = Boolean(cageCapacityWarning?.wouldExceed && !confirmOverCapacity);

  const loggedInQueueCount = useMemo(() => {
    let count = 0;
    for (const row of queue) {
      if (core.loggedSessionMap[row.animal.id]?.length) {
        count++;
      }
    }
    return count;
  }, [queue, core.loggedSessionMap]);

  const progressPercent =
    queue.length > 0 ? Math.min(100, Math.round((loggedInQueueCount / queue.length) * 100)) : 0;

  const activeWeightDelta = useMemo(() => {
    if (!activeAnimal || !activeAnimal.weightGrams || activeAnimal.weightGrams <= 0) return null;
    const prev = findPreviousWeightEntry(
      careLogs,
      activeAnimal.id,
      activeAnimal.weightGrams,
      todayKey
    );
    if (!prev) return null;
    return computeWeightDeltaSummary(
      activeAnimal.weightGrams,
      prev.weightGrams,
      prev.dateIso,
      weightUnit,
      { sameDay: prev.sameDay }
    );
  }, [activeAnimal, careLogs, todayKey, weightUnit]);

  const currentInputsBlank =
    weightInput.trim() === '' &&
    notesInput.trim() === '' &&
    !nailTrimDone &&
    selectedBcs === null &&
    customBcsInput.trim() === '';

  const activeWithdrawal = activeAnimal ? withdrawalByAnimalId.get(activeAnimal.id) : undefined;
  const activeAgeBadge = useMemo(
    () => (activeAnimal ? resolveAnimalAgeBadge(activeAnimal, core.todayIso) : null),
    [
      activeAnimal?.birthDateIso,
      activeAnimal?.status,
      activeAnimal?.deceasedDateIso,
      activeAnimal?.deletedAtIso,
      core.todayIso,
    ]
  );
  const activeThumb = activeAnimal
    ? primaryPhotoByAnimalId.get(activeAnimal.id)?.thumbnailDataUrl
    : undefined;

  const showWeightBlock = focusMode === 'all' || focusMode === 'weight';
  const showBcsBlock = focusMode === 'all' || focusMode === 'bcs';
  const showTrimBlock = focusMode === 'all' || focusMode === 'nail_trim';
  const showCageBlock = cagesEnabled && (focusMode === 'all' || focusMode === 'cage_move');
  const benchFiltersActive =
    core.sectionFilter !== BENCH_SECTION_ALL ||
    core.statusFilter !== 'housing' ||
    core.searchQuery.trim() !== '' ||
    core.breedFilter !== '';

  useEffect(() => {
    if (core.entryRevealNonce === 0) return;
    core.activeCardRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }, [core.entryRevealNonce]);

  const draft = {
    qrScannerOpen, setQrScannerOpen,
    weightInput, setWeightInput, selectedBcs, setSelectedBcs, customBcsInput, setCustomBcsInput,
    nailTrimDone, setNailTrimDone, targetCageLocation, setTargetCageLocation, customCageMode, setCustomCageMode,
    notesInput, setNotesInput, confirmOverCapacity, setConfirmOverCapacity,
    weightMeta, parsedWeightGrams, weightError, effectiveBcs, cageChanged, cageCapacityWarning,
    hasDraftChanges, needsCapacityConfirm, loggedInQueueCount, progressPercent, activeWeightDelta,
    currentInputsBlank, activeWithdrawal, activeAgeBadge, activeThumb,
    showWeightBlock, showBcsBlock, showTrimBlock, showCageBlock, benchFiltersActive,
  };
  return draft;
}

export type BenchScreenDraftState = ReturnType<typeof useBenchScreenDraftState>;
