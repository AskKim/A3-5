/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Captures a feed tag photo and reads its lot number before the image is compressed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pre-Compression Feed Tag OCR & Biosecurity Image Capture Pipeline (`src/storage/feedTagOcr.ts`).
 *
 * Strategy:
 * 1. Decodes the full-resolution feed tag / receipt image BEFORE compression.
 * 2. Renders an EXIF-oriented, contrast-boosted grayscale canvas (capped safely at 2200px)
 *    so faded mill inkjet stamps remain readable to OCR without crashing mobile memory.
 * 3. Attempts Chromium/Android native `TextDetector` first (zero-network, instant),
 *    then lazy-loads `tesseract.js` in a bounded worker with `try/finally` termination.
 * 4. Fails softly offline (`status: 'offline_manual'`) so breeders can always inspect the photo
 *    and enter or override the stamped lot number manually.
 * 5. Compresses the stored tag image via `optimizeImageBlob(..., 'compact')` afterwards.
 */

import {
  extractFeedTagDetailsFromOcrText,
  FeedTagOcrParseResult,
} from '@askkim/pedigree-feed/feedInventory';
import { OptimizedImagePayload } from '../domain/imageOptimizationSpec';
import { isImageFileLike, sanitizeFileName } from '../domain/inputSanitization';
import { todayDateIso } from '../domain/models';
import {
  buildContrastGrayscaleCanvas,
  decodeBlobToCanvasSource,
  releaseCanvas,
} from '@utils/canvasUtils';
import { optimizeImageBlob, validateImageUploadBeforeDecode } from './webImageOptimizer';
import { OCR_ENGINE_PATHS, OCR_WORKER_TIMEOUT_MS } from './ocrEngineAssets';
import { getEffectiveOnlineStatus, MANUAL_OFFLINE_OCR_MESSAGE } from './storageProtection';

type FeedTagOcrStatus =
  | 'detected'
  | 'no_lot_found'
  | 'offline_manual'
  | 'ocr_failed';

export interface FeedTagCaptureResult {
  status: FeedTagOcrStatus;
  engine: 'native-text-detector' | 'tesseract-js' | 'none';
  rawText: string;
  confidence: number;
  parsed: FeedTagOcrParseResult;
  optimizedImage: OptimizedImagePayload;
  capturedDateIso: string;
  warningMessage?: string;
}

interface NativeDetectedTextBlock {
  rawValue?: string;
}

interface NativeTextDetectorConstructor {
  new (): {
    detect(image: ImageBitmapSource): Promise<NativeDetectedTextBlock[]>;
  };
}

const OCR_MAX_DIMENSION_PX = 2200;

async function tryNativeTextDetector(canvas: HTMLCanvasElement): Promise<string> {
  const win = typeof window !== 'undefined' ? (window as unknown as { TextDetector?: NativeTextDetectorConstructor }) : undefined;
  const DetectorCtor = win?.TextDetector;
  if (typeof DetectorCtor !== 'function') return '';
  try {
    const detector = new DetectorCtor();
    const blocks = await detector.detect(canvas);
    return blocks
      .map((b) => (typeof b.rawValue === 'string' ? b.rawValue.trim() : ''))
      .filter(Boolean)
      .join('\n');
  } catch {
    // Absence is the answer: failed native OCR text extraction returns empty string.
    return '';
  }
}

async function runTesseractWorkerWithTimeout(
  canvas: HTMLCanvasElement,
  onProgress?: (stageLabel: string, progressPct?: number) => void
): Promise<{ text: string; confidence: number }> {
  let worker: { terminate: () => Promise<unknown> } | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let cancelled = false;

  const workPromise = (async () => {
    onProgress?.('Loading local OCR recognizer...', 20);
    // NETWORK-GAIN-LOSS-1: load the OCR chunk inside the timed race, so a flaky signal cannot
    // hang the scan before the shared OCR timeout even starts.
    const { createWorker } = await import('tesseract.js');
    if (cancelled) throw new Error('Feed tag OCR timed out. Enter or adjust the stamped lot code manually.');
    const createdWorker = await createWorker('eng', 1, {
      // Same-origin worker/core/data: tesseract's jsDelivr defaults are never used.
      ...OCR_ENGINE_PATHS,
      logger: (msg) => {
        if (msg.status === 'recognizing text' && typeof msg.progress === 'number') {
          onProgress?.('Reading stamped lot numbers...', Math.round(35 + msg.progress * 55));
        }
      },
    });
    worker = createdWorker;
    if (cancelled) {
      // Timed out while the worker was still starting: kill it, never recognize.
      await createdWorker.terminate().catch(() => undefined);
      throw new Error('Feed tag OCR timed out. Enter or adjust the stamped lot code manually.');
    }
    const res = await createdWorker.recognize(canvas);
    return {
      text: typeof res.data?.text === 'string' ? res.data.text : '',
      confidence:
        typeof res.data?.confidence === 'number' && Number.isFinite(res.data.confidence)
          ? Math.max(0, Math.min(100, Math.round(res.data.confidence)))
          : 0,
    };
  })();

  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('Feed tag OCR timed out. Enter or adjust the stamped lot code manually.'));
    }, OCR_WORKER_TIMEOUT_MS);
  });

  void workPromise.catch(() => undefined);
  try {
    return await Promise.race([workPromise, timeoutPromise]);
  } catch (err) {
    cancelled = true;
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
    if (worker) {
      try {
        await (worker as { terminate: () => Promise<unknown> }).terminate();
      } catch {
        // Ignore worker cleanup errors
      }
    }
  }
}

