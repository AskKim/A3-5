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
 * - Native two-finger pinch-to-zoom (`touch-action: none`) + pan & +/- zoom controls (20%–200%)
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
import { isModulePanelOn } from '../../app/moduleHiderIds';
import { formatCompactCarrierDisclosure } from '../../domain/carrierGenetics';
import { buildShowHonorParts } from '../../domain/grandChampionLabel';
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
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { computeZoomAnchor, computeZoomScrollTargets } from '@features/viewport/zoomFocalPoint';

const FounderAndHeritabilityPanel = lazyNamedRoute<
  ComponentProps<typeof import('./../FounderAndHeritabilityPanel')['FounderAndHeritabilityPanel']>
>(() => import('./../FounderAndHeritabilityPanel'), 'FounderAndHeritabilityPanel', 'Founder Analytics');
import type { PedigreeScreenModel } from './pedigreeTypes';

/**
 * PART 2 — FOR AI / DEVELOPERS: the subject picker, generation depth, zoom, photo, flag and dimming controls, the population-conflict alert, the retained soft warning and the ARBA readiness banner. Moved verbatim from `PedigreeScreen`; every value it
 * reads arrives through the Pick below, so the markup and its class names are unchanged.
 */
export type PedigreeControlsPanelProps = Pick<
  PedigreeScreenModel,
  | 'animals'
  | 'coi'
  | 'compact'
  | 'conflictsByAnimalId'
  | 'generations'
  | 'handleOpenBlankTemplateModal'
  | 'handleOpenPrintModal'
  | 'handleSelectRootFromDropdown'
  | 'hasVisibleGenotypes'
  | 'herdById'
  | 'isArbaFlagOverlayActive'
  | 'onChangeGenerations'
  | 'onIgnoreConflicts'
  | 'onOpenAnimalInHerd'
  | 'onRestoreConflictAlert'
  | 'onToggleIncludePhotoOnPedigree'
  | 'printHydrating'
  | 'settings'
  | 'slots'
  | 'speciesProfile'
  | 'subject'
  | 'subjectPrimaryPhoto'
  | 'subjectShowSummary'
  | 'treeAnalysis'
  | 'zoom'
>;

