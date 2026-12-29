/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Runs one picked photo (or a batch) through the same checks and shrinking step the animal photo gallery uses.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared photo upload pipeline for WO-76: validation, raster check and `optimizeImageFile` calls
 * extracted from `AnimalPhotoGallery.tsx` so the gallery and the Quick Snap sheet share one
 * compression path and cannot drift.
 */
import {
  isImageFileLike,
  MAX_PHOTO_BATCH_COUNT,
  MAX_PHOTO_UPLOAD_BYTES,
  rasterMimeTypeFromBytes,
  sanitizeFileName,
  validateUploadFileSize,
} from '../domain/inputSanitization';
import type { ImageOptimizationPresetId, OptimizedImagePayload } from '../domain/imageOptimizationSpec';
import { getImageOptimizerPort } from '../app/ports/imageOptimizer';

export interface PhotoUploadPipelineResult {
  optimizedBatch: OptimizedImagePayload[];
  error: string | null;
}

/** Synchronous checks that run before any optimising work starts. */
export function validatePhotoFiles(pickedFiles: File[]): { files: File[]; error: string | null } {
  const files = pickedFiles.filter(isImageFileLike);
  if (files.length === 0) {
    return {
      files: [],
      error: 'Please choose one or more image files (JPG, PNG, WebP, AVIF, GIF, BMP, HEIC, HEIF).',
    };
  }
  if (files.length > MAX_PHOTO_BATCH_COUNT) {
    return {
      files: [],
      error: `Selected ${files.length} images. To protect mobile browser memory, please add up to ${MAX_PHOTO_BATCH_COUNT} photos per batch.`,
    };
  }

  for (const file of files) {
    const sizeCheck = validateUploadFileSize(
      file.name,
      file.size,
      MAX_PHOTO_UPLOAD_BYTES,
      'a photo upload'
    );
    if (!sizeCheck.ok) {
      return { files: [], error: sizeCheck.error };
    }
  }
  return { files, error: null };
}

/** Raster check and optimisation step over already-validated files. */
export async function optimizePhotoFiles(
  files: File[],
  preset: { id: ImageOptimizationPresetId; maxDimension: number },
  onStatus?: (status: string) => void
): Promise<PhotoUploadPipelineResult> {
  const optimizedBatch: OptimizedImagePayload[] = [];
  const failedNames: string[] = [];
  const failedReasons: string[] = [];

  for (let i = 0; i < files.length; i++) {
    onStatus?.(`Optimizing ${i + 1} of ${files.length} (${preset.maxDimension}px)...`);
    const head = new Uint8Array(await files[i].slice(0, 16).arrayBuffer());
    if (!rasterMimeTypeFromBytes(head)) {
      failedNames.push(sanitizeFileName(files[i].name));
      continue;
    }
    try {
      const result = await getImageOptimizerPort().optimizeImageFile(files[i], preset.id);
      optimizedBatch.push(result);
    } catch (err) {
      const reason = err instanceof Error ? err.message : '';
      // A pixel-limit refusal already names the dimension problem; everything else is a decode failure.
      if (reason.includes('too large to add')) {
        failedReasons.push(reason);
      } else {
        failedNames.push(sanitizeFileName(files[i].name));
      }
    }
  }

  const hasFailures = failedReasons.length > 0 || failedNames.length > 0;
  const error = hasFailures
    ? failedReasons.slice(0, 3).join(' ') +
      (failedNames.length > 0
        ? `${failedReasons.length > 0 ? ' ' : ''}Could not decode ${failedNames.length} file(s): ${failedNames.slice(0, 3).join(', ')}. ${failedNames.length === 1 ? 'This file is not a readable image.' : 'These files are not readable images.'}`
        : '')
    : null;

  return { optimizedBatch, error };
}

/** Validation plus optimisation in one call for single-shot callers. */
export async function runPhotoUploadPipeline(
  pickedFiles: File[],
  preset: { id: ImageOptimizationPresetId; maxDimension: number },
  onStatus?: (status: string) => void
): Promise<PhotoUploadPipelineResult> {
  const validation = validatePhotoFiles(pickedFiles);
  if (validation.error) return { optimizedBatch: [], error: validation.error };
  return optimizePhotoFiles(validation.files, preset, onStatus);
}
