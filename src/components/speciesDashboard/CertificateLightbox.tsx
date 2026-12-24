/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The full-screen certificate viewer that opens when a show result's e-leg photo
 * is clicked. It moved out of the screen because it is a dialog, not dashboard content.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational dialog of `SpeciesDashboardScreen`, lifted out verbatim: same dialog role,
 * `aria-modal`, backdrop click-to-close and keyboard handling through the ref the screen still owns
 * (it comes from `useAccessibleDialog`, so focus trapping and Escape stay where they were). It holds
 * no state of its own.
 */
import type { RefObject } from 'react';
import { X } from 'lucide-react';
import { DialogShell } from '../DialogShell';

interface CertificateLightboxProps {
  /** The certificate being shown; the screen renders nothing when this is null. */
  eLegLightbox: { imageUrl: string; title: string; subtitle?: string };
  closeELegLightbox: () => void;
  /** Focus trap and Escape handling stay with the screen's `useAccessibleDialog` ref. */
  eLegLightboxRef: RefObject<HTMLDivElement | null>;
}

export function CertificateLightbox({
  eLegLightbox,
  closeELegLightbox,
  eLegLightboxRef,
}: CertificateLightboxProps) {
  return (
    <>
      <DialogShell
        dialogRef={eLegLightboxRef}
        ariaLabel={eLegLightbox.title}
        onBackdropDismiss={closeELegLightbox}
        className="fixed inset-0 kb-overlay z-(--z-lightbox) bg-black/80 backdrop-blur-xs flex items-center justify-center cert-lb"
      >
        <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl">
          <div className="px-4 py-3 border-b border-[var(--workspace-border)] flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-base font-semibold break-words">{eLegLightbox.title}</div>
              {eLegLightbox.subtitle && (
                <div className="text-base text-[var(--workspace-muted)] break-words">
                  {eLegLightbox.subtitle}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={closeELegLightbox}
              aria-label="Close certificate preview"
              className="min-h-[44px] min-w-[44px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4 bg-black/15 flex items-center justify-center max-h-[76dvh]">
            <img
              src={eLegLightbox.imageUrl}
              alt={eLegLightbox.title}
              className="max-h-[70dvh] w-auto max-w-full object-contain rounded-lg"
            />
          </div>
        </div>
      </DialogShell>
    </>
  );
}
