/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The scrollable pinch-to-zoom Bezier canvas — node cards, genotype and flag overlays, connector paths, branch expanders, the lazy-loading skeletons and the subject card.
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

import { AlertTriangle, Plus } from 'lucide-react';

import { isModulePanelOn } from '../../app/moduleHiderIds';
import { formatCompactCarrierDisclosure } from '../../domain/carrierGenetics';
import { formatGenotypeArray } from '../../domain/geneticsEngine';
import {
  formatSexForSpecies,
  formatWeight,
  resolveSpeciesWeightUnit,
} from '../../domain/models';

import { ColoredGenotypeDisplay } from './../ColoredGenotypeDisplay';
import type { PedigreeScreenModel } from './pedigreeTypes';

/**
 * PART 2 — FOR AI / DEVELOPERS: the scrollable pinch-to-zoom Bezier canvas — node cards, genotype and flag overlays, connector paths, branch expanders, the lazy-loading skeletons and the subject card. Moved verbatim from `PedigreeScreen`; every value it
 * reads arrives through the Pick below, so the markup and its class names are unchanged.
 */
export type PedigreeCanvasProps = Pick<
  PedigreeScreenModel,
  | 'applyZoomCentered'
  | 'branchViewport'
  | 'branchesWithKnownGen4'
  | 'canvasHeight'
  | 'canvasWidth'
  | 'cardHeight'
  | 'cardWidth'
  | 'compact'
  | 'conflictsByAnimalId'
  | 'connectorPaths'
  | 'dimUniqueAncestors'
  | 'expandedGen3Branches'
  | 'drawnGenerations'
  | 'handleDrillToAnimal'
  | 'handleExpandBranchesBatch'
  | 'handleFitTreeWidth'
  | 'handleViewportKeyDown'
  | 'herdById'
  | 'isArbaFlagOverlayActive'
  | 'isConvergenceDimmingActive'
  | 'loadingGen3Branches'
  | 'nodeCoords'
  | 'onOpenAnimalInHerd'
  | 'provenanceByAnimalId'
  | 'setDimUniqueAncestors'
  | 'setExpandedGen3Branches'
  | 'setIncludeArchivedInLink'
  | 'setLinkSearchQuery'
  | 'setLinkingSlot'
  | 'setShowRegistrationFlags'
  | 'settings'
  | 'showRegistrationFlags'
  | 'sizerRef'
  | 'slots'
  | 'speciesProfile'
  | 'stageRef'
  | 'subject'
  | 'toggleGen3Branch'
  | 'treeAnalysis'
  | 'viewportRef'
  | 'zoom'
  | 'zoomLabelRef'
  | 'zoomRef'
>;

type VisibleSlot = PedigreeCanvasProps['branchViewport']['visibleSlots'][number];
type BranchSummary = PedigreeCanvasProps['branchViewport']['branchSummaries'] extends Map<string, infer V> ? V : never;