/**
 * Captures a feed bag tag / receipt photo, executes pre-compression OCR to index mill lot codes,
 * and compresses the stored photo afterwards so heavy phone photos never bloat local SQLite.
 */
export async function captureFeedTagWithPreCompressionOcr(
  file: File,
  onProgress?: (stageLabel: string, progressPct?: number) => void
): Promise<FeedTagCaptureResult> {
  const safeName = sanitizeFileName(file.name || 'feed-tag.jpg');
  if (!isImageFileLike(file)) {
    throw new Error(`"${safeName}" is not an image file. Choose a JPG, PNG, or WebP photo.`);
  }
  // Size/SVG/dimension-bomb guards run before any decoder touches the upload.
  await validateImageUploadBeforeDecode(file, safeName);
  onProgress?.('Decoding full-resolution tag image...', 10);

  let rawText = '';
  let confidence = 0;
  let engine: FeedTagCaptureResult['engine'] = 'none';
  let warningMessage: string | undefined;
  let ocrErroredOffline = false;

  const decoded = await decodeBlobToCanvasSource(file, {
    buildError: () => new Error('Could not decode image file for feed tag OCR.'),
  });
  let ocrCanvas: HTMLCanvasElement | null = null;

  try {
    ocrCanvas = buildContrastGrayscaleCanvas(decoded.source, decoded.width, decoded.height, {
      maxDimensionPx: OCR_MAX_DIMENSION_PX,
      contrast: 1.38,
      contextErrorMessage: '2D Canvas context unavailable for feed tag OCR.',
    });

    // 1. Fast zero-network native TextDetector if available
    const nativeText = await tryNativeTextDetector(ocrCanvas);
    const nativeParsed = nativeText ? extractFeedTagDetailsFromOcrText(nativeText) : null;
    if (nativeText && nativeParsed && nativeParsed.bestLotNumber) {
      rawText = nativeText;
      confidence = 85;
      engine = 'native-text-detector';
    } else if (!getEffectiveOnlineStatus()) {
      // Manual Offline Mode (or no network): the OCR engine is not cached on this device yet, so do
      // not reach for it. The photo is still saved and the lot number can be entered by hand.
      ocrErroredOffline = true;
      warningMessage = MANUAL_OFFLINE_OCR_MESSAGE;
    } else {
      // 2. Fallback to lazy tesseract.js OCR on the pre-compressed high-contrast canvas
      try {
        const tessRes = await runTesseractWorkerWithTimeout(ocrCanvas, onProgress);
        rawText = tessRes.text || nativeText;
        confidence = tessRes.confidence;
        engine = 'tesseract-js';
      } catch (err) {
        // Fallback: use native OCR text when tesseract-js fails; else surface error.
        if (nativeText) {
          rawText = nativeText;
          confidence = 60;
          engine = 'native-text-detector';
        } else {
          ocrErroredOffline = true;
          const msg = err instanceof Error ? err.message : 'OCR unavailable';
          const looksOffline =
            (typeof navigator !== 'undefined' && navigator.onLine === false) ||
            /fetch|network|failed|load|import|traineddata|timeout/i.test(msg);
          warningMessage = looksOffline
            ? 'Offline or OCR language pack uncached — tag photo was saved cleanly. Enter the lot number manually.'
            : `OCR could not read stamp (${msg}). Tag photo saved cleanly; enter lot number manually.`;
        }
      }
    }
  } finally {
    releaseCanvas(ocrCanvas);
    ocrCanvas = null;
    decoded.cleanup();
  }

  onProgress?.('Compressing tag image for compact local storage...', 92);
  const optimizedImage = await optimizeImageBlob(file, safeName, 'compact');
  const parsed = extractFeedTagDetailsFromOcrText(rawText);

  let status: FeedTagOcrStatus = 'no_lot_found';
  if (parsed.bestLotNumber) {
    status = 'detected';
  } else if (ocrErroredOffline) {
    status = 'offline_manual';
  } else if (!rawText.trim()) {
    status = 'no_lot_found';
    warningMessage =
      warningMessage ||
      'No readable text detected on tag stamp (faded ink or glare). Confirm lot number manually.';
  } else {
    warningMessage =
      'Text was scanned, but no clear mill lot code matched automatically — select a token or type manually.';
  }

  onProgress?.('Done', 100);

  return {
    status,
    engine,
    rawText: parsed.sanitizedRawText,
    confidence,
    parsed,
    optimizedImage,
    capturedDateIso: todayDateIso(),
    warningMessage,
  };
}
