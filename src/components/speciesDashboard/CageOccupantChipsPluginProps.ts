/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The inputs the cage occupant chips take from the Cages & Pens list.
 * PART 2 — FOR AI / DEVELOPERS: Standalone prop contract for the `cages` plugin package. Only
 * types cross the boundary, so no host module is loaded at runtime.
 */

import type { Animal } from '../../domain/models';

export interface CageOccupantChipsProps {
  occupants: Animal[];
  cageId: string;
  cageLabel: string;
  isUnassignBusy: (animalId: string) => boolean;
  onOpenAnimal: (animalId: string) => void;
  onUnassign: (cageId: string, animalId: string) => void;
}
