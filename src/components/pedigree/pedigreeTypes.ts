/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared types and display helpers the pedigree screen and its panels pass around: the screen props, the model the panels read, and the generation-label rule. The zoom helpers live with the bindings hook that owns the screen so this module no longer points back at it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Interactive 3- to 8-Generation Pedigree Tree Explorer (`Pedigree`).
 *
 * Strictly scoped to `activeData.speciesProfile.name`. Features:
 * - 3/4/5/6/7/8-gen depth selector (three is the floor for every device; a QR code also stops at three)
 * - Native two-finger pinch-to-zoom (`touch-action: none`) + pan & +/- zoom controls (25%–200%)
 * - Active-first parent linking with optional "Include Archived" toggle
 * - Optional primary animal photo embedding in exported formal `.HTM` / PDF pedigrees
 */

import type { PedigreeScreenBindings, PedigreeScreenProps } from './usePedigreeScreenBindings';

export type { PedigreeScreenProps } from './usePedigreeScreenBindings';
export {
  MAX_TREE_ZOOM,
  MIN_TREE_ZOOM,
  clampTreeZoom,
  resolveOpeningTreeScroll,
  resolveOpeningTreeZoom,
} from './usePedigreeScreenBindings';

/**
 * Everything a panel may read: the props the route passes in plus the values the screen's one
 * bindings hook derives from them (state, memos, handlers, refs).
 */
export type PedigreeScreenModel = PedigreeScreenProps & PedigreeScreenBindings;

/**
 * The plain heading over a generation in the tree. Gen 0 is the subject; the words for the rest
 * follow the printed certificate's own columns.
 */
export function pedigreeGenerationLabel(generation: number): string {
  if (generation <= 0) return 'Subject (Gen 0)';
  if (generation === 1) return 'Parents (Gen 1)';
  if (generation === 2) return 'Grandparents (Gen 2)';
  if (generation === 3) return 'Great-Grandparents (Gen 3)';
  return `${generation}th Generation (Gen ${generation})`;
}
