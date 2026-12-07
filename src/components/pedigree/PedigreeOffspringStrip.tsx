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
 * PART 2 — FOR AI / DEVELOPERS: the quick jump strip listing the subject's offspring with their sex and tattoo. Moved verbatim from `PedigreeScreen`; every value it
 * reads arrives through the Pick below, so the markup and its class names are unchanged.
 */
export type PedigreeOffspringStripProps = Pick<
  PedigreeScreenModel,
  | 'handleDrillToAnimal'
  | 'offspring'
  | 'speciesProfile'
>;

export function PedigreeOffspringStrip(props: PedigreeOffspringStripProps) {
  const { handleDrillToAnimal, offspring, speciesProfile } = props;
  return (
    <>
      {/* Quick Offspring Jump Strip */}
      {offspring.length > 0 && (
        <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl px-4 py-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[var(--workspace-muted)]">
            {speciesProfile.offspringLabel} ({offspring.length}):
          </span>
          {offspring.map((kid) => (
            <button
              key={kid.id}
              type="button"
              onClick={() => handleDrillToAnimal(kid.id)}
              className="min-h-[34px] px-3 py-1 rounded-full bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] font-medium whitespace-nowrap hover:opacity-95 transition-opacity"
            >
              {kid.sex === 'Female' ? '♀ ' : kid.sex === 'Male' ? '♂ ' : ''}
              {kid.name} ({kid.tattoo})
            </button>
          ))}
        </div>
      )}

    </>
  );
}
