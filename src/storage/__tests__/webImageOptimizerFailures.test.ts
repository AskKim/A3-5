// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A phone browser with a half-working canvas or an odd photo container must
 * either fall back to JPEG or explain why the photo was not saved.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Canvas-context and OffscreenCanvas failure arms, plus malformed-container handling, in
 * `src/storage/webImageOptimizer.ts`.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const WEBP_FULL = 'data:image/webp;base64,' + 'A'.repeat(4000);
const WEBP_THUMB = 'data:image/webp;base64,' + 'C'.repeat(300);
const JPEG_FULL = 'data:image/jpeg;base64,' + 'B'.repeat(4000);

const mocks = vi.hoisted(() => ({
  decode: vi.fn(),
  releaseCanvas: vi.fn(),
  logDiagnostic: vi.fn(),
  validateSize: vi.fn(),
  svgInput: vi.fn(),
  deviceTier: vi.fn(),
  webpSupport: vi.fn(),
  fileReader: vi.fn(),
}));

vi.mock('@utils/canvasUtils', () => ({
  decodeBlobToCanvasSource: mocks.decode,
  releaseCanvas: mocks.releaseCanvas,
  buildContrastGrayscaleCanvas: vi.fn(),
}));

vi.mock('@utils/es2018Shims', () => ({
  isFileReaderSupported: mocks.fileReader,
  readBlobAsArrayBuffer: (blob: Blob) => blob.arrayBuffer(),
}));

vi.mock('../crashLogger', () => ({ logDiagnosticEvent: mocks.logDiagnostic }));

vi.mock('../../domain/inputSanitization', () => ({
  validateUploadFileSize: mocks.validateSize,
  isSvgImageInput: mocks.svgInput,
  MAX_IMAGE_PIXEL_DIMENSION: 20_000,
  MAX_IMAGE_TOTAL_PIXELS: 100_000_000,
  MAX_PHOTO_UPLOAD_BYTES: 50_000_000,
  sanitizeSingleLineText: (value: string) => value,
  sanitizeFileName: (value: string) => value.replace(/[\\/]+/g, '') || 'selected file',
}));

vi.mock('../deviceCapabilityDetector', () => ({
  detectCurrentDeviceCapability: mocks.deviceTier,
  probeWebpEncodeSupport: mocks.webpSupport,
}));

import { optimizeImageBlob } from '../webImageOptimizer';

let imageSource: CanvasImageSource;
let dataUrlCalls = 0;

function decodedAs(width: number, height: number): void {
  mocks.decode.mockResolvedValue({ source: imageSource, width, height, cleanup: vi.fn() });
}

const standardContext = () =>
  ({
    drawImage: vi.fn(),
    fillRect: vi.fn(),
    fillStyle: '',
    imageSmoothingEnabled: false,
    imageSmoothingQuality: 'low',
  }) as unknown as CanvasRenderingContext2D;

const blob = (type = 'image/png', size = 64) =>
  new Blob([new Uint8Array(size)], { type });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.validateSize.mockReturnValue({ ok: true });
  mocks.svgInput.mockReturnValue(false);
  mocks.deviceTier.mockReturnValue({ tier: 4, shouldApplyLowMemoryHandling: false });
  mocks.webpSupport.mockReturnValue(true);
  mocks.fileReader.mockReturnValue(false);
  imageSource = document.createElement('img');
  dataUrlCalls = 0;
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation((type?: string) => {
    dataUrlCalls += 1;
    return type === 'image/webp' && dataUrlCalls === 1 ? WEBP_FULL : WEBP_THUMB;
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('main-thread canvas failures', () => {
  it('throws a clear sentence when the main canvas has no 2D context', async () => {
    decodedAs(800, 600);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

    await expect(optimizeImageBlob(blob(), 'shot.png')).rejects.toThrow(
      '2D Canvas context unavailable for image optimization.'
    );
  });

  it('throws a clear sentence when the JPEG fallback canvas has no 2D context', async () => {
    mocks.webpSupport.mockReturnValue(false);
    decodedAs(800, 600);
    let calls = 0;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
      calls += 1;
      return calls === 1 ? standardContext() : null;
    });

    await expect(optimizeImageBlob(blob(), 'shot.png')).rejects.toThrow(
      '2D Canvas context unavailable for image optimization.'
    );
  });
});

