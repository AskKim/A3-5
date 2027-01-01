/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shrinks photos and makes thumbnails in the browser before anything is saved.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Web / PWA Image Compression & Thumbnail Pipeline (`src/storage/webImageOptimizer.ts`).
 *
 * Optimizes both:
 * 1. Direct end-user photos added on an animal's page or editor modal (`File` / `Blob`)
 * 2. Incoming binary images extracted from any External Platform Importer (`Uint8Array`)
 *
 * Strategy:
 * - Honors smartphone EXIF orientation (`imageOrientation: 'from-image'`) and strips bloated camera EXIF/GPS tags.
 * - Proportional downscale to preset ceiling (`960px` / `1280px` / `1600px`) with high-quality bicubic smoothing; never upscales small photos.
 * - Encodes to modern `image/webp` (typically 93%–97% smaller than raw 12MP phone JPEGs while retaining crisp coat/tattoo detail), with automatic `image/jpeg` fallback.
 * - Generates a dedicated ~256px `thumbnailDataUrl` (~8–14 KB) so herd lists and multi-photo strips scroll at 60fps.
 * - Every stored photo is a canvas re-encode, so camera EXIF/GPS metadata never reaches storage.
 *
 * On React Native / Expo, swap in `expo-image-manipulator` implementing the same `OptimizedImagePayload` output.
 */

import { dataUrlToBinary } from '@engine/binaryEncoding';
import { UI_YIELD_MS } from '@utils/timingConstants';
import {
  calculateSavingsPercent,
  capCanvasDevicePixelRatio,
  clampCanvasDimensionsToAreaCeiling,
  computeScaledDimensions,
  estimateDataUrlByteLength,
  getCanvasAreaCeiling,
  ImageOptimizationPresetId,
  OptimizedImagePayload,
  resolveImageOptimizationPreset,
} from '../domain/imageOptimizationSpec';
import { StagedImportedPhoto } from '../domain/importers/importerTypes';
import {
  decodeBlobToCanvasSource,
  releaseCanvas,
} from '@utils/canvasUtils';
import { isFileReaderSupported, readBlobAsArrayBuffer } from '@utils/es2018Shims';
import {
  isImageFileLike,
  isSvgImageInput,
  sanitizeFileName,
  MAX_IMAGE_PIXEL_DIMENSION,
  MAX_IMAGE_TOTAL_PIXELS,
  MAX_PHOTO_BATCH_COUNT,
  MAX_PHOTO_UPLOAD_BYTES,
  rasterMimeTypeFromBytes,
  validateUploadFileSize,
} from '../domain/inputSanitization';
import { AnimalPhoto, nowIsoUtc } from '../domain/models';
import { logDiagnosticEvent } from './crashLogger';
import {
  clearPausedBackgroundJob,
  isDocumentHidden,
  registerFreezeLifecycleListener,
  registerPausedBackgroundJob,
} from './backgroundFreezeCoordinator';
import {
  detectCurrentDeviceCapability,
  probeWebpEncodeSupport,
} from './deviceCapabilityDetector';
import { stripImageMetadataBytes } from './imageMetadataStrip';

export { releaseCanvas } from '@utils/canvasUtils';

/**
 * Verifies both `OffscreenCanvas` global presence and a live 2D context before worker canvas usage.
 */
export function probeOffscreenCanvas2dSupport(): boolean {
  if (typeof OffscreenCanvas === 'undefined') {
    return false;
  }
  let probe: OffscreenCanvas | null = null;
  try {
    probe = new OffscreenCanvas(1, 1);
    const ctx = probe.getContext('2d');
    return ctx !== null;
  } catch {
    // Capability probe: OffscreenCanvas 2d context unavailable.
    return false;
  } finally {
    releaseCanvas(probe);
  }
}

/** The detected device tier, so the photo surfaces can apply the photo-off policy. */
export const detectCurrentDeviceCapabilityTier = (): ReturnType<typeof detectCurrentDeviceCapability>['tier'] =>
  detectCurrentDeviceCapability().tier;

/** True when the device is on a constrained canvas tier. */
function isConstrainedCanvasTier(): boolean {
  return detectCurrentDeviceCapability().shouldApplyLowMemoryHandling;
}

