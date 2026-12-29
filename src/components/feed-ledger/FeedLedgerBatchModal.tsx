/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The feed batch editor modal: the pre-compression OCR capture box, OCR candidate chips, mill lot override fields, brand and product, bag and quantity math, cost, review and save.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Feed Inventory Ledger, Pre-Compression Tag Lot-Number OCR & Biosecurity Auto-Purge
 * (`src/components/FeedLedgerScreen.tsx`).
 *
 * Features:
 * - Strictly species-isolated Feed Batch purchases & Intake Allocations linked to
 *   Cages/Pens, Active Litters, Animals, or General Facility.
 * - Pre-compression client-side OCR (`captureFeedTagWithPreCompressionOcr`) on feed tag
 *   photos to index mill lot numbers, mill codes, net weights, crude protein %, and brands,
 *   with clickable candidate chips and full manual override for faded mill stamps.
 * - Biosecurity Auto-Purge policy (30 / 60 / 90 days or Manual Only) that reclaims heavy
 *   tag photo storage once a lot number is indexed while preserving all lot metadata.
 * - Offline Manufacturer Emergency Directory & Lot Traceability lookup across pens/litters.
 */

import {
  FEED_MANUFACTURER_DIRECTORY,
} from '@askkim/pedigree-feed/feedManufacturerDirectory';
import {
  formatByteSizePure,
} from '../../domain/imageOptimizationSpec';
import {
  formatReadableDate,
  todayDateIso,
} from '../../domain/models';
import {
  DialogScrollBody,
  DialogShell,
} from '../DialogShell';
import {
  Camera,
  Image as ImageIcon,
  Sparkles,
  X,
} from 'lucide-react';

import type { FeedLedgerBindings } from './useFeedLedgerBindings';

type FeedLedgerBatchModalProps = Pick<
  FeedLedgerBindings,
  | 'batchBrandInputRef'
  | 'batchDialogRef'
  | 'batchDraft'
  | 'batchModalOpen'
  | 'batchSubmitLock'
  | 'fileInputRef'
  | 'handleSubmitBatch'
  | 'handleTagPhotoSelected'
  | 'matchedManufacturerHint'
  | 'modalError'
  | 'ocrProgress'
  | 'ocrResult'
  | 'setBatchDraft'
  | 'setBatchModalOpen'
  | 'setShowRawOcrText'
  | 'settings'
  | 'showRawOcrText'
  | 'updateBagMath'
>;

/**
 * PART 1 — FOR HUMANS: the feed batch editor modal: the pre-compression OCR capture box, OCR candidate chips, mill lot override fields, brand and product, bag and quantity math, cost, review and save.
 * PART 2 — FOR AI / DEVELOPERS: extracted verbatim from `FeedLedgerScreen.tsx`; it reads the
 * bindings the screen's hook returns, takes a `Pick<FeedLedgerBindings, …>` slice and keeps no
 * state, handler or effect of its own.
 */
