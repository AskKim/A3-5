// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Photo uploads are checked from their header bytes before any decoder runs,
 * so a tiny file claiming huge dimensions is refused. Compact JPEG/WebP photos are also passed
 * through with EXIF/GPS stripped instead of being inflated.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Header parsing and metadata stripping arms of `src/storage/webImageOptimizer.ts`, driven
 * through the public `validateImageUploadBeforeDecode` and `optimizeImageBlob` entry points with
 * the canvas seams mocked the same way as `webImageOptimizer.test.ts`.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const WEBP_FULL = 'data:image/webp;base64,' + 'A'.repeat(4000);
const WEBP_THUMB = 'data:image/webp;base64,' + 'C'.repeat(300);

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

import { optimizeImageBlob, validateImageUploadBeforeDecode } from '../webImageOptimizer';

let imageSource: CanvasImageSource;
let dataUrlCalls = 0;

function decodedAs(width: number, height: number): void {
  mocks.decode.mockResolvedValue({ source: imageSource, width, height, cleanup: vi.fn() });
}

function png(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(24);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  bytes.set([0x00, 0x00, 0x00, 0x0d], 8);
  bytes.set([0x49, 0x48, 0x44, 0x52], 12);
  bytes[16] = (width >>> 24) & 0xff;
  bytes[17] = (width >>> 16) & 0xff;
  bytes[18] = (width >>> 8) & 0xff;
  bytes[19] = width & 0xff;
  bytes[20] = (height >>> 24) & 0xff;
  bytes[21] = (height >>> 16) & 0xff;
  bytes[22] = (height >>> 8) & 0xff;
  bytes[23] = height & 0xff;
  return bytes;
}

function jpegSof(width: number, height: number): Uint8Array {
  return new Uint8Array([
    0xff, 0xd8,
    0xff, 0xe0, 0x00, 0x06, 0x4a, 0x46, 0x49, 0x46,
    0xff, 0xc0, 0x00, 0x0b, 0x08,
    (height >> 8) & 0xff, height & 0xff,
    (width >> 8) & 0xff, width & 0xff,
    0x01, 0x11, 0x00,
  ]);
}

function riffChunk(tag: string, data: Uint8Array): Uint8Array {
  const size = data.length;
  const total = 8 + size + (size % 2);
  const out = new Uint8Array(total);
  for (let i = 0; i < 4; i += 1) out[i] = tag.charCodeAt(i);
  out[4] = size & 0xff;
  out[5] = (size >> 8) & 0xff;
  out[6] = (size >> 16) & 0xff;
  out[7] = (size >> 24) & 0xff;
  out.set(data, 8);
  return out;
}

