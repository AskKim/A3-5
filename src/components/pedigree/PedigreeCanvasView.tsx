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

import { ZoomIn, ZoomOut } from 'lucide-react';

import { buildShowHonorParts } from '../../domain/grandChampionLabel';

import { LinebreedingMap } from '../LinebreedingMap';

import { MAX_TREE_ZOOM, MIN_FIT_TREE_ZOOM, MIN_TREE_ZOOM, pedigreeGenerationLabel } from './pedigreeTypes';
import {
  renderBranchToggle,
  renderPedigreeCanvasCard,
} from './PedigreeCanvasCard';
import type { PedigreeCanvasProps } from './PedigreeCanvasCard';

const SHARED_CLASS_1 = 'min-h-[34px] min-w-[34px] rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center';
const SHARED_CLASS_2 = 'border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-muted)] hover:bg-[var(--workspace-subtle)]';
const SHARED_CLASS_3 = 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)] text-[var(--workspace-ink)] font-semibold';
const SHARED_CLASS_4 = 'text-[11px] font-mono tabular-nums text-[var(--workspace-muted)]';
const SHARED_CLASS_5 = 'inline-flex items-center gap-1.5';

export function PedigreeCanvas(props: PedigreeCanvasProps) {
  const { applyZoomCentered, branchViewport, branchesWithKnownGen4, canvasHeight, canvasWidth, cardHeight, cardWidth, compact, connectorPaths, dimUniqueAncestors, expandedGen3Branches, drawnGenerations, handleExpandBranchesBatch, handleFitTreeWidth, handleViewportKeyDown, isConvergenceDimmingActive, nodeCoords, setDimUniqueAncestors, setExpandedGen3Branches, setShowRegistrationFlags, showRegistrationFlags, sizerRef, slots, stageRef, subject, treeAnalysis, viewportRef, zoom, zoomLabelRef, zoomRef } = props;
  // The printed pedigree's own helper, so the subject line and the paper agree on the wording.
  const subjectGcEntry = buildShowHonorParts({
    grandChampionNumber: subject.grandChampionNumber,
  }).gcEntry;
  const foldedBranches = Array.from(branchViewport.branchSummaries.values()).filter(
    (summary) => !summary.isExpanded && summary.hiddenTotalSlots > 0
  ).length;

  return (
    <>
      <LinebreedingMap
        slots={slots}
        nodeCoords={nodeCoords}
        stageRef={stageRef}
        cardWidth={cardWidth}
        cardHeight={cardHeight}
      />
      {/* Scrollable Pinch-to-Zoom & Pan Bezier Pedigree Canvas */}
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl overflow-hidden">
        <div className="px-3 sm:px-4 py-2 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/55 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="text-xs font-medium text-[var(--workspace-muted)] break-words whitespace-normal">
              {subject.name} ·{' '}
              {drawnGenerations >= 4 && branchViewport.hiddenSlotsCount > 0 && expandedGen3Branches.size === 0
                ? `Target ${drawnGenerations}-Gen (showing 3-Gen)`
                : `${drawnGenerations}-Gen`}
            </span>
            {/* One row, one value, from the same helper the printed pedigree uses; empty when no GC. */}
            {subjectGcEntry && (
              <span className={SHARED_CLASS_4}>
                {subjectGcEntry}
              </span>
            )}
            {drawnGenerations >= 4 && (
              <>
                <span className={SHARED_CLASS_4}>
                  ({branchViewport.visibleSlotsCount}/{branchViewport.totalSlotsCount} cards rendered
                  {branchViewport.hiddenKnownAncestorsCount > 0
                    ? ` · ${branchViewport.hiddenKnownAncestorsCount} hidden known`
                    : ''}
                  )
                </span>
                {branchesWithKnownGen4.length > 0 && expandedGen3Branches.size < branchesWithKnownGen4.length && (
                  <button
                    type="button"
                    onClick={() => handleExpandBranchesBatch(branchesWithKnownGen4)}
                    className="min-h-[30px] px-2.5 py-1 rounded-lg border border-[var(--workspace-sage)]/55 bg-[var(--workspace-sage-tint)] text-[11px] font-semibold text-[var(--workspace-ink)] hover:opacity-90 whitespace-nowrap pbtn"
                  >
                    Expand Known Gen 4+ ({branchesWithKnownGen4.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (expandedGen3Branches.size === 8) {
                      setExpandedGen3Branches(new Set());
                    } else {
                      handleExpandBranchesBatch([0, 1, 2, 3, 4, 5, 6, 7]);
                    }
                  }}
                  className="min-h-[30px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-medium whitespace-nowrap pbtn"
                >
                  {expandedGen3Branches.size === 8 ? 'Collapse Gen 4+' : 'Expand All Gen 4+'}
                </button>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-pressed={dimUniqueAncestors}
              onClick={() => setDimUniqueAncestors((v) => !v)}
              title={
                treeAnalysis?.hasConvergentAncestors
                  ? 'Dim unique'
                  : 'No repeats'
              }
              className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors pbtn ${
                isConvergenceDimmingActive
                  ? SHARED_CLASS_3
                  : SHARED_CLASS_2
              }`}
            >
              {treeAnalysis?.hasConvergentAncestors
                ? `Dim Unique (${treeAnalysis.convergentAnimalIds.size} repeated)`
                : 'Dim Unique'}
            </button>

            {treeAnalysis?.isArbaSpecies && (
              <button
                type="button"
                aria-pressed={showRegistrationFlags}
                onClick={() => setShowRegistrationFlags((v) => !v)}
                title="ARBA gaps Gen 0–3"
                className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                  showRegistrationFlags
                    ? treeAnalysis.blockingNodeCount > 0
                      ? 'bg-[var(--workspace-danger)]/12 border-[var(--workspace-danger)] text-[var(--workspace-danger)] font-semibold'
                      : SHARED_CLASS_3
                    : SHARED_CLASS_2
                }`}
              >
                {showRegistrationFlags && treeAnalysis.blockingNodeCount > 0
                  ? `${treeAnalysis.blockingNodeCount} ${treeAnalysis.blockingNodeCount === 1 ? 'thing' : 'things'} to fix in the 3-gen tree`
                  : 'ARBA Reg'}
              </button>
            )}

            <button
              type="button"
              onClick={handleFitTreeWidth}
              className="min-h-[34px] px-2.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-medium"
            >
              Fit
            </button>
            <button
              type="button"
              onClick={() => applyZoomCentered(zoomRef.current - 0.15)}
              aria-label="Zoom out pedigree"
              className={SHARED_CLASS_1}
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              ref={zoomLabelRef}
              onClick={() => applyZoomCentered(1)}
              title="Reset"
              className="min-h-[34px] px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-mono tabular-nums hover:bg-[var(--workspace-subtle)]"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => applyZoomCentered(zoomRef.current + 0.15)}
              aria-label="Zoom in pedigree"
              className={SHARED_CLASS_1}
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        </div>

        {drawnGenerations >= 4 && branchViewport.hiddenSlotsCount > 0 && (
          <div className="px-3 sm:px-4 py-1.5 border-b border-[var(--workspace-border)] bg-[var(--workspace-sage-tint)]/40 text-[11px] text-[var(--workspace-ink)]">
            More generations load on demand — {branchViewport.hiddenSlotsCount} cards are folded away in{' '}
            {foldedBranches} {foldedBranches === 1 ? 'branch' : 'branches'}
            {branchViewport.hiddenKnownAncestorsCount > 0
              ? ` (${branchViewport.hiddenKnownAncestorsCount} known ${
                  branchViewport.hiddenKnownAncestorsCount === 1 ? 'ancestor' : 'ancestors'
                })`
              : ''}
            . Tap a + button to load them.
          </div>
        )}

        <div className="px-3 sm:px-4 py-1.5 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/35 text-[11px] text-[var(--workspace-muted)]">
          {`Pinch to zoom or use +/- buttons (${Math.round(MIN_TREE_ZOOM * 100)}%–${Math.round(MAX_TREE_ZOOM * 100)}%) · Fit stops at ${Math.round(MIN_FIT_TREE_ZOOM * 100)}% so names stay readable; tap − or widen the screen to see the whole tree · Pan: drag with one finger on a touch screen, scroll with a mouse wheel or scroll bar, or use the arrow keys`}
        </div>

        <div
          role="note"
          aria-label="Pedigree card legend"
          className="px-3 sm:px-4 py-1.5 border-b border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/35 text-[10.5px] leading-snug text-[var(--workspace-muted)] flex flex-wrap items-center gap-x-3 gap-y-1"
        >
          <span className="font-semibold text-[var(--workspace-ink)]">Card legend</span>
          <span className={SHARED_CLASS_5}>
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-3.5 shrink-0 rounded-sm border border-dashed border-[var(--workspace-border)] bg-[var(--workspace-canvas)]/65 dark:border-[var(--workspace-muted)]/60 dark:bg-[var(--workspace-subtle)]/75"
            />
            Unknown ancestor: dashed, no parent recorded yet.
          </span>
          <span className={SHARED_CLASS_5}>
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-3.5 shrink-0 rounded-sm border border-[var(--workspace-border)]/75 bg-[var(--workspace-subtle)]/55 opacity-55 grayscale-[70%]"
            />
            Dimmed unique ancestor: faded, spotlight repeated linebred ancestors.
          </span>
        </div>

        <div
          ref={viewportRef}
          tabIndex={0}
          role="region"
          aria-label={`${subject.name} ${drawnGenerations}-generation pedigree chart (use arrow keys to pan, +/- to zoom, 0 to reset)`}
          onKeyDown={handleViewportKeyDown}
          style={{
            touchAction: 'none',
            overscrollBehavior: 'auto',
            overflowAnchor: 'none',
          }}
          className="pedigree-pinch-viewport h-[56dvh] min-h-[300px] sm:h-[66vh] sm:min-h-[420px] overflow-auto p-3 sm:p-4"
        >
          <div
            ref={sizerRef}
              style={{
                width: `${canvasWidth * zoom}px`,
                height: `${canvasHeight * zoom}px`,
              }}
              className="relative"
            >
              <div
                ref={stageRef}
                style={{
                  width: `${canvasWidth}px`,
                  height: `${canvasHeight}px`,
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top left',
                }}
                className="relative"
              >
              <svg
                width={canvasWidth}
                height={canvasHeight}
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
              >
                {connectorPaths.map((cp) => {
                  const isDimmedPath = isConvergenceDimmingActive && cp.targetIsUnique;
                  return (
                    <path
                      key={cp.d}
                      d={cp.d}
                      fill="none"
                      stroke={
                        cp.isKnown && !isDimmedPath
                          ? cp.isSire
                            ? 'var(--workspace-slate)'
                            : 'var(--workspace-terracotta)'
                          : 'currentColor'
                      }
                      strokeOpacity={isDimmedPath ? 0.32 : 1}
                      className={
                        cp.isKnown && !isDimmedPath
                          ? undefined
                          : 'text-[var(--workspace-border)] dark:text-[var(--workspace-muted)]/70'
                      }
                      strokeDasharray={cp.isKnown ? undefined : '4 4'}
                      strokeWidth={cp.isKnown ? (compact ? '1.5' : '2') : '1.4'}
                    />
                  );
                })}
              </svg>

              {Array.from(new Map(Array.from(nodeCoords.values()).map(({ x, slot }) => [slot.generation, x])))
                .sort((a, b) => a[0] - b[0])
                .map(([gen, x]) => (
                  <h2
                    key={gen}
                    style={{ left: x, top: 2, width: cardWidth }}
                    className="absolute text-[10px] font-semibold uppercase text-[var(--workspace-muted)] truncate pointer-events-none"
                  >
                    {pedigreeGenerationLabel(gen)}
                  </h2>
                ))}

              {Array.from(nodeCoords.values()).map(({ x, y, slot }) =>
                renderPedigreeCanvasCard(props, slot, {
                  left: `${x}px`,
                  top: `${y}px`,
                  width: `${cardWidth}px`,
                  height: `${cardHeight}px`,
                })
              )}

              {drawnGenerations >= 4 &&
                Array.from(branchViewport.branchSummaries.values()).map((summary) => {
                  const g3Box = nodeCoords.get(summary.slotKey);
                  if (!g3Box) return null;
                  const btnLeft = g3Box.x + cardWidth + 8;
                  const btnTop = g3Box.y + cardHeight / 2 - 14;
                  return renderBranchToggle(props, summary, {
                    left: `${btnLeft}px`,
                    top: `${btnTop}px`,
                  });
                })}
            </div>
          </div>
        </div>
      </div>

    </>
  );
}
