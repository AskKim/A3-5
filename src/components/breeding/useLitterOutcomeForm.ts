/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The litter outcome dialog's fields, kit draft rows, open handler and draft-count sync.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `useBreedingBindings.tsx` as the kindling form bindings job. Derived
 * checks live in `useLitterOutcomeDerived.ts`; the save handlers live in
 * `useLitterOutcomeSave.ts` and `useWeanedKitsAction.ts`.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  listBreedingLitterKits,
  LitterOffspringDraft,
} from '../../domain/animalConflicts';
import { litterKitCount } from '../../domain/litterKitCount';
import {
  BreedingRecord,
  BreedingStatus,
  WeightUnit,
  normalizeLitterWeightMilestones,
  normalizeUltrasoundResult,
  UltrasoundResult,
} from '../../domain/models';
import { formatWeightInputValue } from '../../domain/models/weightInput';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type { LitterWeightMilestoneDraftRow } from './breedingBindingTypes';
import { buildLitterDraftRows } from './litterOutcomeHelpers';

interface LitterOutcomeFormArgs {
  animals: ActiveSpeciesData['animals'];
  herdById: ActiveSpeciesData['herdById'];
  speciesProfile: ActiveSpeciesData['speciesProfile'];
  effectiveWeightUnit: WeightUnit;
}

export function useLitterOutcomeForm({
  animals,
  herdById,
  speciesProfile,
  effectiveWeightUnit,
}: LitterOutcomeFormArgs) {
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
  const [outMilestones, setOutMilestones] = useState<LitterWeightMilestoneDraftRow[]>([]);
  const [outOffspringDrafts, setOutOffspringDrafts] = useState<LitterOffspringDraft[]>([]);
  const [outOverrideInput, setOutOverrideInput] = useState('');
  const [outConflictError, setOutConflictError] = useState<string | null>(null);
  const [outShiftPostBirthTasks, setOutShiftPostBirthTasks] = useState(true);

  const existingLitterKits = useMemo(
    () => (editingRecord ? listBreedingLitterKits(editingRecord, animals) : []),
    [editingRecord, animals]
  );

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
    setOutOffspringDrafts(
      buildLitterDraftRows(
        rec,
        String(offeredKits),
        [],
        existingKits,
        herdById,
        speciesProfile
      )
    );
    setOutOverrideInput('');
    setOutConflictError(null);
    setOutShiftPostBirthTasks(true);
  };

  const outKitCount = litterKitCount(
    Number(outLive) || 0,
    Number(outStillborn) || 0,
    Number(outWeaned) || 0,
    Number(outFostered) || 0,
    existingLitterKits
  );

  /** The checkbox: on offers one record per kit; off keeps the counts only. */
  const setAddKitsToHerd = (next: boolean) => {
    setOutAddKitsToHerd(next);
  };

  const clearOffspringReview = () => {
    setOutConflictError(null);
    setOutOffspringDrafts([]);
    setOutOverrideInput('');
  };

  const syncOffspringDraftCount = (rawValue: string) => {
    setOutRegisterCount(rawValue);
    const parsed = Math.min(16, Math.max(0, Math.round(Number(rawValue) || 0)));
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

  return {
    setEditingRecord,
    existingLitterKits,
    bindings: {
      closeOutcomeModal,
      editingRecord,
      openOutcomeModal,
      outKitCount,
      outAddKitsToHerd,
      setAddKitsToHerd,
      outBirthIso,
      outExistingLitterKitCount: existingLitterKits.length,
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
      outcomeSubmitLock,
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
      syncOffspringDraftCount,
    },
  };
}
