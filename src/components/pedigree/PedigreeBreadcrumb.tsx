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
 * PART 2 — FOR AI / DEVELOPERS: the back button and trail of previously explored subjects below the canvas. Moved verbatim from `PedigreeScreen`; every value it
 * reads arrives through the Pick below, so the markup and its class names are unchanged.
 */
export type PedigreeBreadcrumbProps = Pick<
  PedigreeScreenModel,
  | 'handleJumpToHistoryIndex'
  | 'historyAnimals'
>;

export function PedigreeBreadcrumb(props: PedigreeBreadcrumbProps) {
  const { handleJumpToHistoryIndex, historyAnimals } = props;
  return (
    <>
      {/* Pedigree Navigation Breadcrumb Below Preview */}
      {historyAnimals.length > 1 && (
        <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl px-4 py-3 flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => handleJumpToHistoryIndex(historyAnimals.length - 2)}
            className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back
          </button>

          <nav
            aria-label="Pedigree trail"
            className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--workspace-muted)] min-w-0"
          >
            {historyAnimals.map((entry, idx) => {
              const isLast = idx === historyAnimals.length - 1;
              return (
                <React.Fragment key={`${entry.id}-${idx}`}>
                  {idx > 0 && (
                    <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" aria-hidden="true" />
                  )}
                  {isLast ? (
                    <span className="font-semibold text-[var(--workspace-ink)] truncate max-w-[180px]">
                      {entry.name}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleJumpToHistoryIndex(idx)}
                      className={`min-h-[30px] px-2.5 py-1 rounded-lg border transition-colors truncate max-w-[180px] ${
                        idx === 0
                          ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)]/50 text-[var(--workspace-ink)] font-semibold hover:opacity-90'
                          : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)] text-[var(--workspace-ink)] font-medium hover:bg-[var(--workspace-subtle)]'
                      }`}
                    >
                      {entry.name}
                    </button>
                  )}
                </React.Fragment>
              );
            })}
          </nav>
        </div>
      )}

    </>
  );
}
