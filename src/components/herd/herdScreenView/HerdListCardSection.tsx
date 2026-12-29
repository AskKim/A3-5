/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { HerdListCard } from '../HerdListCard';

import type { HerdScreenViewState } from './useHerdScreenView';

export function HerdListCardSection({ v }: { v: HerdScreenViewState }) {
const { setEditingAnimal, setShowAnimalModal, withdrawalByAnimalId, filteredAnimals, herdVirtual, visibleAnimals, carrierAnalysisById, visibleCoiByAnimalId, checkedIdSet, allShownChecked, toggleChecked, toggleSelectAllShown, effectiveWeightUnit, settings, speciesProfile, conflictsByAnimalId, photosByAnimalId, primaryPhotoByAnimalId, store, query, setQuery, statusFilter, animals, isSampleAnimal, hasActiveHerdFilters, resetHerdFilters, pedigreeKnown3GenById } = v;
return (
<HerdListCard
{...{
  allShownChecked,
  animals,
  carrierAnalysisById,
  checkedIdSet,
  conflictsByAnimalId,
  effectiveWeightUnit,
  filteredAnimals,
  hasActiveHerdFilters,
  herdVirtual,
  pedigreeKnown3GenById,
  photosByAnimalId,
  primaryPhotoByAnimalId,
  query,
  setQuery,
  settings,
  speciesProfile,
  statusFilter,
  onResetHerdFilters: resetHerdFilters,
  store,
  toggleChecked,
  toggleSelectAllShown,
  visibleAnimals,
  visibleCoiByAnimalId,
  withdrawalByAnimalId,
  isSampleAnimal,
  setEditingAnimal,
  setShowAnimalModal,
}}
/>
);
}
