/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The economics overlay stack — ledger editor, receipt lightbox, harvest editor, project editor and the completion report preview.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section extracted verbatim from `EconomicsLedgerScreen.tsx` on 2026-12-02 (IMP-568). The screen
 * owns every handler, lock and piece of state; this module renders the same element tree in the
 * same order and keeps the same guards and formatting.
 */
import {
  Camera,
  Check,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent } from 'react';

import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { sanitizeSafeRasterImageDataUrl } from '../../domain/inputSanitization';
import {
  formatCurrencyCents,
  formatReadableDate,
  LEDGER_CATEGORY_OPTIONS,
  LedgerCategory,
  LedgerEntry,
  LedgerEntryType,
  PELT_GRADE_OPTIONS,
  PeltGrade,
  ProcessingStatus,
  WeightUnit,
  YOUTH_ORG_OPTIONS,
  YouthOrgType,
  YouthProjectBook,
} from '../../domain/models';
import {
  getWeightInputError,
  getWeightInputMeta,
  parseWeightInputToGrams,
} from '../../domain/models/weightInput';
import { WeightField } from '../WeightUnitSelect';
import type {
  LedgerFormDraft,
  ProcessingFormDraft,
  YouthProjectFormDraft,
} from './ledgerDrafts';

import { PrintPreviewModal } from '../PrintPreviewModal';
import { DialogShell } from '../DialogShell';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import type { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type { Animal, BreedingRecord, FeedBatch, SpeciesProfile } from '../../domain/models';
import { formatYouthBooksLabel } from './EconomicsHeaderBar';
import type { Youth4hBooksProps, YouthFfaBooksProps } from './EconomicsHeaderBar';

export interface EconomicsModalsProps extends Youth4hBooksProps, YouthFfaBooksProps {
  animals: Animal[];
  breedings: BreedingRecord[];
  currencyCode: string;
  draftDressOutPreview: number | undefined;
  feedBatches: FeedBatch[];
  handleReceiptFileChange: (e: ChangeEvent<HTMLInputElement, Element>) => Promise<void>;
  handleSubmitLedger: (e: FormEvent<Element>) => Promise<void>;
  handleSubmitProcessing: (e: FormEvent<Element>) => Promise<void>;
  handleSubmitProject: (e: FormEvent<Element>) => Promise<void>;
  hydratedLightboxReceipt: { entryId: string; dataUrl: string; } | null;
  ledgerDialogRef: RefObject<HTMLDivElement | null>;
  ledgerDraft: LedgerFormDraft;
  ledgerError: string | null;
  ledgerModalOpen: boolean;
  ledgerSubmitLock: ReturnType<typeof useAsyncSubmitLock>;
  lightboxDialogRef: RefObject<HTMLDivElement | null>;
  lightboxEntry: LedgerEntry | null;
  procDialogRef: RefObject<HTMLDivElement | null>;
  procDraft: ProcessingFormDraft;
  procError: string | null;
  procModalOpen: boolean;
  procSubmitLock: ReturnType<typeof useAsyncSubmitLock>;
  projectDialogRef: RefObject<HTMLDivElement | null>;
  projectDraft: YouthProjectFormDraft;
  projectError: string | null;
  projectModalOpen: boolean;
  projectSubmitLock: ReturnType<typeof useAsyncSubmitLock>;
  receiptBusy: boolean;
  receiptInputRef: RefObject<HTMLInputElement | null>;
  reportPreview: { title: string; filename: string; htmlContent: string; } | null;
  setLedgerDraft: Dispatch<SetStateAction<LedgerFormDraft>>;
  setLedgerModalOpen: Dispatch<SetStateAction<boolean>>;
  setLightboxEntry: Dispatch<SetStateAction<LedgerEntry | null>>;
  setProcDraft: Dispatch<SetStateAction<ProcessingFormDraft>>;
  setProcModalOpen: Dispatch<SetStateAction<boolean>>;
  setProjectDraft: Dispatch<SetStateAction<YouthProjectFormDraft>>;
  setProjectModalOpen: Dispatch<SetStateAction<boolean>>;
  setReportPreview: Dispatch<SetStateAction<{ title: string; filename: string; htmlContent: string; } | null>>;
  speciesProfile: SpeciesProfile;
  weightUnit: WeightUnit;
  youthProjectBooks: YouthProjectBook[];
}

export function EconomicsModals({
  animals,
  breedings,
  currencyCode,
  draftDressOutPreview,
  feedBatches,
  handleReceiptFileChange,
  handleSubmitLedger,
  handleSubmitProcessing,
  handleSubmitProject,
  hydratedLightboxReceipt,
  ledgerDialogRef,
  ledgerDraft,
  ledgerError,
  ledgerModalOpen,
  ledgerSubmitLock,
  lightboxDialogRef,
  lightboxEntry,
  procDialogRef,
  procDraft,
  procError,
  procModalOpen,
  procSubmitLock,
  projectDialogRef,
  projectDraft,
  projectError,
  projectModalOpen,
  projectSubmitLock,
  receiptBusy,
  receiptInputRef,
  reportPreview,
  setLedgerDraft,
  setLedgerModalOpen,
  setLightboxEntry,
  setProcDraft,
  setProcModalOpen,
  setProjectDraft,
  setProjectModalOpen,
  setReportPreview,
  speciesProfile,
  weightUnit,
  youthProjectBooks,
  youth4hBooksEnabled,
  youthFfaBooksEnabled,
}: EconomicsModalsProps) {
  const youthBooksLabel = formatYouthBooksLabel(youth4hBooksEnabled, youthFfaBooksEnabled);
  const visibleYouthBooks = youthProjectBooks.filter((book) =>
    book.organization === '4-H' ? youth4hBooksEnabled : youthFfaBooksEnabled
  );
  const projectOrgFieldLabel =
    youth4hBooksEnabled && youthFfaBooksEnabled
      ? 'Club / FFA Chapter'
      : youthFfaBooksEnabled
        ? 'FFA Chapter'
        : 'Club / Chapter';
  const liveWeightUnit = procDraft.liveWeightUnit ?? weightUnit;
  const dressedWeightUnit = procDraft.dressedWeightUnit ?? weightUnit;
  const liveWeightMeta = getWeightInputMeta(liveWeightUnit);
  const dressedWeightMeta = getWeightInputMeta(dressedWeightUnit);
  const liveWeightError = getWeightInputError(procDraft.liveWeightInput, liveWeightUnit);
  const dressedWeightError = getWeightInputError(procDraft.dressedWeightInput, dressedWeightUnit);
  const liveWeightGrams = parseWeightInputToGrams(procDraft.liveWeightInput, liveWeightUnit);
  const dressedWeightGrams = parseWeightInputToGrams(
    procDraft.dressedWeightInput,
    dressedWeightUnit
  );
  const dressedExceedsLive = liveWeightGrams > 0 && dressedWeightGrams > liveWeightGrams;
  const ledgerReceiptPreview = sanitizeSafeRasterImageDataUrl(
    ledgerDraft.receiptPhotoThumbnailDataUrl || ledgerDraft.receiptPhotoDataUrl
  );
  const lightboxReceiptPreview = lightboxEntry
    ? sanitizeSafeRasterImageDataUrl(
        lightboxEntry.receiptPhotoDataUrl ||
          (hydratedLightboxReceipt?.entryId === lightboxEntry.id
            ? hydratedLightboxReceipt.dataUrl
            : undefined) ||
          lightboxEntry.receiptPhotoThumbnailDataUrl
      )
    : null;
  return (
    <>
{/* MODAL 1: ADD / EDIT LEDGER ENTRY */}
{ledgerModalOpen && (
  <DialogShell
    dialogRef={ledgerDialogRef}
    ariaLabelledBy="ledger-modal-title"
    onBackdropDismiss={() => setLedgerModalOpen(false)}
    className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/60 backdrop-blur-xs flex items-center justify-center"
  >
    <form
      onSubmit={(e) => void handleSubmitLedger(e)}
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-2xl kb-sheet-90vh overflow-y-auto p-5 space-y-4 shadow-2xl scrollbar-themed"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="ledger-modal-title" className="text-base font-bold">
          {ledgerDraft.id ? 'Edit Ledger Entry' : 'Add Expense or Income'}
        </h2>
        <button
          type="button"
          onClick={() => setLedgerModalOpen(false)}
          aria-label="Close ledger modal"
          className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {ledgerError && (
        <div
          id="ledger-error"
          role="alert"
          className="rounded-xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] px-3 py-2 text-xs"
        >
          {ledgerError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <label className="block space-y-1">
          <span className="font-semibold">Entry Type</span>
          <select
            value={ledgerDraft.entryType}
            onChange={(e) =>
              setLedgerDraft((prev) => ({
                ...prev,
                entryType: e.target.value as LedgerEntryType,
              }))
            }
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">Category</span>
          <select
            value={ledgerDraft.category}
            onChange={(e) => {
              const cat = e.target.value as LedgerCategory;
              const opt = LEDGER_CATEGORY_OPTIONS.find((o) => o.value === cat);
              setLedgerDraft((prev) => ({
                ...prev,
                category: cat,
                entryType: opt ? opt.defaultType : prev.entryType,
              }));
            }}
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          >
            {LEDGER_CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1 sm:col-span-2">
          <span className="font-semibold">Title / Description *</span>
          <input
            type="text"
            required
            value={ledgerDraft.title}
            onChange={(e) =>
              setLedgerDraft((prev) => ({ ...prev, title: e.target.value }))
            }
            aria-describedby={ledgerError ? 'ledger-error' : undefined}
            aria-invalid={Boolean(ledgerError)}
            placeholder="e.g. Pine shavings & nest box hay, or Buck stud service fee"
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">Amount ({currencyCode}) *</span>
          <input
            type="text"
            inputMode="decimal"
            required
            value={ledgerDraft.amount}
            onChange={(e) =>
              setLedgerDraft((prev) => ({ ...prev, amount: e.target.value }))
            }
            aria-describedby={ledgerError ? 'ledger-error' : undefined}
            aria-invalid={Boolean(ledgerError)}
            placeholder="0.00"
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">Date</span>
          <input
            type="date"
            value={ledgerDraft.dateIso}
            onChange={(e) =>
              setLedgerDraft((prev) => ({ ...prev, dateIso: e.target.value }))
            }
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </label>

        <label className="block space-y-1 sm:col-span-2">
          <span className="font-semibold">Vendor / Buyer / Payee</span>
          <input
            type="text"
            value={ledgerDraft.vendorOrParty}
            onChange={(e) =>
              setLedgerDraft((prev) => ({ ...prev, vendorOrParty: e.target.value }))
            }
            placeholder="e.g. Tractor Supply, Vet Clinic, or Buyer Name"
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">Link to Animal (optional)</span>
          <select
            value={ledgerDraft.linkedAnimalId}
            onChange={(e) =>
              setLedgerDraft((prev) => ({ ...prev, linkedAnimalId: e.target.value }))
            }
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          >
            <option value="">None (General Facility)</option>
            {animals.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} {a.tattoo ? `(${a.tattoo})` : ''}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">Link to Litter / Breeding (optional)</span>
          <select
            value={ledgerDraft.linkedBreedingId}
            onChange={(e) =>
              setLedgerDraft((prev) => ({ ...prev, linkedBreedingId: e.target.value }))
            }
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          >
            <option value="">None</option>
            {breedings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.damName || 'Dam'} × {b.sireName || 'Sire'} (
                {b.actualBirthDateIso || b.bredDateIso})
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">Link Feed Lot (prevents double counting)</span>
          <select
            value={ledgerDraft.linkedFeedBatchId}
            onChange={(e) =>
              setLedgerDraft((prev) => ({ ...prev, linkedFeedBatchId: e.target.value }))
            }
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          >
            <option value="">None</option>
            {feedBatches.map((fb) => (
              <option key={fb.id} value={fb.id}>
                {fb.brand} {fb.productName} ({formatReadableDate(fb.purchaseDateIso)})
              </option>
            ))}
          </select>
        </label>

        {youthBooksLabel && (
          <label className="block space-y-1">
            <span className="font-semibold">Link {youthBooksLabel} Project Book (optional)</span>
            <select
              value={ledgerDraft.linkedProjectId}
              onChange={(e) =>
                setLedgerDraft((prev) => ({ ...prev, linkedProjectId: e.target.value }))
              }
              className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
            >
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
            <input
              ref={receiptInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleReceiptFileChange(e)}
              className="hidden"
            />
            <button
              type="button"
              disabled={receiptBusy}
              onClick={() => receiptInputRef.current?.click()}
              className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] font-medium inline-flex items-center gap-1.5"
            >
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              {receiptBusy
                ? 'Compressing...'
                : ledgerDraft.receiptPhotoDataUrl || ledgerDraft.receiptPhotoThumbnailDataUrl
                ? 'Replace Receipt'
                : 'Attach Receipt Photo'}
            </button>
            {(ledgerDraft.receiptPhotoDataUrl || ledgerDraft.receiptPhotoThumbnailDataUrl) && (
              <button
                type="button"
                onClick={() =>
                  setLedgerDraft((prev) => ({
                    ...prev,
                    receiptPhotoDataUrl: undefined,
                    receiptPhotoThumbnailDataUrl: undefined,
                    receiptPhotoMimeType: undefined,
                    receiptPhotoBytes: undefined,
                  }))
                }
                className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-[var(--workspace-terracotta)] hover:bg-[var(--workspace-subtle)]"
              >
                Remove
              </button>
            )}
          </div>
        </div>
        {ledgerReceiptPreview && (
          <div className="flex items-center gap-3 pt-1">
            <img
              src={ledgerReceiptPreview}
              alt="Compressed receipt preview"
              className="w-16 h-16 rounded-lg object-cover border border-[var(--workspace-border)]"
            />
            <div className="text-[11px] text-[var(--workspace-muted)] font-mono">
              Stored size:{' '}
              {ledgerDraft.receiptPhotoBytes
                ? formatByteSizePure(ledgerDraft.receiptPhotoBytes)
                : 'Compressed'}
            </div>
          </div>
        )}
      </div>

      <label className="block space-y-1 text-xs">
        <span className="font-semibold">Notes</span>
        <textarea
          rows={2}
          value={ledgerDraft.notes}
          onChange={(e) => setLedgerDraft((prev) => ({ ...prev, notes: e.target.value }))}
          className="w-full px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
        />
      </label>

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={() => setLedgerModalOpen(false)}
          className="min-h-[38px] px-4 py-1.5 rounded-xl border border-[var(--workspace-border)] text-xs font-medium"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={ledgerSubmitLock.isSubmitting || receiptBusy}
          className="min-h-[38px] px-5 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60 inline-flex items-center gap-1.5"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          {ledgerSubmitLock.isSubmitting ? 'Saving...' : 'Save Entry'}
        </button>
      </div>
    </form>
  </DialogShell>
)}

{/* MODAL 2: RECEIPT LIGHTBOX */}
{lightboxEntry && (
  <DialogShell
    dialogRef={lightboxDialogRef}
    ariaLabel={`Receipt photo for ${lightboxEntry.title}`}
    onBackdropDismiss={() => setLightboxEntry(null)}
    className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/75 flex items-center justify-center"
  >
    <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl max-w-3xl w-full p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold truncate" title={lightboxEntry.title}>{lightboxEntry.title}</h3>
          <p className="text-[11px] text-[var(--workspace-muted)]">
            {formatReadableDate(lightboxEntry.dateIso)} ·{' '}
            <span className="privacy-sensitive">{formatCurrencyCents(lightboxEntry.amountCents, currencyCode)}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setLightboxEntry(null)}
          aria-label="Close receipt viewer"
          className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      {lightboxReceiptPreview ? (
        <img
          src={lightboxReceiptPreview}
          alt={`Full receipt for ${lightboxEntry.title}`}
          className="max-h-[70vh] mx-auto rounded-xl object-contain"
        />
      ) : (
        <div className="p-8 text-center text-xs text-[var(--workspace-muted)]">
          <ImageIcon className="w-8 h-8 mx-auto mb-2" aria-hidden="true" />
          Receipt image unavailable.
        </div>
      )}
    </div>
  </DialogShell>
)}

{/* MODAL 3: ADD / EDIT PROCESSING LOG */}
{procModalOpen && (
  <DialogShell
    dialogRef={procDialogRef}
    ariaLabelledBy="proc-modal-title"
    onBackdropDismiss={() => setProcModalOpen(false)}
    className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/60 backdrop-blur-xs flex items-center justify-center"
  >
    <form
      onSubmit={(e) => void handleSubmitProcessing(e)}
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-2xl kb-sheet-90vh overflow-y-auto p-5 space-y-4 shadow-2xl scrollbar-themed"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="proc-modal-title" className="text-base font-bold">
          {procDraft.id ? 'Edit Meat & Pelt Processing Log' : 'Log Meat & Pelt Processing'}
        </h2>
        <button
          type="button"
          onClick={() => setProcModalOpen(false)}
          aria-label="Close processing modal"
          className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {procError && (
        <div
          id="proc-error"
          role="alert"
          className="rounded-xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] px-3 py-2 text-xs"
        >
          {procError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <label className="block space-y-1 sm:col-span-2">
          <span className="font-semibold">Batch or Animal Title *</span>
          <input
            type="text"
            required
            value={procDraft.title}
            onChange={(e) => setProcDraft((prev) => ({ ...prev, title: e.target.value }))}
            aria-describedby={procError ? 'proc-error' : undefined}
            aria-invalid={Boolean(procError)}
            placeholder="e.g. October Grow-Out Fryer Pen #4"
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">Status</span>
          <select
            value={procDraft.status}
            onChange={(e) =>
              setProcDraft((prev) => ({
                ...prev,
                status: e.target.value as ProcessingStatus,
              }))
            }
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          >
            <option value="Scheduled">Scheduled (Future Butcher Date)</option>
            <option value="Processed">Processed (Harvested)</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">Animal Count</span>
          <input
            type="number"
            min="1"
            value={procDraft.animalCount}
            onChange={(e) =>
              setProcDraft((prev) => ({ ...prev, animalCount: e.target.value }))
            }
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">Scheduled Butcher Date</span>
          <input
            type="date"
            value={procDraft.scheduledDateIso}
            onChange={(e) =>
              setProcDraft((prev) => ({ ...prev, scheduledDateIso: e.target.value }))
            }
            aria-describedby={procError ? 'proc-error' : undefined}
            aria-invalid={Boolean(procError)}
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">Actual Harvest Date</span>
          <input
            type="date"
            value={procDraft.harvestDateIso}
            onChange={(e) =>
              setProcDraft((prev) => ({ ...prev, harvestDateIso: e.target.value }))
            }
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </label>

        <div className="block space-y-1">
          <label htmlFor="proc-live-weight" className="font-semibold">
            Live Weight
          </label>
          <WeightField
            id="proc-live-weight"
            value={procDraft.liveWeightInput}
            unit={liveWeightUnit}
            placeholder={liveWeightMeta.placeholder}
            ariaLabel={`Live Weight (${liveWeightMeta.shortUnit})`}
            ariaInvalid={Boolean(liveWeightError)}
            ariaDescribedBy={liveWeightError ? 'proc-live-weight-error' : undefined}
            onValueChange={(value) =>
              setProcDraft((prev) => ({ ...prev, liveWeightInput: value }))
            }
            onUnitChange={(unit) =>
              setProcDraft((prev) => ({ ...prev, liveWeightUnit: unit }))
            }
          />
          {liveWeightError && (
            <span
              id="proc-live-weight-error"
              role="alert"
              className="block text-xs text-[var(--workspace-terracotta)]"
            >
              {liveWeightError}
            </span>
          )}
        </div>

        <div className="block space-y-1">
          <label htmlFor="proc-dressed-weight" className="font-semibold">
            Dressed Carcass Weight
            {draftDressOutPreview !== undefined && (
              <span className="ml-2 text-[var(--workspace-sage)] font-mono">
                ({draftDressOutPreview.toFixed(1)}% yield)
              </span>
            )}
          </label>
          <WeightField
            id="proc-dressed-weight"
            value={procDraft.dressedWeightInput}
            unit={dressedWeightUnit}
            placeholder={dressedWeightMeta.placeholder}
            ariaLabel={`Dressed Carcass Weight (${dressedWeightMeta.shortUnit})`}
            ariaInvalid={Boolean(dressedWeightError)}
            ariaDescribedBy={dressedWeightError ? 'proc-dressed-weight-error' : undefined}
            onValueChange={(value) =>
              setProcDraft((prev) => ({ ...prev, dressedWeightInput: value }))
            }
            onUnitChange={(unit) =>
              setProcDraft((prev) => ({ ...prev, dressedWeightUnit: unit }))
            }
          />
          {dressedWeightError && (
            <span
              id="proc-dressed-weight-error"
              role="alert"
              className="block text-xs text-[var(--workspace-terracotta)]"
            >
              {dressedWeightError}
            </span>
          )}
        </div>

        {dressedExceedsLive && (
          <div
            id="proc-dressed-above-live-warning"
            role="alert"
            className="sm:col-span-2 rounded-xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] px-3 py-2 text-xs space-y-2"
          >
            <p className="font-medium">
              Dressed weight is greater than live weight. Check the two weights; you can still save.
            </p>
            <button
              type="button"
              onClick={() =>
                setProcDraft((prev) => {
                  const liveUnit = prev.liveWeightUnit ?? weightUnit;
                  const dressedUnit = prev.dressedWeightUnit ?? weightUnit;
                  return {
                    ...prev,
                    liveWeightInput: prev.dressedWeightInput,
                    dressedWeightInput: prev.liveWeightInput,
                    liveWeightUnit: dressedUnit,
                    dressedWeightUnit: liveUnit,
                  };
                })
              }
              className="min-h-[36px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] font-semibold"
            >
              Swap live and dressed weights
            </button>
          </div>
        )}

        <label className="block space-y-1">
          <span className="font-semibold">Pelts Saved Count</span>
          <input
            type="number"
            min="0"
            value={procDraft.peltCount}
            onChange={(e) =>
              setProcDraft((prev) => ({ ...prev, peltCount: e.target.value }))
            }
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">Pelt Grade</span>
          <select
            value={procDraft.peltGrade}
            onChange={(e) =>
              setProcDraft((prev) => ({ ...prev, peltGrade: e.target.value as PeltGrade }))
            }
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          >
            {PELT_GRADE_OPTIONS.map((opt) => (
              <option key={opt.value || 'none'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1 sm:col-span-2">
          <span className="font-semibold">Pelt Color &amp; Fur Density Notes</span>
          <input
            type="text"
            value={procDraft.peltColorNotes}
            onChange={(e) =>
              setProcDraft((prev) => ({ ...prev, peltColorNotes: e.target.value }))
            }
            placeholder="e.g. Castors prime density, clean prime winter coat"
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">Link Animal (optional)</span>
          <select
            value={procDraft.linkedAnimalId}
            onChange={(e) =>
              setProcDraft((prev) => ({ ...prev, linkedAnimalId: e.target.value }))
            }
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          >
            <option value="">None</option>
            {animals.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} {a.tattoo ? `(${a.tattoo})` : ''}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">Link Litter / Breeding (optional)</span>
          <select
            value={procDraft.linkedBreedingId}
            onChange={(e) =>
              setProcDraft((prev) => ({ ...prev, linkedBreedingId: e.target.value }))
            }
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          >
            <option value="">None</option>
            {breedings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.damName || 'Dam'} × {b.sireName || 'Sire'} (
                {b.actualBirthDateIso || b.bredDateIso})
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">Processing Cost ({currencyCode})</span>
          <input
            type="text"
            inputMode="decimal"
            value={procDraft.processingCost}
            onChange={(e) =>
              setProcDraft((prev) => ({ ...prev, processingCost: e.target.value }))
            }
            placeholder="0.00"
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1">
            <span className="font-semibold">Meat Value ({currencyCode})</span>
            <input
              type="text"
              inputMode="decimal"
              value={procDraft.meatValue}
              onChange={(e) =>
                setProcDraft((prev) => ({ ...prev, meatValue: e.target.value }))
              }
              placeholder="0.00"
              className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Pelt Value ({currencyCode})</span>
            <input
              type="text"
              inputMode="decimal"
              value={procDraft.peltValue}
              onChange={(e) =>
                setProcDraft((prev) => ({ ...prev, peltValue: e.target.value }))
              }
              placeholder="0.00"
              className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
            />
          </label>
        </div>
      </div>

      <label className="block space-y-1 text-xs">
        <span className="font-semibold">Notes</span>
        <textarea
          rows={2}
          value={procDraft.notes}
          onChange={(e) => setProcDraft((prev) => ({ ...prev, notes: e.target.value }))}
          className="w-full px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
        />
      </label>

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={() => setProcModalOpen(false)}
          className="min-h-[38px] px-4 py-1.5 rounded-xl border border-[var(--workspace-border)] text-xs font-medium"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={procSubmitLock.isSubmitting}
          className="min-h-[38px] px-5 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60 inline-flex items-center gap-1.5"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          {procSubmitLock.isSubmitting ? 'Saving...' : 'Save Processing Log'}
        </button>
      </div>
    </form>
  </DialogShell>
)}

{/* MODAL 4: ADD / EDIT YOUTH PROJECT RECORD BOOK */}
{projectModalOpen && (
  <DialogShell
    dialogRef={projectDialogRef}
    ariaLabelledBy="project-modal-title"
    onBackdropDismiss={() => setProjectModalOpen(false)}
    className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/60 backdrop-blur-xs flex items-center justify-center"
  >
    <form
      onSubmit={(e) => void handleSubmitProject(e)}
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-2xl kb-sheet-90vh overflow-y-auto p-5 space-y-4 shadow-2xl scrollbar-themed"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="project-modal-title" className="text-base font-bold">
          {`${projectDraft.id ? 'Edit' : 'Create'} ${youthBooksLabel ? `${youthBooksLabel} ` : ''}Project Book`}
        </h2>
        <button
          type="button"
          onClick={() => setProjectModalOpen(false)}
          aria-label="Close youth project modal"
          className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {projectError && (
        <div
          id="project-error"
          role="alert"
          className="rounded-xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] px-3 py-2 text-xs"
        >
          {projectError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <label className="block space-y-1">
          <span className="font-semibold">Youth Organization</span>
          <select
            value={projectDraft.organization}
            onChange={(e) =>
              setProjectDraft((prev) => ({
                ...prev,
                organization: e.target.value as YouthOrgType,
              }))
            }
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          >
            {YOUTH_ORG_OPTIONS.filter((opt) =>
              opt.value === '4-H' ? youth4hBooksEnabled : youthFfaBooksEnabled
            ).map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">Project Year &amp; Status</span>
          <div className="flex gap-2">
            <input
              type="text"
              value={projectDraft.projectYear}
              onChange={(e) =>
                setProjectDraft((prev) => ({ ...prev, projectYear: e.target.value }))
              }
              className="w-24 min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
            />
            <select
              value={projectDraft.status}
              onChange={(e) =>
                setProjectDraft((prev) => ({
                  ...prev,
                  status: e.target.value as 'Active' | 'Completed',
                }))
              }
              className="flex-1 min-w-0 min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
            >
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </label>

        <label className="block space-y-1 sm:col-span-2">
          <span className="font-semibold">Project Title *</span>
          <input
            type="text"
            required
            value={projectDraft.projectTitle}
            onChange={(e) =>
              setProjectDraft((prev) => ({ ...prev, projectTitle: e.target.value }))
            }
            aria-describedby={projectError ? 'project-error' : undefined}
            aria-invalid={Boolean(projectError)}
            placeholder={`e.g. ${speciesProfile.name} Market & Breeding SAE Project`}
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">Youth Member Name</span>
          <input
            type="text"
            value={projectDraft.memberName}
            onChange={(e) =>
              setProjectDraft((prev) => ({ ...prev, memberName: e.target.value }))
            }
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">{projectOrgFieldLabel}</span>
          <input
            type="text"
            value={projectDraft.clubOrChapter}
            onChange={(e) =>
              setProjectDraft((prev) => ({ ...prev, clubOrChapter: e.target.value }))
            }
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">Leader / Advisor</span>
          <input
            type="text"
            value={projectDraft.leaderOrAdvisor}
            onChange={(e) =>
              setProjectDraft((prev) => ({ ...prev, leaderOrAdvisor: e.target.value }))
            }
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1">
            <span className="font-semibold">Start Date</span>
            <input
              type="date"
              value={projectDraft.startDateIso}
              onChange={(e) =>
                setProjectDraft((prev) => ({ ...prev, startDateIso: e.target.value }))
              }
              className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">End Date</span>
            <input
              type="date"
              value={projectDraft.endDateIso}
              onChange={(e) =>
                setProjectDraft((prev) => ({ ...prev, endDateIso: e.target.value }))
              }
              className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="font-semibold">Starting Inventory Value ({currencyCode})</span>
          <input
            type="text"
            inputMode="decimal"
            value={projectDraft.startingInventoryValue}
            onChange={(e) =>
              setProjectDraft((prev) => ({
                ...prev,
                startingInventoryValue: e.target.value,
              }))
            }
            placeholder="0.00"
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-semibold">Ending Inventory Value ({currencyCode})</span>
          <input
            type="text"
            inputMode="decimal"
            value={projectDraft.endingInventoryValue}
            onChange={(e) =>
              setProjectDraft((prev) => ({
                ...prev,
                endingInventoryValue: e.target.value,
              }))
            }
            placeholder="0.00"
            className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </label>
      </div>

      {/* Enrolled Animals Checkboxes */}
      {animals.length === 0 && (
        <p className="text-xs text-[var(--workspace-muted)]">
          No {speciesProfile.name} animals are in the herd yet. Add one in the Herd tab to enroll it
          in this project book.
        </p>
      )}
      {animals.length > 0 && (
        <div className="space-y-1.5 text-xs">
          <span className="font-semibold">
            Enrolled {speciesProfile.name} Livestock ({projectDraft.linkedAnimalIds.length}{' '}
            selected)
          </span>
          <div className="max-h-32 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] scrollbar-themed">
            {animals.map((a) => {
              const checked = projectDraft.linkedAnimalIds.includes(a.id);
              return (
                <label
                  key={a.id}
                  className="inline-flex items-center gap-2 min-w-0 max-w-full cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      setProjectDraft((prev) => ({
                        ...prev,
                        linkedAnimalIds: e.target.checked
                          ? [...prev.linkedAnimalIds, a.id]
                          : prev.linkedAnimalIds.filter((x) => x !== a.id),
                      }));
                    }}
                    className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)] shrink-0"
                  />
                  <span
                    className="min-w-0 truncate"
                    title={`${a.name}${a.tattoo ? ` (${a.tattoo})` : ''}`}
                  >
                    {a.name} {a.tattoo ? `(${a.tattoo})` : ''}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      <label className="block space-y-1 text-xs">
        <span className="font-semibold">Project Goals &amp; Reflection</span>
        <textarea
          rows={2}
          value={projectDraft.goalsAndReflection}
          onChange={(e) =>
            setProjectDraft((prev) => ({ ...prev, goalsAndReflection: e.target.value }))
          }
          placeholder="Learning objectives, husbandry skills mastered, and project takeaways..."
          className="w-full px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
        />
      </label>

      <label className="block space-y-1 text-xs">
        <span className="font-semibold">Fair, Showmanship &amp; Service Notes</span>
        <textarea
          rows={2}
          value={projectDraft.showAndCommunityNotes}
          onChange={(e) =>
            setProjectDraft((prev) => ({
              ...prev,
              showAndCommunityNotes: e.target.value,
            }))
          }
          placeholder="County fair classes, demonstrations, showmanship placements..."
          className="w-full px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
        />
      </label>

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={() => setProjectModalOpen(false)}
          className="min-h-[38px] px-4 py-1.5 rounded-xl border border-[var(--workspace-border)] text-xs font-medium"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={projectSubmitLock.isSubmitting}
          className="min-h-[38px] px-5 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60 inline-flex items-center gap-1.5"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          {projectSubmitLock.isSubmitting ? 'Saving...' : 'Save Project Book'}
        </button>
      </div>
    </form>
  </DialogShell>
)}

{/* PRINTABLE / PDF 4-H / FFA COMPLETION REPORT MODAL */}
{reportPreview && (
  <PrintPreviewModal
    title={reportPreview.title}
    filename={reportPreview.filename}
    htmlContent={reportPreview.htmlContent}
    onClose={() => setReportPreview(null)}
  />
)}
    </>
  );
}
