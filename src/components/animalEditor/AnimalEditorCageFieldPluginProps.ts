/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The inputs the cage assignment field takes from the animal editor.
 * PART 2 — FOR AI / DEVELOPERS: Standalone prop contract for the `cages` plugin package. Only
 * types cross the boundary, so no host module is loaded at runtime.
 */

import type { Dispatch, SetStateAction } from 'react';
import type {
  CageAssignmentCapacityWarning,
  CageOccupancyEvaluation,
  SpeciesCagesOccupancySummary,
} from '../../domain/alerts';
import type { CageLocation } from '../../domain/models';

export interface AnimalEditorCageFieldProps {
  baseId: string;
  speciesCages: CageLocation[];
  cagesOccupancySummary: SpeciesCagesOccupancySummary;
  matchedCageEval: CageOccupancyEvaluation | null;
  liveCageCapacityWarning: CageAssignmentCapacityWarning | null;
  cageLocation: string;
  setCageLocation: Dispatch<SetStateAction<string>>;
  setPendingCapacityWarning: Dispatch<SetStateAction<CageAssignmentCapacityWarning | null>>;
}
