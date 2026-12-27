// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * Batch 8: Helium 10.2 DPR, 10.4 worker errors, 10.6 background kill/memory, 10.8 EXIF, 10.9 hydration.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

const decodeBlobToCanvasSource = vi.fn();
vi.mock('@utils/canvasUtils', () => ({
  decodeBlobToCanvasSource: (...a: unknown[]) => decodeBlobToCanvasSource(...a),
  releaseCanvas: vi.fn(),
  buildContrastGrayscaleCanvas: vi.fn(),
}));

import { optimizeImageBlob } from '../webImageOptimizer';
import { stripImageMetadataBytes } from '../imageMetadataStrip';
import { hydrateSnapshotWithPhotoDataUrls, BoundedPhotoDataCache } from '../photoHydration';
import { isMemoryLikeError, setCurrentDiagnosticRoute, SESSION_HEARTBEAT_KEY } from '../crashLogStore';
import { buildCompleteBackupZipOffThread, resetArchiveWorkerForTests } from '../offThreadWorkerClient';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { makePhoto } from './support/collectionFixtures';

afterEach(() => { vi.unstubAllGlobals(); resetArchiveWorkerForTests(); localStorage.clear(); });

describe('10.8 EXIF/GPS strip + polyglot truncation', () => {
  it('strips JPEG APP1 and trailing bytes; strips WebP EXIF chunk', () => {
    const app1Payload = new TextEncoder().encode('Exif\0\0GPSDATA');
    const jpeg = new Uint8Array([
      0xff, 0xd8,
      0xff, 0xe1, 0x00, app1Payload.length + 2, ...app1Payload,
      0xff, 0xda, 0x00, 0x08, 1, 1, 0, 0, 0x3f, 0x00, 0xfb, 0xd2,
      0xff, 0xd9,
      ...new TextEncoder().encode('<script>alert(1)</script>'),
    ]);
    const stripped = stripImageMetadataBytes(jpeg, 'image/jpeg');
    expect(stripped).not.toBeNull();
    expect(new TextDecoder().decode(stripped ?? new Uint8Array())).not.toContain('GPSDATA');
    expect(new TextDecoder().decode(stripped ?? new Uint8Array())).not.toContain('script');
    expect(stripped?.[stripped.length - 2]).toBe(0xff);
    expect(stripped?.[stripped.length - 1]).toBe(0xd9);

    const chunk = (tag: string, data: number[]) => [
      ...new TextEncoder().encode(tag), data.length, 0, 0, 0, ...data, ...(data.length % 2 ? [0] : []),
    ];
    const body = [...chunk('VP8 ', [1, 2, 3, 4]), ...chunk('EXIF', [71, 80, 83, 33])];
    const riffSize = 4 + body.length;
    const webp = new Uint8Array([
      ...new TextEncoder().encode('RIFF'), riffSize & 0xff, (riffSize >> 8) & 0xff, 0, 0,
      ...new TextEncoder().encode('WEBP'), ...body, 9, 9, 9,
    ]);
    const strippedWebp = stripImageMetadataBytes(webp, 'image/webp');
    expect(new TextDecoder().decode(strippedWebp ?? new Uint8Array())).not.toContain('EXIF');
    expect(strippedWebp?.length).toBeLessThan(webp.length);
    expect(stripImageMetadataBytes(new Uint8Array([1, 2, 3]), 'image/jpeg')).toBeNull();
  });
});

describe('10.2 encoded size ignores devicePixelRatio', () => {
  it('canvas backing store equals target pixels at DPR 3', async () => {
    Object.defineProperty(window, 'devicePixelRatio', { value: 3, configurable: true });
    decodeBlobToCanvasSource.mockResolvedValue({ source: {}, width: 960, height: 720, cleanup: vi.fn() });
    const canvases: Array<{ width: number; height: number }> = [];
    const realCreate = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation(((tag: string) => {
      if (tag !== 'canvas') return realCreate(tag);
      const c = {
        width: 0, height: 0,
        getContext: () => ({
          scale: vi.fn(), drawImage: vi.fn(), fillRect: vi.fn(),
          imageSmoothingEnabled: false, imageSmoothingQuality: 'high', fillStyle: '',
        }),
        toDataURL: (mime: string) => `data:${mime};base64,${'A'.repeat(4000)}`,
      };
      canvases.push(c);
      return c;
    }) as typeof document.createElement);
    // Minimal JPEG header so dimension pre-check passes; decode is mocked.
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 8, 0x02, 0xd0, 0x03, 0xc0, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1, 0xff, 0xd9]);
    const out = await optimizeImageBlob(new Blob([jpeg], { type: 'image/jpeg' }), 'a.jpg', 'compact');
    expect(out.width).toBeLessThanOrEqual(960);
    expect(Math.max(...canvases.map((c) => c.width))).toBeLessThanOrEqual(960);
    vi.restoreAllMocks();
  });
});

describe('10.4 worker onmessageerror rejects instead of hanging', () => {
  it('messageerror resets worker and rejects the job', async () => {
    const instances: Array<Record<string, unknown>> = [];
    class FakeWorker {
      onmessage: unknown = null; onerror: unknown = null; onmessageerror: unknown = null;
      postMessage = vi.fn(); terminate = vi.fn();
      constructor() { instances.push(this as unknown as Record<string, unknown>); }
    }
    vi.stubGlobal('Worker', FakeWorker);
    const snap = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    const pending = buildCompleteBackupZipOffThread(snap);
    expect(instances).toHaveLength(1);
    const w = instances[0] as { onmessageerror: ((e: unknown) => void) | null };
    expect(typeof w.onmessageerror).toBe('function');
    w.onmessageerror?.(new Event('messageerror'));
    await expect(pending).rejects.toThrow(/worker/i);
  });
});

describe('10.6 memory classification + background heartbeat', () => {
  it('bare memory/RangeError are not memory faults; allocation failures are', () => {
    expect(isMemoryLikeError(new Error('memory lane selected'))).toBe(false);
    expect(isMemoryLikeError(new RangeError('Invalid array length'))).toBe(false);
    expect(isMemoryLikeError(new RangeError('Array buffer allocation failed'))).toBe(true);
    expect(isMemoryLikeError(new Error('out of memory'))).toBe(true);
    expect(isMemoryLikeError(new Error('QuotaExceededError'))).toBe(true);
  });
  it('route set while hidden does not revive a clean-exited heartbeat as foreground-active', () => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    setCurrentDiagnosticRoute('/herd');
    const hb = JSON.parse(localStorage.getItem(SESSION_HEARTBEAT_KEY) ?? '{}');
    expect(hb.backgrounded).toBe(true);
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
  });
});

describe('10.9 photo hydration batchSize + cache', () => {
  it('NaN batchSize still hydrates and fetched photos enter cache', async () => {
    const snap = makeEmptySnapshot({
      animals: [makeAnimal('a1')],
      animalPhotos: [{ ...makePhoto('p1'), animalId: 'a1', dataUrl: '' }],
    });
    const cache = new BoundedPhotoDataCache(16, 1 << 20);
    const fetchBatch = vi.fn(async (ids: string[]) => Object.fromEntries(ids.map((id) => [id, 'data:image/jpeg;base64,full'])));
    const out = await hydrateSnapshotWithPhotoDataUrls(snap, fetchBatch, undefined, cache, { batchSize: Number.NaN });
    expect(fetchBatch).toHaveBeenCalled();
    expect(out.animalPhotos?.[0].dataUrl).toContain('full');
    expect(cache.get('p1')).toContain('full');
  });
});