export function renderPedigreeCanvasCard(
  props: PedigreeCanvasProps,
  slot: VisibleSlot,
  style: { left: string; top: string; width: string; height: string }
) {
  const { compact, conflictsByAnimalId, drawnGenerations, handleDrillToAnimal, herdById, isArbaFlagOverlayActive, isConvergenceDimmingActive, onOpenAnimalInHerd, provenanceByAnimalId, setIncludeArchivedInLink, setLinkSearchQuery, setLinkingSlot, settings, speciesProfile, treeAnalysis } = props;
      const slotKey = `${slot.generation}:${slot.slotIndex}`;
    const a = slot.animal;
    const isSubject = slot.generation === 0;
    const isLinebred = slot.occurrenceCount > 1;
    const isMaleSlot = slot.expectedSex === 'Male';
    const canLinkMissing = !a && Boolean(slot.childAnimalId);
    const nodeConflict = a ? conflictsByAnimalId.get(a.id) : undefined;
    const hasUrgentConflict = Boolean(nodeConflict?.hasActiveConflict);
    const hasSoftConflict = Boolean(nodeConflict?.isIgnoredWithSoftWarning);
    const regStatus = isArbaFlagOverlayActive
      ? treeAnalysis?.registrationBySlotKey.get(slotKey)
      : undefined;
    const hasRegBlocker = Boolean(regStatus?.isBlocking);
    const isDimmedUnique = Boolean(
      isConvergenceDimmingActive && a && !isSubject && !isLinebred
    );
    // Even slot indexes are the sire line, odd indexes the dam line (see the connector paths).
    const relationLabel = slot.generation === 0 ? null : isMaleSlot ? 'Sire' : 'Dam';
    const relationClass = isMaleSlot
      ? 'text-[var(--workspace-slate)]'
      : 'text-[var(--workspace-terracotta)]';
    const geneticsOn = a ? isModulePanelOn('genetics') : false;
    const hasGenoText = Boolean(
      a && geneticsOn && (a.genotypeRaw || formatGenotypeArray(a.genotype))
    );
    const fullDetailLine = a
      ? `${a.tattoo || 'No ID'} · ${a.variety || a.breed || 'No variety'}${
          a.weightGrams > 0
            ? ` · ${formatWeight(a.weightGrams, resolveSpeciesWeightUnit(speciesProfile, settings))}`
            : ''
        }`
      : '';
    const genotypeOrRegText = a
      ? hasGenoText
        ? a.genotypeRaw || formatGenotypeArray(a.genotype)
        : a.registrationNumber || ''
      : '';
    const compactDetailText = a
      ? `${a.tattoo || formatSexForSpecies(a.sex, speciesProfile)}${
          drawnGenerations === 5 && (a.variety || a.breed)
            ? ` · ${a.variety || a.breed}`
            : ''
        }`
      : '';
    // Compact cards beyond 4 generations keep one line; the title holds the full detail line
    // and the full genotype or registration text.
    const compactHoverTitle =
      compact && a
        ? [a.name, fullDetailLine, genotypeOrRegText].filter(Boolean).join(' — ')
        : undefined;

    return (
      <div
        key={slotKey}
        title={compactHoverTitle}
        data-dimmed-unique={isDimmedUnique ? 'true' : undefined}
        data-arba-blocked={hasRegBlocker ? 'true' : undefined}
        data-pedigree-generation={slot.generation}
        style={style}
        className={`ped-card absolute flex flex-col justify-between rounded-xl border ${
          compact ? 'ped-compact px-2 py-1' : 'px-3 py-2'
        } transition-all ${
          a
            ? hasRegBlocker
              ? `bg-[var(--workspace-danger)]/10 border-[var(--workspace-danger)] border-[1.5px]${
                  isDimmedUnique ? ' opacity-85' : ''
                }`
              : hasUrgentConflict
              ? 'bg-[var(--workspace-terracotta-tint)]/75 border-[var(--workspace-terracotta)] border-[1.5px]'
              : hasSoftConflict
              ? 'bg-[var(--workspace-canvas)] border-[var(--workspace-terracotta)]/70 border-dashed border-[1.5px]'
              : isSubject || isLinebred
              ? 'bg-[var(--workspace-sage-tint)]/75 border-[var(--workspace-sage)] border-[1.5px]'
              : isDimmedUnique
              ? 'bg-[var(--workspace-subtle)]/55 border-[var(--workspace-border)]/75 opacity-55 grayscale-[70%]'
              : 'bg-[var(--workspace-canvas)] border-[var(--workspace-border)]'
            : hasRegBlocker
            ? 'bg-[var(--workspace-danger)]/8 border-dashed border-[var(--workspace-danger)] border-[1.5px]'
            : 'bg-[var(--workspace-canvas)]/65 dark:bg-[var(--workspace-subtle)]/75 border-dashed border-[var(--workspace-border)] dark:border-[var(--workspace-muted)]/60'
        }`}
      >
        {a ? (() => {
          const fullCarrier = geneticsOn
            ? formatCompactCarrierDisclosure(a, {
                herdById,
                includeCleared: true,
              })
            : '';
          const cardCarrier = geneticsOn
            ? formatCompactCarrierDisclosure(a, {
                herdById,
                includeCleared: true,
                ultraCompact: compact,
                maxItemsPerGroup: compact ? 2 : 3,
              })
            : '';
          const animalProvenance = provenanceByAnimalId.get(a.id);
          const regDeficiencies = hasRegBlocker && regStatus ? regStatus.deficiencies : [];
          const regKnown3GenLabel = regDeficiencies
            .find((d) => d.code === 'incomplete_3gen_lineage')
            ?.shortLabel.replace(/^3-Gen\s+/, '3-Gen: ');
          const regMissingLabels = regDeficiencies
            .filter((d) => d.code !== 'incomplete_3gen_lineage')
            .map((d) => d.shortLabel);
          const regShortList = [
            regKnown3GenLabel ? `Known ${regKnown3GenLabel}` : '',
            regMissingLabels.length > 0 ? `Missing: ${regMissingLabels.join(', ')}` : '',
          ]
            .filter(Boolean)
            .join(', ');
          const nameTitle = [
            a.name,
            hasRegBlocker && regStatus ? regStatus.summaryText : '',
            nodeConflict?.hasAnyConflict
              ? nodeConflict.headlineReasons.join('; ')
              : '',
            isDimmedUnique ? 'Unique (non-convergent) ancestor' : '',
            !hasRegBlocker && !nodeConflict?.hasAnyConflict
              ? 'Click to focus'
              : '',
            compact ? fullDetailLine : '',
            compact ? genotypeOrRegText : '',
          ]
            .filter(Boolean)
            .join(' — ');
          return (
            <>
              <div className="ped-top flex items-center justify-between gap-1 min-w-0">
                {!compact && relationLabel && (
                  <span className={`ped-rel shrink-0 text-[9.5px] font-semibold ${relationClass}`}>
                    {relationLabel}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() =>
                    slot.generation === 0
                      ? onOpenAnimalInHerd(a.id)
                      : handleDrillToAnimal(a.id)
                  }
                  onFocus={(e) =>
                    e.currentTarget.scrollIntoView?.({
                      block: 'nearest',
                      inline: 'nearest',
                    })
                  }
                  className={`ped-name font-semibold text-left hover:underline rounded inline-flex items-center min-w-0 flex-1 min-h-[24px] leading-tight whitespace-normal break-words focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--workspace-sage)] ${
                    compact ? 'text-[10.5px] leading-tight' : 'text-xs'
                  }`}
                  title={nameTitle}
                >
                  {a.name}
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  {hasRegBlocker && regStatus && (
                    <span
                      title={regStatus.summaryText}
                      className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-[var(--workspace-danger)]"
                    >
                      <AlertTriangle className="w-2.5 h-2.5" aria-hidden="true" />
                      {!compact ? 'ARBA' : 'Reg!'}
                    </span>
                  )}
                  {nodeConflict?.hasAnyConflict && (
                    <span
                      title={nodeConflict.headlineReasons.join('; ')}
                      className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-[var(--workspace-terracotta)]"
                    >
                      <AlertTriangle className="w-2.5 h-2.5" aria-hidden="true" />
                      {!compact && (hasUrgentConflict ? 'Conflict' : 'Soft Warn')}
                    </span>
                  )}
                  {isLinebred && (
                    <span className="font-mono text-[9.5px] font-semibold text-[var(--workspace-sage)]">
                      {slot.occurrenceCount}×
                    </span>
                  )}
                </div>
              </div>

              {!compact ? (
                <>
                  <div className="ped-id text-[11px] text-[var(--workspace-muted)] font-mono whitespace-normal break-words leading-tight">
                    {fullDetailLine}
                  </div>

                  {hasRegBlocker && regStatus && (
                    <div
                      title={regStatus.summaryText}
                      className="text-[9.5px] font-semibold text-[var(--workspace-danger)] whitespace-normal break-words leading-tight"
                    >
                      {regShortList}
                    </div>
                  )}

                  {cardCarrier && !hasRegBlocker && (
                    <div
                      title={fullCarrier}
                      className="text-[10px] font-medium text-[var(--workspace-terracotta)] whitespace-normal break-words leading-tight"
                    >
                      {cardCarrier}
                    </div>
                  )}

                  <div className="ped-bottom flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10px] text-[var(--workspace-muted)]">
                    <span
                      className={
                        a.sex === 'Male'
                          ? 'text-[var(--workspace-slate)] font-medium shrink-0'
                          : isSubject || isLinebred
                          ? 'text-[var(--workspace-ink)] font-medium shrink-0'
                          : 'text-[var(--workspace-terracotta)] font-medium shrink-0'
                      }
                    >
                      {formatSexForSpecies(a.sex, speciesProfile)}
                    </span>
                    <span
                      className="font-mono whitespace-normal break-words min-w-0 text-right"
                      title={genotypeOrRegText || undefined}
                    >
                      {hasGenoText ? (
                        <ColoredGenotypeDisplay
                          provenance={animalProvenance}
                          fallbackText={a.genotypeRaw || formatGenotypeArray(a.genotype)}
                          compact
                        />
                      ) : (
                        a.registrationNumber
                      )}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div
                    title={compactDetailText}
                    className="ped-id text-[9.5px] text-[var(--workspace-muted)] font-mono truncate leading-tight"
                  >
                    {compactDetailText}
                  </div>
                  {hasRegBlocker && regStatus ? (
                    <div
                      title={regStatus.summaryText}
                      className="text-[8.5px] font-semibold text-[var(--workspace-danger)] truncate leading-none"
                    >
                      {regShortList}
                    </div>
                  ) : (
                    cardCarrier && (
                      <div
                        title={fullCarrier}
                        className="text-[8.5px] font-medium text-[var(--workspace-terracotta)] truncate leading-none"
                      >
                        {cardCarrier}
                      </div>
                    )
                  )}
                </>
              )}
            </>
          );
        })() : (
          <div
            title={hasRegBlocker && regStatus ? regStatus.summaryText : undefined}
            className={`h-full flex items-center justify-between gap-1.5 ${
              hasRegBlocker
                ? 'text-[var(--workspace-danger)]'
                : 'text-[var(--workspace-muted)] dark:text-[var(--workspace-ink)]/85'
            } ${compact ? 'text-[10px]' : 'text-xs'}`}
          >
            <div className="min-w-0">
              {!compact && relationLabel && (
                <div className={`text-[9.5px] font-semibold ${relationClass}`}>
                  {relationLabel}
                </div>
              )}
              <div className="whitespace-normal break-words font-medium">
                {compact
                  ? 'Unknown'
                  : `Unknown ${isMaleSlot ? speciesProfile.maleLabel : speciesProfile.femaleLabel}`}
              </div>
              {!compact && hasRegBlocker && (
                <div className="text-[9.5px] font-semibold text-[var(--workspace-danger)] whitespace-normal break-words">
                  Needed for 3-gen ARBA reg
                </div>
              )}
            </div>
            {canLinkMissing && (
              <button
                type="button"
                onClick={() => {
                  setIncludeArchivedInLink(false);
                  setLinkSearchQuery('');
                  setLinkingSlot(slot);
                }}
                onFocus={(e) =>
                  e.currentTarget.scrollIntoView?.({
                    block: 'nearest',
                    inline: 'nearest',
                  })
                }
                aria-label={`Link missing ${
                  isMaleSlot ? speciesProfile.maleLabel : speciesProfile.femaleLabel
                } for slot ${slot.generation}-${slot.slotIndex + 1}`}
                className={`rounded-md border border-[var(--workspace-border)] dark:border-[var(--workspace-muted)]/60 bg-[var(--workspace-surface)] dark:bg-[var(--workspace-canvas)] font-medium text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--workspace-sage)] inline-flex items-center gap-0.5 shrink-0 ${
                  compact ? 'px-1.5 py-0.5 text-[9.5px]' : 'min-h-[30px] px-2 py-1 text-[11px]'
                }`}
              >
                <Plus className="w-2.5 h-2.5" aria-hidden="true" />
                Link
              </button>
            )}
          </div>
        )}
      </div>
    );
}

export function renderBranchToggle(
  props: PedigreeCanvasProps,
  summary: BranchSummary,
  style?: { left: string; top: string }
) {
  const { loadingGen3Branches, nodeCoords, toggleGen3Branch } = props;
    const g3Box = nodeCoords.get(summary.slotKey);
    if (!g3Box) return null;
    const g3Name = g3Box.slot.animal?.name || g3Box.slot.roleLabel;
    const isBranchLoading = loadingGen3Branches.has(summary.branchIndex);
    return (
      <button
        key={`branch-toggle-${summary.branchIndex}`}
        type="button"
        aria-expanded={summary.isExpanded}
        aria-busy={isBranchLoading}
        onClick={() => toggleGen3Branch(summary.branchIndex)}
        onFocus={(e) =>
          e.currentTarget.scrollIntoView?.({
            block: 'nearest',
            inline: 'nearest',
          })
        }
        title={summary.isExpanded ? 'Collapse branch' : 'Expand branch'}
        aria-label={
          summary.isExpanded
            ? `Collapse generation 4 plus ancestors for ${g3Name}`
            : `Expand generation 4 plus ancestors for ${g3Name}${
                summary.hasKnownAncestors ? ': known ancestors' : ''
              }`
        }
        style={style}
        className={`${
          style ? 'absolute' : 'relative self-start'
        } h-[28px] px-2 rounded-lg border text-[10px] font-semibold font-mono whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--workspace-sage)] ${
          summary.isExpanded
            ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-transparent'
            : summary.hasKnownAncestors
            ? 'bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)] border-[var(--workspace-sage)] hover:opacity-90'
            : 'bg-[var(--workspace-surface)] text-[var(--workspace-muted)] border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)]'
        }`}
      >
        {isBranchLoading
          ? 'Loading...'
          : summary.isExpanded
          ? 'Hide −'
          : summary.hiddenKnownAncestors > 0
          ? `+${summary.hiddenKnownAncestors} known`
          : summary.hasKnownAncestors
          ? '+ Gen 4+'
          : `+${summary.hiddenTotalSlots}`}
      </button>
    );
}
