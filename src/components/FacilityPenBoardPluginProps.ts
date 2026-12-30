/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The inputs the full facility pen board takes from the dashboard.
 * PART 2 — FOR AI / DEVELOPERS: Standalone prop contract for the `cages` plugin package. Only types
 * cross the boundary, so no host module is loaded at runtime.
 */

import type { FacilityBoardModel } from '@askkim/cages/facilityBoard';
import type {
  Animal,
  CageLocation,
  FeedBatch,
  SpeciesProfile,
  WorkspaceTask,
} from '../domain/models';

export interface FacilityPenBoardProps {
  speciesProfile: SpeciesProfile;
  cages: CageLocation[];
  animals: Animal[];
  assignableAnimals: Animal[];
  boardModel: FacilityBoardModel;
  highlightedCageId?: string | null;
  onClearHighlightedCage?: () => void;
  onOpenAnimal: (animalId: string) => void;
  onSaveCage: (
    draft: Omit<CageLocation, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
    baseRev?: number
  ) => Promise<boolean | void> | void;
  onDeleteCage: (id: string) => void;
  onAssignAnimalToCage?: (animalId: string, nextCageLabel: string) => Promise<boolean | void> | void;
  onSaveTask: (
    draft: Omit<WorkspaceTask, 'id' | 'createdAt' | 'updatedAt'>
  ) => Promise<boolean | void> | void;
  onPrintCageCardsForAnimals: (
    animals: Animal[],
    titleContext: string,
    options?: { qr?: boolean }
  ) => void;
  feedBatches?: FeedBatch[];
  onOpenFeedLedger?: () => void;
  fullScreen?: boolean;
  onCloseFullScreen?: () => void;
  /** Host-supplied module switches instead of reading the app module registry directly. */
  feedEnabled: boolean;
  cageCardsEnabled: boolean;
  qrCodesEnabled: boolean;
  tasksEnabled: boolean;
}
