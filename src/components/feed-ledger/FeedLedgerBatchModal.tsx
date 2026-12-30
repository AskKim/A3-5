/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The feed batch editor modal: pre-compression OCR capture, lot override, brand and product, bag and quantity math, cost, review and save.
 * PART 2 — FOR AI / DEVELOPERS: Host for the modal shell and bag/weight fields; the OCR box is in `./FeedLedgerBatchModalOcrCapture`, the form sections in `./FeedLedgerBatchModalFormSections`.
 */

import { todayDateIso } from '../../domain/models';
import { DialogScrollBody, DialogShell } from '../DialogShell';
import { X } from 'lucide-react';

import type { FeedLedgerBindings } from './useFeedLedgerBindings';
import { FeedLedgerBatchModalOcrCapture } from './FeedLedgerBatchModalOcrCapture';
import {
  FeedLedgerBatchModalFields,
  FeedLedgerBatchModalQuantities,
} from './FeedLedgerBatchModalFormSections';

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
export function FeedLedgerBatchModal(props: FeedLedgerBatchModalProps) {
  const {
    batchDraft,
    batchDialogRef,
    batchModalOpen,
    batchSubmitLock,
    handleSubmitBatch,
    modalError,
    ocrProgress,
    setBatchDraft,
    setBatchModalOpen,
    settings,
    updateBagMath,
  } = props;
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
              <FeedLedgerBatchModalOcrCapture {...props} />

              <FeedLedgerBatchModalFields {...props} />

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

              <FeedLedgerBatchModalQuantities {...props} />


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