describe('OffscreenCanvas failures', () => {
  class BaseOffscreen {
    width: number;
    height: number;
    constructor(width: number, height: number) {
      this.width = width;
      this.height = height;
    }
    getContext() {
      return { drawImage: vi.fn(), fillRect: vi.fn(), fillStyle: '' };
    }
  }

  it('falls back to OffscreenCanvas JPEG when convertToBlob rejects WebP', async () => {
    class Offscreen extends BaseOffscreen {
      convertToBlob = ({ type }: { type: string }) => {
        if (type === 'image/webp') return Promise.reject(new Error('webp encoder missing'));
        return Promise.resolve(new Blob([new Uint8Array(8)], { type }));
      };
    }
    vi.stubGlobal('OffscreenCanvas', Offscreen);
    vi.stubGlobal('document', undefined);
    decodedAs(800, 600);

    const result = await optimizeImageBlob(blob('image/png', 900_000), 'worker.png');

    expect(result.mimeType).toBe('image/jpeg');
  });

  it('throws when OffscreenCanvas has no convertToBlob method', async () => {
    vi.stubGlobal('OffscreenCanvas', BaseOffscreen);
    vi.stubGlobal('document', undefined);
    decodedAs(800, 600);

    await expect(optimizeImageBlob(blob('image/png', 900_000), 'worker.png')).rejects.toThrow(
      'OffscreenCanvas.convertToBlob unavailable.'
    );
  });

});

describe('malformed compact containers fall back to re-encoding', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => standardContext());
  });

  it('re-encodes a JPEG that ends at EOI before any scan data', async () => {
    decodedAs(800, 600);
    const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xd9, 1, 2, 3]);

    const result = await optimizeImageBlob(new Blob([bytes], { type: 'image/jpeg' }), 'tiny.jpg');

    expect(result.mimeType).toBe('image/jpeg');
    expect(result.dataUrl.startsWith('data:image/jpeg;base64,')).toBe(true);
  });

  it('re-encodes a JPEG whose segment length is invalid', async () => {
    decodedAs(800, 600);
    const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x01, 0x00, 0x00]);

    const result = await optimizeImageBlob(new Blob([bytes], { type: 'image/jpeg' }), 'bad-segment.jpg');

    expect(result.dataUrl).toBe(WEBP_FULL);
  });

  it('re-encodes a JPEG with a non-marker byte', async () => {
    decodedAs(800, 600);
    const bytes = new Uint8Array([0xff, 0xd8, 0x00, 0x01, 0x02, 0x03]);

    const result = await optimizeImageBlob(new Blob([bytes], { type: 'image/jpeg' }), 'bad-marker.jpg');

    expect(result.dataUrl).toBe(WEBP_FULL);
  });

  it('re-encodes a WebP whose chunk size runs past the RIFF end', async () => {
    decodedAs(800, 600);
    const bytes = new Uint8Array(40);
    bytes.set([0x52, 0x49, 0x46, 0x46], 0);
    const riffSize = 28;
    bytes[4] = riffSize;
    bytes[8] = 0x57;
    bytes[9] = 0x45;
    bytes[10] = 0x42;
    bytes[11] = 0x50;
    bytes.set([0x56, 0x50, 0x38, 0x58], 12);
    bytes[16] = 200; // chunk length far past the RIFF end

    const result = await optimizeImageBlob(new Blob([bytes], { type: 'image/webp' }), 'bad-container.webp');

    expect(result.dataUrl).toBe(WEBP_FULL);
  });

  it('re-encodes a WebP with no remaining chunks', async () => {
    decodedAs(800, 600);
    const bytes = new Uint8Array(20);
    bytes.set([0x52, 0x49, 0x46, 0x46], 0);
    bytes[4] = 12;
    bytes[8] = 0x57;
    bytes[9] = 0x45;
    bytes[10] = 0x42;
    bytes[11] = 0x50;
    bytes.set([0x45, 0x58, 0x49, 0x46], 12);

    const result = await optimizeImageBlob(new Blob([bytes], { type: 'image/webp' }), 'empty.webp');

    expect(result.dataUrl).toBe(WEBP_FULL);
  });
});

describe('JPEG fallback output', () => {
  it('reports the JPEG mime and data when WebP encoding is unavailable', async () => {
    mocks.webpSupport.mockReturnValue(false);
    decodedAs(800, 600);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => standardContext());
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation((type?: string) =>
      type === 'image/jpeg' ? JPEG_FULL : WEBP_THUMB
    );

    const result = await optimizeImageBlob(blob(), 'shot.png');

    expect(result.mimeType).toBe('image/jpeg');
    expect(result.dataUrl).toBe(JPEG_FULL);
  });
});
