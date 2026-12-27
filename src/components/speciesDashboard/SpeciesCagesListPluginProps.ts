/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The inputs the Cages & Pens list takes from the species hub.
 * PART 2 — FOR AI / DEVELOPERS: Standalone prop contract for the `cages` plugin package. Only
 * types cross the boundary, so no host module is loaded at runtime.
 */

import type { Animal, CageLocation } from '../../domain/models';
import type {
  CageAssignmentCapacityWarning,
  SpeciesCagesOccupancySummary,
} from '../../domain/alerts';

interface KeyedLock {
  isKeyLocked: (key: string) => boolean;
}

export interface SpeciesCagesListProps {
  cages: CageLocation[];
  cagesOccupancySummary: SpeciesCagesOccupancySummary;
  assignableAnimals: Animal[];
  editingCageId: string | null;
  editingCageLabel: string;
  editingCageSection: string;
  editingCageCapacity: string;
  setEditingCageId: (id: string | null) => void;
  setEditingCageLabel: (value: string) => void;
  setEditingCageSection: (value: string) => void;
  setEditingCageCapacity: (value: string) => void;
  pendingCageAssignConfirm: {
    cageId: string;
    cageLabel: string;
    animalId: string;
    animalName: string;
    warning: CageAssignmentCapacityWarning;
  } | null;
  setPendingCageAssignConfirm: (
    value: {
      cageId: string;
      cageLabel: string;
      animalId: string;
      animalName: string;
      warning: CageAssignmentCapacityWarning;
    } | null
  ) => void;
  cageAssignLock: KeyedLock;
  saveDashboardEditedCage: (cage: CageLocation) => Promise<void>;
  handleQuickAssignSelect: (cage: CageLocation, animalId: string) => Promise<void>;
  confirmDashboardCageAssign: () => Promise<void>;
  handleUnassignFromCage: (cageId: string, animalId: string) => Promise<void>;
  onOpenAnimal: (animalId: string) => void;
  store: { deleteCage: (cageId: string) => void };
}
