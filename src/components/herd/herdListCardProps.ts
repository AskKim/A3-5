/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared props type for the herd list card and its row sub-components.
 *
 * PART 1 — FOR HUMANS: Shared props type for the herd list card and its row sub-components.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */
import type * as React from 'react';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { Animal, WorkspaceSnapshot } from '../../domain/models';
import type { AnimalCarrierLineageAnalysis } from '../../domain/carrierGenetics';
import type { AnimalWithdrawalEvaluation } from '../../domain/alerts';
import type { HerdScreenStore } from '../herdScreenStoreProps';
import type { HerdStatusFilter } from './useHerdFilterState';

export interface HerdListCardProps {
  allShownChecked: boolean;
  animals: Animal[];
  carrierAnalysisById: Map<string, AnimalCarrierLineageAnalysis>;
  checkedIdSet: Set<string>;
  conflictsByAnimalId: ActiveSpeciesData['conflictsByAnimalId'];
  effectiveWeightUnit: ReturnType<typeof import('../../domain/models').resolveSpeciesWeightUnit>;
  filteredAnimals: Animal[];
  hasActiveHerdFilters: boolean;
  herdVirtual: {
    scrollContainerRef: (node: HTMLDivElement | null) => void;
    measureRowRef: (index: number) => (node: HTMLElement | null) => void;
    windowRange: {
      startIndex: number;
      endIndex: number;
      paddingTop: number;
      paddingBottom: number;
      totalHeight: number;
    };
    scrollToTop: () => void;
  };
  pedigreeKnown3GenById?: ReadonlyMap<string, number>;
  photosByAnimalId: ActiveSpeciesData['photosByAnimalId'];
  primaryPhotoByAnimalId: ActiveSpeciesData['primaryPhotoByAnimalId'];
  query: string;
  setQuery: React.Dispatch<React.SetStateAction<string>>;
  settings: WorkspaceSnapshot['settings'];
  speciesProfile: ActiveSpeciesData['speciesProfile'];
  statusFilter: HerdStatusFilter;
  onResetHerdFilters: () => void;
  store: HerdScreenStore;
  toggleChecked: (id: string) => void;
  toggleSelectAllShown: () => void;
  visibleAnimals: Animal[];
  visibleCoiByAnimalId: ActiveSpeciesData['coiByAnimalId'];
  withdrawalByAnimalId: Map<string, AnimalWithdrawalEvaluation>;
  isSampleAnimal: (animal: { id: string; createdAt?: string; updatedAt?: string }) => boolean;
  setEditingAnimal: React.Dispatch<React.SetStateAction<Animal | null>>;
  setShowAnimalModal: React.Dispatch<React.SetStateAction<boolean>>;
}