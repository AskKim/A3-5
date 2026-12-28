// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Browser image optimizer suite. Every browser seam is mocked at the module boundary — the blob
 * decoder, the input sanitizers, the device tier probe and the crash logger — so each arm of
 * `webImageOptimizer` (size/SVG guards, pixel ceiling, canvas re-encode, low-memory
 * fallback to Compact, the staged batch loop and the re-encode path) runs without a real canvas.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AnimalPhoto } from '../../domain/models';
import type { StagedImportedPhoto } from '../../domain/importers/importerTypes';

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
  enforceCanvasDimensions,
  getEffectiveCanvasDevicePixelRatio,
  optimizeImageBlob,
  optimizeImageFile,
  optimizeStagedImporterPhotos,
  probeOffscreenCanvas2dSupport,
  reoptimizeAnimalPhotoRecord,
} from '../webImageOptimizer';
import { getCanvasAreaCeiling } from '../../domain/imageOptimizationSpec';

interface FakeContext {
  scale: ReturnType<typeof vi.fn>;
  drawImage: ReturnType<typeof vi.fn>;
  fillRect: ReturnType<typeof vi.fn>;
  fillStyle: string;
  imageSmoothingEnabled: boolean;
  imageSmoothingQuality: string;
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

const standardDevice = () => mocks.deviceTier.mockReturnValue({ tier: 4, shouldApplyLowMemoryHandling: false });
const constrainedDevice = () => mocks.deviceTier.mockReturnValue({ tier: 1, shouldApplyLowMemoryHandling: true });

const decodedAs = (width: number, height: number) => {
  mocks.decode.mockResolvedValue({
    source: imageSource,
    width,
    height,
    cleanup: vi.fn(),
  });
};

const stagedPhoto = (overrides: Partial<StagedImportedPhoto> = {}): StagedImportedPhoto => ({
  id: 'photo-1',
  species: 'Rabbit',
  animalId: 'animal-1',
  animalName: 'Clover',
  isPrimary: true,
  sortOrder: 0,
  caption: '',
  originalFileName: 'clover.jpg',
  entryPath: 'Photos/clover.jpg',
  mimeHint: 'image/jpeg',
  bytes: new Uint8Array([1, 2, 3, 4]),
  ...overrides,
});

const storedPhoto = (overrides: Partial<AnimalPhoto> = {}): AnimalPhoto => ({
  id: 'photo-9',
  species: 'Rabbit',
  animalId: 'animal-9',
  isPrimary: true,
  sortOrder: 0,
  caption: '',
  originalFileName: 'old.jpg',
  mimeType: 'image/jpeg',
  width: 1200,
  height: 900,
  originalBytes: 200_000,
  storedBytes: 5000,
  thumbnailDataUrl: 'data:image/webp;base64,thumb',
  dataUrl: 'data:image/jpeg;base64,' + 'D'.repeat(400),
  _rev: 2,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
  standardDevice();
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
    if (type === 'image/webp') {
      return dataUrlCalls === 1 ? WEBP_FULL : WEBP_THUMB;
    }
    return dataUrlCalls === 1 ? JPEG_FULL : WEBP_THUMB;
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('probeOffscreenCanvas2dSupport', () => {
  it('reports false when OffscreenCanvas is missing', () => {
    vi.stubGlobal('OffscreenCanvas', undefined);
    expect(probeOffscreenCanvas2dSupport()).toBe(false);
  });

  it('reports true when a 2D context comes back', () => {
    class FakeOffscreen {
      getContext = vi.fn(() => ({}));
    }
    vi.stubGlobal('OffscreenCanvas', FakeOffscreen);
    expect(probeOffscreenCanvas2dSupport()).toBe(true);
  });

  it('reports false when the context is null or the constructor throws', () => {
    class NullContext {
      getContext = vi.fn(() => null);
    }
    vi.stubGlobal('OffscreenCanvas', NullContext);
    expect(probeOffscreenCanvas2dSupport()).toBe(false);

    class Throwing {
      constructor() {
        throw new Error('no offscreen here');
      }
    }
    vi.stubGlobal('OffscreenCanvas', Throwing);
    expect(probeOffscreenCanvas2dSupport()).toBe(false);
  });
});

describe('canvas tier helpers', () => {
  it('caps the device pixel ratio at 2 and at 1 on a constrained tier', () => {
    Object.defineProperty(window, 'devicePixelRatio', { value: 3, configurable: true });
    expect(getEffectiveCanvasDevicePixelRatio(false)).toBe(2);
    expect(getEffectiveCanvasDevicePixelRatio(true)).toBe(1);
  });

  it('clamps oversized dimensions to the tier ceiling and reports it', () => {
    const clamped = enforceCanvasDimensions(8000, 8000, false);
    expect(clamped.wasClamped).toBe(true);
    expect(clamped.width * clamped.height).toBeLessThanOrEqual(getCanvasAreaCeiling(false));

    const constrained = enforceCanvasDimensions(8000, 8000, true);
    expect(constrained.width * constrained.height).toBeLessThanOrEqual(getCanvasAreaCeiling(true));

    const alreadySmall = enforceCanvasDimensions(640, 480, false);
    expect(alreadySmall).toEqual({ width: 640, height: 480, wasClamped: false });
  });
});

describe('optimizeImageBlob guards', () => {
  const blob = () => new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' });

  it('rejects a file over the upload ceiling with the sanitizer message', async () => {
    mocks.validateSize.mockReturnValueOnce({ ok: false, error: 'Photo is too large.' });
    await expect(optimizeImageBlob(blob(), 'big.jpg')).rejects.toThrow('Photo is too large.');
  });

  it('rejects SVG payloads before decoding', async () => {
    mocks.svgInput.mockReturnValueOnce(true);
    await expect(optimizeImageBlob(blob(), 'crest.svg')).rejects.toThrow(/cannot be imported as a raster/);
    expect(mocks.decode).not.toHaveBeenCalled();
  });

  it('rejects a tiny image whose header declares oversized dimensions before decoding', async () => {
    const png = new Uint8Array(24);
    png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
    png.set([0x00, 0x00, 0x00, 0x0d], 8);
    png.set([0x49, 0x48, 0x44, 0x52], 12);
    png.set([0x00, 0x00, 0x61, 0xa8], 16);
    png.set([0x00, 0x00, 0x61, 0xa8], 20);
    await expect(
      optimizeImageBlob(new Blob([png], { type: 'image/png' }), 'bomb.png')
    ).rejects.toThrow(
      'This photo is too large to add. Resize it and try again.'
    );
    expect(mocks.decode).not.toHaveBeenCalled();
  });

  it('names HEIC when the decoder cannot read the photo', async () => {
    mocks.decode.mockImplementationOnce(
      async (_blob: Blob, options: { buildError: () => Error }) => {
        throw options.buildError();
      }
    );
    await expect(optimizeImageBlob(blob(), 'IMG_0001.HEIC')).rejects.toThrow(/HEIC\/HEIF/);
  });

  it('rejects dimensions past the safe pixel limit', async () => {
    decodedAs(25_000, 4);
    await expect(optimizeImageBlob(blob(), 'huge.jpg')).rejects.toThrow(
      'This photo is too large to add. Resize it and try again.'
    );
  });
});

describe('optimizeImageBlob encoding', () => {
  it('downscales to the preset, returns a webp payload and a smaller thumbnail', async () => {
    decodedAs(4000, 3000);
    const result = await optimizeImageBlob(new Blob([new Uint8Array(200_000)], { type: 'image/png' }), 'shot.png');
    expect(result.width).toBe(1280);
    expect(result.height).toBe(960);
    expect(result.mimeType).toBe('image/webp');
    expect(result.dataUrl).toBe(WEBP_FULL);
    expect(result.thumbnailDataUrl).toBe(WEBP_THUMB);
    expect(result.originalBytes).toBe(200_000);
    expect(result.savingsPercent).toBeGreaterThan(90);
  });

  it('strips an already-compact JPEG instead of inflating it, so camera metadata is dropped', async () => {
    decodedAs(800, 600);
    const original = new Blob([new Uint8Array([0xff,0xd8,0xff,0xe0,0x00,0x10,0x4a,0x46,0x49,0x46,0x00,1,1,0,0,1,0,1,0,0,0xff,0xda,0x00,0x08,1,1,0,0,0x3f,0x00,...new Array(18).fill(0x11),0xff,0xd9])], { type: 'image/jpeg' });
    const result = await optimizeImageBlob(original, 'already.jpg');
    expect(result.width).toBe(800);
    expect(result.height).toBe(600);
    expect(result.mimeType).toBe('image/jpeg');
    expect(result.dataUrl.startsWith('data:image/jpeg;base64,')).toBe(true);
    expect(result.storedBytes).toBeGreaterThan(0);
  });

  it('falls back to the JPEG path when the browser cannot encode webp', async () => {
    mocks.webpSupport.mockReturnValue(false);
    decodedAs(2000, 1500);
    const result = await optimizeImageBlob(new Blob([new Uint8Array(64)], { type: 'image/png' }), 'shot.png');
    expect(result.mimeType).toBe('image/jpeg');
    expect(result.dataUrl).toBe(JPEG_FULL);
    expect(ctx.fillRect).toHaveBeenCalled();
  });

  it('steps a failed encode down to the Compact preset and logs the corrective action', async () => {
    decodedAs(4000, 3000);
    ctx.drawImage.mockImplementationOnce(() => {
      throw new Error('canvas encode failed');
    });
    const result = await optimizeImageBlob(new Blob([new Uint8Array(64)], { type: 'image/png' }), 'shot.png');
    expect(result.width).toBe(960);
    expect(result.height).toBe(720);
    expect(mocks.logDiagnostic).toHaveBeenCalledWith(
      expect.objectContaining({ level: 'warn', category: 'media' })
    );
  });

  it('rethrows an encode failure that happens on the Compact preset itself', async () => {
    decodedAs(4000, 3000);
    ctx.drawImage.mockImplementation(() => {
      throw new Error('canvas encode failed');
    });
    await expect(
      optimizeImageBlob(new Blob([new Uint8Array(64)], { type: 'image/png' }), 'shot.png', 'compact')
    ).rejects.toThrow('canvas encode failed');
  });

  it('reads OffscreenCanvas encode bytes through FileReader when the browser supports it', async () => {
    mocks.fileReader.mockReturnValue(true);
    class FakeOffscreen {
      width: number;
      height: number;
      constructor(width: number, height: number) {
        this.width = width;
        this.height = height;
      }
      getContext = () => ({ drawImage: vi.fn(), fillRect: vi.fn(), fillStyle: '' });
      convertToBlob = ({ type }: { type: string }) =>
        Promise.resolve(new Blob([new Uint8Array(8)], { type }));
    }
    vi.stubGlobal('OffscreenCanvas', FakeOffscreen);
    vi.stubGlobal('document', undefined);
    decodedAs(2000, 1500);
    const result = await optimizeImageBlob(new Blob([new Uint8Array(900_000)], { type: 'image/png' }), 'worker.png');
    expect(result.mimeType).toBe('image/webp');
    expect(result.dataUrl.startsWith('data:image/webp;base64,')).toBe(true);
  });

  it('encodes through OffscreenCanvas when there is no document, preferring webp', async () => {
    class FakeOffscreen {
      width: number;
      height: number;
      constructor(width: number, height: number) {
        this.width = width;
        this.height = height;
      }
      getContext = () => ({ drawImage: vi.fn(), fillRect: vi.fn(), fillStyle: '' });
      convertToBlob = ({ type }: { type: string }) =>
        Promise.resolve(new Blob([new Uint8Array(8)], { type }));
    }
    vi.stubGlobal('OffscreenCanvas', FakeOffscreen);
    vi.stubGlobal('document', undefined);
    decodedAs(2000, 1500);
    const result = await optimizeImageBlob(new Blob([new Uint8Array(900_000)], { type: 'image/png' }), 'worker.png');
    expect(result.mimeType).toBe('image/webp');
    expect(result.dataUrl.startsWith('data:image/webp;base64,')).toBe(true);
  });

  it('falls back to OffscreenCanvas JPEG when the webp encode is rejected', async () => {
    class FakeOffscreen {
      width: number;
      height: number;
      constructor(width: number, height: number) {
        this.width = width;
        this.height = height;
      }
      getContext = () => ({ drawImage: vi.fn(), fillRect: vi.fn(), fillStyle: '' });
      convertToBlob = ({ type }: { type: string }) =>
        Promise.resolve(new Blob([new Uint8Array(8)], { type: type === 'image/webp' ? 'image/png' : type }));
    }
    vi.stubGlobal('OffscreenCanvas', FakeOffscreen);
    vi.stubGlobal('document', undefined);
    decodedAs(2000, 1500);
    const result = await optimizeImageBlob(new Blob([new Uint8Array(900_000)], { type: 'image/png' }), 'worker.png');
    expect(result.mimeType).toBe('image/jpeg');
  });

  it('wraps a File so the file name survives', async () => {
    decodedAs(1000, 800);
    const file = new File([new Uint8Array(32)], 'named.png', { type: 'image/png' });
    const result = await optimizeImageFile(file, 'compact');
    expect(result.originalFileName).toBe('named.png');
    expect(result.width).toBe(960);
  });
});

describe('optimizeStagedImporterPhotos', () => {
  it('optimizes each photo, reports progress and records the failed entry path', async () => {
    mocks.decode.mockImplementation(async (blob: Blob, options: { buildError: () => Error }) => {
      if (blob.size === 7) throw options.buildError();
      return { source: imageSource, width: 1200, height: 900, cleanup: vi.fn() };
    });
    const progress = vi.fn();
    const result = await optimizeStagedImporterPhotos(
      [
        stagedPhoto(),
        stagedPhoto({ id: 'photo-2', entryPath: 'Photos/broken.jpg', bytes: new Uint8Array([1, 2, 3, 4, 5, 6, 7]) }),
        stagedPhoto({ id: 'photo-3', animalId: 'animal-2', isPrimary: false, sortOrder: 2 }),
      ],
      undefined,
      progress
    );
    expect(result.photos).toHaveLength(2);
    expect(result.failedFiles).toEqual(['Photos/broken.jpg']);
    expect(result.photos.map((p) => p.id)).toEqual(['photo-1', 'photo-3']);
    expect(result.totalOriginalBytes).toBeGreaterThan(0);
    expect(result.totalStoredBytes).toBeGreaterThan(0);
    expect(progress).toHaveBeenCalledTimes(3);
    expect(progress).toHaveBeenLastCalledWith({ completed: 3, total: 3, savedBytesSoFar: expect.any(Number) });
  });

  it('promotes the first surviving photo when the intended primary failed', async () => {
    mocks.decode.mockImplementation(async (blob: Blob, options: { buildError: () => Error }) => {
      if (blob.size === 7) throw options.buildError();
      return { source: imageSource, width: 1200, height: 900, cleanup: vi.fn() };
    });
    const result = await optimizeStagedImporterPhotos([
      stagedPhoto({ id: 'primary', isPrimary: true, sortOrder: 0, bytes: new Uint8Array([1, 2, 3, 4, 5, 6, 7]), entryPath: 'Photos/gone.jpg' }),
      stagedPhoto({ id: 'backup', isPrimary: false, sortOrder: 1 }),
    ]);
    expect(result.photos).toHaveLength(1);
    expect(result.photos[0].id).toBe('backup');
    expect(result.photos[0].isPrimary).toBe(true);
  });

  it('returns an empty result for an empty batch', async () => {
    const result = await optimizeStagedImporterPhotos([]);
    expect(result).toEqual({ photos: [], totalOriginalBytes: 0, totalStoredBytes: 0, failedFiles: [] });
  });
});

describe('reoptimizeAnimalPhotoRecord', () => {
  it('leaves a record with no dataUrl alone', async () => {
    const photo = storedPhoto({ dataUrl: '' });
    const result = await reoptimizeAnimalPhotoRecord(photo);
    expect(result.updated).toBe(false);
    expect(result.reclaimedBytes).toBe(0);
    expect(result.photo).toBe(photo);
  });

  it('leaves an unreadable dataUrl alone', async () => {
    const photo = storedPhoto({ dataUrl: 'not-a-data-url' });
    const result = await reoptimizeAnimalPhotoRecord(photo);
    expect(result.updated).toBe(false);
  });

  it('leaves an already-compact photo alone instead of inflating it', async () => {
    decodedAs(400, 300);
    const photo = storedPhoto({ storedBytes: 1, dataUrl: 'data:image/webp;base64,' + 'E'.repeat(4) });
    const result = await reoptimizeAnimalPhotoRecord(photo);
    expect(result.updated).toBe(false);
    expect(result.reclaimedBytes).toBe(0);
  });

  it('re-encodes a bloated record, bumps the revision and reports the bytes reclaimed', async () => {
    decodedAs(3000, 2400);
    const photo = storedPhoto({ storedBytes: 900_000 });
    const result = await reoptimizeAnimalPhotoRecord(photo, 'balanced');
    expect(result.updated).toBe(true);
    expect(result.reclaimedBytes).toBeGreaterThan(0);
    expect(result.photo.width).toBe(1280);
    expect(result.photo.height).toBe(1024);
    expect(result.photo.storedBytes).toBeLessThan(photo.storedBytes);
    expect(result.photo._rev).toBe(3);
    expect(result.photo.updatedAt).not.toBe(photo.updatedAt);
    expect(result.photo.dataUrl).toBe(WEBP_FULL);
  });
});
