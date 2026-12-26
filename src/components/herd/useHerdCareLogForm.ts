/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Holds the quick cage-side care and weight log form state and its reset helper.
 * PART 2 — FOR AI / DEVELOPERS: The care-log form concern split out of HerdScreen (R11 cluster A).
 */

import { useEffect, useRef, useState } from 'react';
import { useConnectivityStatus } from '../../app/ports/storageProtection';
import { todayDateIso } from '../../domain/models';
import type { CareLogType, UltrasoundResult, WeightUnit } from '../../domain/models';

export function useHerdCareLogForm(effectiveWeightUnit: WeightUnit) {
  // Subscribe so a load-time clock check that sets the skew refreshes the default date.
  useConnectivityStatus();
  const todayIso = todayDateIso();
  const [showLogForm, setShowLogForm] = useState(false);
  const [editingCareLogId, setEditingCareLogId] = useState<string | null>(null);
  const editingCareLogBaseRevRef = useRef<number | null>(null);
  const [logType, setLogType] = useState<CareLogType>('Weight Check');
  const [logTitle, setLogTitle] = useState('');
  const [logDateIso, setLogDateIso] = useState(todayIso);
  const lastDefaultLogDateRef = useRef(todayIso);
  useEffect(() => {
    const previousDefault = lastDefaultLogDateRef.current;
    lastDefaultLogDateRef.current = todayIso;
    // Move the default to the corrected today, but leave a date the keeper already changed alone.
    if (previousDefault !== todayIso) {
      setLogDateIso((current) => (current === previousDefault ? todayIso : current));
    }
  }, [todayIso]);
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
    setLogType('Weight Check');
    setLogDateIso(todayDateIso());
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
  ] as const;
}
