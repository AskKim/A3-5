/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breeding workspace's state, handlers and locks: parent selection, the pairing form, the litter outcome dialog, the ledger filters and the certificate preview.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `BreedingScreen` so the screen can stay a composition shell. Every hook,
 * handler, effect, probe, lock and override gate lives in its concern unit and is returned here as
 * one typed bindings object; the extracted panels take `Pick<BreedingBindings, …>` slices of it, so
 * none of them owns state and the behavior stays in one place. Nothing here changed behavior when
 * it moved.
 */

import { useMemo, useState } from 'react';
import type { BreedingRecord, BreedingStatus } from '../../domain/models';
import { useVirtualWindow } from '@utils/useVirtualWindow';
import {
  type BreedingScreenProps,
} from './breedingBindingsHelpers';
import { useBreedingPairingForm } from './useBreedingPairingForm';
import { useBreedingGeneticsPreview } from './useBreedingGeneticsPreview';
import { useBreedingOutcomeController } from './useBreedingOutcomeController';

export type { BreedingScreenProps } from './breedingBindingsHelpers';
export type BreedingScreenDeps = ReturnType<typeof useBreedingBindings>;
export type BreedingBindings = BreedingScreenDeps;

export function useBreedingBindings(props: BreedingScreenProps) {
  const { activeData, settings } = props;
  const { speciesProfile, animals, herdById, breedings, tasks, shows } = activeData;

  const [ledgerQuery, setLedgerQuery] = useState('');
  const [ledgerStatusFilter, setLedgerStatusFilter] = useState<'all' | BreedingStatus>('all');
  /** Two-press delete: the first press arms, the second removes. A mis-tap must not lose a litter. */
  const [pendingDeleteBreedingId, setPendingDeleteBreedingId] = useState<string | null>(null);
  const [breedingCertPreview, setBreedingCertPreview] = useState<{
    breeding: BreedingRecord;
    customNotes: string;
  } | null>(null);

  const filteredBreedings = useMemo(() => {
    const q = ledgerQuery.trim().toLowerCase();
    return breedings.filter((b) => {
      if (ledgerStatusFilter !== 'all' && b.status !== ledgerStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        b.damName.toLowerCase().includes(q) ||
        b.sireName.toLowerCase().includes(q) ||
        b.status.toLowerCase().includes(q) ||
        b.bredDateIso.toLowerCase().includes(q) ||
        (b.notes || '').toLowerCase().includes(q)
      );
    });
  }, [breedings, ledgerStatusFilter, ledgerQuery]);

  const breedingVirtual = useVirtualWindow({
    itemCount: filteredBreedings.length,
    estimateSize: 96,
    overscan: 6,
    initialFallbackCount: 25,
    resetKey: `${speciesProfile.name}::${ledgerStatusFilter}::${ledgerQuery}`,
  });
  const windowedBreedings = useMemo(
    () =>
      filteredBreedings.length > 0 &&
      breedingVirtual.windowRange.endIndex >= breedingVirtual.windowRange.startIndex
        ? filteredBreedings.slice(
            breedingVirtual.windowRange.startIndex,
            breedingVirtual.windowRange.endIndex + 1
          )
        : [],
    [
      filteredBreedings,
      breedingVirtual.windowRange.startIndex,
      breedingVirtual.windowRange.endIndex,
    ]
  );

  const resetLedgerForSpecies = () => {
    setLedgerQuery('');
    setLedgerStatusFilter('all');
  };

  const pairingForm = useBreedingPairingForm(props, resetLedgerForSpecies);
  const genetics = useBreedingGeneticsPreview(
    speciesProfile,
    animals,
    herdById,
    breedings,
    tasks,
    settings,
    pairingForm.selectedSire,
    pairingForm.selectedDam,
    pairingForm.usingQuickSire,
    pairingForm.usingQuickDam,
    pairingForm.quickSireName,
    pairingForm.quickDamName,
    pairingForm.bredDateIso,
    pairingForm.status,
    pairingForm.editingPairing
  );
  const outcome = useBreedingOutcomeController(
    speciesProfile,
    animals,
    herdById,
    tasks,
    props.onUpdateOutcome,
    pairingForm.damId,
    genetics.effectiveWeightUnit
  );

  return {
    ...pairingForm,
    ...genetics,
    ...outcome,
    activeData,
    animals,
    breedings,
    herdById,
    shows,
    speciesProfile,
    tasks,
    settings,
    breedingCertPreview,
    breedingVirtual,
    filteredBreedings,
    ledgerQuery,
    ledgerStatusFilter,
    pendingDeleteBreedingId,
    setBreedingCertPreview,
    setLedgerQuery,
    setLedgerStatusFilter,
    setPendingDeleteBreedingId,
    windowedBreedings,
    onConsumePreselectedGrowthAnimalIds: props.onConsumePreselectedGrowthAnimalIds,
    onDeleteBreeding: props.onDeleteBreeding,
    onGoToHerd: props.onGoToHerd,
    onLogBreeding: props.onLogBreeding,
    onRecalculatePostBirthTasks: props.onRecalculatePostBirthTasks,
    onSaveImportedBreedings: props.onSaveImportedBreedings,
    onSaveTargetWeightCurve: props.onSaveTargetWeightCurve,
    onUpdateOutcome: props.onUpdateOutcome,
    onUpdateSettings: props.onUpdateSettings,
    preselectedGrowthAnimalIds: props.preselectedGrowthAnimalIds,
  };
}
