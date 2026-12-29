/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Camera, Check, ChevronLeft, ChevronRight, Maximize2, Star, Trash2 } from 'lucide-react';
import type { useAnimalPhotoGallery } from './useAnimalPhotoGallery';

type G = ReturnType<typeof useAnimalPhotoGallery>;

export function PhotoStage({ g }: { g: G }) {
  const activePhoto = g.activePhoto!;
  return (
    <div className="space-y-2.5">
      <div className="rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] overflow-hidden">
        <div className="relative bg-black/20 flex items-center justify-center max-h-72 overflow-hidden group">
          {g.activePhotoSrc ? (
            <button
              type="button"
              onClick={() => g.setLightboxOpen(true)}
              aria-label={`Inspect ${activePhoto.caption || `${g.animal.name} photo`} full size`}
              className="max-h-72 min-h-[24px] flex items-center justify-center cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
            >
              <img
                src={g.activePhotoSrc}
                alt={activePhoto.caption || `${g.animal.name} photo`}
                className="max-h-72 w-auto object-contain select-none"
              />
            </button>
          ) : (
            <div className="w-full py-10 px-4 flex flex-col items-center justify-center text-center gap-1.5 text-xs text-white/85">
              <Camera className="w-6 h-6 text-white/70" aria-hidden="true" />
              <div className="font-medium max-w-full break-words">
                {g.activeMetaName}
              </div>
              <p className="text-[11px] text-white/65 max-w-xs">
                Photo metadata synced. {RESTORE_PHOTO_HINT}
              </p>
            </div>
          )}
          {g.loadingPhotoId === activePhoto.id && !activePhoto.dataUrl && !g.hydratedUrls[activePhoto.id] && (
            <span
              role="status"
              className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-medium"
            >
              Loading full photo...
            </span>
          )}

          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
            {activePhoto.isPrimary ? (
              <span className="px-2.5 py-1 rounded-lg bg-black/70 text-white text-[11px] font-semibold inline-flex items-center gap-1 backdrop-blur-xs">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                Cover Photo
              </span>
            ) : (
              <button
                type="button"
                onClick={() => void g.handleSetPrimaryPhoto(activePhoto.id)}
                className="min-h-[44px] px-2.5 py-1 rounded-lg bg-black/70 hover:bg-black/85 text-white text-[11px] font-medium inline-flex items-center gap-1 backdrop-blur-xs"
              >
                <Star className="w-3 h-3" aria-hidden="true" />
                Set as Cover
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => g.setLightboxOpen(true)}
            aria-label="Inspect full size"
            className="absolute top-2.5 right-2.5 min-h-[44px] min-w-[44px] rounded-lg bg-black/70 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-xs"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>

          {g.photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => g.nudgePhoto(-1)}
                aria-label="Previous photo"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => g.nudgePhoto(1)}
                aria-label="Next photo"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        <div className="p-2.5 border-t border-[var(--workspace-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <input
              type="text"
              aria-label="Photo caption"
              placeholder="Add photo caption (e.g. Side profile, Left ear tattoo)..."
              value={g.captionDraft}
              onChange={(e) => g.setCaptionDraft(e.target.value)}
              onBlur={() => void g.commitCaptionIfChanged()}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  (e.target as HTMLInputElement).blur();
                }
              }}
              className="w-full min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
            />
            {g.captionSavedPulse && (
              <span className="text-[11px] text-[var(--workspace-sage)] inline-flex items-center gap-0.5 shrink-0">
                <Check className="w-3 h-3" />
                Saved
              </span>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
              {activePhoto.width > 0 ? `${activePhoto.width}×${activePhoto.height} · ` : ''}
              {formatByteSizePure(activePhoto.storedBytes)}
              {g.activeSavingsPct > 0 ? ` (-${g.activeSavingsPct}%)` : ''}
            </span>

            {g.confirmDeleteId === activePhoto.id ? (
              <div
                onKeyDown={(event) => {
                  if (event.key !== 'Escape') return;
                  event.stopPropagation();
                  g.restoreDeletePhotoFocusRef.current = true;
                  g.setConfirmDeleteId(null);
                }}
                className="flex flex-wrap items-center justify-end gap-1"
              >
                <span role="alert" className="text-[11px] text-[var(--workspace-danger)] w-full text-right">
                  Delete this photo? This cannot be undone.
                </span>
                <button
                  type="button"
                  disabled={g.deletingPhotoId !== null}
                  onClick={() => void g.handleDeletePhoto(activePhoto.id)}
                  className="min-h-[44px] px-2 py-0.5 rounded-md bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-[11px] font-semibold disabled:opacity-55"
                >
                  Yes, delete
                </button>
                <button
                  ref={g.cancelDeletePhotoButtonRef}
                  type="button"
                  disabled={g.deletingPhotoId !== null}
                  onClick={() => {
                    g.restoreDeletePhotoFocusRef.current = true;
                    g.setConfirmDeleteId(null);
                  }}
                  className="min-h-[44px] px-2 py-0.5 rounded-md border border-[var(--workspace-border)] text-[11px] disabled:opacity-55"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                ref={g.deletePhotoButtonRef}
                type="button"
                onClick={() => g.setConfirmDeleteId(activePhoto.id)}
                aria-label="Delete photo"
                className="min-h-[44px] min-w-[44px] rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { RESTORE_PHOTO_HINT } from './shared';
