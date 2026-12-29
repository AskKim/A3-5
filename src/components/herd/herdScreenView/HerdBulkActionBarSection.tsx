/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd bulk action bar section shown while animals are ticked.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Passes the ticked ids and batch actions from the herd screen view state to `HerdBulkActionBar`.
 */
import { HerdBulkActionBar } from '../HerdBulkActionBar';

import type { HerdScreenViewState } from './useHerdScreenView';

export function HerdBulkActionBarSection({ v }: { v: HerdScreenViewState }) {
const { visibleCheckedIds, onDeleteAnimalsBatch, effectiveWeightUnit, setMigrationModalState, speciesProfile, store, statusFilter, animals, confirmBatchDelete, setConfirmBatchDelete, setCheckedIds, setComparePair, compareTriggerRef, openBatchPrintPreview, openStockSheetPreview, openSaleSheetPreview, snapshot } = v;
return (
<HerdBulkActionBar
{...{
  checkedIds: visibleCheckedIds,
  setCheckedIds,
  confirmBatchDelete,
  setConfirmBatchDelete,
  statusFilter,
  speciesProfile,
  store,
  openBatchPrintPreview,
  openStockSheetPreview,
  openSaleSheetPreview,
  onDeleteAnimalsBatch,
  setMigrationModalState,
  onCompareTwo: (firstId, secondId, triggerEl) => {
    compareTriggerRef.current = triggerEl ?? null;
    setComparePair([firstId, secondId]);
},
  animals,
  weightUnit: effectiveWeightUnit,
  animalPhotos: snapshot.animalPhotos ?? [],
}}
/>
);
}
