/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Camera, Sparkles } from 'lucide-react';
import { SaveFailureNotice } from '../SaveFailureNotice';
import type { useAnimalPhotoGallery } from './useAnimalPhotoGallery';

type G = ReturnType<typeof useAnimalPhotoGallery>;

export function PhotoControls({ g }: { g: G }) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold">
              Animal Photos ({g.photos.length})
            </h3>
            <span className="px-2 py-0.5 rounded-md bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono text-[10px] text-[var(--workspace-muted)]">
              Auto-Optimize: {g.preset.maxDimension}px WebP
            </span>
          </div>
          {g.photos.length > 0 && (
            <p className="text-[11px] text-[var(--workspace-muted)] font-mono mt-0.5">
              Stored footprint: {formatByteSizePure(g.totalStoredBytes)}
              {g.totalSavingsPct > 0
                ? ` · Saved ${g.totalSavingsPct}% (from ${formatByteSizePure(g.totalOrigBytes)})`
                : ''}
            </p>
          )}
        </div>

        {!g.photoOffNotice && (
          <button
            ref={g.addPhotosButtonRef}
            type="button"
            disabled={g.isOptimizing}
            onClick={() => g.fileInputRef.current?.click()}
            className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Camera className="w-3.5 h-3.5" aria-hidden="true" />
            {g.isOptimizing ? g.optimizeStatus || 'Optimizing...' : '+ Add Photos'}
          </button>
        )}
      </div>

      {g.photoOffNotice && g.photos.length > 0 && (
        <p className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-3 py-2 text-xs leading-relaxed text-[var(--workspace-ink)] break-words">
          {g.photoOffNotice}
        </p>
      )}

      <SaveFailureNotice scope="photos" />

      {g.uploadError && (
        <div
          role="alert"
          className="p-2.5 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs break-words"
        >
          {g.uploadError}
        </div>
      )}

      {g.photos.length === 0 && !g.photoOffNotice && (
        <p className="text-xs text-[var(--workspace-muted)]">
          No photos yet. Use the button below to add photos of this rabbit.
        </p>
      )}

      {g.photos.length === 0 && (
        g.photoOffNotice ? (
          <p className="w-full p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs leading-relaxed text-[var(--workspace-ink)] break-words">
            {g.photoOffNotice}
          </p>
        ) : (
          <button
            type="button"
            onClick={() => g.fileInputRef.current?.click()}
            className="photo-dropzone w-full p-2 rounded-xl bg-[var(--workspace-canvas)] border border-dashed border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] transition-colors text-left flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] flex items-center justify-center shrink-0">
                <Camera className="w-4 h-4 text-[var(--workspace-muted)]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-[var(--workspace-ink)] break-words">
                  Add 1 or multiple photos for {g.animal.name}
                </div>
                <div className="text-[11px] text-[var(--workspace-muted)] break-words whitespace-normal">
                  Drop images or tap to browse · Resized &amp; compressed ({g.preset.typicalSizeHint})
                </div>
              </div>
            </div>
            <Sparkles className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
          </button>
        )
      )}
    </>
  );
}

import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
