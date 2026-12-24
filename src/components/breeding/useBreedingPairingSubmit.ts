/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pairing logger's submit lock and submit handler.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `useBreedingBindings.tsx` as the pairing submit bindings job. Takes the
 * form hook result so the payload, reset-on-success and edit path stay identical.
 */

import React from 'react';

import { parseMoneyToCents } from '../AnimalEditorModal';
import { todayDateIso } from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type {
  BreedingPairingSubmitParams,
  BreedingScreenProps,
} from './breedingBindingTypes';
import type { useBreedingPairingForm } from './useBreedingPairingForm';

interface BreedingPairingSubmitArgs {
  form: ReturnType<typeof useBreedingPairingForm>;
  breedings: ActiveSpeciesData['breedings'];
  onLogBreeding: BreedingScreenProps['onLogBreeding'];
}

export function useBreedingPairingSubmit({
  form,
  breedings,
  onLogBreeding,
}: BreedingPairingSubmitArgs) {
  const { bindings, setEditingPairingId } = form;
  const {
    canSubmitBreeding,
    usingQuickSire,
    selectedSire,
    quickSireName,
    usingQuickDam,
    selectedDam,
    quickDamName,
    bredDateIso,
    status,
    serviceFeeDirection,
    serviceFeeInput,
    notes,
    autoCascade,
    editingPairing,
    setNotes,
    setServiceFeeDirection,
    setServiceFeeInput,
    setSireId,
    setDamId,
    setBredDateIso,
    setStatus,
    setQuickSireName,
    setQuickAddSire,
    setQuickDamName,
    setQuickAddDam,
    males,
    females,
  } = bindings;

  const breedingSubmitLock = useAsyncSubmitLock({ postSettleCooldownMs: 300 });

  const handleLogSubmit = async (e: React.FormEvent): Promise<boolean | null> => {
    e.preventDefault();
    if (!canSubmitBreeding) return null;
    let result: boolean | null = null;
    await breedingSubmitLock.runLocked(async () => {
      const params: BreedingPairingSubmitParams = {
        sire: usingQuickSire ? undefined : selectedSire,
        quickSireName: usingQuickSire ? quickSireName.trim() : undefined,
        dam: usingQuickDam ? undefined : selectedDam,
        quickDamName: usingQuickDam ? quickDamName.trim() : undefined,
        bredDateIso,
        status,
        serviceFeeDirection,
        serviceFeeCents: serviceFeeDirection === 'none' ? 0 : parseMoneyToCents(serviceFeeInput),
        notes,
        autoScheduleChores: autoCascade,
        suppressStatusMessage: true,
      };
      if (editingPairing) {
        const updated = await onLogBreeding({ ...params, editBreeding: editingPairing });
        result = updated === false ? false : true;
        return;
      }
      const ok = await onLogBreeding(params);
      if (ok === false) {
        result = false;
        return;
      }
      result = true;
      setNotes('');
      setServiceFeeDirection('none');
      setServiceFeeInput('');
      // Clear the logged pair, date and status too, so the next tap logs a new pairing instead of
      // a duplicate of the one just saved.
      setSireId('');
      setDamId('');
      setBredDateIso(todayDateIso());
      setStatus('Bred');
      if (usingQuickSire) {
        setQuickSireName('');
      }
      setQuickAddSire(males.length === 0);
      if (usingQuickDam) {
        setQuickDamName('');
      }
      setQuickAddDam(females.length === 0);
    });
    return result;
  };

  return {
    breedingSubmitLock,
    handleLogSubmit,
  };
}
