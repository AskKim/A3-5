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
import { optimizePhotoFilesWith, resetPhotoQueueFreezeForTests } from '../webImageOptimizer';
import {
  getPausedBackgroundJobs,
  notifyBackgroundTransition,
  resetBackgroundFreezeCoordinatorForTests,
} from '../backgroundFreezeCoordinator';

function setVisibility(state: 'visible' | 'hidden'): void {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: state });
}

function pngFile(name: string): File {
  return new File(
    [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0, 0, 0, 0])],
    name,
    { type: 'image/png' }
  );
}

const PRESET = { id: 'balanced' as const, maxDimension: 1280 };

describe('photo queue freeze guard', () => {
  beforeEach(() => {
    resetBackgroundFreezeCoordinatorForTests();
    resetPhotoQueueFreezeForTests();
    setVisibility('visible');
  });

  afterEach(() => {
    resetPhotoQueueFreezeForTests();
    resetBackgroundFreezeCoordinatorForTests();
    setVisibility('visible');
  });

  it('pauses between photos when the app goes hidden and resumes each photo exactly once', async () => {
    const order: string[] = [];
    const files = [pngFile('first.png'), pngFile('second.png'), pngFile('third.png')];
    const optimize = vi.fn(async (file: File) => {
      order.push(file.name);
      if (file.name === 'first.png') {
        setVisibility('hidden');
        notifyBackgroundTransition('hidden');
      }
      return { dataUrl: 'data:image/webp;base64,AA', thumbnailDataUrl: '', width: 1, height: 1 };
    });

    const run = optimizePhotoFilesWith(files, PRESET, optimize as never);
    await vi.waitFor(() => {
      expect(getPausedBackgroundJobs().some((job) => job.taskId === 'photo_shrinking')).toBe(true);
    });
    expect(order).toEqual(['first.png']);

    setVisibility('visible');
    notifyBackgroundTransition('visible');

    const result = await run;
    expect(order).toEqual(['first.png', 'second.png', 'third.png']);
    expect(optimize).toHaveBeenCalledTimes(3);
    expect(result.optimizedBatch).toHaveLength(3);
    expect(result.error).toBeNull();
    expect(getPausedBackgroundJobs().some((job) => job.taskId === 'photo_shrinking')).toBe(false);
  });

  it('starts paused when the app is already hidden, and resumes on pagehide then visible', async () => {
    const order: string[] = [];
    const files = [pngFile('one.png'), pngFile('two.png')];
    const optimize = vi.fn(async (file: File) => {
      order.push(file.name);
      return { dataUrl: 'data:image/webp;base64,AA', thumbnailDataUrl: '', width: 1, height: 1 };
    });

    setVisibility('hidden');
    const run = optimizePhotoFilesWith(files, PRESET, optimize as never);
    await vi.waitFor(() => {
      expect(getPausedBackgroundJobs().some((job) => job.taskId === 'photo_shrinking')).toBe(true);
    });
    expect(order).toEqual([]);

    setVisibility('visible');
    notifyBackgroundTransition('visible');

    const result = await run;
    expect(order).toEqual(['one.png', 'two.png']);
    expect(result.optimizedBatch).toHaveLength(2);
  });
});
