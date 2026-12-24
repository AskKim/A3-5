/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The litter outcome save handler with its validation, payload and error text.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `useBreedingBindings.tsx` as the kindling save bindings job. Takes the
 * form and derived hook results so the validation and save payload stay identical.
 */

import React, { useState } from 'react';

import { isOverrideConfirmationValid } from '../../domain/animalConflicts';
import {
  addDaysIso,
  getSpeciesIdentifierLabels,
  LitterWeightMilestone,
  todayDateIso,
} from '../../domain/models';
import {
  dueBeforeBredError,
  kindlingAfterTodayError,
  kindlingBeforeBreedingError,
  weaningBeforeKindlingError,
} from '../../domain/models/breedingDateRules';
import { parseWeightInputToGrams } from '../../domain/models/weightInput';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { BreedingScreenProps } from './breedingBindingTypes';
import type { useLitterOutcomeDerived } from './useLitterOutcomeDerived';
import type { useLitterOutcomeForm } from './useLitterOutcomeForm';

type LitterOutcomeFormResult = ReturnType<typeof useLitterOutcomeForm>;
type LitterOutcomeDerivedResult = ReturnType<typeof useLitterOutcomeDerived>;

interface LitterOutcomeSaveArgs {
  form: LitterOutcomeFormResult;
  derived: LitterOutcomeDerivedResult;
  speciesProfile: ActiveSpeciesData['speciesProfile'];
  idLabels: ReturnType<typeof getSpeciesIdentifierLabels>;
  onUpdateOutcome: BreedingScreenProps['onUpdateOutcome'];
}

export function useLitterOutcomeSave({
  form,
  derived,
  speciesProfile,
  idLabels,
  onUpdateOutcome,
}: LitterOutcomeSaveArgs) {
  const {
    bindings,
    setEditingRecord,
    existingLitterKits,
  } = form;
  const { hasLitterTattooConflict, outcomeStalePostBirth } = derived;
  const {
    editingRecord,
    outcomeSubmitLock,
    outStatus,
    outBirthIso,
    outLive,
    outStillborn,
    outFostered,
    outWeaned,
    outWeanedDateIso,
    outUltrasoundDateIso,
    outUltrasoundResult,
    outUltrasoundFetalCount,
    outUltrasoundProjectedDueIso,
    outMilestones,
    outNotes,
    outOffspringDrafts,
    outShiftPostBirthTasks,
    outAddKitsToHerd,
    outKitCount,
    outOverrideInput,
    setOutConflictError,
  } = bindings;

  const [kindlingKitsResultByBreedingId, setKindlingKitsResultByBreedingId] = useState<
    Record<string, { added: number; existingBefore: number }>
  >({});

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
    if ((outStatus === 'Born' || outStatus === 'Weaned') && !outBirthIso) {
      setOutConflictError(
        `Pick the actual ${speciesProfile.birthEventLabel.toLowerCase()} date before saving.`
      );
      return;
    }
    // A litter cannot arrive before the pairing that made it, and a due date cannot land before the
    // day of breeding. Neither can happen, so both refuse the save instead of warning.
    const kindlingDateError = kindlingBeforeBreedingError(editingRecord.bredDateIso, outBirthIso);
    if (kindlingDateError) {
      setOutConflictError(kindlingDateError);
      return;
    }
    // A kindling cannot be dated after today: that would invent a future birth date for the kits.
    const kindlingFutureError = kindlingAfterTodayError(outBirthIso, todayDateIso());
    if (kindlingFutureError) {
      setOutConflictError(kindlingFutureError);
      return;
    }
    const projectedDueError = dueBeforeBredError(
      editingRecord.bredDateIso,
      outUltrasoundProjectedDueIso
    );
    if (projectedDueError) {
      setOutConflictError(projectedDueError);
      return;
    }
    const weaningDateError = weaningBeforeKindlingError(outBirthIso, outWeanedDateIso);
    if (weaningDateError) {
      setOutConflictError(weaningDateError);
      return;
    }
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
          outStatus === 'Born' || outStatus === 'Weaned' || editingRecord.actualBirthDateIso
            ? outBirthIso
            : '',
        liveCount: Math.max(0, Number(outLive) || 0),
        stillbornCount: Math.max(0, Number(outStillborn) || 0),
        fosteredCount: Number(outFostered) || 0,
        weanedCount: Math.max(0, Number(outWeaned) || 0),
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
    kindlingKitsResultByBreedingId,
    submitOutcome,
  };
}
