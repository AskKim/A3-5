/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal photo section header, upload button, footprint line and error notices.
 * PART 2 — FOR AI / DEVELOPERS: Extracted verbatim from AnimalPhotoGallery.tsx (spaghetti audit HIGH).
 * Props keep the host's local names so the element tree is unchanged.
 */
import { Camera, Upload } from 'lucide-react';
import type { RefObject } from 'react';
import type { AnimalPhoto } from '../../domain/models';
import { formatByteSizePure, type resolveImageOptimizationPreset } from '../../domain/imageOptimizationSpec';
import { SaveFailureNotice } from '../SaveFailureNotice';

export interface AnimalPhotoUploadHeaderProps {
  addPhotosButtonRef: RefObject<HTMLButtonElement | null>;
  fileInputRef: RefObject<HTMLInputElement | null>;
  cameraInputRef: RefObject<HTMLInputElement | null>;
  isOptimizing: boolean;
  optimizeStatus: string;
  preset: ReturnType<typeof resolveImageOptimizationPreset>;
  photos: AnimalPhoto[];
  animalName: string;
  totalStoredBytes: number;
  totalSavingsPct: number;
  totalOrigBytes: number;
  photoOffNotice: string | null;
  uploadError: string | null;
}

export function AnimalPhotoUploadHeader({
  addPhotosButtonRef,
  fileInputRef,
  cameraInputRef,
  isOptimizing,
  optimizeStatus,
  preset,
  photos,
  animalName,
  totalStoredBytes,
  totalSavingsPct,
  totalOrigBytes,
  photoOffNotice,
  uploadError,
}: AnimalPhotoUploadHeaderProps) {
  return (
    <>
      {/* Section Header & Upload Action */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold">
              Animal Photos ({photos.length})
            </h3>
            <span className="px-2 py-0.5 rounded-md bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono text-[10px] text-[var(--workspace-muted)]">
              Auto-Optimize: {preset.maxDimension}px WebP
            </span>
          </div>
          {photos.length > 0 && (
            <p className="text-[11px] text-[var(--workspace-muted)] font-mono mt-0.5">
              Stored footprint: {formatByteSizePure(totalStoredBytes)}
              {totalSavingsPct > 0
                ? ` · Saved ${totalSavingsPct}% (from ${formatByteSizePure(totalOrigBytes)})`
                : ''}
            </p>
          )}
        </div>

        {!photoOffNotice && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={isOptimizing}
              onClick={() => cameraInputRef.current?.click()}
              className="min-h-9 px-2.5 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-ink)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              {isOptimizing ? optimizeStatus || 'Optimizing...' : 'Snap Photo'}
            </button>
            <button
              ref={addPhotosButtonRef}
              type="button"
              disabled={isOptimizing}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-9 px-2.5 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              {isOptimizing ? optimizeStatus || 'Optimizing...' : 'Upload Photos'}
            </button>
          </div>
        )}
      </div>

      {photoOffNotice && photos.length > 0 && (
        <p className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-3 py-2 text-xs leading-relaxed text-[var(--workspace-ink)] break-words">
          {photoOffNotice}
        </p>
      )}

      {/* The photo saves (add, cover, caption, delete) report here, under the photo controls. */}
      <SaveFailureNotice scope="photos" />

      {uploadError && (
        <div
          role="alert"
          className="p-2.5 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs break-words"
        >
          {uploadError}
        </div>
      )}

      {photos.length === 0 && !photoOffNotice && (
        <p className="text-xs text-[var(--workspace-muted)]">
          No photos yet. Press Snap Photo or Upload Photos above to add photos of {animalName}.
        </p>
      )}
    </>
  );
}
