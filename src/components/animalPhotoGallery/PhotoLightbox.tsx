/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Camera, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { DialogShell } from '../DialogShell';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { RESTORE_PHOTO_HINT } from './shared';
import type { useAnimalPhotoGallery } from './useAnimalPhotoGallery';

type G = ReturnType<typeof useAnimalPhotoGallery>;

export function PhotoLightbox({ g }: { g: G }) {
  const activePhoto = g.activePhoto!;
  return (
    <DialogShell
      dialogRef={g.lightboxDialogRef}
      ariaLabel={`${g.animal.name} photo viewer`}
      onBackdropDismiss={() => g.setLightboxOpen(false)}
      className="fixed inset-0 kb-overlay z-(--z-modal) bg-black/85 backdrop-blur-xs flex flex-col items-center justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-w-5xl w-full flex flex-col items-center gap-3"
      >
        <div className="w-full flex items-center justify-between gap-2 text-white text-xs px-1">
          <div className="min-w-0 flex-1">
            <div
              className="truncate"
              title={`${g.animal.name}${activePhoto.caption ? ` — ${activePhoto.caption}` : ''}`}
            >
              <span className="font-semibold">{g.animal.name}</span>
              {activePhoto.caption ? ` — ${activePhoto.caption}` : ''}{' '}
              <span className="text-white/65 font-mono">
                ({g.activeIndex + 1}/{g.photos.length} · {activePhoto.width}×{activePhoto.height} ·{' '}
                {formatByteSizePure(activePhoto.storedBytes)})
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => g.setLightboxOpen(false)}
            aria-label="Close photo viewer"
            className="min-h-[44px] min-w-[44px] rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {g.uploadError && (
          <div
            role="alert"
            className="w-11/12 max-w-md px-2.5 py-2 rounded-lg bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[var(--workspace-ink)] text-xs text-center break-words"
          >
            {g.uploadError}
          </div>
        )}

        <div className="relative w-full flex items-center justify-center">
          {g.activePhotoSrc ? (
            <img
              src={g.activePhotoSrc}
              alt={activePhoto.caption || g.animal.name}
              className="max-h-[78vh] max-w-full rounded-xl object-contain"
            />
          ) : (
            <div className="p-8 rounded-xl bg-black/50 border border-white/15 text-center text-white/85 text-xs space-y-1.5">
              <Camera className="w-7 h-7 mx-auto text-white/70" aria-hidden="true" />
              <div className="font-medium max-w-full break-words">
                {g.activeMetaName}
              </div>
              <div className="text-[11px] text-white/65">{RESTORE_PHOTO_HINT}</div>
            </div>
          )}
          {g.photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => {
                  const prev = g.photos[(g.activeIndex - 1 + g.photos.length) % g.photos.length];
                  if (prev) g.setSelectedPhotoId(prev.id);
                }}
                aria-label="Previous photo"
                className="absolute left-2 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = g.photos[(g.activeIndex + 1) % g.photos.length];
                  if (next) g.setSelectedPhotoId(next.id);
                }}
                aria-label="Next photo"
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
        </div>
      </div>
    </DialogShell>
  );
}

