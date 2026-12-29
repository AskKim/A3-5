/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The litter outcome dialog's state, kit review rows, validation and save.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted verbatim from `useBreedingBindings` so the screen hook imports fewer concern modules.
 * Takes the parsed species data and current weight/ID labels, returns the outcome bindings as a tuple.
 */

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  addDaysIso,
  applyAnimalNamePrefix,
  normalizeLitterWeightMilestones,
  normalizeUltrasoundResult,
  todayDateIso,
  type Animal,
  type BreedingRecord,
  type BreedingStatus,
  type LitterWeightMilestone,
  type SpeciesProfile,
  type WeightUnit,
} from '../../domain/models';
import type { BreedingOutcomePatch } from '../../domain/models/breedingOutcomePatch';
import {
  findLitterOffspringTattooConflicts,
  isOverrideConfirmationValid,
  listBreedingLitterKits,
  type LitterOffspringDraft,
} from '../../domain/animalConflicts';
import { litterKitCount } from '../../domain/litterKitCount';
import {
  applyFosterPairToNotes,
  findEligibleFosterDams,
  parseFosterPairNote,
  stripFosterPairNote,
} from '../../domain/fosterPairing';
import {
  dueBeforeBredError,
  kindlingAfterTodayError,
  kindlingBeforeBreedingError,
  weaningBeforeKindlingError,
} from '../../domain/models/breedingDateRules';
import { formatWeightInputValue, parseWeightInputToGrams } from '../../domain/models/weightInput';
import {
  evaluateStalePostBirthTasksForBreeding,
  getPendingBreedingCleanupTasks,
  resolveEffectiveSpeciesProfileForBreeding,
} from '../../domain/taskMaster';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { useBreedingOutcomeFormState } from './useBreedingOutcomeFormState';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';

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