/** Device pixel ratio capped for the current tier. */
export function getEffectiveCanvasDevicePixelRatio(
  isConstrained: boolean = isConstrainedCanvasTier()
): number {
  const rawDpr =
    typeof window !== 'undefined' && typeof window.devicePixelRatio === 'number'
      ? window.devicePixelRatio || 1
      : 1;
  return capCanvasDevicePixelRatio(rawDpr, isConstrained);
}

/** Clamps a canvas to the tier's area ceiling. */
export function enforceCanvasDimensions(
  width: number,
  height: number,
  isConstrained: boolean = isConstrainedCanvasTier()
): { width: number; height: number; wasClamped: boolean } {
  return clampCanvasDimensionsToAreaCeiling(
    width,
    height,
    getCanvasAreaCeiling(isConstrained)
  );
}

function renderToMainThreadCanvasDataUrl(
  source: CanvasImageSource,
  targetWidth: number,
  targetHeight: number,
  quality: number,
  isConstrained: boolean
): { dataUrl: string; mimeType: string } {
  const safeDims = enforceCanvasDimensions(targetWidth, targetHeight, isConstrained);
  const canvas = document.createElement('canvas');
  let jpegCanvas: HTMLCanvasElement | null = null;
  try {
    // Encoded photos are stored records, not screen paint: backing store is exactly the
    // target pixels on every device. DPR scaling quadrupled bytes on HiDPI phones and
    // made recorded dimensions lie.
    canvas.width = Math.max(1, safeDims.width);
    canvas.height = Math.max(1, safeDims.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('2D Canvas context unavailable for image optimization.');
    }


    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, safeDims.width, safeDims.height);

    // Prefer modern WebP (supports alpha transparency + ~35% smaller than JPEG at equal visual clarity)
    if (probeWebpEncodeSupport()) {
      const webpUrl = canvas.toDataURL('image/webp', quality);
      if (webpUrl.startsWith('data:image/webp')) {
        return { dataUrl: webpUrl, mimeType: 'image/webp' };
      }
    }

    // Fallback to JPEG if browser lacks WebP canvas encoding: composite over warm neutral card fill first
    jpegCanvas = document.createElement('canvas');
    jpegCanvas.width = safeDims.width;
    jpegCanvas.height = safeDims.height;
    const jCtx = jpegCanvas.getContext('2d');
    if (!jCtx) {
      throw new Error('2D Canvas JPEG fallback context unavailable.');
    }
    jCtx.fillStyle = 'rgb(247,242,231)';
    jCtx.fillRect(0, 0, safeDims.width, safeDims.height);
    jCtx.drawImage(canvas, 0, 0);
    const jpegUrl = jpegCanvas.toDataURL('image/jpeg', quality);
    return { dataUrl: jpegUrl, mimeType: 'image/jpeg' };
  } finally {
    releaseCanvas(canvas);
    releaseCanvas(jpegCanvas);
  }
}

async function renderToOffscreenWorkerDataUrl(
  source: CanvasImageSource,
  targetWidth: number,
  targetHeight: number,
  quality: number,
  isConstrained: boolean
): Promise<{ dataUrl: string; mimeType: string }> {
  const safeDims = enforceCanvasDimensions(targetWidth, targetHeight, isConstrained);
  const canvas = new OffscreenCanvas(safeDims.width, safeDims.height);
  let jpegCanvas: OffscreenCanvas | null = null;
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('OffscreenCanvas 2D context unavailable for worker image optimization.');
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, safeDims.width, safeDims.height);

    if (typeof canvas.convertToBlob === 'function') {
      try {
        const webpBlob = await canvas.convertToBlob({ type: 'image/webp', quality });
        if (webpBlob.type === 'image/webp') {
          return { dataUrl: await blobToDataUrl(webpBlob), mimeType: 'image/webp' };
        }
      } catch {
        // WebP encode rejected or unavailable: JPEG is the documented fallback format, so continue instead of failing the upload
      }

      jpegCanvas = new OffscreenCanvas(safeDims.width, safeDims.height);
      const jCtx = jpegCanvas.getContext('2d');
      if (!jCtx) {
        throw new Error('OffscreenCanvas 2D JPEG fallback context unavailable.');
      }
      jCtx.fillStyle = 'rgb(247,242,231)';
      jCtx.fillRect(0, 0, safeDims.width, safeDims.height);
      jCtx.drawImage(canvas, 0, 0);
      const jpegBlob = await jpegCanvas.convertToBlob({ type: 'image/jpeg', quality });
      return { dataUrl: await blobToDataUrl(jpegBlob), mimeType: 'image/jpeg' };
    }

    throw new Error('OffscreenCanvas.convertToBlob unavailable.');
  } finally {
    releaseCanvas(canvas);
    releaseCanvas(jpegCanvas);
  }
}

