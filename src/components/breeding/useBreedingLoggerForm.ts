/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Holds the breeding screen's pairing logger form state.
 * PART 2 — FOR AI / DEVELOPERS: The logger-form state concern split out of useBreedingBindings (R11 cluster A).
 */

import { useState } from 'react';
import { useDefaultDateIso, useTodayDateIso } from '../../hooks/useTodayDateIso';
import type { BreedingStatus, ServiceFeeDirection } from '../../domain/models';

export function useBreedingLoggerForm(noMales: boolean, noFemales: boolean) {
  const todayIso = useTodayDateIso();
  const [sireId, setSireId] = useState<string>('');
  const [damId, setDamId] = useState<string>('');
  const [quickAddSire, setQuickAddSire] = useState<boolean>(noMales);
  const [quickSireName, setQuickSireName] = useState<string>('');
  const [quickAddDam, setQuickAddDam] = useState<boolean>(noFemales);
  const [quickDamName, setQuickDamName] = useState<string>('');
  const [bredDateIso, setBredDateIso] = useDefaultDateIso(todayIso);
  const [status, setStatus] = useState<BreedingStatus>('Bred');
  const [serviceFeeDirection, setServiceFeeDirection] = useState<ServiceFeeDirection>('none');
  const [serviceFeeInput, setServiceFeeInput] = useState<string>('');
  const [autoCascade, setAutoCascade] = useState<boolean>(true);
  const [notes, setNotes] = useState<string>('');

  return [
    sireId,
    setSireId,
    damId,
    setDamId,
    quickAddSire,
    setQuickAddSire,
    quickSireName,
    setQuickSireName,
    quickAddDam,
    setQuickAddDam,
    quickDamName,
    setQuickDamName,
    bredDateIso,
    setBredDateIso,
    status,
    setStatus,
    serviceFeeDirection,
    setServiceFeeDirection,
    serviceFeeInput,
    setServiceFeeInput,
    autoCascade,
    setAutoCascade,
    notes,
    setNotes,
  ] as const;
}
