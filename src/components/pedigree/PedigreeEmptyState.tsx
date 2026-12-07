/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pedigree explorer: browse three to six generations of ancestry for one species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Interactive 3-, 4-, 5-, & 6-Generation Pedigree Tree Explorer (`Pedigree`).
 *
 * Strictly scoped to `activeData.speciesProfile.name`. Features:
 * - 3/4/5/6-gen depth selector
 * - Native two-finger pinch-to-zoom (`touch-action: none`) + pan & +/- zoom controls (25%–200%)
 * - Active-first parent linking with optional "Include Archived" toggle
 * - Optional primary animal photo embedding in exported formal `.HTM` / PDF pedigrees
 */

import {

  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  FileText,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Share2,
  ShieldAlert,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import React, { ComponentProps, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimalSaveDraft } from '../../domain/animalConflicts';
import { formatCompactCarrierDisclosure } from '../../domain/carrierGenetics';
import {
  analyzeAlleleProvenance,
  AnimalAlleleProvenanceResult,
  formatGenotypeArray,
} from '../../domain/geneticsEngine';
import { OptimizedImagePayload } from '../../domain/imageOptimizationSpec';
import {
  Animal,
  AnimalConflictKind,
  WorkspaceSettings,
  doesAnimalNeedAttention,
  formatSexForSpecies,
  formatWeight,
  getSpeciesIdentifierLabels,
  isAnimalArchived,
  PedigreeGenerationDepth,
  resolveSpeciesWeightUnit,
  SpeciesProfile,
} from '../../domain/models';
import { analyzePedigreeTree } from '../../domain/pedigreeAnalysis';
import {
  buildPedigreeBranchViewport,
  buildPedigreeSlots,
  getGen3BranchesWithKnownAncestors,
  getPedigreeCompletenessSummary,
  PedigreeSlot,
  wouldCreateCycle,
} from '../../domain/pedigreeCalculator';
import {
  buildShareablePedigreeCardFileName,
  generateShareablePedigreeCardHtml,
} from '../../domain/shareablePedigreeCard';
import { computeAnimalShowSummary } from '../../domain/showResults';
import {
  buildBlankPedigreeTemplateFileName,
  buildDefaultBreederContactLine,
  generateBlankPedigreeHtml,
  generateFormalPedigreeHtml,
  PedigreePrintOptions,
} from '../../domain/syncAndExports';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { lazyNamedRoute, RouteErrorBoundary, RouteLoadingFallback } from '../../utils/lazyRoute';
import { useAccessibleDialog } from '../../utils/useAccessibleDialog';
import { AnimalEditorModal } from './../AnimalEditorModal';
import { AlleleProvenanceLegend, ColoredGenotypeDisplay } from './../ColoredGenotypeDisplay';
import { ColorGeneticsNotice } from './../ColorGeneticsNotice';
import { PrintPreviewModal } from './../PrintPreviewModal';
import { DialogShell } from './../DialogShell';
import { computeZoomAnchor, computeZoomScrollTargets } from '@features/viewport/zoomFocalPoint';

const FounderAndHeritabilityPanel = lazyNamedRoute<
  ComponentProps<typeof import('./../FounderAndHeritabilityPanel')['FounderAndHeritabilityPanel']>
>(() => import('./../FounderAndHeritabilityPanel'), 'FounderAndHeritabilityPanel', 'Founder Analytics');
import type { PedigreeScreenModel } from './pedigreeTypes';

/**
 * PART 2 — FOR AI / DEVELOPERS: the empty state before a subject exists — the prompt to add an animal
 * in the Herd tab, plus the blank-template print entry, the one thing an empty pedigree can do.
 */
export type PedigreeEmptyStateProps = Pick<
  PedigreeScreenModel,
  'speciesProfile' | 'handleOpenBlankTemplateModal'
>;

export function PedigreeEmptyState({
  speciesProfile,
  handleOpenBlankTemplateModal,
}: PedigreeEmptyStateProps) {
  return (
    <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-8 text-center text-sm text-[var(--workspace-muted)] space-y-4">
      <p>
        Add a {speciesProfile.name.toLowerCase()} in the Herd tab to explore multi-generation
        pedigree charts.
      </p>
      <div className="flex justify-center">
        <button
          type="button"
          onClick={handleOpenBlankTemplateModal}
          className="min-h-[40px] px-4 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-2"
        >
          <Printer className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
          Print / Export Blank Pedigree Template
        </button>
      </div>
    </div>
  );
}