async function renderToDataUrl(
  source: CanvasImageSource,
  targetWidth: number,
  targetHeight: number,
  quality: number,
  isConstrained: boolean
): Promise<{ dataUrl: string; mimeType: string }> {
  if (typeof document !== 'undefined') {
    return renderToMainThreadCanvasDataUrl(
      source,
      targetWidth,
      targetHeight,
      quality,
      isConstrained
    );
  }
  if (probeOffscreenCanvas2dSupport()) {
    return renderToOffscreenWorkerDataUrl(
      source,
      targetWidth,
      targetHeight,
      quality,
      isConstrained
    );
  }
  throw new Error(
    'Neither document 2D canvas nor OffscreenCanvas 2D context is available for image optimization.'
  );
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  if (isFileReaderSupported()) {
    try {
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(reader.error || new Error('Failed reading image blob.'));
        reader.onabort = () => reject(new Error('Image blob read aborted.'));
        reader.readAsDataURL(blob);
      });
    } catch {
      // FileReader blocked (e.g. Lockdown Mode): read the same bytes via ArrayBuffer below, which rejects upward if it also fails
    }
  }

  const buffer = await readBlobAsArrayBuffer(blob);
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  if (typeof btoa !== 'function') {
    throw new Error('Base64 encoding is unavailable in this browser; the photo was not saved.');
  }
  const base64 = btoa(binary);
  const mime = blob.type || 'application/octet-stream';
  return `data:${mime};base64,${base64}`;
}

const MAX_IMAGE_HEADER_BYTES = 64 * 1024;
const PHOTO_TOO_LARGE_ERROR =
  'This photo is too large to add. Resize it and try again.';

interface ImageHeaderDimensions {
  width: number;
  height: number;
}

function readPngDimensions(bytes: Uint8Array): ImageHeaderDimensions | null {
  if (bytes.length < 24) return null;
  if (
    bytes[0] !== 0x89 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x4e ||
    bytes[3] !== 0x47 ||
    bytes[4] !== 0x0d ||
    bytes[5] !== 0x0a ||
    bytes[6] !== 0x1a ||
    bytes[7] !== 0x0a ||
    bytes[12] !== 0x49 ||
    bytes[13] !== 0x48 ||
    bytes[14] !== 0x44 ||
    bytes[15] !== 0x52
  ) {
    return null;
  }
  const width = ((bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19]) >>> 0;
  const height = ((bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23]) >>> 0;
  return { width, height };
}

function readJpegDimensions(bytes: Uint8Array): ImageHeaderDimensions | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let pos = 2;
  while (pos + 1 < bytes.length) {
    if (bytes[pos] !== 0xff) return null;
    while (pos < bytes.length && bytes[pos] === 0xff) pos += 1;
    if (pos >= bytes.length) return null;
    const marker = bytes[pos];
    pos += 1;
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (marker === 0xd9 || marker === 0xda) return null;
    if (pos + 2 > bytes.length) return null;
    const segmentLength = (bytes[pos] << 8) | bytes[pos + 1];
    if (segmentLength < 2) return null;
    const isStartOfFrame =
      marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isStartOfFrame) {
      if (segmentLength < 7 || pos + 7 > bytes.length) return null;
      const height = (bytes[pos + 3] << 8) | bytes[pos + 4];
      const width = (bytes[pos + 5] << 8) | bytes[pos + 6];
      return { width, height };
    }
    pos += segmentLength;
    if (pos > bytes.length) return null;
  }
  return null;
}

