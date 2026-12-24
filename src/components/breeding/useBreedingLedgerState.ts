/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breeding ledger's filters, virtual window, certificate preview and delete confirm state.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `useBreedingBindings.tsx` as the ledger bindings job. Returns the public
 * bindings plus the species-switch reset the root hook calls.
 */

import { useMemo, useState } from 'react';

import { isAnimalArchived, BreedingRecord, BreedingStatus } from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { useAsyncKeyedLock } from '@utils/useAsyncSubmitLock';
import { useVirtualWindow } from '@utils/useVirtualWindow';

interface BreedingLedgerStateArgs {
  animals: ActiveSpeciesData['animals'];
  breedings: ActiveSpeciesData['breedings'];
  speciesProfile: ActiveSpeciesData['speciesProfile'];
}

export function useBreedingLedgerState({
  animals,
  breedings,
  speciesProfile,
}: BreedingLedgerStateArgs) {
  const [ledgerQuery, setLedgerQuery] = useState('');
  const [ledgerStatusFilter, setLedgerStatusFilter] = useState<'all' | BreedingStatus>('all');
  /** Two-press delete: the first press arms, the second removes. A mis-tap must not lose a litter. */
  const [pendingDeleteBreedingId, setPendingDeleteBreedingId] = useState<string | null>(null);
  const [breedingCertPreview, setBreedingCertPreview] = useState<{
    breeding: BreedingRecord;
    customNotes: string;
  } | null>(null);
  const recalcTasksLock = useAsyncKeyedLock();

  const archivedCount = useMemo(
    () => animals.filter((a) => isAnimalArchived(a)).length,
    [animals]
  );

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

  return {
    resetLedgerForSpecies,
    bindings: {
      archivedCount,
      breedingCertPreview,
      breedingVirtual,
      filteredBreedings,
      ledgerQuery,
      ledgerStatusFilter,
      pendingDeleteBreedingId,
      recalcTasksLock,
      setBreedingCertPreview,
      setLedgerQuery,
      setLedgerStatusFilter,
      setPendingDeleteBreedingId,
      windowedBreedings,
    },
  };
}
