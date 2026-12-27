// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A breeder photographs a feed bag's mill stamp. This suite proves what the
 * capture pipeline tells them: the lot number it read, or the exact sentence explaining why it
 * could not read one and what to do instead — never a silent "no lot".
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/storage/feedTagOcr.ts` had 0% branch and 0% function coverage: no suite ever drove
 * `captureFeedTagWithPreCompressionOcr`, so every engine decision — native `TextDetector`, the
 * tesseract fallback, the offline fallback and the "read text but no lot code" warning — was
 * unmeasured. The canvas helpers and the image optimiser are mocked at their module boundary
 * (they are separately tested); the OCR engines are injected the way the module itself resolves
 * them: `window.TextDetector` for the native path and `tesseract.js`'s `createWorker` for the
 * fallback. Every expectation here is a field a caller renders or acts on — status, engine,
 * confidence, the parsed lot code and the warning sentence.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const optimizeImageBlob = vi.fn();
const decodeBlobToCanvasSource = vi.fn();
const buildContrastGrayscaleCanvas = vi.fn();
const releaseCanvas = vi.fn();
const createWorker = vi.fn();

vi.mock('../webImageOptimizer', () => ({
  optimizeImageBlob: (...args: unknown[]) => optimizeImageBlob(...args),
  validateImageUploadBeforeDecode: async () => undefined,
}));

vi.mock('@utils/canvasUtils', () => ({
  decodeBlobToCanvasSource: (...args: unknown[]) => decodeBlobToCanvasSource(...args),
  buildContrastGrayscaleCanvas: (...args: unknown[]) => buildContrastGrayscaleCanvas(...args),
  releaseCanvas: (...args: unknown[]) => releaseCanvas(...args),
}));

vi.mock('tesseract.js', () => ({
  createWorker: (...args: unknown[]) => createWorker(...args),
}));

import { captureFeedTagWithPreCompressionOcr } from '../feedTagOcr';
import { resetConnectivityStateForTests, setManualOfflineMode } from '../storageProtection';
import { MANUAL_OFFLINE_OCR_MESSAGE } from '../storageProtection';

const OPTIMIZED = {
  originalFileName: 'tag.jpg',
  mimeType: 'image/jpeg',
  width: 1200,
  height: 900,
  originalBytes: 900_000,
  storedBytes: 42_000,
  savingsPercent: 95,
  thumbnailDataUrl: 'data:image/jpeg;base64,thumb',
  dataUrl: 'data:image/jpeg;base64,full',
};

function tagFile(): File {
  return new File([new Uint8Array([0xff, 0xd8, 0xff])], 'tag.jpg', { type: 'image/jpeg' });
}

function fakeCanvas(): HTMLCanvasElement {
  return { width: 1200, height: 900 } as unknown as HTMLCanvasElement;
}

type DetectorCtor = new () => { detect: (image: unknown) => Promise<{ rawValue?: string }[]> };

function installNativeDetector(blocks: { rawValue?: string }[] | Error): void {
  const ctor = class {
    async detect(): Promise<{ rawValue?: string }[]> {
      if (blocks instanceof Error) throw blocks;
      return blocks;
    }
  };
  (window as unknown as { TextDetector?: DetectorCtor }).TextDetector = ctor as DetectorCtor;
}

function removeNativeDetector(): void {
  delete (window as unknown as { TextDetector?: DetectorCtor }).TextDetector;
}

function stubTesseract(result: { text: string; confidence: number } | Error): void {
  createWorker.mockImplementation(async () => ({
    recognize: async () => {
      if (result instanceof Error) throw result;
      return { data: { text: result.text, confidence: result.confidence } };
    },
    terminate: vi.fn(async () => undefined),
  }));
}

beforeEach(() => {
  optimizeImageBlob.mockReset();
  decodeBlobToCanvasSource.mockReset();
  buildContrastGrayscaleCanvas.mockReset();
  releaseCanvas.mockReset();
  createWorker.mockReset();
  removeNativeDetector();
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });

  optimizeImageBlob.mockResolvedValue(OPTIMIZED);
  decodeBlobToCanvasSource.mockResolvedValue({
    source: fakeCanvas(),
    width: 1200,
    height: 900,
    cleanup: vi.fn(),
  });
  buildContrastGrayscaleCanvas.mockReturnValue(fakeCanvas());
});

afterEach(() => {
  removeNativeDetector();
  resetConnectivityStateForTests();
  vi.useRealTimers();
});

describe('feed tag capture before compression', () => {
  it('reads a lot code with the native detector and stores the compact image', async () => {
    installNativeDetector([{ rawValue: 'MILL LOT: 4291A-0814' }, { rawValue: 'NET WT 50 LB' }]);
    const progress: string[] = [];

    const result = await captureFeedTagWithPreCompressionOcr(tagFile(), (label) => progress.push(label));

    expect(result.status).toBe('detected');
    expect(result.engine).toBe('native-text-detector');
    expect(result.confidence).toBe(85);
    expect(result.parsed.bestLotNumber).toBe('4291A-0814');
    expect(result.rawText).toContain('4291A-0814');
    expect(result.optimizedImage).toEqual(OPTIMIZED);
    expect(result.capturedDateIso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(result.warningMessage).toBeUndefined();
    expect(progress[0]).toBe('Decoding full-resolution tag image...');
    expect(progress).toContain('Compressing tag image for compact local storage...');
    expect(progress.at(-1)).toBe('Done');
    expect(optimizeImageBlob).toHaveBeenCalledWith(expect.any(File), 'tag.jpg', 'compact');
    expect(releaseCanvas).toHaveBeenCalled();
    expect(createWorker).not.toHaveBeenCalled();
  });

  it('falls back to tesseract when no native detector exists and rounds its confidence', async () => {
    stubTesseract({ text: 'PURINA FEED\nLOT NO. 26088A\nMFG DATE 2026-01-14', confidence: 87.6 });
    const progress: { label: string; pct?: number }[] = [];

    const result = await captureFeedTagWithPreCompressionOcr(tagFile(), (label, pct) =>
      progress.push({ label, pct })
    );

    expect(result.status).toBe('detected');
    expect(result.engine).toBe('tesseract-js');
    expect(result.confidence).toBe(88);
    expect(result.parsed.bestLotNumber).toBe('26088A');
    expect(result.warningMessage).toBeUndefined();
    expect(progress.map((p) => p.label)).toContain('Loading local OCR recognizer...');
    expect(progress.at(-1)).toEqual({ label: 'Done', pct: 100 });
    expect(createWorker).toHaveBeenCalledTimes(1);
    expect(createWorker.mock.calls[0][0]).toBe('eng');
    // Moved protection: tesseract gets same-origin OCR assets and no blob-URL worker.
    expect(createWorker.mock.calls[0][2]).toMatchObject({
      workerPath: expect.stringContaining('/ocr/worker.min.js'),
      corePath: expect.stringContaining('/ocr/tesseract-core-simd-lstm.wasm.js'),
      langPath: expect.stringMatching(/\/ocr$/),
      workerBlobURL: false,
    });
  });

  it('clamps an out-of-range confidence instead of storing nonsense', async () => {
    stubTesseract({ text: 'BATCH 77K-2210', confidence: 480 });

    const result = await captureFeedTagWithPreCompressionOcr(tagFile());

    expect(result.confidence).toBe(100);
    expect(result.status).toBe('detected');
  });

  it('asks the breeder to type the code when text was read but no lot matched', async () => {
    stubTesseract({ text: 'Meadowbrook Feed Co. keep dry thank you', confidence: 72 });

    const result = await captureFeedTagWithPreCompressionOcr(tagFile());

    expect(result.status).toBe('no_lot_found');
    expect(result.engine).toBe('tesseract-js');
    expect(result.parsed.bestLotNumber).toBe('');
    expect(result.warningMessage).toBe(
      'Text was scanned, but no clear mill lot code matched automatically — select a token or type manually.'
    );
    expect(result.rawText).toContain('Meadowbrook');
  });

  it('reports offline_manual when the engine cannot load online', async () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    stubTesseract(new Error('Failed to fetch traineddata'));

    const result = await captureFeedTagWithPreCompressionOcr(tagFile());

    expect(result.status).toBe('offline_manual');
    expect(result.engine).toBe('none');
    expect(result.warningMessage).toBe(
      'Offline or OCR language pack uncached — tag photo was saved cleanly. Enter the lot number manually.'
    );
    expect(result.optimizedImage).toEqual(OPTIMIZED);
  });

  it('does not reach for the scan engine while Manual Offline Mode is on', async () => {
    resetConnectivityStateForTests();
    setManualOfflineMode(true);
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    stubTesseract({ text: 'LOT 123', confidence: 90 });

    const result = await captureFeedTagWithPreCompressionOcr(tagFile());

    expect(createWorker).not.toHaveBeenCalled();
    expect(result.status).toBe('offline_manual');
    expect(result.engine).toBe('none');
    expect(result.warningMessage).toBe(MANUAL_OFFLINE_OCR_MESSAGE);
    expect(result.optimizedImage).toEqual(OPTIMIZED);
  });

  it('keeps the native text at reduced confidence when tesseract fails afterwards', async () => {
    installNativeDetector([{ rawValue: 'STAMPED 04/12 feed tag' }]);
    stubTesseract(new Error('recognizer exited'));

    const result = await captureFeedTagWithPreCompressionOcr(tagFile());

    expect(result.engine).toBe('native-text-detector');
    expect(result.confidence).toBe(60);
    expect(result.status).toBe('no_lot_found');
    expect(result.rawText).toContain('STAMPED');
    expect(result.warningMessage).toBe(
      'Text was scanned, but no clear mill lot code matched automatically — select a token or type manually.'
    );
  });

  it('explains a failed read in the engine’s own words when it is not an offline cause', async () => {
    stubTesseract(new Error('recognizer exited'));

    const result = await captureFeedTagWithPreCompressionOcr(tagFile());

    expect(result.status).toBe('offline_manual');
    expect(result.engine).toBe('none');
    expect(result.warningMessage).toBe(
      'OCR could not read stamp (recognizer exited). Tag photo saved cleanly; enter lot number manually.'
    );
  });

  it('says the stamp was unreadable when both engines return no text', async () => {
    stubTesseract({ text: '   ', confidence: 0 });

    const result = await captureFeedTagWithPreCompressionOcr(tagFile());

    expect(result.status).toBe('no_lot_found');
    expect(result.engine).toBe('tesseract-js');
    expect(result.rawText).toBe('');
    expect(result.warningMessage).toBe(
      'No readable text detected on tag stamp (faded ink or glare). Confirm lot number manually.'
    );
  });

  it('treats a throwing native detector as absent and still reads through tesseract', async () => {
    installNativeDetector(new Error('detector unavailable'));
    stubTesseract({ text: 'LOT 5512B-0093', confidence: 91 });

    const result = await captureFeedTagWithPreCompressionOcr(tagFile());

    expect(result.status).toBe('detected');
    expect(result.engine).toBe('tesseract-js');
    expect(result.parsed.bestLotNumber).toBe('5512B-0093');
  });

  it('refuses a non-image before decode and keeps the name safe', async () => {
    const file = new File(['notes'], 'C:\\secret\\tag.txt', { type: 'text/plain' });

    await expect(captureFeedTagWithPreCompressionOcr(file)).rejects.toThrow(
      '"C:secrettag.txt" is not an image file. Choose a JPG, PNG, or WebP photo.'
    );
    expect(decodeBlobToCanvasSource).not.toHaveBeenCalled();
    expect(optimizeImageBlob).not.toHaveBeenCalled();
  });

  it('surfaces a decode failure instead of saving an image it never read', async () => {
    decodeBlobToCanvasSource.mockRejectedValue(
      new Error('Could not decode image file for feed tag OCR.')
    );

    await expect(captureFeedTagWithPreCompressionOcr(tagFile())).rejects.toThrow(
      'Could not decode image file for feed tag OCR.'
    );
    expect(optimizeImageBlob).not.toHaveBeenCalled();
  });

  it('releases the OCR canvas even when compression fails', async () => {
    stubTesseract({ text: 'LOT 4291A-0814', confidence: 80 });
    optimizeImageBlob.mockRejectedValue(new Error('image optimiser crashed'));

    await expect(captureFeedTagWithPreCompressionOcr(tagFile())).rejects.toThrow(
      'image optimiser crashed'
    );
    expect(releaseCanvas).toHaveBeenCalled();
  });
});