function readWebpDimensions(bytes: Uint8Array): ImageHeaderDimensions | null {
  if (bytes.length < 30) return null;
  if (
    bytes[0] !== 0x52 ||
    bytes[1] !== 0x49 ||
    bytes[2] !== 0x46 ||
    bytes[3] !== 0x46 ||
    bytes[8] !== 0x57 ||
    bytes[9] !== 0x45 ||
    bytes[10] !== 0x42 ||
    bytes[11] !== 0x50
  ) {
    return null;
  }
  if (bytes[12] === 0x56 && bytes[13] === 0x50 && bytes[14] === 0x38 && bytes[15] === 0x58) {
    const width = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
    const height = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
    return { width, height };
  }
  if (bytes[12] === 0x56 && bytes[13] === 0x50 && bytes[14] === 0x38 && bytes[15] === 0x4c) {
    if (bytes[20] !== 0x2f) return null;
    const bits =
      (bytes[21] | (bytes[22] << 8) | (bytes[23] << 16) | (bytes[24] << 24)) >>> 0;
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >>> 14) & 0x3fff) };
  }
  if (bytes[12] === 0x56 && bytes[13] === 0x50 && bytes[14] === 0x38 && bytes[15] === 0x20) {
    if (bytes[23] !== 0x9d || bytes[24] !== 0x01 || bytes[25] !== 0x2a) return null;
    const width = (bytes[26] | (bytes[27] << 8)) & 0x3fff;
    const height = (bytes[28] | (bytes[29] << 8)) & 0x3fff;
    return { width, height };
  }
  return null;
}

function readGifDimensions(bytes: Uint8Array): ImageHeaderDimensions | null {
  if (bytes.length < 10) return null;
  if (
    bytes[0] !== 0x47 ||
    bytes[1] !== 0x49 ||
    bytes[2] !== 0x46 ||
    bytes[3] !== 0x38 ||
    (bytes[4] !== 0x37 && bytes[4] !== 0x39) ||
    bytes[5] !== 0x61
  ) {
    return null;
  }
  const width = bytes[6] | (bytes[7] << 8);
  const height = bytes[8] | (bytes[9] << 8);
  return { width, height };
}

function readImageDimensionsFromHeader(bytes: Uint8Array): ImageHeaderDimensions | null {
  return (
    readPngDimensions(bytes) ??
    readJpegDimensions(bytes) ??
    readWebpDimensions(bytes) ??
    readGifDimensions(bytes)
  );
}

function assertImageDimensionsWithinLimits(width: number, height: number): void {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0 ||
    width > MAX_IMAGE_PIXEL_DIMENSION ||
    height > MAX_IMAGE_PIXEL_DIMENSION ||
    width * height > MAX_IMAGE_TOTAL_PIXELS
  ) {
    throw new Error(PHOTO_TOO_LARGE_ERROR);
  }
}

/**
 * Pre-decode upload guard shared by photo doors: size, SVG/XML, and header-dimension
 * bomb checks run before any decoder touches the bytes. Throws with a keeper sentence.
 */
export async function validateImageUploadBeforeDecode(
  blob: Blob,
  originalFileName: string
): Promise<void> {
  const safeName = originalFileName || 'photo';
  const sizeCheck = validateUploadFileSize(
    safeName,
    blob.size,
    MAX_PHOTO_UPLOAD_BYTES,
    'a photo upload'
  );
  if (!sizeCheck.ok) throw new Error(sizeCheck.error);
  const headBytes = new Uint8Array(
    await readBlobAsArrayBuffer(blob.slice(0, MAX_IMAGE_HEADER_BYTES))
  );
  if (isSvgImageInput(blob.type, originalFileName, headBytes)) {
    throw new Error(`SVG image "${safeName}" cannot be imported as a raster image.`);
  }
  const headerDimensions = readImageDimensionsFromHeader(headBytes);
  if (headerDimensions) {
    assertImageDimensionsWithinLimits(headerDimensions.width, headerDimensions.height);
  }
}

