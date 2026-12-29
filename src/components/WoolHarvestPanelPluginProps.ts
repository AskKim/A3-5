/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The inputs the wool and fiber panel takes from the animal record it sits in.
 * PART 2 — FOR AI / DEVELOPERS: Standalone prop contract for the `wool` plugin package. Only types
 * cross the boundary, so no host module is loaded at runtime.
 */

import type { SpeciesProfile, WoolHarvest } from '../domain/models';

export interface WoolHarvestPanelProps {
  speciesProfile: SpeciesProfile;
  animalId: string;
  animalWoolHarvests: WoolHarvest[];
  onSaveWoolHarvest?: (
    draft: Omit<WoolHarvest, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<string | null> | void;
  onDeleteWoolHarvest?: (id: string) => Promise<void> | void;
}