export function PedigreeControlsPanel(props: PedigreeControlsPanelProps) {
  const { animals, coi, compact, conflictsByAnimalId, generations, handleOpenBlankTemplateModal, handleOpenPrintModal, handleSelectRootFromDropdown, hasVisibleGenotypes, herdById, isArbaFlagOverlayActive, onChangeGenerations, onIgnoreConflicts, onOpenAnimalInHerd, onRestoreConflictAlert, onToggleIncludePhotoOnPedigree, printHydrating, settings, slots, speciesProfile, subject, subjectPrimaryPhoto, subjectShowSummary, treeAnalysis, zoom } = props;
  // Live animals first; archived ones keep their place in the picker but are announced by the group
  // label, so the same state is not read twice from the option text.
  const activeAnimals = animals.filter((animal) => !isAnimalArchived(animal));
  const archivedAnimals = animals.filter((animal) => isAnimalArchived(animal));
  const renderSubjectOption = (animal: Animal) => (
    <option key={animal.id} value={animal.id}>
      {animal.name} ({animal.tattoo || 'No ID'}) — {formatSexForSpecies(animal.sex, speciesProfile)}
    </option>
  );
  return (
    <>
      {/* Pedigree Controls Toolbar */}
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="sr-only" htmlFor="pedigree-subject-select">
                Select {speciesProfile.name} Subject
              </label>
              <select
                id="pedigree-subject-select"
                value={subject.id}
                onChange={(e) => handleSelectRootFromDropdown(e.target.value)}
                className="w-full sm:w-auto max-w-full min-w-0 min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm font-medium"
              >
                {activeAnimals.length > 0 && (
                  <optgroup label="Active Herd">{activeAnimals.map(renderSubjectOption)}</optgroup>
                )}
                {archivedAnimals.length > 0 && (
                  <optgroup label="Archived / Pedigree Ancestors">
                    {archivedAnimals.map(renderSubjectOption)}
                  </optgroup>
                )}
              </select>
            </div>

            <div className="space-y-1">
              {(() => {
                const comp = coi ? getPedigreeCompletenessSummary(coi) : null;
                const showShowTerms = settings.showShowBreederTerms !== false;
                return (
                  <>
                    {showShowTerms && (
                    <div className="text-xs font-mono tabular-nums text-[var(--workspace-muted)]">
                      Wright COI:{' '}
                      <strong className="text-[var(--workspace-ink)]">
                        {(coi?.coiPercent ?? 0).toFixed(2)}%
                      </strong>{' '}
                      <span className={coi?.hasPedigreeCycle ? 'text-[var(--workspace-danger)] font-semibold' : ''}>
                        ({coi?.risk.label || 'Outcross'})
                      </span>{' '}
                      · Known 3-Gen: {coi?.knownAncestorsIn3Gen ?? 0}/14
                      {comp ? ` (${comp.percent3Gen}%)` : ''}
                    </div>
                    )}
                    {coi?.hasPedigreeCycle && (
                      <div role="alert" className="text-[11px] font-medium text-[var(--workspace-danger)]">
                        {coi.risk.guidance}
                      </div>
                    )}
                    {comp?.isIncompleteZeroOutcross && (
                      <div className="text-[11px] text-[var(--workspace-muted)]">
                        Incomplete pedigree ({comp.known3Gen}/{comp.max3Gen} 3-gen ancestors recorded) — 0.00% reflects missing ancestry.
                      </div>
                    )}
                    {isModulePanelOn('genetics') &&
                      (() => {
                        const subjCarriers = formatCompactCarrierDisclosure(subject, {
                          herdById,
                          includeLineage: true,
                          includeCleared: true,
                        });
                        if (!subjCarriers && !subject.rufusLevel) return null;
                        return (
                          <div className="text-[11px] font-medium text-[var(--workspace-terracotta)]">
                            {subject.rufusLevel ? `Rufus: ${subject.rufusLevel}` : ''}
                            {subject.rufusLevel && subjCarriers ? ' · ' : ''}
                            {subjCarriers ? `Carrier Disclosures: ${subjCarriers}` : ''}
                          </div>
                        );
                      })()}
                    {subjectShowSummary &&
                      (subjectShowSummary.effectiveLegs > 0 ||
                        subjectShowSummary.showsEntered > 0 ||
                        Boolean(subjectShowSummary.awardsSummaryText) ||
                        subjectShowSummary.totalPoints > 0 ||
                        subjectShowSummary.eLegAttachments.length > 0) && (
                        <div className="text-[11px] font-mono text-[var(--workspace-sage)] font-medium">
                          Show Honors:{' '}
                          {
                            // One GC token per line: a stored `GC-NZR-201` prints as `GC #NZR-201`,
                            // never as `GC #GC-NZR-201`.
                            buildShowHonorParts({
                              grandChampionNumber: subject.grandChampionNumber,
                              shortLabel: subjectShowSummary.gcProgress.shortLabel,
                            }).legsLabel
                          }
                          {subjectShowSummary.awardsSummaryText
                            ? ` · ${subjectShowSummary.awardsSummaryText}`
                            : ''}
                          {subjectShowSummary.totalPoints > 0
                            ? ` · ${subjectShowSummary.totalPoints} pts`
                            : ''}
                          {subjectShowSummary.eLegAttachments.length > 0
                            ? ` · ${subjectShowSummary.eLegAttachments.length} E-Leg${
                                subjectShowSummary.eLegAttachments.length === 1 ? '' : 's'
                              }`
                            : ''}
                        </div>
                      )}
                  </>
                );
              })()}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center p-0.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
              {([3, 4, 5, 6, 7, 8] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  aria-pressed={generations === g}
                  onClick={() => onChangeGenerations(g)}
                  className={`min-h-[34px] px-2.5 sm:px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                    generations === g
                      ? 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]'
                      : 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                  }`}
                >
                  {g} Gen
                </button>
              ))}
            </div>

            {generations >= 5 && (
              <button
                type="button"
                onClick={() => onChangeGenerations(3)}
                title="Switch back to compact 3-generation view to reduce mobile memory load"
                className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-[11px] font-medium text-[var(--workspace-muted)] whitespace-nowrap"
              >
                Use 3-Gen (Lighter)
              </button>
            )}

            <button
              type="button"
              disabled={printHydrating}
              aria-busy={printHydrating}
              onClick={() => void handleOpenPrintModal('formal_certificate')}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-65"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              {printHydrating ? 'Loading Ancestors...' : 'Export .HTM / Print PDF'}
            </button>
            {isAppRouteEnabled('pedigree-cards') && (
              <button
                type="button"
                disabled={printHydrating}
                onClick={() => void handleOpenPrintModal('shareable_card')}
                title="Open lightweight mobile-ready standalone .HTML pedigree card for easy sharing"
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-65"
              >
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                Share Card
              </button>
            )}
            <button
              type="button"
              onClick={handleOpenBlankTemplateModal}
              title="Generate a clean blank write-in pedigree template for printing or .HTM / PDF export"
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Blank Template
            </button>
            <ColorGeneticsNotice compact />
          </div>
        </div>

        {generations >= 6 && (
          <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-3 py-2 text-[11px] text-[var(--workspace-muted)]">
            <strong className="text-[var(--workspace-ink)]">On-Demand {generations}-Gen Mode:</strong>{' '}
            Gen 4–{generations} branches expand lazily inside the tree to keep mobile memory light.
            Download .PDF builds a legible multi-page US Letter chart ({generations <= 7 ? '2 sheets: Sire & Dam lines' : '4 sheets: one per Grandparent quadrant'}).
          </div>
        )}

        {/* Pedigree Subject / Tree Conflict Alert or Retained Soft Warning */}
        {(() => {
          const subjectConflict = conflictsByAnimalId.get(subject.id);
          const treeUniqueConflicts = Array.from(
            new Map(
              slots
                .map((sl) => sl.animal)
                .filter((an): an is Animal => Boolean(an))
                .map((an) => [an.id, conflictsByAnimalId.get(an.id)] as const)
                .filter(([, sum]) => Boolean(sum?.hasAnyConflict))
            ).entries()
          );

          if (!subjectConflict?.hasAnyConflict && treeUniqueConflicts.length === 0) {
            return null;
          }

          const hasUrgent =
            Boolean(subjectConflict?.hasActiveConflict) ||
            treeUniqueConflicts.some(([, sum]) => Boolean(sum?.hasActiveConflict));

          return (
            <div
              role={hasUrgent ? 'alert' : 'status'}
              className={`rounded-xl border px-3.5 py-2.5 text-xs flex flex-wrap items-start justify-between gap-2.5 ${
                hasUrgent
                  ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)] text-[var(--workspace-ink)]'
                  : 'bg-[var(--workspace-canvas)] border-[var(--workspace-terracotta)]/55 text-[var(--workspace-ink)]'
              }`}
            >
              <div className="flex items-start gap-2 min-w-0 flex-1">
                {hasUrgent ? (
                  <ShieldAlert
                    className="w-4 h-4 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertTriangle
                    className="w-4 h-4 text-[var(--workspace-terracotta)]/85 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <div className="space-y-0.5 min-w-0">
                  <div className="font-semibold">
                    {subjectConflict?.hasActiveConflict
                      ? `Pedigree Conflict Alert for ${subject.name}`
                      : subjectConflict?.isIgnoredWithSoftWarning
                      ? `Soft Warning (Conflict Ignored) — ${subject.name}`
                      : `Pedigree Tree Notices (${treeUniqueConflicts.length} conflicted ancestor${treeUniqueConflicts.length === 1 ? '' : 's'})`}
                  </div>
                  {subjectConflict?.hasAnyConflict ? (
                    <div className="text-[11px] text-[var(--workspace-muted)]">
                      {subjectConflict.headlineReasons.join(' · ')}
                      {subjectConflict.isIgnoredWithSoftWarning
                        ? ' (Alert ignored; soft warning stays visible until resolved.)'
                        : ''}
                    </div>
                  ) : (
                    <div className="text-[11px] text-[var(--workspace-muted)]">
                      Highlighted cards in this chart have duplicate IDs/tattoos or parent sex mismatches.
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 max-w-full">
                <button
                  type="button"
                  onClick={() => onOpenAnimalInHerd(subject.id)}
                  className="min-h-[30px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)]"
                >
                  Open Profile in Herd
                </button>
                {subjectConflict?.hasActiveConflict && onIgnoreConflicts && (
                  <button
                    type="button"
                    onClick={() => onIgnoreConflicts(subject.id, subjectConflict.activeKinds)}
                    className="min-h-[30px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)]"
                  >
                    Ignore Conflict
                  </button>
                )}
                {subjectConflict?.isIgnoredWithSoftWarning && onRestoreConflictAlert && (
                  <button
                    type="button"
                    onClick={() => onRestoreConflictAlert(subject.id)}
                    className="min-h-[30px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    Re-enable Alert
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {/* ARBA Registration Readiness Summary Banner */}
        {settings.showShowBreederTerms !== false &&
          isArbaFlagOverlayActive &&
          treeAnalysis &&
          treeAnalysis.blockingNodeCount > 0 && (
          <div
            role="status"
            className="rounded-xl border border-[var(--workspace-danger)]/75 bg-[var(--workspace-danger)]/8 px-3.5 py-2.5 text-xs flex flex-wrap items-start justify-between gap-2.5"
          >
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <AlertTriangle
                className="w-4 h-4 text-[var(--workspace-danger)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-0.5 min-w-0">
                <div className="font-semibold text-[var(--workspace-ink)]">
                  ARBA Registration Blockers Detected ({treeAnalysis.blockingNodeCount} 3-gen{' '}
                  {treeAnalysis.blockingNodeCount === 1 ? 'node' : 'nodes'})
                </div>
                {/* The heading names ARBA; this sentence says what to do about it. */}
                <div className="text-[11px] text-[var(--workspace-muted)]">
                  A blank or incomplete ancestor stops an ARBA-registered litter. Fill the red boxes to clear it.
                </div>
                {treeAnalysis.subjectRegistration?.isBlocking && (
                  <div className="text-[11px] text-[var(--workspace-danger)] font-medium">
                    Subject ({subject.name}):{' '}
                    {treeAnalysis.subjectRegistration.deficiencies.map((d) => d.label).join(' · ')}
                  </div>
                )}
                <div className="text-[11px] text-[var(--workspace-muted)]">
                  {treeAnalysis.blockingAnimalNodeCount >
                  (treeAnalysis.subjectRegistration?.isBlocking ? 1 : 0)
                    ? `${
                        treeAnalysis.blockingAnimalNodeCount -
                        (treeAnalysis.subjectRegistration?.isBlocking ? 1 : 0)
                      } recorded 3-gen ancestor${
                        treeAnalysis.blockingAnimalNodeCount -
                          (treeAnalysis.subjectRegistration?.isBlocking ? 1 : 0) ===
                        1
                          ? ''
                          : 's'
                      } missing required ARBA fields`
                    : ''}
                  {treeAnalysis.blockingAnimalNodeCount >
                    (treeAnalysis.subjectRegistration?.isBlocking ? 1 : 0) &&
                  treeAnalysis.missingAncestorSlotCount > 0
                    ? ' · '
                    : ''}
                  {treeAnalysis.missingAncestorSlotCount > 0
                    ? `${treeAnalysis.missingAncestorSlotCount} missing Gen 1–3 ancestor slot${
                        treeAnalysis.missingAncestorSlotCount === 1 ? '' : 's'
                      } highlighted in red below`
                    : ''}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenAnimalInHerd(subject.id)}
              className="min-h-[30px] px-2.5 py-1 rounded-lg border border-[var(--workspace-danger)]/60 bg-[var(--workspace-surface)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)] shrink-0"
            >
              Edit Subject Fields
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--workspace-muted)] border-t border-[var(--workspace-border)] pt-2.5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {hasVisibleGenotypes && isModulePanelOn('genetics') && (
              <AlleleProvenanceLegend compact />
            )}
          </div>
          {subjectPrimaryPhoto && (
            <label className="inline-flex items-center gap-2 cursor-pointer text-[var(--workspace-ink)] font-medium">
              <input
                type="checkbox"
                checked={Boolean(settings.includePhotoOnPedigree)}
                onChange={(e) => onToggleIncludePhotoOnPedigree(e.target.checked)}
              />
              <span>Include primary photo on .HTM / PDF export</span>
            </label>
          )}
        </div>
      </div>

    </>
  );
}