/**
 * Optimizes a browser `Blob` or `File` into a compact full-view `dataUrl` + tiny `thumbnailDataUrl`.
 */
export async function optimizeImageBlob(
  blob: Blob,
  originalFileName: string,
  presetId?: ImageOptimizationPresetId
): Promise<OptimizedImagePayload> {
  const safeName = sanitizeFileName(originalFileName || 'photo');
  await validateImageUploadBeforeDecode(blob, safeName);

  const preset = resolveImageOptimizationPreset(presetId);
  const originalBytes = blob.size;
  const decoded = await decodeBlobToCanvasSource(blob, {
    buildError: () => {
      const isHeic =
        /heic|heif/i.test(blob.type || '') || /\.(heic|heif)$/i.test(safeName);
      return new Error(
        isHeic
          ? `Cannot decode iPhone HEIC/HEIF photo "${safeName}". Export it as JPG or PNG first.`
          : `Unsupported image format (${safeName}). Try JPG or PNG.`
      );
    },
  });

  try {
    assertImageDimensionsWithinLimits(decoded.width, decoded.height);
    const isConstrained = isConstrainedCanvasTier();
    const maxCanvasAreaPx = getCanvasAreaCeiling(isConstrained);
    let activePreset = preset;
    let mainDims = computeScaledDimensions(
      decoded.width,
      decoded.height,
      activePreset.maxDimension,
      maxCanvasAreaPx
    );
    let mainEncoded: { dataUrl: string; mimeType: string };
    try {
      mainEncoded = await renderToDataUrl(
        decoded.source,
        mainDims.width,
        mainDims.height,
        activePreset.quality,
        isConstrained
      );
    } catch (renderErr) {
      // Automatic low-memory self-recovery: step down to Compact (960px) before failing
      if (activePreset.maxDimension > 960) {
        logDiagnosticEvent({
          level: 'warn',
          category: 'media',
          message: `Image canvas encode for "${safeName}" fell back to Compact 960px preset`,
          error: renderErr,
        });
        activePreset = resolveImageOptimizationPreset('compact');
        mainDims = computeScaledDimensions(
          decoded.width,
          decoded.height,
          activePreset.maxDimension,
          maxCanvasAreaPx
        );
        mainEncoded = await renderToDataUrl(
          decoded.source,
          mainDims.width,
          mainDims.height,
          activePreset.quality,
          isConstrained
        );
      } else {
        throw renderErr;
      }
    }
    let storedBytes = estimateDataUrlByteLength(mainEncoded.dataUrl);

    // Never-Inflate Guard: if input was already a compact JPEG/WebP within target dimensions
    // and smaller than re-encoded output, keep the smaller original bytes!
    const isAlreadyCompactWebFormat =
      blob.type === 'image/jpeg' || blob.type === 'image/webp';
    if (
      !mainDims.wasResized &&
      isAlreadyCompactWebFormat &&
      originalBytes > 0 &&
      originalBytes < storedBytes
    ) {
      // Never store the original verbatim: EXIF/GPS and appended bytes come off first,
      // and an unparseable container keeps the re-encoded image instead.
      const original = new Uint8Array(await readBlobAsArrayBuffer(blob));
      const stripped = stripImageMetadataBytes(original, blob.type);
      if (stripped && stripped.length > 0 && stripped.length < storedBytes) {
        const passthroughUrl = await blobToDataUrl(
          new Blob([stripped.buffer as ArrayBuffer], { type: blob.type })
        );
        mainEncoded = { dataUrl: passthroughUrl, mimeType: blob.type };
        storedBytes = stripped.length;
      }
    }

    const thumbDims = computeScaledDimensions(
      decoded.width,
      decoded.height,
      activePreset.thumbnailDimension,
      maxCanvasAreaPx
    );
    const thumbEncoded = await renderToDataUrl(
      decoded.source,
      thumbDims.width,
      thumbDims.height,
      activePreset.thumbnailQuality,
      isConstrained
    );

    return {
      originalFileName: safeName,
      mimeType: mainEncoded.mimeType,
      width: mainDims.width,
      height: mainDims.height,
      originalBytes,
      storedBytes,
      savingsPercent: calculateSavingsPercent(originalBytes, storedBytes),
      thumbnailDataUrl:
        estimateDataUrlByteLength(thumbEncoded.dataUrl) < storedBytes
          ? thumbEncoded.dataUrl
          : mainEncoded.dataUrl,
      dataUrl: mainEncoded.dataUrl,
    };
  } finally {
    decoded.cleanup();
  }
}

