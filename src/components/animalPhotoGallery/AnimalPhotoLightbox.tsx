/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The full-screen photo viewer with step arrows, caption and close button.
 * PART 2 — FOR AI / DEVELOPERS: Extracted verbatim from AnimalPhotoGallery.tsx (spaghetti audit HIGH).
 */
import { Camera, ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import type { Animal, AnimalPhoto } from '../../domain/models';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { DialogShell } from '../DialogShell';
import { RESTORE_PHOTO_HINT } from './galleryText';

export interface AnimalPhotoLightboxProps {
  lightboxOpen: boolean;
  activePhoto: AnimalPhoto | null;
  lightboxDialogRef: RefObject<HTMLDivElement | null>;
  animal: Animal;
  photos: AnimalPhoto[];
  activeIndex: number;
  activePhotoSrc: string;
  activeMetaName: string;
  uploadError: string | null;
  setLightboxOpen: Dispatch<SetStateAction<boolean>>;
  setSelectedPhotoId: Dispatch<SetStateAction<string | null>>;
}

export function AnimalPhotoLightbox({
  lightboxOpen,
  activePhoto,
  lightboxDialogRef,
  animal,
  photos,
  activeIndex,
  activePhotoSrc,
  activeMetaName,
  uploadError,
  setLightboxOpen,
  setSelectedPhotoId,
}: AnimalPhotoLightboxProps) {
  if (!lightboxOpen || !activePhoto) return null;
  return (
        <DialogShell
          dialogRef={lightboxDialogRef}
          ariaLabel={`${animal.name} photo viewer`}
          onBackdropDismiss={() => setLightboxOpen(false)}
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
                  title={`${animal.name}${activePhoto.caption ? ` — ${activePhoto.caption}` : ''}`}
                >
                  <span className="font-semibold">{animal.name}</span>
                  {activePhoto.caption ? ` — ${activePhoto.caption}` : ''}{' '}
                  <span className="text-white/65 font-mono">
                    ({activeIndex + 1}/{photos.length} · {activePhoto.width}×{activePhoto.height} ·{' '}
                    {formatByteSizePure(activePhoto.storedBytes)})
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close photo viewer"
                className="min-h-[44px] min-w-[44px] rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {uploadError && (
              <div
                role="alert"
                className="w-11/12 max-w-md px-2.5 py-2 rounded-lg bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[var(--workspace-ink)] text-xs text-center break-words"
              >
                {uploadError}
              </div>
            )}

            <div className="relative w-full flex items-center justify-center">
              {activePhotoSrc ? (
                <img
                  src={activePhotoSrc}
                  alt={activePhoto.caption || animal.name}
                  className="max-h-[78vh] max-w-full rounded-xl object-contain"
                />
              ) : (
                <div className="p-8 rounded-xl bg-black/50 border border-white/15 text-center text-white/85 text-xs space-y-1.5">
                  <Camera className="w-7 h-7 mx-auto text-white/70" aria-hidden="true" />
                  <div className="font-medium max-w-full break-words">
                    {activeMetaName}
                  </div>
                  <div className="text-[11px] text-white/65">{RESTORE_PHOTO_HINT}</div>
                </div>
              )}
              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const prev = photos[(activeIndex - 1 + photos.length) % photos.length];
                      if (prev) setSelectedPhotoId(prev.id);
                    }}
                    aria-label="Previous photo"
                    className="absolute left-2 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = photos[(activeIndex + 1) % photos.length];
                      if (next) setSelectedPhotoId(next.id);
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
