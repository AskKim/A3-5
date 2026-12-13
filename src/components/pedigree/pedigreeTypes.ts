/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pedigree explorer: browse five to eight generations of ancestry for one species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Interactive 5- to 8-Generation Pedigree Tree Explorer (`Pedigree`).
 *
 * Strictly scoped to `activeData.speciesProfile.name`. Features:
 * - 5/6/7/8-gen depth selector (five is the floor for every device; three is kept for a QR code)
 * - Native two-finger pinch-to-zoom (`touch-action: none`) + pan & +/- zoom controls (25%–200%)
 * - Active-first parent linking with optional "Include Archived" toggle
 * - Optional primary animal photo embedding in exported formal `.HTM` / PDF pedigrees
 */

import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';
import type { OptimizedImagePayload } from '../../domain/imageOptimizationSpec';
import type {
  Animal,
  AnimalConflictKind,
  PedigreeGenerationDepth,
  SpeciesProfile,
  WorkspaceSettings,
} from '../../domain/models';
import type { PedigreeScreenBindings } from './usePedigreeScreenBindings';

export interface PedigreeScreenProps {
  activeData: ActiveSpeciesData;
  allAnimals: Animal[];
  speciesProfiles: SpeciesProfile[];
  settings: WorkspaceSettings;
  selectedSubjectId: string | null;
  generations: PedigreeGenerationDepth;
  onSelectSubject: (id: string) => void;
  onChangeGenerations: (gens: PedigreeGenerationDepth) => void;
  onOpenAnimalInHerd: (id: string) => void;
  onToggleIncludePhotoOnPedigree: (include: boolean) => void;
  onSaveAnimal: (
    draft: AnimalSaveDraft,
    linkParentTarget?: { childId: string; asSire: boolean },
    pendingPhotos?: Array<OptimizedImagePayload & { caption?: string }>
  ) => Promise<string | null | void> | string | void;
  onIgnoreConflicts?: (animalId: string, kinds: AnimalConflictKind[]) => void;
  onRestoreConflictAlert?: (animalId: string, kinds?: AnimalConflictKind[]) => void;
  onLoadFullPhoto?: (photoId: string) => Promise<string | null>;
  onLoadFullPhotosBatch?: (photoIds: string[]) => Promise<Record<string, string>>;
  onLoadPedigreeNeighborhood?: (rootIds: string[], maxDepth: number) => Promise<Animal[]>;
  onCheckPedigreeBranchesHaveAncestors?: (
    animalIds: string[]
  ) => Promise<Record<string, boolean>>;
  onUpdateBreederLogo?: (dataUrl: string | undefined) => void;
}

/**
 * Everything a panel may read: the props the route passes in plus the values the screen's one
 * bindings hook derives from them (state, memos, handlers, refs).
 */
export type PedigreeScreenModel = PedigreeScreenProps & PedigreeScreenBindings;

export const MIN_TREE_ZOOM = 0.2;
export const MAX_TREE_ZOOM = 2.0;

export function clampTreeZoom(value: number): number {
  return Math.min(MAX_TREE_ZOOM, Math.max(MIN_TREE_ZOOM, value));
}