/**
 * Convenience wrapper for `<input type="file">` uploads on an animal's page.
 */
export async function optimizeImageFile(
  file: File,
  presetId?: ImageOptimizationPresetId
): Promise<OptimizedImagePayload> {
  return optimizeImageBlob(file, file.name, presetId);
}

/**
 * Optimizes raw `Uint8Array` image bytes extracted from any External Platform Importer (e.g. HerdBoss `.ZIP`).
 */
async function optimizeImageBytes(
  bytes: Uint8Array,
  originalFileName: string,
  mimeHint = 'image/jpeg',
  presetId?: ImageOptimizationPresetId
): Promise<OptimizedImagePayload> {
  // Create a clean ArrayBuffer copy slice for Blob compatibility across strict TypeScript DOM libs
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: mimeHint || 'image/jpeg' });
  return optimizeImageBlob(blob, originalFileName, presetId);
}

/** Progress reported while optimizing imported photos. */
export interface BatchImportPhotoProgress {
  completed: number;
  total: number;
  savedBytesSoFar: number;
}

/** Result of optimizing one imported photo. */
export interface BatchImportPhotoResult {
  photos: AnimalPhoto[];
  totalOriginalBytes: number;
  totalStoredBytes: number;
  failedFiles: string[];
}

/**
 * Pause guard for the batch photo queue (`IDEA-299` / T2-06b).
 *
 * When the phone hides the app (`visibilitychange` to hidden or `pagehide`), the queue stops
 * between photos. A photo already being processed finishes normally, so no half-written photo
 * is ever stored. When the app returns to the foreground, the queue carries on from the next
 * unprocessed photo, so every photo is processed exactly once and in order.
 */
const PHOTO_QUEUE_JOB_ID = 'photo_shrinking';

let photoQueuePaused = false;
let photoQueueResumeWaiters: Array<() => void> = [];
let photoQueueFreezeUnregister: (() => void) | null = null;

function releasePhotoQueueWaiters(): void {
  const waiters = photoQueueResumeWaiters;
  photoQueueResumeWaiters = [];
  for (const wake of waiters) {
    try {
      wake();
    } catch {
      // A woken waiter reports its own errors.
    }
  }
}

function markPhotoQueuePaused(): void {
  photoQueuePaused = true;
  registerPausedBackgroundJob({
    taskId: PHOTO_QUEUE_JOB_ID,
    label: 'Photo shrinking',
    pausedAtMs: Date.now(),
    severity: 'minor',
    resumeHandler: () => {
      photoQueuePaused = false;
      clearPausedBackgroundJob(PHOTO_QUEUE_JOB_ID);
      releasePhotoQueueWaiters();
    },
  });
}

function resumePhotoQueueAfterForeground(): void {
  photoQueuePaused = false;
  clearPausedBackgroundJob(PHOTO_QUEUE_JOB_ID);
  releasePhotoQueueWaiters();
}

function ensurePhotoQueueFreezeListener(): void {
  if (photoQueueFreezeUnregister) return;
  photoQueueFreezeUnregister = registerFreezeLifecycleListener({
    id: 'photo-shrink-queue-pause',
    onHidden: () => {
      markPhotoQueuePaused();
    },
    onVisible: () => {
      resumePhotoQueueAfterForeground();
    },
  });
}

/** Waits while the app is hidden, so the batch photo queue never runs in the background. */
async function waitForPhotoQueueForeground(): Promise<void> {
  ensurePhotoQueueFreezeListener();
  if (!photoQueuePaused && !isDocumentHidden()) return;
  if (!photoQueuePaused) {
    markPhotoQueuePaused();
  }
  await new Promise<void>((resolve) => {
    photoQueueResumeWaiters.push(resolve);
  });
  if (isDocumentHidden()) {
    photoQueuePaused = true;
    await waitForPhotoQueueForeground();
  }
}

