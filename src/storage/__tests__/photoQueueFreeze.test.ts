// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the batch photo queue stops when the phone hides the app and
 * carries on with the rest when the app comes back, with every photo handled exactly once.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Covers the T2-06b pause guard in `src/storage/webImageOptimizer.ts`.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { optimizePhotoFilesWith } from '../webImageOptimizer';

function setVisibility(state: 'visible' | 'hidden'): void {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: state });
  document.dispatchEvent(new Event('visibilitychange'));
}

function pngFile(name: string): File {
  return new File(
    [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0, 0, 0, 0])],
    name,
    { type: 'image/png' }
  );
}

const PRESET = { id: 'balanced' as const, maxDimension: 1280 };
const PAYLOAD = { dataUrl: 'data:image/webp;base64,AA', thumbnailDataUrl: '', width: 1, height: 1 };

describe('photo queue freeze guard', () => {
  beforeEach(() => {
    setVisibility('visible');
  });

  afterEach(() => {
    setVisibility('visible');
  });

  it('pauses between photos when the app goes hidden and resumes each photo exactly once', async () => {
    const order: string[] = [];
    const files = [pngFile('first.png'), pngFile('second.png'), pngFile('third.png')];
    const optimize = vi.fn(async (file: File) => {
      order.push(file.name);
      if (file.name === 'first.png') setVisibility('hidden');
      return PAYLOAD;
    });

    const run = optimizePhotoFilesWith(files, PRESET, optimize as never);
    await vi.waitFor(() => {
      expect(order).toEqual(['first.png']);
    });
    expect(optimize).toHaveBeenCalledTimes(1);

    setVisibility('visible');

    const result = await run;
    expect(order).toEqual(['first.png', 'second.png', 'third.png']);
    expect(optimize).toHaveBeenCalledTimes(3);
    expect(result.optimizedBatch).toHaveLength(3);
    expect(result.error).toBeNull();
  });

  it('starts paused when the app is already hidden, and resumes every photo on return', async () => {
    const order: string[] = [];
    const optimize = vi.fn(async (file: File) => {
      order.push(file.name);
      return PAYLOAD;
    });
    const files = [pngFile('one.png'), pngFile('two.png')];

    setVisibility('hidden');
    const run = optimizePhotoFilesWith(files, PRESET, optimize as never);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(order).toEqual([]);

    setVisibility('visible');

    const result = await run;
    expect(order).toEqual(['one.png', 'two.png']);
    expect(result.optimizedBatch).toHaveLength(2);
  });
});
