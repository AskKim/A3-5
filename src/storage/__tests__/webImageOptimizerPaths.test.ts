// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The image optimizer's failure roads — a canvas that hands back no 2D
 * context, a browser with no canvas at all, a worker canvas without `convertToBlob`, a missing
 * base64 encoder — and the metadata strippers that must not pass a broken container through.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Path-focused suite beside `webImageOptimizer.test.ts`. Real exported functions, module seams
 * mocked at the same boundaries as the neighbouring suite, and every stub restored after each test.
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

vi.mock('../crashLogger', () => ({
  logDiagnosticEvent: mocks.logDiagnostic,
}));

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

import {
  optimizeImageBlob,
  optimizeStagedImporterPhotos,
  validateImageUploadBeforeDecode,
} from '../webImageOptimizer';

interface FakeContext {
  scale?: ReturnType<typeof vi.fn>;
  drawImage: ReturnType<typeof vi.fn>;
  fillRect: ReturnType<typeof vi.fn>;
  fillStyle: string;
  imageSmoothingEnabled?: boolean;
  imageSmoothingQuality?: string;
}

const makeContext = (): FakeContext => ({
  scale: vi.fn(),
  drawImage: vi.fn(),
  fillRect: vi.fn(),
  fillStyle: '',
  imageSmoothingEnabled: false,
  imageSmoothingQuality: 'low',
});

let ctx: FakeContext;
let dataUrlCalls = 0;
let imageSource: CanvasImageSource;

const decodedAs = (width: number, height: number) => {
  mocks.decode.mockResolvedValue({
    source: imageSource,
    width,
    height,
    cleanup: vi.fn(),
  });
};

const blobOf = (bytes: Uint8Array | number[], type: string) =>
  new Blob([new Uint8Array(bytes)], { type });

function webpWithExif(): Uint8Array {
  const bytes = new Uint8Array(42);
  bytes.set([0x52, 0x49, 0x46, 0x46], 0);
  bytes.set([0x57, 0x45, 0x42, 0x50], 8);
  bytes[4] = 42 - 8;
  bytes.set([0x56, 0x50, 0x38, 0x58], 12);
  bytes[16] = 10;
  bytes[24] = 3;
  bytes[25] = 0;
  bytes.set([0x45, 0x58, 0x49, 0x46], 30);
  bytes[34] = 4;
  bytes.set([1, 2, 3, 4], 38);
  return bytes;
}

