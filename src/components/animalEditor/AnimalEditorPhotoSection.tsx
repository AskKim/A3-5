/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor's photo strip — pick photos, watch the compression
 * savings, and remove a staged shot before saving.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational only: the modal owns the staged photos, the optimizer call and the file input ref.
 * Markup is the block moved verbatim out of `AnimalEditorModal` (IMP-523), so the rendered DOM is
 * unchanged by the extraction.
 */

import { Camera, Trash2 } from 'lucide-react';
import React, { RefObject } from 'react';
import {
  calculateSavingsPercent,
  formatByteSizePure,
  OptimizedImagePayload,
} from '../../domain/imageOptimizationSpec';
import { PHOTO_OFF_DEVICE_SENTENCE } from '../../app/ports/imageOptimizer';
import { MUTED_TEXT_XS_MEDIUM_CLASS, ROW_BETWEEN_CLASS } from './animalEditorClasses';

interface AnimalEditorPhotoSectionProps {
  inputRef: RefObject<HTMLInputElement | null>;
  stagedPhotos: OptimizedImagePayload[];
  isOptimizingPhotos: boolean;
  photoError: string | null;
  maxDimension: number;
  onSelectFiles: (files: FileList | null) => void;
  onRemovePhoto: (index: number) => void;
  photosOff?: boolean;
}

export const AnimalEditorPhotoSection: React.FC<AnimalEditorPhotoSectionProps> = ({
  inputRef,
  stagedPhotos,
  isOptimizingPhotos,
  photoError,
  maxDimension,
  onSelectFiles,
  onRemovePhoto,
  photosOff = false,
}) => (
  <>
          {photosOff ? (
            <div className="border-t border-[var(--workspace-border)] pt-4">
              <p className="text-xs leading-relaxed text-[var(--workspace-ink)]">
                {PHOTO_OFF_DEVICE_SENTENCE}
              </p>
            </div>
          ) : (
          <>
          {/* Direct Photo Upload & Compression Strip */}
          <div className="border-t border-[var(--workspace-border)] pt-4 space-y-2.5">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                void onSelectFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <div className={ROW_BETWEEN_CLASS}>
              <div>
                <span className={MUTED_TEXT_XS_MEDIUM_CLASS}>
                  Add photos (resized to {maxDimension}px for the app)
                </span>
                {stagedPhotos.length > 0 && (
                  <div className="text-[11px] font-mono text-[var(--workspace-sage)]">
                    Staged {stagedPhotos.length} photo{stagedPhotos.length === 1 ? '' : 's'} ·{' '}
                    {formatByteSizePure(
                      stagedPhotos.reduce((a, b) => a + b.storedBytes, 0)
                    )}{' '}
                    total (saved{' '}
                    {calculateSavingsPercent(
                      stagedPhotos.reduce((a, b) => a + b.originalBytes, 0),
                      stagedPhotos.reduce((a, b) => a + b.storedBytes, 0)
                    )}
                    %)
                  </div>
                )}
              </div>
              <button
                type="button"
                disabled={isOptimizingPhotos}
                onClick={() => inputRef.current?.click()}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                {isOptimizingPhotos ? 'Resizing...' : '+ Choose photos'}
              </button>
            </div>

            {photoError && (
              <div
                role="alert"
                className="p-2.5 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs"
              >
                {photoError}
              </div>
            )}

            {stagedPhotos.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {stagedPhotos.map((p, idx) => (
                  <div
                    key={`${p.originalFileName}-${idx}`}
                    className="relative w-16 h-16 rounded-xl overflow-hidden border border-[var(--workspace-border)] shrink-0"
                  >
                    <img
                      src={p.thumbnailDataUrl}
                      alt={p.originalFileName}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => onRemovePhoto(idx)}
                      aria-label="Remove staged photo"
                      className="absolute top-0.5 right-0.5 w-6 h-6 rounded-md bg-black/75 text-white flex items-center justify-center"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          </>
          )}
  </>
);
