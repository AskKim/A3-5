/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The add-weaned-kits-to-herd action and its busy and result state.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `useBreedingBindings.tsx` as the weaned-kits action bindings job.
 */

import { useCallback, useState } from 'react';

import { listBreedingLitterKits } from '../../domain/animalConflicts';
import { litterKitCount } from '../../domain/litterKitCount';
import type { BreedingRecord } from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { BreedingScreenProps } from './breedingBindingTypes';

interface WeanedKitsActionArgs {
  animals: ActiveSpeciesData['animals'];
  onUpdateOutcome: BreedingScreenProps['onUpdateOutcome'];
}

export function useWeanedKitsAction({ animals, onUpdateOutcome }: WeanedKitsActionArgs) {
  const [weanedKitBusyId, setWeanedKitBusyId] = useState<string | null>(null);
  const [weanedKitsResultByBreedingId, setWeanedKitsResultByBreedingId] = useState<
    Record<string, { added: number; existingBefore: number }>
  >({});

  const addWeanedKitsToHerd = useCallback(
    async (rec: BreedingRecord) => {
      const existingKits = listBreedingLitterKits(rec, animals);
      const kitCount = litterKitCount(
        rec.liveCount,
        rec.stillbornCount,
        rec.weanedCount,
        rec.fosteredCount,
        existingKits
      );
      if (kitCount.recordCount === null) return;
      const target = Math.min(16, kitCount.recordCount);
      if (target <= existingKits.length) return;
      setWeanedKitBusyId(rec.id);
      try {
        const ok = await onUpdateOutcome(rec, {
          status: rec.status,
          actualBirthDateIso: rec.actualBirthDateIso,
          liveCount: rec.liveCount,
          stillbornCount: rec.stillbornCount,
          fosteredCount: rec.fosteredCount,
          weanedCount: rec.weanedCount,
          weanedDateIso: rec.weanedDateIso || '',
          serviceFeeCents: rec.serviceFeeCents,
          serviceFeeDirection: rec.serviceFeeDirection,
          ultrasoundDateIso: rec.ultrasoundDateIso,
          ultrasoundResult: rec.ultrasoundResult,
          ultrasoundFetalCount: rec.ultrasoundFetalCount,
          ultrasoundProjectedDueIso: rec.ultrasoundProjectedDueIso,
          litterWeightMilestones: rec.litterWeightMilestones,
          notes: rec.notes,
          registerJuniorCount: 0,
          registerWeanedKitCount: target,
          shiftPostBirthTasksToActualDate: false,
        });
        if (ok !== false) {
          setWeanedKitsResultByBreedingId((prev) => ({
            ...prev,
            [rec.id]: { added: target - existingKits.length, existingBefore: existingKits.length },
          }));
        }
      } finally {
        setWeanedKitBusyId(null);
      }
    },
    [animals, onUpdateOutcome]
  );

  return {
    addWeanedKitsToHerd,
    weanedKitBusyId,
    weanedKitsResultByBreedingId,
  };
}
