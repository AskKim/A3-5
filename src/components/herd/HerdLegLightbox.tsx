/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The full-screen view of an earned show-leg certificate, so the image can be
 * read at a glance on a phone in the barn.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * E-Leg certificate lightbox extracted verbatim from `HerdScreen.tsx` on 2026-12-02. The dialog
 * attributes, closing behaviour and markup are unchanged; the screen still owns the open/closed
 * state and the accessible-dialog ref, and passes both in.
 */
import type React from 'react';
import { X } from 'lucide-react';

export interface HerdLegLightboxState {
  imageUrl: string;
  title: string;
  subtitle?: string;
}

export function HerdLegLightbox({
  lightbox,
  onClose,
  dialogRef,
}: {
  lightbox: HerdLegLightboxState;
  onClose: () => void;
  dialogRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={lightbox.title}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 kb-overlay z-[60] bg-black/80 backdrop-blur-xs flex items-center justify-center"
      >
        <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl">
          <div className="px-4 py-3 border-b border-[var(--workspace-border)] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{lightbox.title}</div>
              {lightbox.subtitle && (
                <div className="text-xs text-[var(--workspace-muted)] truncate">
                  {lightbox.subtitle}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close certificate preview"
              className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-[var(--workspace-subtle)] flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4 bg-black/15 flex items-center justify-center max-h-[76dvh]">
            <img
              src={lightbox.imageUrl}
              alt={lightbox.title}
              className="max-h-[70dvh] w-auto object-contain rounded-lg"
            />
          </div>
        </div>
      </div>
  );
}
