/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tracks feed stock and lot numbers, reads a tag number from a photo, and clears out expired lots as a biosecurity step.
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
  DialogShell,
} from '../DialogShell';
import {
  X,
} from 'lucide-react';

import { formatReadableDate } from '../../domain/models';

import type { FeedLedgerBindings } from './useFeedLedgerBindings';

export type FeedLedgerTagPhotoLightboxProps = Pick<
  FeedLedgerBindings,
  | 'hydratedLightboxTagPhoto'
  | 'lightboxBatch'
  | 'lightboxDialogRef'
  | 'setLightboxBatch'
>;

/**
 * PART 1 — FOR HUMANS: the full tag-photo lightbox dialog.
 * PART 2 — FOR AI / DEVELOPERS: extracted verbatim from `FeedLedgerScreen.tsx`; it reads the
 * bindings the screen's hook returns, takes a `Pick<FeedLedgerBindings, …>` slice and keeps no
 * state, handler or effect of its own.
 */
export function FeedLedgerTagPhotoLightbox({
  hydratedLightboxTagPhoto,
  lightboxBatch,
  lightboxDialogRef,
  setLightboxBatch,
}: FeedLedgerTagPhotoLightboxProps) {
  return (
    <>
      {/* TAG PHOTO LIGHTBOX DIALOG */}
      {lightboxBatch && (
        <DialogShell
          dialogRef={lightboxDialogRef}
          ariaLabelledBy="feed-tag-lightbox-title"
          onBackdropDismiss={() => setLightboxBatch(null)}
          className="fixed inset-0 kb-overlay z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center"
        >
          <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-[var(--workspace-border)] flex items-start justify-between gap-3">
              <div>
                <h2 id="feed-tag-lightbox-title" className="font-display text-lg font-semibold">
                  {[lightboxBatch.brand, lightboxBatch.productName].filter(Boolean).join(' · ') ||
                    'Feed Tag Photo'}
                </h2>
                <p className="text-xs font-mono text-[var(--workspace-muted)]">
                  Lot {lightboxBatch.lotNumber || 'Unindexed'}
                  {lightboxBatch.millCode ? ` · Mill ${lightboxBatch.millCode}` : ''}
                  {lightboxBatch.tagPhotoCapturedDateIso
                    ? ` · Scanned ${formatReadableDate(lightboxBatch.tagPhotoCapturedDateIso)}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxBatch(null)}
                aria-label="Close feed tag photo preview"
                className="min-h-[38px] min-w-[38px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div
              role="region"
              tabIndex={0}
              aria-label="Feed tag photo, full size"
              className="p-4 bg-[var(--workspace-canvas)] flex justify-center max-h-[75vh] overflow-auto"
            >
              <img
                src={
                  lightboxBatch.tagPhotoDataUrl ||
                  (hydratedLightboxTagPhoto?.batchId === lightboxBatch.id
                    ? hydratedLightboxTagPhoto.dataUrl
                    : undefined) ||
                  lightboxBatch.tagPhotoThumbnailDataUrl
                }
                alt={`Feed tag ${lightboxBatch.lotNumber || lightboxBatch.productName}`}
                className="max-w-full max-h-[68vh] object-contain rounded-xl"
              />
            </div>
          </div>
        </DialogShell>
      )}
    </>
  );
}