function pngHeader(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(24);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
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

beforeEach(() => {
  vi.clearAllMocks();
  mocks.deviceTier.mockReturnValue({ tier: 4, shouldApplyLowMemoryHandling: false });
  mocks.webpSupport.mockReturnValue(true);
  mocks.fileReader.mockReturnValue(false);
  mocks.validateSize.mockReturnValue({ ok: true });
  mocks.svgInput.mockReturnValue(false);
  ctx = makeContext();
  imageSource = document.createElement('img');
  dataUrlCalls = 0;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () => ctx as unknown as CanvasRenderingContext2D
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation((type?: string) => {
    dataUrlCalls += 1;
    if (type === 'image/webp') return dataUrlCalls === 1 ? WEBP_FULL : WEBP_THUMB;
    return dataUrlCalls === 1 ? `data:image/jpeg;base64,${'B'.repeat(4000)}` : WEBP_THUMB;
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('main-thread canvas failures', () => {
  it('rejects when the main canvas has no 2D context', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    decodedAs(800, 600);
    await expect(
      optimizeImageBlob(blobOf([1, 2, 3], 'image/png'), 'shot.png', 'compact')
    ).rejects.toThrow('2D Canvas context unavailable for image optimization.');
  });

  it('rejects when the JPEG fallback canvas has no 2D context', async () => {
    mocks.webpSupport.mockReturnValue(false);
    let call = 0;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
      call += 1;
      return call === 1 ? (ctx as unknown as CanvasRenderingContext2D) : null;
    });
    decodedAs(800, 600);
    await expect(
      optimizeImageBlob(blobOf([1, 2, 3], 'image/png'), 'shot.png', 'compact')
    ).rejects.toThrow('2D Canvas JPEG fallback context unavailable.');
  });
});

describe('OffscreenCanvas and no-canvas failures', () => {
  const offscreenWithoutContext = (probeHasContext: boolean) => {
    let created = 0;
    class FakeOffscreen {
      width: number;
      height: number;
      constructor(width: number, height: number) {
        this.width = width;
        this.height = height;
        created += 1;
      }
      getContext() {
        if (this.width === 1 && this.height === 1) return probeHasContext ? {} : null;
        return null;
      }
      convertToBlob() {
        return Promise.resolve(new Blob(['x'], { type: 'image/webp' }));
      }
    }
    void created;
    vi.stubGlobal('OffscreenCanvas', FakeOffscreen);
    vi.stubGlobal('document', undefined);
  };

  it('rejects when the worker canvas has no 2D context after the probe passed', async () => {
    offscreenWithoutContext(true);
    decodedAs(800, 600);
    await expect(
      optimizeImageBlob(blobOf([1, 2, 3], 'image/png'), 'worker.png', 'compact')
    ).rejects.toThrow('OffscreenCanvas 2D context unavailable for worker image optimization.');
  });

  it('rejects when the worker JPEG fallback canvas has no 2D context and when convertToBlob is absent', async () => {
    let created = 0;
    class FakeOffscreen {
      width: number;
      height: number;
      constructor(width: number, height: number) {
        this.width = width;
        this.height = height;
        created += 1;
      }
      getContext() {
        if (this.width === 1 && this.height === 1) return {};
        return created === 2 ? makeContext() : null;
      }
      convertToBlob({ type }: { type: string }) {
        return Promise.resolve(new Blob(['x'], { type: type === 'image/webp' ? 'image/png' : type }));
      }
    }
    vi.stubGlobal('OffscreenCanvas', FakeOffscreen);
    vi.stubGlobal('document', undefined);
    decodedAs(800, 600);
    await expect(
      optimizeImageBlob(blobOf([1, 2, 3], 'image/png'), 'worker.png', 'compact')
    ).rejects.toThrow('OffscreenCanvas 2D JPEG fallback context unavailable.');

    class NoConvert {
      width: number;
      height: number;
      constructor(width: number, height: number) {
        this.width = width;
        this.height = height;
      }
      getContext = () => makeContext();
    }
    vi.stubGlobal('OffscreenCanvas', NoConvert);
    await expect(
      optimizeImageBlob(blobOf([1, 2, 3], 'image/png'), 'worker.png', 'compact')
    ).rejects.toThrow('OffscreenCanvas.convertToBlob unavailable.');
  });

  it('rejects when neither document nor OffscreenCanvas is available', async () => {
    vi.stubGlobal('OffscreenCanvas', undefined);
    vi.stubGlobal('document', undefined);
    decodedAs(800, 600);
    await expect(
      optimizeImageBlob(blobOf([1, 2, 3], 'image/png'), 'worker.png', 'compact')
    ).rejects.toThrow(
      'Neither document 2D canvas nor OffscreenCanvas 2D context is available for image optimization.'
    );
  });

  it('rejects when base64 encoding is unavailable while reading worker bytes', async () => {
    class FakeOffscreen {
      width: number;
      height: number;
      constructor(width: number, height: number) {
        this.width = width;
        this.height = height;
      }
      getContext = () => makeContext();
      convertToBlob = () => Promise.resolve(new Blob(['abc'], { type: 'image/webp' }));
    }
    vi.stubGlobal('OffscreenCanvas', FakeOffscreen);
    vi.stubGlobal('document', undefined);
    vi.stubGlobal('btoa', undefined);
    decodedAs(800, 600);
    await expect(
      optimizeImageBlob(blobOf([1, 2, 3], 'image/png'), 'worker.png', 'compact')
    ).rejects.toThrow('Base64 encoding is unavailable in this browser; the photo was not saved.');
  });
});

describe('metadata stripping passthrough guards', () => {
  const compactJpeg = async (bytes: number[]) => {
    decodedAs(800, 600);
    return optimizeImageBlob(blobOf(bytes, 'image/jpeg'), 'already.jpg');
  };

  it('keeps a stripped WebP when it is smaller than the re-encode', async () => {
    decodedAs(800, 600);
    const result = await optimizeImageBlob(blobOf(webpWithExif(), 'image/webp'), 'already.webp');
    expect(result.mimeType).toBe('image/webp');
    expect(result.storedBytes).toBe(30);
    expect(result.dataUrl.startsWith('data:image/webp;base64,')).toBe(true);
  });

  it('passes through a bare JPEG end marker and falls back for malformed container bytes', async () => {
    const eoi = await compactJpeg([0xff, 0xd8, 0xff, 0xd9]);
    expect(eoi.storedBytes).toBe(4);
    expect(eoi.mimeType).toBe('image/jpeg');

    const badByte = await compactJpeg([0xff, 0xd8, 0x00, 0x00, 0x00, 0x00]);
    expect(badByte.storedBytes).toBeGreaterThan(4);

    const trailingFill = await compactJpeg([0xff, 0xd8, 0xff, 0xff]);
    expect(trailingFill.storedBytes).toBeGreaterThan(4);

    const shortSegment = await compactJpeg([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x01, 0x00]);
    expect(shortSegment.storedBytes).toBeGreaterThan(7);

    const overshoot = await compactJpeg([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x08, 0x01]);
    expect(overshoot.storedBytes).toBeGreaterThan(7);

    const truncatedHeader = await compactJpeg([0xff, 0xd8, 0xff, 0xe0, 0x00]);
    expect(truncatedHeader.storedBytes).toBeGreaterThan(5);

    const noEoiAfterScan = await compactJpeg([0xff, 0xd8, 0xff, 0xda, 0x00, 0x08, 0x01, 0x02, 0x03]);
    expect(noEoiAfterScan.storedBytes).toBeGreaterThan(9);

    const withRestartMarkers = await compactJpeg([
      0xff, 0xd8, 0xff, 0x01, 0xff, 0xd0, 0xff, 0xd9,
    ]);
    expect(withRestartMarkers.storedBytes).toBe(8);

    const noEndMarker = await compactJpeg([0xff, 0xd8, 0xff, 0x01, 0x00]);
    expect(noEndMarker.storedBytes).toBeGreaterThan(5);

    const stuffedScan = await compactJpeg([
      0xff, 0xd8, 0xff, 0xda, 0x00, 0x06, 0x01, 0x02, 0x03, 0x04, 0xff, 0x00, 0xff, 0xd9,
    ]);
    expect(stuffedScan.storedBytes).toBe(14);

    const truncatedScan = await compactJpeg([0xff, 0xd8, 0xff, 0xda, 0x00, 0x06, 0x01, 0x02, 0xff, 0x00]);
    expect(truncatedScan.storedBytes).toBeGreaterThan(10);
  });

  it('strips a valid WebP chunk sequence and keeps non-metadata chunks', async () => {
    const bytes = webpWithExif();
    // Replace the second chunk tag with a non-metadata chunk so it is kept too.
    bytes.set([0x56, 0x50, 0x38, 0x20], 30);
    decodedAs(800, 600);
    const result = await optimizeImageBlob(blobOf(bytes, 'image/webp'), 'keep.webp');
    expect(result.storedBytes).toBe(42);
  });
});

describe('upload header dimension guards', () => {
  it('accepts valid PNG, GIF, WebP and JPEG headers within limits', async () => {
    await expect(
      validateImageUploadBeforeDecode(blobOf(pngHeader(100, 100), 'image/png'), 'pic.png')
    ).resolves.toBeUndefined();

    const gif = new Uint8Array(10);
    gif.set([0x47, 0x49, 0x46, 0x38, 0x37, 0x61], 0);
    gif[6] = 10;
    gif[8] = 20;
    await expect(
      validateImageUploadBeforeDecode(blobOf(gif, 'image/gif'), 'pic.gif')
    ).resolves.toBeUndefined();

    const webpVp8x = webpWithExif();
    webpVp8x[24] = 9;
    webpVp8x[25] = 0;
    webpVp8x[27] = 9;
    webpVp8x[28] = 0;
    await expect(
      validateImageUploadBeforeDecode(blobOf(webpVp8x, 'image/webp'), 'pic.webp')
    ).resolves.toBeUndefined();

    const lossless = new Uint8Array(30);
    lossless.set([0x52, 0x49, 0x46, 0x46], 0);
    lossless.set([0x57, 0x45, 0x42, 0x50], 8);
    lossless.set([0x56, 0x50, 0x38, 0x4c], 12);
    lossless[20] = 0x2f;
    lossless[21] = 9;
    await expect(
      validateImageUploadBeforeDecode(blobOf(lossless, 'image/webp'), 'lossless.webp')
    ).resolves.toBeUndefined();

    const lossy = new Uint8Array(30);
    lossy.set([0x52, 0x49, 0x46, 0x46], 0);
    lossy.set([0x57, 0x45, 0x42, 0x50], 8);
    lossy.set([0x56, 0x50, 0x38, 0x20], 12);
    lossy.set([0x9d, 0x01, 0x2a], 23);
    lossy[26] = 9;
    lossy[28] = 9;
    await expect(
      validateImageUploadBeforeDecode(blobOf(lossy, 'image/webp'), 'lossy.webp')
    ).resolves.toBeUndefined();

    const jpegSof = new Uint8Array([
      0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x10, 0x00, 0x20,
    ]);
    await expect(
      validateImageUploadBeforeDecode(blobOf(jpegSof, 'image/jpeg'), 'pic.jpg')
    ).resolves.toBeUndefined();
  });

  it('rejects dimension bombs found in PNG and JPEG headers', async () => {
    await expect(
      validateImageUploadBeforeDecode(blobOf(pngHeader(50_000, 10), 'image/png'), 'bomb.png')
    ).rejects.toThrow('This photo is too large to add. Resize it and try again.');
    const jpegSof = new Uint8Array([
      0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x4e, 0x20, 0x4e, 0x20,
    ]);
    await expect(
      validateImageUploadBeforeDecode(blobOf(jpegSof, 'image/jpeg'), 'bomb.jpg')
    ).rejects.toThrow('This photo is too large to add. Resize it and try again.');
  });

  it('ignores malformed or unsupported headers without rejecting the upload', async () => {
    const badPng = pngHeader(100, 100);
    badPng[12] = 0;
    await expect(
      validateImageUploadBeforeDecode(blobOf(badPng, 'image/png'), 'bad.png')
    ).resolves.toBeUndefined();

    const badWebp = webpWithExif();
    badWebp[12] = 0;
    await expect(
      validateImageUploadBeforeDecode(blobOf(badWebp, 'image/webp'), 'bad.webp')
    ).resolves.toBeUndefined();

    const lShort = new Uint8Array(30);
    lShort.set(losslessTag(), 0);
    await expect(
      validateImageUploadBeforeDecode(blobOf(lShort, 'image/webp'), 'bad.webp')
    ).resolves.toBeUndefined();

    const vp8Bad = new Uint8Array(30);
    vp8Bad.set(lossyTag(), 0);
    await expect(
      validateImageUploadBeforeDecode(blobOf(vp8Bad, 'image/webp'), 'bad.webp')
    ).resolves.toBeUndefined();

    const jpegBad = new Uint8Array([0xff, 0xd8, 0x00, 0x00, 0x00]);
    await expect(
      validateImageUploadBeforeDecode(blobOf(jpegBad, 'image/jpeg'), 'bad.jpg')
    ).resolves.toBeUndefined();

    const jpegBadSegment = new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x01, 0x00]);
    await expect(
      validateImageUploadBeforeDecode(blobOf(jpegBadSegment, 'image/jpeg'), 'bad.jpg')
    ).resolves.toBeUndefined();

    const jpegTruncatedSof = new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x05, 0x00]);
    await expect(
      validateImageUploadBeforeDecode(blobOf(jpegTruncatedSof, 'image/jpeg'), 'bad.jpg')
    ).resolves.toBeUndefined();

    const gifShort = new Uint8Array([0x47, 0x49]);
    await expect(
      validateImageUploadBeforeDecode(blobOf(gifShort, 'image/gif'), 'bad.gif')
    ).resolves.toBeUndefined();

    const gifWrong = new Uint8Array(10);
    gifWrong.set([0x47, 0x49, 0x46, 0x38, 0x38, 0x61], 0);
    await expect(
      validateImageUploadBeforeDecode(blobOf(gifWrong, 'image/gif'), 'bad.gif')
    ).resolves.toBeUndefined();

    const unknown = new Uint8Array(10);
    await expect(
      validateImageUploadBeforeDecode(blobOf(unknown, 'application/octet-stream'), 'raw.bin')
    ).resolves.toBeUndefined();
  });
});

