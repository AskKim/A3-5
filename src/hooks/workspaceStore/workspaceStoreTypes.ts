/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The public types of the main store hook: the options it takes and the
 * shaped species data it returns.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Store option and derived-species types, split out of `useWorkspaceStore` so the hook file only
 * imports one type module for them. `useWorkspaceStore` re-exports `ActiveSpeciesData` unchanged.
 */
import type { AnimalConflictSummary } from '../../domain/animalConflicts';
import type { CoiAnalysis } from '../../domain/pedigreeCalculator';
import type { StorageAdapter } from '../../storage/storageAdapter';
import type { IPlatformBridge } from '@engine/bridge/index';
import type { SpeciesBaseData } from './useSpeciesSelection';

export interface ActiveSpeciesData extends SpeciesBaseData {
  conflictsByAnimalId: Map<string, AnimalConflictSummary>;
  conflictedAnimalCount: number;
  activeConflictAnimalCount: number;
  coiByAnimalId: Map<string, CoiAnalysis>;
}

export interface UseWorkspaceStoreOptions {
  storageAdapter?: StorageAdapter;
  bridge?: IPlatformBridge;
}
