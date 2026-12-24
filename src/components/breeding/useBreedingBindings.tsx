/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breeding workspace's state, handlers and locks: parent selection, the pairing form, the litter outcome dialog, the ledger filters and the certificate preview.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `BreedingScreen` so the screen can stay a composition shell. Every hook,
 * handler, effect, probe, lock and override gate lives in the job modules beside this file and is
 * returned as one typed bindings object; the extracted panels take `Pick<BreedingBindings, …>`
 * slices of it, so none of them owns state and the behavior stays in one place. Nothing here
 * changed behavior when it moved or when the file was split:
 *   - `breedingBindingTypes.ts` — prop and draft types shared by the modules;
 *   - `litterOutcomeHelpers.ts` — pure inheritance sentence and kit draft-row builder;
 *   - `useBreedingLedgerState.ts` — ledger filters, virtual window and certificate preview;
 *   - `useBreedingPairingForm.ts` — parent pickers and pairing form state;
 *   - `useBreedingPairingEdit.ts` — load/cancel edit and the deep-link edit effect;
 *   - `useBreedingPairingSubmit.ts` — pairing submit lock and submit handler;
 *   - `useBreedingPreview.ts` — COI, genetics, provenance, schedule and preview chores;
 *   - `useLitterOutcomeForm.ts` — kindling dialog fields, kit rows and draft-count sync;
 *   - `useLitterOutcomeDerived.ts` — inheritance, tattoo clashes and stale-chore checks;
 *   - `useLitterOutcomeSave.ts` — kindling save handler;
 *   - `useWeanedKitsAction.ts` — add-weaned-kits-to-herd handler.
 */

import { useId, useMemo, useRef } from 'react';

import { getSpeciesIdentifierLabels, resolveSpeciesWeightUnit } from '../../domain/models';
import { getWeightInputMeta } from '../../domain/models/weightInput';

import type { BreedingScreenProps } from './breedingBindingTypes';
import { useBreedingLedgerState } from './useBreedingLedgerState';
import { useBreedingPairingEdit } from './useBreedingPairingEdit';
import { useBreedingPairingForm } from './useBreedingPairingForm';
import { useBreedingPairingSubmit } from './useBreedingPairingSubmit';
import { useBreedingPreview } from './useBreedingPreview';
import { useLitterOutcomeDerived } from './useLitterOutcomeDerived';
import { useLitterOutcomeForm } from './useLitterOutcomeForm';
import { useLitterOutcomeSave } from './useLitterOutcomeSave';
import { useWeanedKitsAction } from './useWeanedKitsAction';

export type {
  BreedingPairingSubmitParams,
  BreedingScreenProps,
} from './breedingBindingTypes';

export type BreedingBindings = ReturnType<typeof useBreedingBindings>;

export function useBreedingBindings(props: BreedingScreenProps) {
  const {
    activeData,
    settings,
    onGoToHerd,
    onLogBreeding,
    onUpdateOutcome,
    onRecalculatePostBirthTasks,
    onDeleteBreeding,
    preselectedGrowthAnimalIds,
    onConsumePreselectedGrowthAnimalIds,
    onSaveImportedBreedings,
    onSaveTargetWeightCurve,
    onUpdateSettings,
  } = props;

  const { speciesProfile, animals, herdById, breedings, tasks, shows } = activeData;
  const baseId = useId();
  const loggerSectionRef = useRef<HTMLElement | null>(null);

  const effectiveWeightUnit = useMemo(
    () =>
      resolveSpeciesWeightUnit(
        speciesProfile,
        settings ?? { preferredUnit: speciesProfile.preferredUnit || 'lbs_oz' }
      ),
    [speciesProfile, settings]
  );
  const weightInputMeta = useMemo(
    () => getWeightInputMeta(effectiveWeightUnit),
    [effectiveWeightUnit]
  );
  const idLabels = useMemo(
    () => getSpeciesIdentifierLabels(speciesProfile.name),
    [speciesProfile.name]
  );

  const ledger = useBreedingLedgerState({ animals, breedings, speciesProfile });
  const pairing = useBreedingPairingForm({
    speciesProfile,
    animals,
    herdById,
    breedings,
    settings,
    preselectedGrowthAnimalIds,
    onConsumePreselectedGrowthAnimalIds,
    loggerSectionRef,
    onResetLedger: ledger.resetLedgerForSpecies,
  });
  const pairingEdit = useBreedingPairingEdit({ form: pairing, breedings, loggerSectionRef });
  const pairingSubmit = useBreedingPairingSubmit({ form: pairing, breedings, onLogBreeding });
  const preview = useBreedingPreview({
    speciesProfile,
    settings,
    animals,
    herdById,
    breedings,
    tasks,
    selectedSire: pairing.bindings.selectedSire,
    selectedDam: pairing.bindings.selectedDam,
    effectiveSire: pairing.bindings.effectiveSire,
    effectiveDam: pairing.bindings.effectiveDam,
    bredDateIso: pairing.bindings.bredDateIso,
    editingPairing: pairing.bindings.editingPairing,
    status: pairing.bindings.status,
  });
  const outcomeForm = useLitterOutcomeForm({
    animals,
    herdById,
    speciesProfile,
    effectiveWeightUnit,
  });
  const outcomeDerived = useLitterOutcomeDerived({
    animals,
    herdById,
    speciesProfile,
    tasks,
    editingRecord: outcomeForm.bindings.editingRecord,
    outStatus: outcomeForm.bindings.outStatus,
    outBirthIso: outcomeForm.bindings.outBirthIso,
    outOffspringDrafts: outcomeForm.bindings.outOffspringDrafts,
  });
  const outcomeSave = useLitterOutcomeSave({
    form: outcomeForm,
    derived: outcomeDerived,
    speciesProfile,
    idLabels,
    onUpdateOutcome,
  });
  const weanedKits = useWeanedKitsAction({ animals, onUpdateOutcome });

  return {
    activeData,
    animals,
    baseId,
    breedings,
    effectiveWeightUnit,
    herdById,
    idLabels,
    loggerSectionRef,
    onConsumePreselectedGrowthAnimalIds,
    onDeleteBreeding,
    onGoToHerd,
    onLogBreeding,
    onRecalculatePostBirthTasks,
    onSaveImportedBreedings,
    onSaveTargetWeightCurve,
    onUpdateOutcome,
    onUpdateSettings,
    preselectedGrowthAnimalIds,
    settings,
    shows,
    speciesProfile,
    tasks,
    weightInputMeta,
    ...ledger.bindings,
    ...pairing.bindings,
    ...pairingEdit,
    ...pairingSubmit,
    ...preview,
    ...outcomeDerived,
    ...outcomeForm.bindings,
    ...outcomeSave,
    ...weanedKits,
  };
}