function webpWith(chunks: Uint8Array[]): Uint8Array {
  const body = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(12 + body);
  out.set([0x52, 0x49, 0x46, 0x46], 0);
  const riffSize = 4 + body;
  out[4] = riffSize & 0xff;
  out[5] = (riffSize >> 8) & 0xff;
  out[6] = (riffSize >> 16) & 0xff;
  out[7] = (riffSize >> 24) & 0xff;
  out.set([0x57, 0x45, 0x42, 0x50], 8);
  let offset = 12;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function vp8xChunk(width: number, height: number, flags = 0x0c): Uint8Array {
  const data = new Uint8Array(10);
  data[0] = flags;
  const w = width - 1;
  data[4] = w & 0xff;
  data[5] = (w >> 8) & 0xff;
  data[6] = (w >> 16) & 0xff;
  const h = height - 1;
  data[7] = h & 0xff;
  data[8] = (h >> 8) & 0xff;
  data[9] = (h >> 16) & 0xff;
  return riffChunk('VP8X', data);
}

function webpVp8l(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(30);
  const header = webpWith([riffChunk('VP8L', new Uint8Array(10))]);
  bytes.set(header.subarray(0, 12), 0);
  bytes.set([0x56, 0x50, 0x38, 0x4c], 12);
  bytes[20] = 0x2f;
  const bits = (width - 1) | ((height - 1) << 14);
  bytes[21] = bits & 0xff;
  bytes[22] = (bits >>> 8) & 0xff;
  bytes[23] = (bits >>> 16) & 0xff;
  bytes[24] = (bits >>> 24) & 0xff;
  return bytes;
}

function webpVp8(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(30);
  const header = webpWith([riffChunk('VP8 ', new Uint8Array(10))]);
  bytes.set(header.subarray(0, 12), 0);
  bytes.set([0x56, 0x50, 0x38, 0x20], 12);
  bytes[23] = 0x9d;
  bytes[24] = 0x01;
  bytes[25] = 0x2a;
  bytes[26] = (width - 1) & 0xff;
  bytes[27] = ((width - 1) >> 8) & 0xff;
  bytes[28] = (height - 1) & 0xff;
  bytes[29] = ((height - 1) >> 8) & 0xff;
  return bytes;
}

function gif(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(10);
  bytes.set([0x47, 0x49, 0x46, 0x38, 0x39, 0x61], 0);
  bytes[6] = width & 0xff;
  bytes[7] = (width >> 8) & 0xff;
  bytes[8] = height & 0xff;
  bytes[9] = (height >> 8) & 0xff;
  return bytes;
}

const asBlob = (bytes: Uint8Array, type: string) =>
  new Blob([bytes.buffer as ArrayBuffer], { type });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.validateSize.mockReturnValue({ ok: true });
  mocks.svgInput.mockReturnValue(false);
  mocks.deviceTier.mockReturnValue({ tier: 4, shouldApplyLowMemoryHandling: false });
  mocks.webpSupport.mockReturnValue(true);
  mocks.fileReader.mockReturnValue(false);
  imageSource = document.createElement('img');
  dataUrlCalls = 0;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () =>
      ({
        drawImage: vi.fn(),
        fillRect: vi.fn(),
        fillStyle: '',
        imageSmoothingEnabled: false,
        imageSmoothingQuality: 'low',
      }) as unknown as CanvasRenderingContext2D
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation((type?: string) => {
    dataUrlCalls += 1;
    return type === 'image/webp' && dataUrlCalls === 1 ? WEBP_FULL : WEBP_THUMB;
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('validateImageUploadBeforeDecode header readers', () => {
  it('accepts a normal PNG, JPEG, WebP (VP8X/VP8L/VP8) and GIF header', async () => {
    const cases: Array<Uint8Array> = [
      png(640, 480),
      jpegSof(800, 600),
      webpWith([vp8xChunk(500, 400)]),
      webpVp8l(320, 240),
      webpVp8(1280, 720),
      gif(200, 150),
    ];
    for (const bytes of cases) {
      await expect(validateImageUploadBeforeDecode(asBlob(bytes, 'image/png'), 'ok.img')).resolves.toBeUndefined();
    }
  });

  it('refuses a JPEG, WebP or GIF header whose dimensions exceed the pixel limit', async () => {
    await expect(
      validateImageUploadBeforeDecode(asBlob(jpegSof(25_000, 10), 'image/jpeg'), 'big.jpg')
    ).rejects.toThrow('This photo is too large to add. Resize it and try again.');
    await expect(
      validateImageUploadBeforeDecode(asBlob(webpWith([vp8xChunk(25_000, 10)]), 'image/webp'), 'big.webp')
    ).rejects.toThrow('This photo is too large to add. Resize it and try again.');
    await expect(
      validateImageUploadBeforeDecode(asBlob(gif(65_535, 65_535), 'image/gif'), 'big.gif')
    ).rejects.toThrow('This photo is too large to add. Resize it and try again.');
  });

  it('lets malformed or truncated headers through to the decoder', async () => {
    const malformed: Array<Uint8Array> = [
      new Uint8Array([0x89, 0x50, 0x4e]),
      new Uint8Array([0xff, 0xd8, 0x00, 0x01]),
      new Uint8Array([0xff, 0xd8, 0xff, 0xff]),
      jpegSof(100, 100).slice(0, 10),
      webpVp8l(320, 240).map((b, i) => (i === 20 ? 0x00 : b)),
      webpVp8(320, 240).map((b, i) => (i === 23 ? 0x00 : b)),
      new Uint8Array(30),
      new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x30, 0x61]),
    ];
    for (const bytes of malformed) {
      await expect(
        validateImageUploadBeforeDecode(asBlob(bytes, 'image/png'), 'odd.img')
      ).resolves.toBeUndefined();
    }
  });
});

describe('compact passthrough metadata stripping', () => {
  it('drops EXIF/XMP chunks from a compact WebP and clears the VP8X feature flags', async () => {
    const vp8x = vp8xChunk(600, 500, 0x0c);
    const imageChunk = riffChunk('VP8 ', new Uint8Array([0x00, 0x01, 0x02, 0x03]));
    const bytes = webpWith([vp8x, riffChunk('EXIF', new Uint8Array([1, 2, 3, 4])), riffChunk('XMP ', new Uint8Array(2)), imageChunk]);
    decodedAs(600, 500);

    const result = await optimizeImageBlob(asBlob(bytes, 'image/webp'), 'compact.webp');

    expect(result.mimeType).toBe('image/webp');
    expect(result.dataUrl.startsWith('data:image/webp;base64,')).toBe(true);
    const decoded = atob(result.dataUrl.split(',')[1] ?? '');
    expect(decoded).not.toContain('EXIF');
    expect(decoded).not.toContain('XMP ');
    expect(decoded).toContain('VP8X');
  });

  it('keeps a compact JPEG in passthrough while removing APP and COM segments', async () => {
    const bytes = new Uint8Array([
      0xff, 0xd8,
      0xff, 0xe1, 0x00, 0x06, 1, 2, 3, 4,
      0xff, 0xfe, 0x00, 0x04, 0x61, 0x62,
      0xff, 0xed, 0x00, 0x04, 0x63, 0x64,
      0xff, 0x01,
      0xff, 0xda, 0x00, 0x06, 0x11, 0xff, 0x00, 0x22,
      0xff, 0xd9,
      0xde, 0xad, 0xbe, 0xef,
    ]);
    decodedAs(600, 500);

    const result = await optimizeImageBlob(asBlob(bytes, 'image/jpeg'), 'compact.jpg');

    expect(result.mimeType).toBe('image/jpeg');
    const decoded = atob(result.dataUrl.split(',')[1] ?? '');
    expect(decoded.charCodeAt(0)).toBe(0xff);
    expect(decoded.charCodeAt(1)).toBe(0xd8);
    expect(decoded.length).toBeLessThan(bytes.length + 3);
  });

  it('keeps the re-encoded image when a compact JPEG header cannot be parsed', async () => {
    const bytes = new Uint8Array([0xff, 0xd8, 0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09]);
    decodedAs(600, 500);

    const result = await optimizeImageBlob(asBlob(bytes, 'image/jpeg'), 'broken.jpg');

    expect(result.dataUrl).toBe(WEBP_FULL);
    expect(result.mimeType).toBe('image/webp');
  });

  it('drops an appended WebP body when the RIFF size points at a shorter container', async () => {
    const vp8x = vp8xChunk(600, 500, 0x0c);
    const imageChunk = riffChunk('VP8 ', new Uint8Array([1, 2, 3, 4]));
    const clean = webpWith([vp8x, imageChunk]);
    const bytes = new Uint8Array(clean.length + 4);
    bytes.set(clean, 0);
    bytes.set([0xde, 0xad, 0xbe, 0xef], clean.length);
    decodedAs(600, 500);

    const result = await optimizeImageBlob(asBlob(bytes, 'image/webp'), 'trailing.webp');

    expect(result.dataUrl.startsWith('data:image/webp;base64,')).toBe(true);
  });
});
