/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Holds the breeding outcome modal's litter, ultrasound and task state.
 * PART 2 — FOR AI / DEVELOPERS: The outcome-form state concern split out of useBreedingBindings (R11 cluster A).
 */

import { useState } from 'react';
import type { LitterOffspringDraft } from '../../domain/animalConflicts';
import type { BreedingStatus, UltrasoundResult, WeightUnit } from '../../domain/models';

export function useBreedingOutcomeFormState() {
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

  return [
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
    setWeanedKitBusyId,
    weanedKitsResultByBreedingId,
    setWeanedKitsResultByBreedingId,
    kindlingKitsResultByBreedingId,
    setKindlingKitsResultByBreedingId,
  ] as const;
}
