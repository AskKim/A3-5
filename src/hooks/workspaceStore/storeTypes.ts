/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared types for the workspace store and its smaller parts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `ActiveSpeciesData` (the species-isolated view every screen consumes) and the inferred `StoreState`
 * shape returned by `useStoreState`; kept in a leaf module so slices and facades name the types
 * without importing the store hook back.
 */
import type { AnimalConflictSummary } from '../../domain/animalConflicts';
import type { CoiAnalysis } from '../../domain/pedigreeCalculator';
import type { SpeciesBaseData } from './useSpeciesSelection';
import type { useStoreState } from './useStoreState';

export interface ActiveSpeciesData extends SpeciesBaseData {
  conflictsByAnimalId: Map<string, AnimalConflictSummary>;
  conflictedAnimalCount: number;
  activeConflictAnimalCount: number;
  coiByAnimalId: Map<string, CoiAnalysis>;
}

export type StoreState = ReturnType<typeof useStoreState>;
