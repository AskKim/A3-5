/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pedigree screen's props type and its pure zoom and drawing-depth helpers.
 * PART 2 — FOR AI / DEVELOPERS: Pure helpers split out of `usePedigreeScreenBindings` so the hooks keep only their own state and imports.
 */

import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';
import type { OptimizedImagePayload } from '../../domain/imageOptimizationSpec';
import {
  Animal,
  normalizePedigreeGenerationDepth,
  type AnimalConflictKind,
  type PedigreeGenerationDepth,
  type SpeciesProfile,
  type WorkspaceSettings,
} from '../../domain/models';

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
  onGoToHerd?: () => void;
  onOpenHerd?: () => void;
}

export const MIN_TREE_ZOOM = 0.2;
export const MAX_TREE_ZOOM = 2.0;

/**
 * The lowest zoom the Fit button may pick: 80% keeps the 11 px narrow card name at about 8.8 px, so
 * the fitted tree stays readable; when the whole chart needs less, the hint line tells the keeper
 * to zoom out or widen the screen.
 */
export const MIN_FIT_TREE_ZOOM = 0.8;

/**
 * Viewport width (px) below which the tree opens at its drawn size: phones and tablets. 1024 px is the
 * same line the offline notice uses, so the two screens agree on where a small screen starts.
 */
const READABLE_TREE_VIEWPORT_MAX_WIDTH = 1024;

/**
 * The zoom a small screen opens at: the chart at its drawn size. Box words are drawn at 10.5 px or
 * less, so a chart fitted into a 390 px screen draws them at about 3.7 px and no keeper can read one
 * name; a 768 px tablet fits them at about 8 px, which is no better.
 */
const READABLE_TREE_ZOOM = 1;

export function clampTreeZoom(value: number): number {
  return Math.min(MAX_TREE_ZOOM, Math.max(MIN_TREE_ZOOM, value));
}

/**
 * The zoom the tree opens at. A phone or a tablet opens at the drawn size so the box words are
 * readable, and pans for the rest of the chart; 1024 px and wider keeps the fitted view (the whole
 * chart when it fits). The explicit `Fit` button still fits the whole chart at any width.
 */
export function resolveOpeningTreeZoom(viewportWidth: number, canvasWidth: number): number {
  const availableWidth = Math.max(240, viewportWidth - 24);
  const fit = clampTreeZoom(Math.min(1, availableWidth / canvasWidth));
  if (viewportWidth < READABLE_TREE_VIEWPORT_MAX_WIDTH) {
    return clampTreeZoom(Math.max(fit, READABLE_TREE_ZOOM));
  }
  return fit;
}

/**
 * The scroll a phone or tablet opens at: the subject card centered in the chart window, so the first
 * view shows the animal instead of empty canvas. Desktop widths keep the top-left opening scroll.
 */
export function resolveOpeningTreeScroll(input: {
  viewportWidth: number;
  viewportHeight: number;
  canvasWidth: number;
  canvasHeight: number;
  zoom: number;
  subjectX: number;
  subjectY: number;
  cardWidth: number;
  cardHeight: number;
}): { scrollLeft: number; scrollTop: number } {
  const {
    viewportWidth,
    viewportHeight,
    canvasWidth,
    canvasHeight,
    zoom,
    subjectX,
    subjectY,
    cardWidth,
    cardHeight,
  } = input;
  if (viewportWidth >= READABLE_TREE_VIEWPORT_MAX_WIDTH) {
    return { scrollLeft: 0, scrollTop: 0 };
  }
  const padding = 12;
  const maxLeft = Math.max(0, canvasWidth * zoom + padding * 2 - viewportWidth);
  const maxTop = Math.max(0, canvasHeight * zoom + padding * 2 - viewportHeight);
  const subjectCenterX = (subjectX + cardWidth / 2) * zoom + padding;
  const subjectCenterY = (subjectY + cardHeight / 2) * zoom + padding;
  return {
    scrollLeft: Math.min(maxLeft, Math.max(0, subjectCenterX - viewportWidth / 2)),
    scrollTop: Math.min(maxTop, Math.max(0, subjectCenterY - viewportHeight / 2)),
  };
}

/**
 * The deepest drawing on screen: eight generations, the current target, because Kim likes the data
 * and Everbreed draws eight. Nine is a someday stretch goal and is not built.
 */
export const MAX_DRAWN_PEDIGREE_GENERATIONS = 8;

/**
 * The shallowest drawing on screen: three generations, so a partial pedigree can open at three
 * and the keeper can return to it after choosing a deeper view.
 */
export const MIN_DRAWN_PEDIGREE_GENERATIONS = 3;

/**
 * The depth the canvas actually draws, so the chart, its label and the depth buttons agree. A request
 * outside three to eight is clamped, and `PedigreeControlsPanel` says where the drawing stopped.
 */
export function resolveDrawnPedigreeGenerations(generations: number): PedigreeGenerationDepth {
  const clamped = Math.min(
    MAX_DRAWN_PEDIGREE_GENERATIONS,
    Math.max(MIN_DRAWN_PEDIGREE_GENERATIONS, generations)
  );
  return normalizePedigreeGenerationDepth(clamped, MIN_DRAWN_PEDIGREE_GENERATIONS);
}
