/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Loading a saved pairing into the logger, cancelling an edit, and the deep-link edit effect.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `useBreedingBindings.tsx` as the pairing edit bindings job. Takes the form
 * hook result so the session-storage deep link and the deleted-pairing clear keep their source.
 */

import { useCallback, useEffect, useRef } from 'react';

import {
  BreedingRecord,
  EDIT_PAIRING_SESSION_KEY,
  normalizeServiceFeeDirection,
  todayDateIso,
} from '../../domain/models';
import { getSafeSessionStorage } from '../../app/ports/storageProbes';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { useBreedingPairingForm } from './useBreedingPairingForm';

interface BreedingPairingEditArgs {
  form: ReturnType<typeof useBreedingPairingForm>;
  breedings: ActiveSpeciesData['breedings'];
  loggerSectionRef: { current: HTMLElement | null };
}

export function useBreedingPairingEdit({
  form,
  breedings,
  loggerSectionRef,
}: BreedingPairingEditArgs) {
  const { bindings, setEditingPairingId } = form;
  const {
    setQuickAddSire,
    setQuickSireName,
    setSireId,
    setQuickAddDam,
    setQuickDamName,
    setDamId,
    setBredDateIso,
    setStatus,
    setServiceFeeDirection,
    setServiceFeeInput,
    setNotes,
    setAutoCascade,
    males,
    females,
    editingPairingId,
  } = bindings;

  const loadPairingIntoLogger = useCallback((rec: BreedingRecord) => {
    setEditingPairingId(rec.id);
    setQuickAddSire(false);
    setQuickSireName('');
    setSireId(rec.sireId);
    setQuickAddDam(false);
    setQuickDamName('');
    setDamId(rec.damId);
    setBredDateIso(rec.bredDateIso);
    setStatus(rec.status);
    setServiceFeeDirection(normalizeServiceFeeDirection(rec.serviceFeeDirection));
    setServiceFeeInput(
      rec.serviceFeeCents && rec.serviceFeeCents > 0
        ? (rec.serviceFeeCents / 100).toFixed(2)
        : ''
    );
    setNotes(rec.notes || '');
    setAutoCascade(true);
  }, []);

  const cancelEditPairing = useCallback(() => {
    setEditingPairingId(null);
    setSireId('');
    setDamId('');
    setQuickAddSire(males.length === 0);
    setQuickSireName('');
    setQuickAddDam(females.length === 0);
    setQuickDamName('');
    setBredDateIso(todayDateIso());
    setStatus('Bred');
    setServiceFeeDirection('none');
    setServiceFeeInput('');
    setNotes('');
    setAutoCascade(true);
  }, [males.length, females.length]);

  const consumedPreselectedBreedingRef = useRef(false);
  useEffect(() => {
    if (consumedPreselectedBreedingRef.current) return;
    consumedPreselectedBreedingRef.current = true;
    let targetId: string | null = null;
    try {
      const ss = getSafeSessionStorage();
      targetId = ss?.getItem(EDIT_PAIRING_SESSION_KEY) ?? null;
      if (targetId) ss?.removeItem(EDIT_PAIRING_SESSION_KEY);
    } catch {
      // Blocked storage: no pairing target; the breeding page opens at the top as before.
      targetId = null;
    }
    if (!targetId) return;
    const target = breedings.find((b) => b.id === targetId);
    if (!target) return;
    loadPairingIntoLogger(target);
    if (loggerSectionRef.current && typeof loggerSectionRef.current.scrollIntoView === 'function') {
      loggerSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [breedings, loadPairingIntoLogger]);

  useEffect(() => {
    if (editingPairingId && !breedings.some((b) => b.id === editingPairingId)) {
      setEditingPairingId(null);
    }
  }, [breedings, editingPairingId]);

  return {
    cancelEditPairing,
  };
}
