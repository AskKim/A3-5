/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The feed batch form mill lot, brand, quantity, cost and notes fields.
 * PART 2 — FOR AI / DEVELOPERS: Pure move from `FeedLedgerBatchModal.tsx`; same markup, handlers and wording, no state of its own.
 */

import { FEED_MANUFACTURER_DIRECTORY } from '@askkim/pedigree-feed/feedManufacturerDirectory';

import type { FeedLedgerBindings } from './useFeedLedgerBindings';

export function FeedLedgerBatchModalFields({
  batchBrandInputRef,
  batchDraft,
  matchedManufacturerHint,
  modalError,
  setBatchDraft,
}: Pick<
  FeedLedgerBindings,
  | 'batchBrandInputRef'
  | 'batchDraft'
  | 'matchedManufacturerHint'
  | 'modalError'
  | 'setBatchDraft'
>) {
  return (
    <>
              {/* Mill Lot Override + Stamp Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--workspace-muted)]">
                    Mill Lot Number
                  </span>
                  <input
                    type="text"
                    value={batchDraft.lotNumber}
                    onChange={(e) =>
                      setBatchDraft({ ...batchDraft, lotNumber: e.target.value })
                    }
                    placeholder="e.g. 4291A-0814"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm font-mono"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--workspace-muted)]">
                    Mill / Plant Code
                  </span>
                  <input
                    type="text"
                    value={batchDraft.millCode}
                    onChange={(e) =>
                      setBatchDraft({ ...batchDraft, millCode: e.target.value })
                    }
                    placeholder="e.g. P12"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm font-mono"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--workspace-muted)]">
                    Manufacture Date
                  </span>
                  <input
                    type="date"
                    value={batchDraft.manufactureDateIso}
                    onChange={(e) =>
                      setBatchDraft({ ...batchDraft, manufactureDateIso: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm font-mono"
                  />
                </label>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-[var(--workspace-muted)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={batchDraft.ocrManualOverride}
                  onChange={(e) =>
                    setBatchDraft({ ...batchDraft, ocrManualOverride: e.target.checked })
                  }
                  className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
                />
                <span>
                  Lock manual lot override (faded stamp — do not overwrite lot # on re-scan)
                </span>
              </label>

              {/* Brand & Product */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--workspace-muted)]">
                    Feed Brand / Manufacturer *
                  </span>
                  <input
                    ref={batchBrandInputRef}
                    id="feed-batch-brand"
                    type="text"
                    list="feed-brand-directory-list"
                    value={batchDraft.brand}
                    onChange={(e) => setBatchDraft({ ...batchDraft, brand: e.target.value })}
                    placeholder="e.g. Purina, Nutrena, Kalmbach, Kent"
                    aria-invalid={Boolean(modalError)}
                    aria-describedby={modalError ? 'feed-batch-error' : undefined}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm"
                  />
                  <datalist id="feed-brand-directory-list">
                    {FEED_MANUFACTURER_DIRECTORY.filter((d) => d.category === 'manufacturer').map(
                      (d) => (
                        <option key={d.id} value={d.name.split(' (')[0].split(' /')[0]} />
                      )
                    )}
                  </datalist>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--workspace-muted)]">
                    Formula / Product Name
                  </span>
                  <input
                    type="text"
                    value={batchDraft.productName}
                    onChange={(e) =>
                      setBatchDraft({ ...batchDraft, productName: e.target.value })
                    }
                    placeholder="e.g. Show Hutch 17% Pellet"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm"
                  />
                </label>
              </div>

              {matchedManufacturerHint && (
                <div className="rounded-xl bg-[var(--workspace-sage-tint)]/55 border border-[var(--workspace-sage)]/40 px-3 py-2 text-[11px] text-[var(--workspace-ink)] space-y-0.5">
                  <div className="font-semibold">
                    Matched Directory Contact: {matchedManufacturerHint.name} (
                    <span className="font-mono">{matchedManufacturerHint.hotlinePhone}</span>)
                  </div>
                  <div className="text-[var(--workspace-muted)]">
                    {matchedManufacturerHint.lotCodeHint}
                  </div>
                </div>
              )}
    </>
  );
}

export function FeedLedgerBatchModalQuantities({
  batchDraft,
  setBatchDraft,
  settings,
}: Pick<FeedLedgerBindings, 'batchDraft' | 'setBatchDraft' | 'settings'>) {
  return (
    <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--workspace-muted)]">
                    Total Purchased Qty
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.25"
                    value={batchDraft.totalQuantity}
                    onChange={(e) =>
                      setBatchDraft({
                        ...batchDraft,
                        totalQuantity: e.target.value,
                        totalManuallyEdited: true,
                      })
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm font-mono tabular-nums"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--workspace-muted)]">
                    Remaining Qty
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.25"
                    value={batchDraft.remainingQuantity}
                    onChange={(e) =>
                      setBatchDraft({
                        ...batchDraft,
                        remainingQuantity: e.target.value,
                        remainingManuallyEdited: true,
                      })
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm font-mono tabular-nums"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--workspace-muted)]">
                    Low-Stock Alert At
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.25"
                    value={batchDraft.lowStockThreshold}
                    onChange={(e) =>
                      setBatchDraft({ ...batchDraft, lowStockThreshold: e.target.value })
                    }
                    placeholder="e.g. 25"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm font-mono tabular-nums"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--workspace-muted)]">
                    Total Cost ({settings.currencyCode || 'USD'})
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={batchDraft.totalCost}
                    onChange={(e) => setBatchDraft({ ...batchDraft, totalCost: e.target.value })}
                    placeholder="e.g. 46.50"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm font-mono tabular-nums"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--workspace-muted)]">Protein %</span>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    step="0.1"
                    value={batchDraft.proteinPercent}
                    onChange={(e) =>
                      setBatchDraft({ ...batchDraft, proteinPercent: e.target.value })
                    }
                    placeholder="e.g. 17.0"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm font-mono tabular-nums"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--workspace-muted)]">
                    Supplier / Feed Store
                  </span>
                  <input
                    type="text"
                    value={batchDraft.supplierName}
                    onChange={(e) =>
                      setBatchDraft({ ...batchDraft, supplierName: e.target.value })
                    }
                    placeholder="e.g. Valley Co-op"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--workspace-muted)]">Notes</span>
                <textarea
                  rows={2}
                  value={batchDraft.notes}
                  onChange={(e) => setBatchDraft({ ...batchDraft, notes: e.target.value })}
                  placeholder="Condition on delivery, pellet firmness, pallet/storage bin notes..."
                  className="w-full px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm"
                />
              </label>
    </>
  );
}
