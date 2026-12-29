/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The receipt photo lightbox modal.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Receipt lightbox part split out of `EconomicsModals.tsx`; markup and handlers are unchanged.
 */
import { Image as ImageIcon, X } from 'lucide-react';
import { formatCurrencyCents, formatReadableDate } from '../../../domain/models';
import type { LedgerEntry } from '../../../domain/models';
import { DialogShell } from '../../DialogShell';
import type { EconomicsModalsModel } from './useEconomicsModals';
import { MODAL_HEADER, OVERLAY_75 } from './shared';

export function ReceiptLightboxModal({
  model,
  entry,
}: {
  model: EconomicsModalsModel;
  entry: LedgerEntry;
}) {
  const { closeLightbox, currencyCode, lightboxDialogRef, lightboxReceiptPreview } = model;
  return (
  <DialogShell
    dialogRef={lightboxDialogRef}
    ariaLabel={`Receipt photo for ${entry.title}`}
    onBackdropDismiss={closeLightbox}
    className={OVERLAY_75}
  >
    <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl max-w-3xl w-full p-4 space-y-3">
      <div className={MODAL_HEADER}>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold truncate" title={entry.title}>{entry.title}</h3>
          <p className="text-[11px] text-[var(--workspace-muted)]">
            {formatReadableDate(entry.dateIso)} ·{' '}
            <span className="privacy-sensitive">{formatCurrencyCents(entry.amountCents, currencyCode)}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={closeLightbox}
          aria-label="Close receipt viewer"
          className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      {lightboxReceiptPreview ? (
        <img
          src={lightboxReceiptPreview}
          alt={`Full receipt for ${entry.title}`}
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
  );
}