function losslessTag(): number[] {
  return [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x4c];
}

function lossyTag(): number[] {
  return [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20];
}


describe('FileReader failure fallbacks and staged photo sorting', () => {
  it('falls back to ArrayBuffer when FileReader errors or aborts', async () => {
    mocks.fileReader.mockReturnValue(true);
    let mode: 'error' | 'abort' = 'error';
    class FailingFileReader {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onabort: (() => void) | null = null;
      result: string | null = null;
      error: Error | null = null;
      readAsDataURL() {
        if (mode === 'error') {
          this.error = new Error('read failed');
          this.onerror?.();
        } else {
          this.onabort?.();
        }
      }
    }
    class FakeOffscreen {
      width: number;
      height: number;
      constructor(width: number, height: number) {
        this.width = width;
        this.height = height;
      }
      getContext = () => makeContext();
      convertToBlob = () => Promise.resolve(new Blob(['abc'], { type: 'image/webp' }));
    }
    vi.stubGlobal('FileReader', FailingFileReader);
    vi.stubGlobal('OffscreenCanvas', FakeOffscreen);
    vi.stubGlobal('document', undefined);
    decodedAs(800, 600);
    const first = await optimizeImageBlob(blobOf([1, 2, 3], 'image/png'), 'worker.png', 'compact');
    expect(first.mimeType).toBe('image/webp');
    mode = 'abort';
    const second = await optimizeImageBlob(blobOf([4, 5, 6], 'image/png'), 'worker.png', 'compact');
    expect(second.mimeType).toBe('image/webp');
  });

  it('sorts staged photos of one animal and promotes a primary when none is marked', async () => {
    decodedAs(800, 600);
    const result = await optimizeStagedImporterPhotos([
      {
        id: 'late',
        species: 'Rabbit',
        animalId: 'animal-1',
        animalName: 'Clover',
        isPrimary: false,
        sortOrder: 2,
        caption: '',
        originalFileName: 'late.png',
        entryPath: 'Photos/late.png',
        mimeHint: 'image/png',
        bytes: new Uint8Array([1, 2, 3]),
      },
      {
        id: 'early',
        species: 'Rabbit',
        animalId: 'animal-1',
        animalName: 'Clover',
        isPrimary: false,
        sortOrder: 1,
        caption: '',
        originalFileName: 'early.png',
        entryPath: 'Photos/early.png',
        mimeHint: 'image/png',
        bytes: new Uint8Array([4, 5, 6]),
      },
    ]);
    expect(result.photos.map((p) => p.id)).toEqual(['late', 'early']);
    expect(result.photos.find((p) => p.id === 'early')?.isPrimary).toBe(true);
  });
});
