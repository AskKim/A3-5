/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Offline pedigree scanner pipeline (`src/storage/pedigreeOcrScanner.ts`) against fake decoders,
 * fake PDF pages and a fake tesseract worker. Nothing here touches a browser API or downloads an
 * OCR model: the module's own seams are injected, so every status and engine branch is reachable.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Mock } from 'vitest';

const parserStub = vi.hoisted(() => ({
  populatedFromText: (text: string) =>
    Math.min(15, (text.match(/\b[A-Z]{3,}\b/g) ?? []).length),
}));

vi.mock('../../domain/importers/pedigreeOcrLayoutAndPreview', () => ({
  parsePedigreeOcrResult: (
    input: { rawText: string; pageIndex: number },
    options: { fallbackSpecies: string }
  ) => {
    const populatedSlotCount = parserStub.populatedFromText(input.rawText);
    return {
      slots: [],
      detectedSpecies: options.fallbackSpecies,
      detectedBreed: '',
      sanitizedRawText: input.rawText.trim(),
      layoutMode: populatedSlotCount > 0 ? 'line_heuristic' : 'manual_empty',
      populatedSlotCount,
      warnings: [],
    };
  },
}));

vi.mock('../../domain/importers/pedigreeOcrParser', () => ({
  createEmptyPedigreeOcrSlots: () => [],
}));

const pdfStub = vi.hoisted(() => ({
  extractPedigreePdfPages: vi.fn(),
}));

vi.mock('../../domain/importers/pdfScanExtractor', () => ({
  extractPedigreePdfPages: pdfStub.extractPedigreePdfPages,
  MAX_PDF_SCAN_BYTES: 40 * 1024 * 1024,
}));

const canvasStub = vi.hoisted(() => ({
  decodeBlobToCanvasSource: vi.fn(),
  buildContrastGrayscaleCanvas: vi.fn(),
  releaseCanvas: vi.fn(),
}));

vi.mock('../../utils/canvasUtils', () => ({
  decodeBlobToCanvasSource: canvasStub.decodeBlobToCanvasSource,
  buildContrastGrayscaleCanvas: canvasStub.buildContrastGrayscaleCanvas,
  releaseCanvas: canvasStub.releaseCanvas,
}));

const tesseractStub = vi.hoisted(() => ({
  createWorker: vi.fn(),
}));

vi.mock('tesseract.js', () => ({ createWorker: tesseractStub.createWorker }));

import { scanPedigreeDocumentFile } from '../pedigreeOcrScanner';

const LONG_TEXT = 'SUBJECT: Bluebell SIRE: Thistle DAM: Clover';
/** Over 30 characters, so the native detector is parsed, but no slot label it can fill. */
const NATIVE_ONLY_TEXT = 'scanned pedigree photograph of a paper document';
/** One recognised label: partial, never enough to skip the OCR worker. */
const NATIVE_PARTIAL_TEXT = 'Paper pedigree SIRE line only on this scan';
const NATIVE_BLOCKS = [
  {
    rawValue: LONG_TEXT,
    boundingBox: { x: 10, y: 20, width: 300, height: 40 },
  },
];

interface FakeWorker {
  recognize: Mock;
  terminate: Mock;
}