export function FeedLedgerBatchModal({
  batchBrandInputRef,
  batchDialogRef,
  batchDraft,
  batchModalOpen,
  batchSubmitLock,
  fileInputRef,
  handleSubmitBatch,
  handleTagPhotoSelected,
  matchedManufacturerHint,
  modalError,
  ocrProgress,
  ocrResult,
  setBatchDraft,
  setBatchModalOpen,
  setShowRawOcrText,
  settings,
  showRawOcrText,
  updateBagMath,
}: FeedLedgerBatchModalProps) {
  return (
    <>
      {/* FEED BATCH + PRE-COMPRESSION TAG OCR MODAL */}
      {batchModalOpen && (
        <DialogShell
          dialogRef={batchDialogRef}
          ariaLabelledBy="feed-batch-modal-title"
          onBackdropDismiss={() => {
            if (!batchSubmitLock.isSubmitting&&!ocrProgress.busy) {setBatchModalOpen(false);};
          }}
          className="fixed inset-0 z-(--z-modal) bg-black/60 backdrop-blur-xs flex items-center justify-center kb-overlay"
        >
          <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-2xl kb-sheet-92 flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-[var(--workspace-border)] flex items-start justify-between gap-3">
              <div>
                <h2 id="feed-batch-modal-title" className="font-display text-xl font-semibold">
                  {batchDraft.id ? 'Edit Feed Batch & Lot Record' : 'Log Feed Purchase & Scan Tag'}
                </h2>
                <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                  Pre-compression OCR reads mill lot stamps at full resolution before shrinking the
                  stored tag photo cleanly for offline SQLite.
                </p>
              </div>
              <button
                type="button"
                disabled={batchSubmitLock.isSubmitting || ocrProgress.busy}
                onClick={() => setBatchModalOpen(false)}
                aria-label="Close feed batch editor"
                className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center disabled:opacity-45"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSubmitBatch(e)}
              className="flex-1 flex flex-col min-h-0"
            >
              <DialogScrollBody className="p-5" contentClassName="space-y-4">
              {/* Pre-Compression OCR Capture Box */}
              <div className="rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[var(--workspace-ink)] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
                      Feed Bag Tag / Receipt Scanner (Pre-Compression OCR)
                    </div>
                    <div className="text-[11px] text-[var(--workspace-muted)]">
                      Snap the sewn paper feed tag or receipt; detected lot codes appear as
                      one-tap pills below.
                    </div>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    tabIndex={-1}
                    onChange={(e) => void handleTagPhotoSelected(e)}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    disabled={ocrProgress.busy}
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-55"
                  >
                    <Camera className="w-4 h-4" aria-hidden="true" />
                    {batchDraft.tagPhotoDataUrl || batchDraft.tagPhotoThumbnailDataUrl
                      ? 'Rescan Tag Photo'
                      : 'Scan / Upload Tag'}
                  </button>
                </div>

                {ocrProgress.busy && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[var(--workspace-muted)]">
                      <span>{ocrProgress.stage}</span>
                      <span className="font-mono tabular-nums">{ocrProgress.pct}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[var(--workspace-surface)] border border-[var(--workspace-border)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--workspace-sage)] transition-all"
                        style={{ width: `${ocrProgress.pct}%` }}
                      />
                    </div>
                  </div>
                )}

                {ocrResult?.warningMessage && (
                  <div className="rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)]/50 px-3 py-2 text-xs text-[var(--workspace-ink)]">
                    {ocrResult.warningMessage}
                  </div>
                )}

                {ocrResult &&
                  ocrResult.parsed.lotCandidates.length === 0 &&
                  !ocrResult.warningMessage && (
                    <p className="text-[11px] text-[var(--workspace-muted)]">
                      No lot number was detected on that photo. Type the lot number above.
                    </p>
                  )}

                {ocrResult && ocrResult.parsed.lotCandidates.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-[var(--workspace-muted)]">
                      Detected Lot Candidates ({ocrResult.engine} · {ocrResult.confidence}% conf.):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {ocrResult.parsed.lotCandidates.map((cand) => {
                        const active = batchDraft.lotNumber.trim().toUpperCase() === cand;
                        return (
                          <button
                            key={cand}
                            type="button"
                            onClick={() =>
                              setBatchDraft((prev) => ({
                                ...prev,
                                lotNumber: cand,
                              }))
                            }
                            className={`min-h-[32px] px-2.5 py-1 rounded-lg border font-mono text-xs font-semibold ${
                              active
                                ? 'bg-[var(--workspace-sage)] border-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                                : 'bg-[var(--workspace-surface)] border-[var(--workspace-border)] text-[var(--workspace-ink)]'
                            }`}
                          >
                            {cand}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {(batchDraft.tagPhotoDataUrl || batchDraft.tagPhotoThumbnailDataUrl) && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-3">
                      <img
                        src={batchDraft.tagPhotoThumbnailDataUrl || batchDraft.tagPhotoDataUrl}
                        alt="Captured feed tag preview"
                        className="w-16 h-16 rounded-xl object-cover border border-[var(--workspace-border)]"
                      />
                      <div className="text-[11px] text-[var(--workspace-muted)] space-y-0.5">
                        <div className="font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1">
                          <ImageIcon className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                          Tag photo stored compactly
                        </div>
                        <div className="font-mono tabular-nums">
                          {formatByteSizePure(batchDraft.tagPhotoBytes || 0)} · Captured{' '}
                          {formatReadableDate(batchDraft.tagPhotoCapturedDateIso || todayDateIso())}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setBatchDraft((prev) => ({
                          ...prev,
                          tagPhotoDataUrl: undefined,
                          tagPhotoThumbnailDataUrl: undefined,
                          tagPhotoBytes: undefined,
                        }))
                      }
                      className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-xs text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)]"
                    >
                      Remove Photo
                    </button>
                  </div>
                )}

                {batchDraft.ocrRawText && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowRawOcrText((v) => !v)}
                      className="text-[11px] font-medium text-[var(--workspace-sage)] underline"
                    >
                      {showRawOcrText ? 'Hide Raw OCR Text' : 'Inspect Raw OCR Text'}
                    </button>
                    {showRawOcrText && (
                      <pre
                        role="region"
                        tabIndex={0}
                        aria-label="Raw OCR text for this batch"
                        className="mt-1.5 max-h-28 overflow-y-auto rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] p-2 text-[10.5px] font-mono whitespace-pre-wrap text-[var(--workspace-muted)] scrollbar-themed"
                      >
                        {batchDraft.ocrRawText}
                      </pre>
                    )}
                  </div>
                )}
              </div>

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

              {/* Bags, Weight & Quantities */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--workspace-muted)]">Bags / Bales</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={batchDraft.bagCount}
                    onChange={(e) => updateBagMath({ bagCount: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm font-mono tabular-nums"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--workspace-muted)]">Wt / Bag</span>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={batchDraft.bagWeightValue}
                    onChange={(e) => updateBagMath({ bagWeightValue: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm font-mono tabular-nums"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--workspace-muted)]">Unit</span>
                  <input
                    type="text"
                    value={batchDraft.bagWeightUnit}
                    onChange={(e) => updateBagMath({ bagWeightUnit: e.target.value })}
                    placeholder="lbs"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--workspace-muted)]">Purchase Date</span>
                  <input
                    type="date"
                    value={batchDraft.purchaseDateIso || todayDateIso()}
                    onChange={(e) =>
                      setBatchDraft({ ...batchDraft, purchaseDateIso: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm font-mono"
                  />
                </label>
              </div>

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

              {modalError && (
                <div
                  id="feed-batch-error"
                  role="alert"
                  className="rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-danger)] px-3 py-2 text-xs text-[var(--workspace-ink)]"
                >
                  {modalError}
                </div>
              )}

              <div className="pt-2 border-t border-[var(--workspace-border)] flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  disabled={batchSubmitLock.isSubmitting || ocrProgress.busy}
                  onClick={() => setBatchModalOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--workspace-border)] text-xs sm:text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={batchSubmitLock.isSubmitting || ocrProgress.busy}
                  aria-busy={batchSubmitLock.isSubmitting}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs sm:text-sm font-semibold disabled:opacity-55"
                >
                  {batchSubmitLock.isSubmitting
                    ? 'Saving...'
                    : batchDraft.id
                      ? 'Save Feed Batch'
                      : 'Add Feed Batch'}
                </button>
              </div>
              </DialogScrollBody>
            </form>
          </div>
        </DialogShell>
      )}

    </>
  );
}
