/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Holds the quick cage-side care and weight log form state and its reset helper.
 * PART 2 — FOR AI / DEVELOPERS: The care-log form concern split out of HerdScreen (R11 cluster A).
 */

import { useRef, useState } from 'react';
import { useDefaultDateIso, useTodayDateIso } from '../../hooks/useTodayDateIso';
import { generateUuid, type CareLogType, type UltrasoundResult, type WeightUnit } from '../../domain/models';

export function useHerdCareLogForm(effectiveWeightUnit: WeightUnit) {
  const todayIso = useTodayDateIso();
  const [showLogForm, setShowLogForm] = useState(false);
  const [editingCareLogId, setEditingCareLogId] = useState<string | null>(null);
  // A new care log gets its id once. A retry after a partly saved attempt then names the log that
  // already landed, so the save updates it instead of adding a second one.
  const [newCareLogId, setNewCareLogId] = useState(() => generateUuid());
  const editingCareLogBaseRevRef = useRef<number | null>(null);
  const [logType, setLogType] = useState<CareLogType>('Weight Check');
  const [logTitle, setLogTitle] = useState('');
  const [logDateIso, setLogDateIso, resetLogDateIso] = useDefaultDateIso(todayIso);
  const [logWeightInput, setLogWeightInput] = useState('');
  const [logWeightUnitOverride, setLogWeightUnit] = useState<WeightUnit | null>(null);
  const logWeightUnit = logWeightUnitOverride ?? effectiveWeightUnit;
  const [logNotes, setLogNotes] = useState('');
  const [logMedicationName, setLogMedicationName] = useState('');
  const [logDosage, setLogDosage] = useState('');
  const [logAdministrationRoute, setLogAdministrationRoute] = useState('');
  const [logWithdrawalDays, setLogWithdrawalDays] = useState('');
  const [logBodyConditionScore, setLogBodyConditionScore] = useState('');
  const [logFamachaScore, setLogFamachaScore] = useState('');
  const [logFecalEggCount, setLogFecalEggCount] = useState('');
  const [logUltrasoundResult, setLogUltrasoundResult] = useState<UltrasoundResult>('');
  const [logUltrasoundFetalCount, setLogUltrasoundFetalCount] = useState('');

  const resetLogFields = () => {
    setEditingCareLogId(null);
    setNewCareLogId(generateUuid());
    setLogType('Weight Check');
    resetLogDateIso();
    setLogTitle('');
    setLogWeightInput('');
    setLogWeightUnit(null);
    setLogNotes('');
    setLogMedicationName('');
    setLogDosage('');
    setLogAdministrationRoute('');
    setLogWithdrawalDays('');
    setLogBodyConditionScore('');
    setLogFamachaScore('');
    setLogFecalEggCount('');
    setLogUltrasoundResult('');
    setLogUltrasoundFetalCount('');
  };

  return [
    showLogForm,
    setShowLogForm,
    editingCareLogId,
    setEditingCareLogId,
    editingCareLogBaseRevRef,
    logType,
    setLogType,
    logTitle,
    setLogTitle,
    logDateIso,
    setLogDateIso,
    logWeightInput,
    setLogWeightInput,
    logWeightUnit,
    setLogWeightUnit,
    logNotes,
    setLogNotes,
    logMedicationName,
    setLogMedicationName,
    logDosage,
    setLogDosage,
    logAdministrationRoute,
    setLogAdministrationRoute,
    logWithdrawalDays,
    setLogWithdrawalDays,
    logBodyConditionScore,
    setLogBodyConditionScore,
    logFamachaScore,
    setLogFamachaScore,
    logFecalEggCount,
    setLogFecalEggCount,
    logUltrasoundResult,
    setLogUltrasoundResult,
    logUltrasoundFetalCount,
    setLogUltrasoundFetalCount,
    resetLogFields,
    newCareLogId,
  ] as const;
}
