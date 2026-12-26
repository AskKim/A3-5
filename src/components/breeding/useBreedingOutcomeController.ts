/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The litter outcome dialog: its form state, litter review rows, date and weight checks, weaned-kit adding and save.
 * PART 2 — FOR AI / DEVELOPERS: Outcome-dialog concern split out of `useBreedingBindings`.
 */

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  findLitterOffspringTattooConflicts,
  isOverrideConfirmationValid,
  listBreedingLitterKits,
} from '../../domain/animalConflicts';
import { litterKitCount } from '../../domain/litterKitCount';
import {
  Animal,
  BreedingRecord,
  getSpeciesIdentifierLabels,
  normalizeUltrasoundResult,
  SpeciesProfile,
  todayDateIso,
} from '../../domain/models';
import {
  evaluateStalePostBirthTasksForBreeding,
  getPendingBreedingCleanupTasks,
  resolveEffectiveSpeciesProfileForBreeding,
} from '../../domain/taskMaster';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { useBreedingOutcomeFormState } from './useBreedingOutcomeFormState';
import {
  buildLitterDraftRows,
  describeKitInheritance,
  existingOutcomeMilestoneRows,
  isBornOrWeaned,
  nonNegativeCount,
  normalizeOutcomeMilestones,
  numericOrZero,
  parseLitterKitCount,
  validateOutcomeDates,
  type BreedingScreenProps,
  type BreedingTask,
  type BreedingWeightUnit,
} from './breedingBindingsHelpers';

export function useBreedingOutcomeController(
  speciesProfile: SpeciesProfile,
  animals: Animal[],
  herdById: Map<string, Animal>,
  tasks: BreedingTask[],
  onUpdateOutcome: BreedingScreenProps['onUpdateOutcome'],
  damId: string,
  effectiveWeightUnit: BreedingWeightUnit
) {

  const idLabels = useMemo(
    () => getSpeciesIdentifierLabels(speciesProfile.name),
    [speciesProfile.name]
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
  const [
    outStatus, setOutStatus, outBirthIso, setOutBirthIso, outLive, setOutLive, outStillborn,
    setOutStillborn, outFostered, setOutFostered, outWeaned, setOutWeaned, outWeanedDateIso,
    setOutWeanedDateIso, outRegisterCount, setOutRegisterCount, outAddKitsToHerd,
    setOutAddKitsToHerd, outUltrasoundDateIso, setOutUltrasoundDateIso, outUltrasoundResult,
    setOutUltrasoundResult, outUltrasoundFetalCount, setOutUltrasoundFetalCount,
    outUltrasoundProjectedDueIso, setOutUltrasoundProjectedDueIso, outNotes, setOutNotes,
    outMilestones, setOutMilestones, outOffspringDrafts, setOutOffspringDrafts, outOverrideInput,
    setOutOverrideInput, outConflictError, setOutConflictError, outShiftPostBirthTasks,
    setOutShiftPostBirthTasks, weanedKitBusyId, setWeanedKitBusyId, weanedKitsResultByBreedingId,
    setWeanedKitsResultByBreedingId, kindlingKitsResultByBreedingId,
    setKindlingKitsResultByBreedingId,
  ] = useBreedingOutcomeFormState();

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

  const breedingProfileFor = (dam: Animal | undefined, sire: Animal | undefined) =>
    resolveEffectiveSpeciesProfileForBreeding(speciesProfile, dam, sire).profile;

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
    setOutMilestones(existingOutcomeMilestoneRows(rec, effectiveWeightUnit));
    setOutNotes(rec.notes || '');
    setOutAddKitsToHerd(true);
    // A kindled litter reopens with its own kit records already in the review rows, plus blank rows
    // for any kits the survivors need that do not exist yet.
    setOutOffspringDrafts(
      buildLitterDraftRows(rec, String(offeredKits), [], existingKits, herdById, speciesProfile)
    );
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
      buildLitterDraftRows(editingRecord, rawValue, prev, existingKits, herdById, speciesProfile)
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

  const submitOutcome = async (e: FormEvent) => {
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
    const dateError = validateOutcomeDates(
      editingRecord,
      outBirthIso,
      outUltrasoundProjectedDueIso,
      outWeanedDateIso
    );
    if (dateError) return rejectOutcome(dateError);
    if (outKitCount.needsAnswer) return;
    await outcomeSubmitLock.runLocked(async () => {
      // The ticked box means one animal per kit the single litter count rule decides. Stillborn
      // young never become animals here unless the species setting opts in on the store side.
      const survivorKits = Math.min(16, outKitCount.recordCount ?? 0);
      const regCount = outAddKitsToHerd ? survivorKits : 0;
      const normalizedOutMilestones = normalizeOutcomeMilestones(
        outMilestones,
        outBirthIso,
        outLive
      );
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

  return {
    addWeanedKitsToHerd,
    closeOutcomeModal,
    editingRecord,
    hasLitterTattooConflict,
    idLabels,
    kindlingKitsResultByBreedingId,
    litterTattooConflicts,
    openOutcomeModal,
    outcomeDialogRef,
    outcomeMissedCleanupCount,
    outcomeStalePostBirth,
    outcomeSubmitLock,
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
    submitOutcome,
    syncOffspringDraftCount,
    weanedKitBusyId,
    weanedKitsResultByBreedingId,
  };
}
