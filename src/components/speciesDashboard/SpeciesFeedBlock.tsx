/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Feed Inventory & Lot Ledger card — its heading row, the recall flag,
 * the three stock figures and the first few feed lots.
 * PART 2 — FOR AI / DEVELOPERS: IMP-509. Moved verbatim out of `SpeciesDashboardScreen`; the
 * summary, the batches, the reorder controls and navigation stay in the screen and arrive as props.
 */

import type { ReactNode } from 'react';
import { GripVertical, Package, ShieldCheck } from 'lucide-react';
import type { FeedBatch } from '../../domain/models';
import type { WorkspaceRoute } from '../../hooks/workspaceStore/workspaceRoutes';
import { formatReadableDate } from '../../domain/models';
import { evaluateFeedInventorySummary, isFeedBatchLowStock } from '../../domain/feedInventory';

export interface SpeciesFeedBlockProps {
  feedBatches: FeedBatch[];
  feedSummary: ReturnType<typeof evaluateFeedInventorySummary>;
  speciesName: string;
  index: number;
  reorderControls: ReactNode;
  onNavigate: (route: WorkspaceRoute) => void;
}

export function SpeciesFeedBlock({
  feedBatches,
  feedSummary,
  speciesName,
  index,
  reorderControls,
  onNavigate,
}: SpeciesFeedBlockProps) {
  return (
    <>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-1.5 min-w-0">
                    <span
                      title="Drag block to reorder"
                      className="text-[var(--workspace-muted)] cursor-grab active:cursor-grabbing hidden sm:inline-flex mt-1 shrink-0"
                      aria-hidden="true"
                    >
                      <GripVertical className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h2 className="font-display text-lg font-semibold truncate">
                          Feed Inventory &amp; Lot Ledger ({feedBatches.length})
                        </h2>
                        <span className="text-[11px] font-mono text-[var(--workspace-muted)] tabular-nums shrink-0">
                          #{index + 1}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--workspace-muted)]">
                        Mill lot OCR stamps, intake allocations &amp; 30/60/90d tag biosecurity purge
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 max-w-full">
                    {reorderControls}
                    <button
                      type="button"
                      onClick={() => onNavigate('feed')}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Package className="w-3.5 h-3.5" aria-hidden="true" />
                      Open Feed Ledger
                    </button>
                  </div>
                </div>

                {feedSummary.recallFlaggedBatches.length > 0 && (
                  <div className="rounded-xl border border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] px-3 py-2 text-xs text-[var(--workspace-ink)] flex items-center justify-between gap-2">
                    <span className="font-semibold">
                      {feedSummary.recallFlaggedBatches.length} lot(s) flagged for recall check
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('feed')}
                      className="text-xs font-semibold underline text-[var(--workspace-danger)] shrink-0"
                    >
                      Trace Lots
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] p-3 text-xs">
                  <div>
                    <div className="text-[10.5px] text-[var(--workspace-muted)]">Active Stock</div>
                    <div className="font-mono font-semibold tabular-nums truncate">
                      {feedSummary.totalsByUnit.length > 0
                        ? feedSummary.totalsByUnit.map((t) => `${t.remaining} ${t.unit}`).join(' · ')
                        : '0 lbs'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10.5px] text-[var(--workspace-muted)]">Indexed Lots</div>
                    <div className="font-mono font-semibold tabular-nums">
                      {feedSummary.lotsIndexedCount} / {feedSummary.totalBatches}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10.5px] text-[var(--workspace-muted)]">Tag Photos</div>
                    <div className="font-mono font-semibold tabular-nums inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                      {feedSummary.retainedTagPhotosCount} kept
                    </div>
                  </div>
                </div>

                {feedBatches.length === 0 ? (
                  <p className="text-xs text-[var(--workspace-muted)]">
                    No {speciesName} feed batches logged yet. Scan a sewn bag tag or record a
                    purchase to track mill lots and cage intake.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--workspace-border)] border border-[var(--workspace-border)] rounded-xl bg-[var(--workspace-canvas)]">
                    {feedBatches.slice(0, 3).map((b) => {
                      const low = isFeedBatchLowStock(b);
                      return (
                        <div
                          key={b.id}
                          className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--workspace-ink)] truncate">
                              {[b.brand, b.productName].filter(Boolean).join(' · ')}
                            </div>
                            <div className="text-[11px] font-mono text-[var(--workspace-muted)] truncate">
                              {b.lotNumber ? `Lot ${b.lotNumber}` : 'No lot indexed'} ·{' '}
                              {formatReadableDate(b.purchaseDateIso)}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div
                              className={`font-mono tabular-nums font-semibold ${
                                b.recallFlagged
                                  ? 'text-[var(--workspace-danger)]'
                                  : low
                                    ? 'text-[var(--workspace-terracotta)]'
                                    : 'text-[var(--workspace-ink)]'
                              }`}
                            >
                              {b.remainingQuantity} {b.bagWeightUnit}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
    </>
  );
}