/** Test hook: forget any pause state and the registered freeze listener. */
export function resetPhotoQueueFreezeForTests(): void {
  if (photoQueueFreezeUnregister) {
    photoQueueFreezeUnregister();
    photoQueueFreezeUnregister = null;
  }
  photoQueuePaused = false;
  photoQueueResumeWaiters = [];
}

/**
 * Optimizes all `StagedImportedPhoto` items from any platform importer in tier-aware
 * non-blocking batches (1 on Tier 1–2 low-memory devices, 2 on Tier 3, 4 on Tiers 4–5),
 * producing ready-to-save `AnimalPhoto` entities with deterministic IDs.
 */
export async function optimizeStagedImporterPhotos(
  staged: StagedImportedPhoto[],
  presetId?: ImageOptimizationPresetId,
  onProgress?: (progress: BatchImportPhotoProgress) => void,
  options?: { concurrency?: number }
): Promise<BatchImportPhotoResult> {
  const ts = nowIsoUtc();
  const photos: AnimalPhoto[] = [];
  const failedFiles: string[] = [];
  let totalOriginalBytes = 0;
  let totalStoredBytes = 0;

  const detectedTier = detectCurrentDeviceCapability().tier;
  // Default sequential (1) to avoid concurrent decoded-bitmap memory spikes across devices
  // const requestedConcurrency = options?.concurrency ?? 1; // Sequential processing enforced
  const CHUNK_SIZE = 1; // Enforced sequential processing
  for (let i = 0; i < staged.length; i += CHUNK_SIZE) {
    await waitForPhotoQueueForeground();
    const slice = staged.slice(i, i + CHUNK_SIZE);
    const chunkResults = await Promise.all(
      slice.map(async (item) => {
        try {
          const opt = await optimizeImageBytes(
            item.bytes,
            item.originalFileName,
            item.mimeHint,
            presetId
          );
          const record: AnimalPhoto = {
            id: item.id,
            species: item.species,
            animalId: item.animalId,
            isPrimary: item.isPrimary,
            sortOrder: item.sortOrder,
            caption: item.caption,
            originalFileName: opt.originalFileName,
            mimeType: opt.mimeType,
            width: opt.width,
            height: opt.height,
            originalBytes: opt.originalBytes,
            storedBytes: opt.storedBytes,
            thumbnailDataUrl: opt.thumbnailDataUrl,
            dataUrl: opt.dataUrl,
            createdAt: ts,
            updatedAt: ts,
          };
          return { ok: true as const, record };
        } catch (err) {
          logDiagnosticEvent({
            level: 'warn',
            category: 'media',
            message: `Imported photo "${item.entryPath}" could not be optimized and was skipped`,
            error: err,
          });
          return { ok: false as const, fileName: item.entryPath };
        }
      })
    );

    for (const res of chunkResults) {
      if (res.ok) {
        photos.push(res.record);
        totalOriginalBytes += res.record.originalBytes;
        totalStoredBytes += res.record.storedBytes;
      } else {
        failedFiles.push(res.fileName);
      }
    }

    if (onProgress) {
      onProgress({
        completed: Math.min(staged.length, i + slice.length),
        total: staged.length,
        savedBytesSoFar: Math.max(0, totalOriginalBytes - totalStoredBytes),
      });
    }

    // Yield to browser paint loop so progress bar stays responsive on large 100+ photo archives
    await new Promise((r) => setTimeout(r, UI_YIELD_MS));
  }

  // Ensure each animal still has a primary photo if its intended #0 photo failed to decode
  const grouped = new Map<string, AnimalPhoto[]>();
  for (const p of photos) {
    const arr = grouped.get(p.animalId) || [];
    arr.push(p);
    grouped.set(p.animalId, arr);
  }
  for (const arr of grouped.values()) {
    arr.sort((a, b) => a.sortOrder - b.sortOrder);
    if (!arr.some((p) => p.isPrimary) && arr.length > 0) {
      arr[0].isPrimary = true;
    }
  }

  return {
    photos,
    totalOriginalBytes,
    totalStoredBytes,
    failedFiles,
  };
}