const workerResult = (text: string, confidence = 81): FakeWorker => ({
  recognize: vi.fn().mockResolvedValue({
    data: {
      text,
      confidence,
      blocks: [
        {
          paragraphs: [
            {
              lines: [
                {
                  words: [
                    {
                      text: '  Bluebell  ',
                      bbox: { x0: 1, y0: 2, x1: 30, y1: 12 },
                      confidence: 88.4,
                    },
                    { text: '   ', bbox: { x0: 0, y0: 0, x1: 1, y1: 1 }, confidence: 3 },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  }),
  terminate: vi.fn().mockResolvedValue(undefined),
});

const installTextDetector = (blocks?: unknown[]) => {
  Object.defineProperty(globalThis, 'window', {
    value:
      blocks === undefined
        ? {}
        : {
            TextDetector: class {
              detect = vi.fn().mockResolvedValue(blocks);
            },
          },
    configurable: true,
    writable: true,
  });
};

const removeTextDetector = () => {
  Reflect.deleteProperty(globalThis, 'window');
};

const makeCanvas = () => ({ width: 1200, height: 900 }) as unknown as HTMLCanvasElement;

const makeFile = (name: string, type: string, bytes: Uint8Array): File =>
  new File([bytes.buffer as ArrayBuffer], name, { type });

const asciiBytes = (text: string): Uint8Array =>
  new Uint8Array(Array.from(text, (ch) => ch.charCodeAt(0)));

const progressSpy = () => vi.fn<(label: string, pct?: number) => void>();

beforeEach(() => {
  vi.clearAllMocks();
  canvasStub.decodeBlobToCanvasSource.mockResolvedValue({
    source: {},
    width: 1200,
    height: 900,
    cleanup: vi.fn(),
  });
  canvasStub.buildContrastGrayscaleCanvas.mockReturnValue(makeCanvas());
  pdfStub.extractPedigreePdfPages.mockReturnValue({
    ok: true,
    pages: [],
    isEncrypted: false,
    warnings: [],
  });
});

afterEach(() => {
  removeTextDetector();
  vi.useRealTimers();
});

describe('scanPedigreeDocumentFile — file guards', () => {
  it('refuses an empty file before reading it', async () => {
    const result = await scanPedigreeDocumentFile(makeFile('blank.jpg', 'image/jpeg', new Uint8Array(0)));

    expect(result.status).toBe('invalid_file');
    expect(result.pages).toEqual([]);
    expect(result.errorMessage).toMatch(/empty \(0 bytes\)/);
    expect(pdfStub.extractPedigreePdfPages).not.toHaveBeenCalled();
  });

  it('blocks SVG uploads even when the name looks harmless', async () => {
    const result = await scanPedigreeDocumentFile(
      makeFile('scan.svg', 'image/svg+xml', asciiBytes('<svg></svg>'))
    );

    expect(result.status).toBe('invalid_file');
    expect(result.isPdf).toBe(false);
    expect(result.errorMessage).toMatch(/SVG vector files are blocked/);
  });

  it('falls back to a stable source name and a JPEG mime hint', async () => {
    canvasStub.buildContrastGrayscaleCanvas.mockReturnValue(makeCanvas());
    tesseractStub.createWorker.mockResolvedValue(workerResult(LONG_TEXT));

    const result = await scanPedigreeDocumentFile(makeFile('', '', asciiBytes('binary-image')));

    expect(result.sourceFileName).toBe('pedigree-scan');
    expect(result.pages[0].attachablePhoto?.mimeHint).toBe('image/jpeg');
  });
});

describe('scanPedigreeDocumentFile — PDF pages', () => {
  it('returns the manual-entry page when the PDF cannot be read', async () => {
    pdfStub.extractPedigreePdfPages.mockReturnValue({
      ok: false,
      pages: [],
      isEncrypted: true,
      warnings: ['Password-protected stream'],
    });

    const result = await scanPedigreeDocumentFile(
      makeFile('pedigree.pdf', 'application/pdf', asciiBytes('%PDF-1.4'))
    );

    expect(result.status).toBe('pdf_unsupported');
    expect(result.isPdf).toBe(true);
    expect(result.pages).toHaveLength(1);
    expect(result.pages[0].engine).toBe('none');
    expect(result.pages[0].sourceLabel).toBe('Manual 3-Generation Entry');
    expect(result.warnings).toEqual(['Password-protected stream']);
    expect(result.errorMessage).toMatch(/Could not extract text or scanned images/);
  });

  it('reads a vector-text page without starting the OCR worker', async () => {
    pdfStub.extractPedigreePdfPages.mockReturnValue({
      ok: true,
      isEncrypted: false,
      warnings: [],
      pages: [
        {
          pageIndex: 0,
          kind: 'vector_text',
          width: 600,
          height: 800,
          rawText: LONG_TEXT,
          words: [{ text: 'Bluebell', x0: 1, y0: 2, x1: 9, y1: 4 }],
        },
      ],
    });

    const onProgress = progressSpy();
    const result = await scanPedigreeDocumentFile(
      makeFile('pedigree.pdf', 'application/pdf', asciiBytes('%PDF-1.4')),
      { onProgress }
    );

    expect(result.status).toBe('detected');
    expect(result.pages[0].engine).toBe('pdf-vector-text');
    expect(result.pages[0].confidence).toBe(98);
    expect(result.pages[0].sourceLabel).toBe('PDF Page 1 (Searchable Text)');
    expect(result.pages[0].previewBlob).toBeNull();
    expect(tesseractStub.createWorker).not.toHaveBeenCalled();
    expect(onProgress).toHaveBeenCalledWith('Inspecting PDF pages offline...', 18);
    expect(onProgress).toHaveBeenLastCalledWith('Done', 100);
  });

  it('OCRs a scanned JPEG page and keeps the page bytes attachable', async () => {
    pdfStub.extractPedigreePdfPages.mockReturnValue({
      ok: true,
      isEncrypted: false,
      warnings: [],
      pages: [
        {
          pageIndex: 0,
          kind: 'raster_jpeg',
          width: 600,
          height: 800,
          jpegBytes: new Uint8Array([1, 2, 3, 4]),
        },
      ],
    });
    tesseractStub.createWorker.mockResolvedValue(workerResult(LONG_TEXT));

    const result = await scanPedigreeDocumentFile(
      makeFile('scanned.pdf', 'application/pdf', asciiBytes('%PDF-1.4'))
    );

    expect(result.status).toBe('detected');
    expect(result.pages[0].engine).toBe('tesseract-js');
    expect(result.pages[0].sourceLabel).toBe('PDF Page 1 (Scanned Image)');
    expect(result.pages[0].attachablePhoto?.fileName).toBe('scanned-page-1.jpg');
    expect(result.pages[0].attachablePhoto?.bytes).toEqual(new Uint8Array([1, 2, 3, 4]));
    expect(result.pages[0].previewBlob).toBeInstanceOf(Blob);
  });

  it('recommends the fullest page and reports the offline language pack once', async () => {
    pdfStub.extractPedigreePdfPages.mockReturnValue({
      ok: true,
      isEncrypted: false,
      warnings: ['Page 1 was cropped'],
      pages: [
        {
          pageIndex: 0,
          kind: 'raster_jpeg',
          width: 600,
          height: 800,
          jpegBytes: new Uint8Array([9]),
        },
        {
          pageIndex: 1,
          kind: 'vector_text',
          width: 600,
          height: 800,
          rawText: LONG_TEXT,
          words: [],
        },
      ],
    });
    tesseractStub.createWorker.mockRejectedValue(new Error('traineddata unavailable'));

    const result = await scanPedigreeDocumentFile(
      makeFile('two-pages.pdf', 'application/pdf', asciiBytes('%PDF-1.4'))
    );

    expect(result.recommendedPageIndex).toBe(1);
    expect(result.pages[0].engine).toBe('none');
    expect(result.warnings[0]).toBe('Page 1 was cropped');
    expect(result.warnings.join('\n')).not.toMatch(/language pack uncached/);
    expect(result.status).toBe('detected');
  });

  it('reports offline_manual when every PDF page is unreadable', async () => {
    pdfStub.extractPedigreePdfPages.mockReturnValue({
      ok: true,
      isEncrypted: false,
      warnings: [],
      pages: [
        {
          pageIndex: 0,
          kind: 'raster_jpeg',
          width: 600,
          height: 800,
          jpegBytes: new Uint8Array([9]),
        },
      ],
    });
    tesseractStub.createWorker.mockRejectedValue(new Error('offline'));

    const result = await scanPedigreeDocumentFile(
      makeFile('blank-scan.pdf', 'application/pdf', asciiBytes('%PDF-1.4'))
    );

    expect(result.status).toBe('offline_manual');
    expect(result.pages[0].engine).toBe('none');
    expect(result.pages[0].previewBlob).toBeInstanceOf(Blob);
    expect(result.warnings.join('\n')).toMatch(/Offline OCR language pack uncached/);
  });

  it('detects a PDF by its magic header even when the name says otherwise', async () => {
    pdfStub.extractPedigreePdfPages.mockReturnValue({
      ok: true,
      isEncrypted: false,
      warnings: [],
      pages: [
        { pageIndex: 0, kind: 'vector_text', width: 10, height: 10, rawText: LONG_TEXT, words: [] },
      ],
    });

    const result = await scanPedigreeDocumentFile(
      makeFile('renamed.dat', 'application/octet-stream', asciiBytes('%PDF-1.7'))
    );

    expect(result.isPdf).toBe(true);
    expect(pdfStub.extractPedigreePdfPages).toHaveBeenCalledTimes(1);
  });
});

describe('scanPedigreeDocumentFile — raster photos', () => {
  it('uses the native TextDetector when it fills enough slots', async () => {
    installTextDetector(NATIVE_BLOCKS);

    const result = await scanPedigreeDocumentFile(
      makeFile('photo.jpg', 'image/jpeg', asciiBytes('jpeg-bytes'))
    );

    expect(result.status).toBe('detected');
    expect(result.pages[0].engine).toBe('native-text-detector');
    expect(result.pages[0].confidence).toBe(86);
    expect(tesseractStub.createWorker).not.toHaveBeenCalled();
  });

  it('ignores a native detector that returns nothing usable', async () => {
    installTextDetector([{ rawValue: '   ' }]);
    tesseractStub.createWorker.mockResolvedValue(workerResult(LONG_TEXT));

    const result = await scanPedigreeDocumentFile(
      makeFile('photo.jpg', 'image/jpeg', asciiBytes('jpeg-bytes'))
    );

    expect(result.pages[0].engine).toBe('tesseract-js');
  });

  it('keeps native text when tesseract returns an empty page', async () => {
    installTextDetector([{ rawValue: NATIVE_ONLY_TEXT }]);
    const worker = workerResult('');
    tesseractStub.createWorker.mockResolvedValue(worker);

    const result = await scanPedigreeDocumentFile(
      makeFile('photo.jpg', 'image/jpeg', asciiBytes('jpeg-bytes'))
    );

    expect(result.pages[0].engine).toBe('native-text-detector');
    expect(result.pages[0].confidence).toBe(72);
  });

  it('falls back to native text when the OCR worker throws', async () => {
    installTextDetector([{ rawValue: NATIVE_PARTIAL_TEXT }]);
    tesseractStub.createWorker.mockRejectedValue(new Error('worker crashed'));

    const result = await scanPedigreeDocumentFile(
      makeFile('photo.jpg', 'image/jpeg', asciiBytes('jpeg-bytes'))
    );

    expect(result.pages[0].engine).toBe('native-text-detector');
    expect(result.pages[0].confidence).toBe(68);
    expect(result.status).toBe('partial');
  });

  it('reports offline_manual with the offline copy when the browser is offline', async () => {
    installTextDetector([]);
    tesseractStub.createWorker.mockRejectedValue(new Error('network failed'));
    Object.defineProperty(globalThis, 'navigator', {
      value: { onLine: false },
      configurable: true,
      writable: true,
    });

    const result = await scanPedigreeDocumentFile(
      makeFile('photo.jpg', 'image/jpeg', asciiBytes('jpeg-bytes'))
    );

    expect(result.status).toBe('offline_manual');
    expect(result.warnings[0]).toMatch(/Offline or OCR language pack uncached/);
    expect(result.pages[0].engine).toBe('none');
    Reflect.deleteProperty(globalThis, 'navigator');
  });

  it('names the failure in the warning when the OCR engine cannot initialize', async () => {
    installTextDetector([]);
    tesseractStub.createWorker.mockRejectedValue(new Error('engine exploded'));

    const result = await scanPedigreeDocumentFile(
      makeFile('photo.jpg', 'image/jpeg', asciiBytes('jpeg-bytes'))
    );

    expect(result.status).toBe('offline_manual');
    expect(result.warnings[0]).toBe(
      'Local OCR could not initialize (engine exploded). Photo preview is ready for manual slot entry.'
    );
  });

  it('passes the constrained canvas ceiling when the device is constrained', async () => {
    tesseractStub.createWorker.mockResolvedValue(workerResult(LONG_TEXT));

    await scanPedigreeDocumentFile(
      makeFile('photo.jpg', 'image/jpeg', asciiBytes('jpeg-bytes')),
      { constrainedDevice: true }
    );

    expect(canvasStub.buildContrastGrayscaleCanvas).toHaveBeenCalledWith(
      {},
      1200,
      900,
      expect.objectContaining({ maxDimensionPx: 1800, contrast: 1.32 })
    );
  });

  it('uses the standard ceiling and the caller species/unit by default', async () => {
    tesseractStub.createWorker.mockResolvedValue(workerResult(LONG_TEXT));

    const result = await scanPedigreeDocumentFile(makeFile('photo.jpg', 'image/jpeg', asciiBytes('x')));

    expect(canvasStub.buildContrastGrayscaleCanvas).toHaveBeenCalledWith(
      {},
      1200,
      900,
      expect.objectContaining({ maxDimensionPx: 2400 })
    );
    expect(result.pages[0].parseResult.detectedSpecies).toBe('Rabbit');
  });

  it('times out a worker that never returns and still terminates it', async () => {
    vi.useFakeTimers();
    const worker: FakeWorker = {
      recognize: vi.fn(() => new Promise(() => undefined)),
      terminate: vi.fn().mockResolvedValue(undefined),
    };
    tesseractStub.createWorker.mockResolvedValue(worker);
    installTextDetector([]);

    const pending = scanPedigreeDocumentFile(makeFile('photo.jpg', 'image/jpeg', asciiBytes('x')));
    await vi.advanceTimersByTimeAsync(25_000);
    const result = await pending;

    expect(result.status).toBe('offline_manual');
    expect(result.warnings[0]).toMatch(/timed out after 25s/);
    expect(worker.terminate).toHaveBeenCalledTimes(1);
  });

  it('ignores a failing worker termination', async () => {
    const worker = workerResult(LONG_TEXT);
    worker.terminate.mockRejectedValue(new Error('already gone'));
    tesseractStub.createWorker.mockResolvedValue(worker);

    const result = await scanPedigreeDocumentFile(
      makeFile('photo.jpg', 'image/jpeg', asciiBytes('x'))
    );

    expect(result.status).toBe('detected');
    expect(worker.terminate).toHaveBeenCalledTimes(1);
    expect(canvasStub.releaseCanvas).toHaveBeenCalled();
  });

  it('reports a decode failure as a scan error', async () => {
    canvasStub.decodeBlobToCanvasSource.mockRejectedValue(
      new Error('Could not decode pedigree scan image in this browser.')
    );

    await expect(
      scanPedigreeDocumentFile(makeFile('photo.heic', 'image/heic', asciiBytes('heic')))
    ).rejects.toThrow(/Could not decode pedigree scan image/);
  });
});
