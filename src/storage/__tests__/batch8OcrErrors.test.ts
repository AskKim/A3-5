// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * Batch 8: Helium 10.1 OCR worker leak, 10.3 feed-tag pre-validation, 10.5 offline/PDF page.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const decodeBlobToCanvasSource = vi.fn();
const buildContrastGrayscaleCanvas = vi.fn();
const releaseCanvas = vi.fn();
const optimizeImageBlob = vi.fn();
const createWorker = vi.fn();

vi.mock('@utils/canvasUtils', () => ({
  decodeBlobToCanvasSource: (...a: unknown[]) => decodeBlobToCanvasSource(...a),
  buildContrastGrayscaleCanvas: (...a: unknown[]) => buildContrastGrayscaleCanvas(...a),
  releaseCanvas: (...a: unknown[]) => releaseCanvas(...a),
}));
vi.mock('../webImageOptimizer', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../webImageOptimizer')>()),
  optimizeImageBlob: (...a: unknown[]) => optimizeImageBlob(...a),
}));
const extractPedigreePdfPages = vi.fn();
vi.mock('../../domain/importers/pdfScanExtractor', () => ({
  extractPedigreePdfPages: (...a: unknown[]) => extractPedigreePdfPages(...a),
  MAX_PDF_SCAN_BYTES: 40 * 1024 * 1024,
}));
vi.mock('tesseract.js', () => ({ createWorker: (...a: unknown[]) => createWorker(...a) }));

import { captureFeedTagWithPreCompressionOcr } from '../feedTagOcr';
import { scanPedigreeDocumentFile } from '../pedigreeOcrScanner';
import { resetConnectivityStateForTests, setManualOfflineMode } from '../storageProtection';

const OPTIMIZED = {
  originalFileName: 'tag.jpg', mimeType: 'image/jpeg', width: 10, height: 10,
  originalBytes: 10, storedBytes: 10, savingsPercent: 0,
  thumbnailDataUrl: 'data:image/jpeg;base64,t', dataUrl: 'data:image/jpeg;base64,f',
};

beforeEach(() => {
  vi.clearAllMocks();
  resetConnectivityStateForTests();
  decodeBlobToCanvasSource.mockResolvedValue({ source: {}, width: 100, height: 80, cleanup: vi.fn() });
  buildContrastGrayscaleCanvas.mockReturnValue({ width: 100, height: 80 });
  optimizeImageBlob.mockResolvedValue(OPTIMIZED);
  delete (window as unknown as { TextDetector?: unknown }).TextDetector;
});
afterEach(() => { vi.useRealTimers(); resetConnectivityStateForTests(); });

describe('10.3 feed-tag pre-validation', () => {
  it('refuses SVG and oversized-dimension headers before decode', async () => {
    const svg = new File(['<svg xmlns="http://www.w3.org/2000/svg"></svg>'], 'tag.svg', { type: 'image/svg+xml' });
    await expect(captureFeedTagWithPreCompressionOcr(svg)).rejects.toThrow(/SVG/i);
    expect(decodeBlobToCanvasSource).not.toHaveBeenCalled();

    // PNG header claiming 20000x20000.
    const png = new Uint8Array(64);
    png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
    png.set([0x49, 0x48, 0x44, 0x52], 12);
    const dv = new DataView(png.buffer);
    dv.setUint32(16, 20000); dv.setUint32(20, 20000);
    const bomb = new File([png], 'tag.png', { type: 'image/png' });
    await expect(captureFeedTagWithPreCompressionOcr(bomb)).rejects.toThrow(/too large/i);
    expect(decodeBlobToCanvasSource).not.toHaveBeenCalled();
  });
});

describe('10.1 timed-out OCR worker is terminated when it finally starts', () => {
  it('feed tag: late createWorker resolution is terminated, no recognize', async () => {
    vi.useFakeTimers();
    let resolveWorker: (w: unknown) => void = () => undefined;
    createWorker.mockReturnValue(new Promise((res) => { resolveWorker = res; }));
    const file = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], 'tag.jpg', { type: 'image/jpeg' });
    const pending = captureFeedTagWithPreCompressionOcr(file);
    await vi.advanceTimersByTimeAsync(26_000);
    const terminate = vi.fn(async () => undefined);
    const recognize = vi.fn(async () => ({ data: { text: 'LOT 1', confidence: 90 } }));
    resolveWorker({ terminate, recognize });
    const result = await pending;
    expect(result.status).toBe('offline_manual');
    expect(terminate).toHaveBeenCalled();
    expect(recognize).not.toHaveBeenCalled();
  });
});

describe('10.5 pedigree OCR manual offline + PDF page isolation', () => {
  it('manual offline does not start tesseract', async () => {
    setManualOfflineMode(true);
    createWorker.mockResolvedValue({
      terminate: vi.fn(async () => undefined),
      recognize: vi.fn(async () => ({ data: { text: 'x', confidence: 1, blocks: [] } })),
    });
    const file = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], 'ped.jpg', { type: 'image/jpeg' });
    const result = await scanPedigreeDocumentFile(file);
    expect(createWorker).not.toHaveBeenCalled();
    expect(result.status).toBe('offline_manual');
  });

  it('one corrupt PDF page does not discard the rest', async () => {
    extractPedigreePdfPages.mockReturnValue({
      ok: true, isEncrypted: false, warnings: [],
      pages: [
        { pageIndex: 0, kind: 'raster_jpeg', width: 600, height: 800, jpegBytes: new Uint8Array([9]) },
        { pageIndex: 1, kind: 'vector_text', width: 600, height: 800, rawText: 'SUBJECT: Bluebell SIRE: Thistle DAM: Clover', words: [] },
      ],
    });
    decodeBlobToCanvasSource.mockRejectedValueOnce(new Error('corrupt jpeg'));
    const file = new File(['%PDF-1.4'], 'two.pdf', { type: 'application/pdf' });
    const result = await scanPedigreeDocumentFile(file);
    expect(result.pages).toHaveLength(2);
    expect(result.pages[1].engine).toBe('pdf-vector-text');
    expect(result.warnings.join(' ')).toMatch(/page 1/i);
  });
});