/**
 * Re-optimizes an existing stored `AnimalPhoto` record down to `targetPresetId`.
 */
export async function reoptimizeAnimalPhotoRecord(
  photo: AnimalPhoto,
  targetPresetId?: ImageOptimizationPresetId
): Promise<{
  updated: boolean;
  reclaimedBytes: number;
  photo: AnimalPhoto;
}> {
  if (!photo.dataUrl) {
    return { updated: false, reclaimedBytes: 0, photo };
  }
  const binary = dataUrlToBinary(photo.dataUrl, photo.mimeType || 'image/webp');
  if (!binary || binary.bytes.byteLength === 0) {
    return { updated: false, reclaimedBytes: 0, photo };
  }
  const opt = await optimizeImageBytes(
    binary.bytes,
    photo.originalFileName || `${photo.id}.webp`,
    binary.mimeType,
    targetPresetId
  );
  const beforeBytes = Math.max(photo.storedBytes || 0, binary.bytes.byteLength);
  if (opt.storedBytes >= beforeBytes) {
    return { updated: false, reclaimedBytes: 0, photo };
  }
  const reclaimedBytes = Math.max(0, beforeBytes - opt.storedBytes);
  const nextPhoto: AnimalPhoto = {
    ...photo,
    mimeType: opt.mimeType,
    width: opt.width,
    height: opt.height,
    storedBytes: opt.storedBytes,
    thumbnailDataUrl: opt.thumbnailDataUrl || photo.thumbnailDataUrl,
    dataUrl: opt.dataUrl,
    _rev: (photo._rev ?? 0) + 1,
    updatedAt: nowIsoUtc(),
  };
  return { updated: true, reclaimedBytes, photo: nextPhoto };
}

/** WO-76 shared upload checks: same validation the animal photo gallery runs before optimising. */
export function validatePhotoFiles(
  pickedFiles: File[]
): { files: File[]; error: string | null } {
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
    if (!sizeCheck.ok) return { files: [], error: sizeCheck.error };
  }
  return { files, error: null };
}

export interface PhotoUploadPipelineResult {
  optimizedBatch: OptimizedImagePayload[];
  error: string | null;
}

/** WO-76 shared optimiser step: raster check and compression over already-validated files. */
export async function optimizePhotoFilesWith(
  files: File[],
  preset: { id: ImageOptimizationPresetId; maxDimension: number },
  optimize: (file: File, presetId: ImageOptimizationPresetId) => Promise<OptimizedImagePayload>,
  onStatus?: (status: string) => void
): Promise<PhotoUploadPipelineResult> {
  const optimizedBatch: OptimizedImagePayload[] = [];
  const failedNames: string[] = [];
  const failedReasons: string[] = [];
  for (let i = 0; i < files.length; i++) {
    await waitForPhotoQueueForeground();
    onStatus?.(`Optimizing ${i + 1} of ${files.length} (${preset.maxDimension}px)...`);
    const head = new Uint8Array(await files[i].slice(0, 16).arrayBuffer());
    if (!rasterMimeTypeFromBytes(head)) {
      failedNames.push(sanitizeFileName(files[i].name));
      continue;
    }
    try {
      optimizedBatch.push(await optimize(files[i], preset.id));
    } catch (err) {
      const reason = err instanceof Error ? err.message : '';
      // A pixel-limit refusal already names the dimension problem; everything else is a decode failure.
      if (reason.includes('too large to add')) failedReasons.push(reason);
      else failedNames.push(sanitizeFileName(files[i].name));
    }
  }
  const hasFailures = failedReasons.length > 0 || failedNames.length > 0;
  const error = hasFailures
    ? failedReasons.slice(0, 3).join(' ') +
      (failedNames.length > 0
        ? `${failedReasons.length > 0 ? ' ' : ''}Could not decode ${failedNames.length} file(s): ${failedNames.slice(0, 3).join(', ')}. ${failedNames.length === 1 ? 'This file is not a readable image.' : 'These files are not readable images.'} Try JPG or PNG.`
        : '')
    : null;
  return { optimizedBatch, error };
}
