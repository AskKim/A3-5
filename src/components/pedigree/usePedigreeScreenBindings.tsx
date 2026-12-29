/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Every hook, handler, memo, probe, ref and lock the pedigree screen owns, in the one place the split left them.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Interactive 3- to 8-Generation Pedigree Tree Explorer (`Pedigree`).
 *
 * Strictly scoped to `activeData.speciesProfile.name`. Features:
 * - 3/4/5/6/7/8-gen depth selector
 * - Native two-finger pinch-to-zoom (`touch-action: none`) + pan & +/- zoom controls (25%–200%)
 * - Active-first parent linking with optional "Include Archived" toggle
 * - Optional primary animal photo embedding in exported formal `.HTM` / PDF pedigrees
 *
 * This file composes the concern units (history, branch data, dialogs, layout and zoom) and
 * returns the same bindings object the screen and its panels already read.
 */

import type { PedigreeScreenProps } from './pedigreeScreenHelpers';
import { usePedigreeHistory } from './usePedigreeHistory';
import { usePedigreeBranchData } from './usePedigreeBranchData';
import { usePedigreeDialogs } from './usePedigreeDialogs';
import { usePedigreeLayout } from './usePedigreeLayout';
import { usePedigreeZoom } from './usePedigreeZoom';

export {
  MAX_DRAWN_PEDIGREE_GENERATIONS,
  MAX_TREE_ZOOM,
  MIN_DRAWN_PEDIGREE_GENERATIONS,
  MIN_FIT_TREE_ZOOM,
  MIN_TREE_ZOOM,
  resolveDrawnPedigreeGenerations,
  resolveOpeningTreeZoom,
} from './pedigreeScreenHelpers';
export type { PedigreeScreenProps } from './pedigreeScreenHelpers';

export function usePedigreeScreenBindings(props: PedigreeScreenProps) {
  const {
    activeData,
    allAnimals,
    speciesProfiles,
    settings,
    selectedSubjectId,
    generations,
    onSelectSubject,
    onChangeGenerations,
    onOpenAnimalInHerd,
    onToggleIncludePhotoOnPedigree,
    onSaveAnimal,
    onIgnoreConflicts,
    onRestoreConflictAlert,
    onLoadFullPhoto,
    onLoadFullPhotosBatch,
    onLoadPedigreeNeighborhood,
    onCheckPedigreeBranchesHaveAncestors,
    onUpdateBreederLogo,
  } = props;

  const {
    speciesProfile,
    animals,
    primaryPhotoByAnimalId,
    herdById,
    conflictsByAnimalId,
    coiByAnimalId,
    cages,
    breedings,
    shows,
    careLogs,
    woolHarvests = [],
  } = activeData;

  const history = usePedigreeHistory(
    selectedSubjectId,
    herdById,
    animals,
    primaryPhotoByAnimalId,
    speciesProfile.name,
    onSelectSubject
  );

  const branchData = usePedigreeBranchData(
    history.subject,
    speciesProfile,
    animals,
    herdById,
    shows,
    careLogs,
    coiByAnimalId,
    generations,
    onLoadPedigreeNeighborhood,
    onCheckPedigreeBranchesHaveAncestors
  );

  const dialogs = usePedigreeDialogs(
    history.subject,
    history.subjectPrimaryPhoto,
    speciesProfile,
    animals,
    herdById,
    settings,
    generations,
    allAnimals,
    primaryPhotoByAnimalId,
    branchData.lazyAncestorsById,
    onLoadPedigreeNeighborhood,
    onLoadFullPhoto,
    onLoadFullPhotosBatch,
    branchData.setLazyAncestorsById
  );

  const layout = usePedigreeLayout(
    branchData.drawnGenerations,
    generations,
    branchData.expandedGen3Branches,
    branchData.isArbaFlagOverlayActive,
    branchData.branchViewport.visibleSlots
  );

  const zoom = usePedigreeZoom(
    history.subject?.id ?? null,
    history.viewportRef,
    layout.canvasWidth,
    layout.canvasHeight,
    layout.cardWidth,
    layout.cardHeight,
    branchData.drawnGenerations,
    layout.nodeCoords
  );

  return {
    speciesProfile,
    animals,
    primaryPhotoByAnimalId,
    herdById,
    conflictsByAnimalId,
    coiByAnimalId,
    cages,
    breedings,
    shows,
    careLogs,
    woolHarvests,
    ...history,
    ...branchData,
    ...dialogs,
    ...layout,
    ...zoom,
    ...props,
  };
}

export type PedigreeScreenBindings = ReturnType<typeof usePedigreeScreenBindings>;