export function useBreedingOutcomeModal(
  breedingRecords: BreedingRecord[],
  animals: Animal[],
  herdById: Map<string, Animal>,
  speciesProfile: SpeciesProfile,
  idLabels: { shortLabel: string },
  effectiveWeightUnit: WeightUnit,
  damId: string,
  tasks: ActiveSpeciesData['tasks'],
  onUpdateOutcome: (
    existing: BreedingRecord,
    patch: BreedingOutcomePatch
  ) => Promise<boolean | void> | void
) {

  const describeKitInheritanceFor = (dam: Animal | undefined, sire: Animal | undefined) =>
    describeKitInheritance(dam, sire, speciesProfile.offspringLabel);

  const breedingProfileFor = (dam: Animal | undefined, sire: Animal | undefined) =>
    resolveEffectiveSpeciesProfileForBreeding(speciesProfile, dam, sire).profile;

  const isBornOrWeaned = (value: BreedingStatus) => value === 'Born' || value === 'Weaned';
  const parseLitterKitCount = (rawValue: string) =>
    Math.min(16, Math.max(0, Math.round(Number(rawValue) || 0)));
  const nonNegativeCount = (raw: string) => Math.max(0, Number(raw) || 0);
  const numericOrZero = (raw: string) => Number(raw) || 0;

  // Outcome modal state
  const [editingRecord, setEditingRecord] = useState<BreedingRecord | null>(null);
  // WO-80: the linked foster nurse dam. Her id lives in the structured `Foster pair:` note line,
  // never on a kit's genetic parent fields.
  const [outNurseDamId, setOutNurseDamId] = useState('');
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

  const kitStateFor = (rec: BreedingRecord) => {
    const existingKits = listBreedingLitterKits(rec, animals);
    return [existingKits, litterKitCount(rec.liveCount, rec.stillbornCount, rec.weanedCount, rec.fosteredCount, existingKits)] as const;
  };

  const existingLitterKits = useMemo(
    () => (editingRecord ? listBreedingLitterKits(editingRecord, animals) : []),
    [editingRecord, animals]
  );

  // Other same-species mothers that kindled within ±10 UTC days of the date in the dialog.
  const outFosterCandidates = useMemo(() => {
    if (!editingRecord) return [];
    const currentForWindow: BreedingRecord = {
      ...editingRecord,
      actualBirthDateIso: outBirthIso || editingRecord.actualBirthDateIso,
    };
    return findEligibleFosterDams(breedingRecords, animals, currentForWindow);
  }, [editingRecord, outBirthIso, breedingRecords, animals]);

  const outKitInheritance = useMemo(() => {
    if (!editingRecord) return '';
    const dam = herdById.get(editingRecord.damId);
    const sire = herdById.get(editingRecord.sireId);
    return describeKitInheritanceFor(dam, sire);
  }, [editingRecord, herdById, speciesProfile.offspringLabel]);

  const addWeanedKitsToHerd = useCallback(
    async (rec: BreedingRecord) => {
      const [existingKits, kitCount] = kitStateFor(rec);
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
    const [existingKits, kitCount] = kitStateFor(rec);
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
    setOutNotes(stripFosterPairNote(rec.notes || ''));
    setOutNurseDamId(parseFosterPairNote(rec.notes || '')?.nurseDamId || '');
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
      const fosterCount = Number(outFostered) || 0;
      const linkedNurseDam =
        fosterCount !== 0 && outNurseDamId ? herdById.get(outNurseDamId) : undefined;
      const savedOutcomeNotes = applyFosterPairToNotes(
        outNotes,
        fosterCount !== 0 && linkedNurseDam
          ? {
              nurseDamId: linkedNurseDam.id,
              nurseDamName: linkedNurseDam.name.trim() || linkedNurseDam.tattoo || 'Unnamed',
              geneticDamName: editingRecord.damName,
            }
          : null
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
        notes: savedOutcomeNotes,
        registerJuniorCount: regCount,
        offspringDrafts:
          regCount > 0 && outOffspringDrafts.length > 0
            ? outOffspringDrafts
                .slice(0, regCount)
                .map(({ name, tattoo, sex, disposition, variety, cageLocation }) => ({
                  name,
                  tattoo,
                  sex,
                  ...(disposition ? { disposition } : {}),
                  ...(variety ? { variety } : {}),
                  ...(cageLocation ? { cageLocation } : {}),
                }))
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

  return [
    editingRecord,
    closeOutcomeModal,
    outcomeDialogRef,
    outcomeSubmitLock,
    outStatus,
    setOutStatus,
    outBirthIso,
    setOutBirthIso,
    outLive,
    setOutLive,
    outStillborn,
    setOutStillborn,
    outFostered,
    setOutFostered,
    outWeaned,
    setOutWeaned,
    outWeanedDateIso,
    setOutWeanedDateIso,
    outRegisterCount,
    setOutRegisterCount,
    outAddKitsToHerd,
    setOutAddKitsToHerd,
    outUltrasoundDateIso,
    setOutUltrasoundDateIso,
    outUltrasoundResult,
    setOutUltrasoundResult,
    outUltrasoundFetalCount,
    setOutUltrasoundFetalCount,
    outUltrasoundProjectedDueIso,
    setOutUltrasoundProjectedDueIso,
    outNotes,
    setOutNotes,
    outMilestones,
    setOutMilestones,
    outOffspringDrafts,
    setOutOffspringDrafts,
    outOverrideInput,
    setOutOverrideInput,
    outConflictError,
    setOutConflictError,
    outShiftPostBirthTasks,
    setOutShiftPostBirthTasks,
    weanedKitBusyId,
    weanedKitsResultByBreedingId,
    kindlingKitsResultByBreedingId,
    existingLitterKits,
    outKitInheritance,
    addWeanedKitsToHerd,
    litterTattooConflicts,
    hasLitterTattooConflict,
    outcomeStalePostBirth,
    outcomeMissedCleanupCount,
    openOutcomeModal,
    outKitCount,
    syncOffspringDraftCount,
    submitOutcome,
    outFosterCandidates,
    outNurseDamId,
    setOutNurseDamId,
  ] as const;
}
