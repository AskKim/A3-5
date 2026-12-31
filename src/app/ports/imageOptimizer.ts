/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Lets any photo screen shrink an image before saving, without loading the whole image pipeline itself.
 * PART 2 — FOR AI / DEVELOPERS:
 * Image-optimization capability port.
 *
 * Six editors and panels compress uploads by calling `optimizeImageFile` /
 * `optimizeStagedImporterPhotos` straight out of `src/storage/webImageOptimizer.ts`. That made every photo
 * surface depend on a storage module (and on a canvas/worker chain) it cannot be rendered without.
 * The port is a module-level injectable, like the diagnostics port, so a test can hand a surface a
 * fake optimizer without a canvas.
 */
import {
  detectCurrentDeviceCapabilityTier as detectDeviceCapabilityTier,
  optimizeImageFile,
  optimizePhotoFilesWith,
  optimizeStagedImporterPhotos,
  validatePhotoFiles as validatePhotoFilesIn,
  type BatchImportPhotoProgress,
  type PhotoUploadPipelineResult,
} from '../../storage/webImageOptimizer';

/** Kept as a local wrapper, not a re-export, so consumers do not add a direct edge to the storage chunk. */
export const detectCurrentDeviceTierForPhotos = (): ReturnType<typeof detectDeviceCapabilityTier> =>
  detectDeviceCapabilityTier();

export type { BatchImportPhotoProgress };

/** Everything the photo surfaces need from the optimizer. */
export interface ImageOptimizerPort {
  optimizeImageFile: typeof optimizeImageFile;
  optimizeStagedImporterPhotos: typeof optimizeStagedImporterPhotos;
}

/** The browser implementation over the real canvas/worker optimizer. */
export const browserImageOptimizerPort: ImageOptimizerPort = {
  optimizeImageFile,
  optimizeStagedImporterPhotos,
};

let activePort: ImageOptimizerPort = browserImageOptimizerPort;

export function getImageOptimizerPort(): ImageOptimizerPort {
  return activePort;
}

/** Swaps the port (tests, alternate shells). Returns the previous port for easy restoration. */
export function setImageOptimizerPort(next: ImageOptimizerPort): ImageOptimizerPort {
  const previous = activePort;
  activePort = next;
  return previous;
}

export function resetImageOptimizerPort(): void {
  activePort = browserImageOptimizerPort;
}

export const PHOTO_OFF_DEVICE_SENTENCE =
  'Photos are off on this device because it has very little memory, and photos can make the app slow or close.';

export const PHOTO_PREPARE_FAILED_SENTENCE =
  'This photo could not be prepared on this browser. Choose a JPG or PNG photo, or try a smaller one.';

/** True only on Tier 1, the very small phone. Tiers 2 to 5 keep photos. */
function photosAreOffForTier(
  tier: ReturnType<typeof detectCurrentDeviceTierForPhotos>
): boolean {
  return tier === 1;
}

/** True when the assessed device is the low tier that keeps no photos. */
function photosAreOffForAssessment(assessment: {
  tier: ReturnType<typeof detectCurrentDeviceTierForPhotos>;
}): boolean {
  return photosAreOffForTier(assessment.tier);
}

/** The one photo-free sentence for a low-tier assessment, or null on the other tiers. */
export function photoOffNoticeForAssessment(assessment: {
  tier: ReturnType<typeof detectCurrentDeviceTierForPhotos>;
}): string | null {
  return photosAreOffForAssessment(assessment) ? PHOTO_OFF_DEVICE_SENTENCE : null;
}

/** The one photo-off sentence when this device is the low tier that keeps no photos, else null. */

export type { PhotoUploadPipelineResult };

/** WO-76 shared upload checks, through the optimizer layer so screens share one compression path. */
export function validatePhotoFiles(files: File[]): { files: File[]; error: string | null } {
  return validatePhotoFilesIn(files);
}

/** Same compression path as the animal photo gallery, through the injectable optimizer port. */
export function optimizePhotoFiles(
  files: File[],
  preset: { id: import('../../domain/imageOptimizationSpec').ImageOptimizationPresetId; maxDimension: number },
  onStatus?: (status: string) => void
): Promise<PhotoUploadPipelineResult> {
  return optimizePhotoFilesWith(
    files,
    preset,
    (file, presetId) => getImageOptimizerPort().optimizeImageFile(file, presetId),
    onStatus
  );
}
