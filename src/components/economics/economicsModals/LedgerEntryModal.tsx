/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The add/edit ledger entry modal.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Ledger entry modal part split out of `EconomicsModals.tsx`; body, labels and handlers are
 * unchanged.
 */
import { Camera, Check, X } from 'lucide-react';
import { formatByteSizePure } from '../../../domain/imageOptimizationSpec';
import { formatReadableDate, LEDGER_CATEGORY_OPTIONS } from '../../../domain/models';
import type { LedgerCategory, LedgerEntryType } from '../../../domain/models';
import { DialogShell } from '../../DialogShell';
import type { EconomicsModalsModel } from './useEconomicsModals';
import {
  ERROR_BOX, FIELD, FIELD_GRID, FIELD_NOTES, FIELD_WIDE, INPUT, MODAL_FOOTER,
  MODAL_FORM, MODAL_HEADER, MODAL_TITLE, OVERLAY_60, TEXTAREA,
} from './shared';

export function LedgerEntryModal({ model }: { model: EconomicsModalsModel }) {
  const {
    animals, breedings, changeLedgerCategory, closeLedger, currencyCode, feedBatches,
    handleReceiptFileChange, handleSubmitLedger, ledgerDialogRef, ledgerDraft, ledgerError,
    ledgerReceiptPreview, ledgerSubmitLock, patchLedgerDraft, receiptBusy, receiptInputRef,
    visibleYouthBooks, youthBooksLabel,
  } = model;
  return (
  <DialogShell dialogRef={ledgerDialogRef} ariaLabelledBy="ledger-modal-title"
    onBackdropDismiss={closeLedger} className={OVERLAY_60}>
    <form onSubmit={(e) => void handleSubmitLedger(e)} className={MODAL_FORM}>
      <div className={MODAL_HEADER}>
        <h2 id="ledger-modal-title" className={MODAL_TITLE}>
          {ledgerDraft.id ? 'Edit Ledger Entry' : 'Add Expense or Income'}
        </h2>
        <button type="button" onClick={closeLedger} aria-label="Close ledger modal"
          className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center">
          <X className="w-4 h-4" />
        </button>
      </div>

      {ledgerError && (
        <div id="ledger-error" role="alert" className={ERROR_BOX}>
          {ledgerError}
        </div>
      )}

      <div className={FIELD_GRID}>
        <label className={FIELD}>
          <span className="font-semibold">Entry Type</span>
          <select value={ledgerDraft.entryType}
            onChange={(e) => patchLedgerDraft({ entryType: e.target.value as LedgerEntryType })}
            className={INPUT}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </label>

        <label className={FIELD}>
          <span className="font-semibold">Category</span>
          <select value={ledgerDraft.category}
            onChange={(e) => changeLedgerCategory(e.target.value as LedgerCategory)}
            className={INPUT}>
            {LEDGER_CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className={FIELD_WIDE}>
          <span className="font-semibold">Title / Description *</span>
          <input type="text" required value={ledgerDraft.title}
            onChange={(e) => patchLedgerDraft({ title: e.target.value })}
            aria-describedby={ledgerError ? 'ledger-error' : undefined}
            aria-invalid={Boolean(ledgerError)}
            placeholder="e.g. Pine shavings & nest box hay, or Buck stud service fee"
            className={INPUT} />
        </label>

        <label className={FIELD}>
          <span className="font-semibold">Amount ({currencyCode}) *</span>
          <input type="text" inputMode="decimal" required value={ledgerDraft.amount}
            onChange={(e) => patchLedgerDraft({ amount: e.target.value })}
            aria-describedby={ledgerError ? 'ledger-error' : undefined}
            aria-invalid={Boolean(ledgerError)} placeholder="0.00"
            className={`${INPUT} font-mono`} />
        </label>

        <label className={FIELD}>
          <span className="font-semibold">Date</span>
          <input type="date" value={ledgerDraft.dateIso}
            onChange={(e) => patchLedgerDraft({ dateIso: e.target.value })}
            className={INPUT} />
        </label>

        <label className={FIELD_WIDE}>
          <span className="font-semibold">Vendor / Buyer / Payee</span>
          <input type="text" value={ledgerDraft.vendorOrParty}
            onChange={(e) => patchLedgerDraft({ vendorOrParty: e.target.value })}
            placeholder="e.g. Tractor Supply, Vet Clinic, or Buyer Name" className={INPUT} />
        </label>

        <label className={FIELD}>
          <span className="font-semibold">Link to Animal (optional)</span>
          <select value={ledgerDraft.linkedAnimalId}
            onChange={(e) => patchLedgerDraft({ linkedAnimalId: e.target.value })}
            className={INPUT}>
            <option value="">None (General Facility)</option>
            {animals.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} {a.tattoo ? `(${a.tattoo})` : ''}
              </option>
            ))}
          </select>
        </label>

        <label className={FIELD}>
          <span className="font-semibold">Link to Litter / Breeding (optional)</span>
          <select value={ledgerDraft.linkedBreedingId}
            onChange={(e) => patchLedgerDraft({ linkedBreedingId: e.target.value })}
            className={INPUT}>
            <option value="">None</option>
            {breedings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.damName || 'Dam'} × {b.sireName || 'Sire'} (
                {b.actualBirthDateIso || b.bredDateIso})
              </option>
            ))}
          </select>
        </label>

        <label className={FIELD}>
          <span className="font-semibold">Link Feed Lot (prevents double counting)</span>
          <select value={ledgerDraft.linkedFeedBatchId}
            onChange={(e) => patchLedgerDraft({ linkedFeedBatchId: e.target.value })}
            className={INPUT}>
            <option value="">None</option>
            {feedBatches.map((fb) => (
              <option key={fb.id} value={fb.id}>
                {fb.brand} {fb.productName} ({formatReadableDate(fb.purchaseDateIso)})
              </option>
            ))}
          </select>
        </label>

        {youthBooksLabel && (
          <label className={FIELD}>
            <span className="font-semibold">Link {youthBooksLabel} Project Book (optional)</span>
            <select value={ledgerDraft.linkedProjectId}
              onChange={(e) => patchLedgerDraft({ linkedProjectId: e.target.value })}
              className={INPUT}>
              <option value="">None</option>
              {visibleYouthBooks.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.organization} — {p.projectTitle} ({p.projectYear})
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {/* Compressed Receipt Photo Attachment */}
      <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-2 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-semibold">Receipt Photo Attachment (Optional)</div>
            <div className="text-[11px] text-[var(--workspace-muted)]">
              Auto-compressed offline to compact WebP/JPEG (~960px) to protect storage.
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input ref={receiptInputRef} type="file" accept="image/*"
              onChange={(e) => void handleReceiptFileChange(e)} className="hidden" />
            <button type="button" disabled={receiptBusy}
              onClick={() => receiptInputRef.current?.click()}
              className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] font-medium inline-flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              {receiptBusy
                ? 'Compressing...'
                : ledgerDraft.receiptPhotoDataUrl || ledgerDraft.receiptPhotoThumbnailDataUrl
                ? 'Replace Receipt'
                : 'Attach Receipt Photo'}
            </button>
            {(ledgerDraft.receiptPhotoDataUrl || ledgerDraft.receiptPhotoThumbnailDataUrl) && (
              <button type="button"
                onClick={() =>
                  patchLedgerDraft({
                    receiptPhotoDataUrl: undefined,
                    receiptPhotoThumbnailDataUrl: undefined,
                    receiptPhotoMimeType: undefined,
                    receiptPhotoBytes: undefined,
                  })
                }
                className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[var(--workspace-terracotta)] hover:bg-[var(--workspace-subtle)]">
                Remove
              </button>
            )}
          </div>
        </div>
        {ledgerReceiptPreview && (
          <div className="flex items-center gap-3 pt-1">
            <img src={ledgerReceiptPreview} alt="Compressed receipt preview"
              className="w-16 h-16 rounded-lg object-cover border border-[var(--workspace-border)]" />
            <div className="text-[11px] text-[var(--workspace-muted)] font-mono">
              Stored size:{' '}
              {ledgerDraft.receiptPhotoBytes
                ? formatByteSizePure(ledgerDraft.receiptPhotoBytes)
                : 'Compressed'}
            </div>
          </div>
        )}
      </div>

      <label className={FIELD_NOTES}>
        <span className="font-semibold">Notes</span>
        <textarea rows={2} value={ledgerDraft.notes}
          onChange={(e) => patchLedgerDraft({ notes: e.target.value })}
          className={TEXTAREA} />
      </label>

      <div className={MODAL_FOOTER}>
        <button type="button" onClick={closeLedger}
          className="min-h-[38px] px-4 py-1.5 rounded-xl border border-[var(--workspace-border)] text-xs font-medium">
          Cancel
        </button>
        <button type="submit" disabled={ledgerSubmitLock.isSubmitting || receiptBusy}
          className="min-h-[38px] px-5 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60 inline-flex items-center gap-1.5">
          <Check className="w-4 h-4" aria-hidden="true" />
          {ledgerSubmitLock.isSubmitting ? 'Saving...' : 'Save Entry'}
        </button>
      </div>
    </form>
  </DialogShell>
  );
}
