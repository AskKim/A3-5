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
 * PART 2 — FOR AI / DEVELOPERS: the blank-template print preview modal (generation and farm-header options) plus its PDF download. Moved verbatim from `PedigreeScreen`; every value it
 * reads arrives through the Pick below, so the markup and its class names are unchanged.
 */
export type BlankTemplatePrintPreviewProps = Pick<
  PedigreeScreenModel,
  | 'blankTemplateOptions'
  | 'generations'
  | 'onUpdateBreederLogo'
  | 'pedigreePrintOptions'
  | 'setBlankTemplateOptions'
  | 'setPedigreePrintOptions'
  | 'setShowBlankTemplateModal'
  | 'settings'
  | 'showBlankTemplateModal'
  | 'speciesProfile'
>;

export function BlankTemplatePrintPreview(props: BlankTemplatePrintPreviewProps) {
  const { blankTemplateOptions, generations, onUpdateBreederLogo, pedigreePrintOptions, setBlankTemplateOptions, setPedigreePrintOptions, setShowBlankTemplateModal, settings, showBlankTemplateModal, speciesProfile } = props;

  const blankTemplateModalEl = showBlankTemplateModal ? (() => {
    const effectiveContactLine =
      pedigreePrintOptions.breederContactLine || buildDefaultBreederContactLine(settings);
    const blankOptionsPayload = {
      generations: blankTemplateOptions.generations,
      includeFarmHeader: blankTemplateOptions.includeFarmHeader,
      orientation: pedigreePrintOptions.orientation,
      colorPreset: pedigreePrintOptions.colorPreset,
      borderStyle: pedigreePrintOptions.borderStyle,
      breederContactLine: effectiveContactLine,
      showBreederLogo: pedigreePrintOptions.showBreederLogo,
      breederLogoDataUrl: pedigreePrintOptions.breederLogoDataUrl,
      speciesName: speciesProfile.name,
    };
    const blankFilename = buildBlankPedigreeTemplateFileName(
      blankTemplateOptions.generations,
      speciesProfile.name
    );
    return (
      <PrintPreviewModal
        title={`Blank ${blankTemplateOptions.generations}-Generation Pedigree Template — ${speciesProfile.name}`}
        filename={blankFilename}
        htmlContent={generateBlankPedigreeHtml(settings, blankOptionsPayload, speciesProfile)}
        pedigreePrintOptions={pedigreePrintOptions}
        onChangePedigreePrintOptions={setPedigreePrintOptions}
        breederLogoDataUrl={settings.breederLogoDataUrl}
        onUpdateBreederLogo={onUpdateBreederLogo}
        onDownloadPdf={async () => {
          const { buildAndDownloadBlankPedigreePdf } = await import('../../app/pedigreePdfActions');
          await buildAndDownloadBlankPedigreePdf({
            settings,
            speciesProfile,
            options: blankOptionsPayload,
            pdfFilename: `${blankFilename.replace(/\.html?$/i, '')}.pdf`,
          });
        }}
        extraToolbarContent={
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-[var(--workspace-muted)] font-medium">Generations:</span>
              <div className="inline-flex items-center p-0.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]">
                {([3, 4, 5, 6] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={blankTemplateOptions.generations === g}
                    onClick={() =>
                      setBlankTemplateOptions((prev) => ({ ...prev, generations: g }))
                    }
                    className={`min-h-[28px] px-2 py-0.5 rounded-md text-xs font-medium ${
                      blankTemplateOptions.generations === g
                        ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                        : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                    }`}
                  >
                    {g}G
                  </button>
                ))}
              </div>
            </div>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--workspace-ink)] font-medium">
              <input
                type="checkbox"
                checked={blankTemplateOptions.includeFarmHeader}
                onChange={(e) =>
                  setBlankTemplateOptions((prev) => ({
                    ...prev,
                    includeFarmHeader: e.target.checked,
                  }))
                }
                className="accent-[var(--workspace-sage)]"
              />
              <span>Include farm / breeder header</span>
            </label>
          </div>
        }
        onClose={() => setShowBlankTemplateModal(false)}
      />
    );
  })() : null;

  return <>{blankTemplateModalEl}</>;
}
