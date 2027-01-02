/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The empty photo drop zone, or the photos-off notice on a low-memory device.
 * PART 2 — FOR AI / DEVELOPERS: Extracted verbatim from AnimalPhotoGallery.tsx (spaghetti audit HIGH).
 */
import { Sparkles, Upload } from 'lucide-react';
import type { RefObject } from 'react';
import type { Animal } from '../../domain/models';
import type { resolveImageOptimizationPreset } from '../../domain/imageOptimizationSpec';

export interface AnimalPhotoEmptyStateProps {
  photoOffNotice: string | null;
  fileInputRef: RefObject<HTMLInputElement | null>;
  animal: Animal;
  preset: ReturnType<typeof resolveImageOptimizationPreset>;
}

export function AnimalPhotoEmptyState({
  photoOffNotice,
  fileInputRef,
  animal,
  preset,
}: AnimalPhotoEmptyStateProps) {
  return (
        photoOffNotice ? (
          <p className="w-full p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs leading-relaxed text-[var(--workspace-ink)] break-words">
            {photoOffNotice}
          </p>
        ) : (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="photo-dropzone w-full p-2 rounded-xl bg-[var(--workspace-canvas)] border border-dashed border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] transition-colors text-left flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] flex items-center justify-center shrink-0">
              <Upload className="w-4 h-4 text-[var(--workspace-muted)]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-[var(--workspace-ink)] break-words">
                Upload 1 or multiple photos for {animal.name}
              </div>
              <div className="text-[11px] text-[var(--workspace-muted)] break-words whitespace-normal">
                Drop images or tap to browse · Resized &amp; compressed ({preset.typicalSizeHint})
              </div>
            </div>
          </div>
          <Sparkles className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
        </button>
        )
  );
}
