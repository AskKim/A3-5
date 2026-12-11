// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: What happens when the device refuses a save. A full phone must not lose the
 * herd: the write clears the throw-away caches once and tries again, and only when that also fails
 * does the keeper get a sentence they can act on. The rest checks a real IndexedDB round-trip.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/storage/sqliteIdbPersistence.ts`. The write helper takes both the write and the purge as
 * arguments, so the refusal ladder is driven directly; the round-trip uses `fake-indexeddb/auto`,
 * which lives in devDependencies and never ships.
 */

import 'fake-indexeddb/auto';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach } from 'vitest';
import { useDeviceCapability } from '../deviceCapabilityDetector';
import { describe, expect, it, vi } from 'vitest';
import {
  executeIdbWriteWithQuotaRecovery,
  idbDelete,
  idbGet,
  idbSet,
  idbSetAtomic,
} from '../sqliteIdbPersistence';

/** The shape the browser throws when the origin is out of room. */
const quotaError = () => {
  const err = new Error('The quota has been exceeded.');
  err.name = 'QuotaExceededError';
  return err;
};

describe('executeIdbWriteWithQuotaRecovery', () => {
  it('writes once and never purges when the device has room', async () => {
    const writeOnce = vi.fn(async () => undefined);
    const purgeCaches = vi.fn(async () => undefined);

    await expect(executeIdbWriteWithQuotaRecovery(writeOnce, purgeCaches)).resolves.toEqual({
      retriedAfterQuotaPurge: false,
    });
    expect(writeOnce).toHaveBeenCalledTimes(1);
    expect(purgeCaches).not.toHaveBeenCalled();
  });

  it('rethrows an ordinary failure without deleting the caches', async () => {
    const failure = new Error('IndexedDB write transaction aborted.');
    const writeOnce = vi.fn(async () => {
      throw failure;
    });
    const purgeCaches = vi.fn(async () => undefined);

    await expect(executeIdbWriteWithQuotaRecovery(writeOnce, purgeCaches)).rejects.toBe(failure);
    expect(purgeCaches).not.toHaveBeenCalled();
  });

  it('clears caches once and saves on the retry when the device was full', async () => {
    let attempts = 0;
    const writeOnce = vi.fn(async () => {
      attempts += 1;
      if (attempts === 1) throw quotaError();
    });
    const purgeCaches = vi.fn(async () => undefined);

    await expect(executeIdbWriteWithQuotaRecovery(writeOnce, purgeCaches)).resolves.toEqual({
      retriedAfterQuotaPurge: true,
    });
    expect(purgeCaches).toHaveBeenCalledTimes(1);
    expect(writeOnce).toHaveBeenCalledTimes(2);
  });

  it('still retries when clearing the caches itself fails', async () => {
    let attempts = 0;
    const writeOnce = vi.fn(async () => {
      attempts += 1;
      if (attempts === 1) throw quotaError();
    });
    const purgeCaches = vi.fn(async () => {
      throw new Error('CacheStorage is not available');
    });

    await expect(executeIdbWriteWithQuotaRecovery(writeOnce, purgeCaches)).resolves.toEqual({
      retriedAfterQuotaPurge: true,
    });
  });

  it('tells the keeper what to do when the device is full even after a purge', async () => {
    const writeOnce = vi.fn(async () => {
      throw quotaError();
    });
    const purgeCaches = vi.fn(async () => undefined);

    // Not the raw DOMException: the sentence names the two things a keeper can do about a full device.
    await expect(executeIdbWriteWithQuotaRecovery(writeOnce, purgeCaches)).rejects.toThrow(
      'Browser storage quota reached (QuotaExceededError). Export a backup and clear older photos or install to Home Screen to elevate storage.'
    );
    expect(purgeCaches).toHaveBeenCalledTimes(1);
  });

  it('keeps an ordinary failure from the retry as it is', async () => {
    let attempts = 0;
    const retryFailure = new Error('IndexedDB connection closed');
    const writeOnce = vi.fn(async () => {
      attempts += 1;
      if (attempts === 1) throw quotaError();
      throw retryFailure;
    });
    const purgeCaches = vi.fn(async () => undefined);

    await expect(executeIdbWriteWithQuotaRecovery(writeOnce, purgeCaches)).rejects.toBe(
      retryFailure
    );
  });
});

describe('the real IndexedDB store', () => {
  it('saves a value, reads it back and forgets it after a delete', async () => {
    await idbSet('tail-residual-key', { animals: 3 });

    await expect(idbGet<{ animals: number }>('tail-residual-key')).resolves.toEqual({ animals: 3 });

    await idbDelete('tail-residual-key');
    await expect(idbGet('tail-residual-key')).resolves.toBeUndefined();
  });

  it('does nothing when asked to write an empty batch', async () => {
    await expect(idbSetAtomic([])).resolves.toBeUndefined();
    await expect(idbGet('never-written')).resolves.toBeUndefined();
  });
});

/**
 * The device tier is read from live browser globals, so the stub writes the same properties the
 * detector reads: `navigator.deviceMemory`, `navigator.hardwareConcurrency`, `navigator.userAgent`,
 * `navigator.maxTouchPoints` and `performance.memory`. Probed first: 1 GB / 2 cores / 256 MB heap
 * classifies as Tier 1, 2 GB as Tier 2, 8 GB on a desktop user agent as Tier 5.
 */
const OLD_PHONE = {
  userAgent:
    'Mozilla/5.0 (Linux; Android 9; SM-G960F) AppleWebKit/537.36 Chrome/78.0 Mobile Safari/537.36',
  deviceMemory: 1,
  hardwareConcurrency: 2,
  maxTouchPoints: 5,
};
const SMALL_PHONE = { deviceMemory: 2, hardwareConcurrency: 4, maxTouchPoints: 5 };
const DESKTOP = {
  userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/120.0.0.0 Safari/537.36',
  deviceMemory: 8,
  hardwareConcurrency: 8,
  maxTouchPoints: 0,
};

function stubNavigator(patch: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(patch)) {
    Object.defineProperty(navigator, key, { value, configurable: true });
  }
}

function stubHeapLimit(limitBytes: number): void {
  Object.defineProperty(performance, 'memory', {
    value: {
      jsHeapSizeLimit: limitBytes,
      totalJSHeapSize: limitBytes / 2,
      usedJSHeapSize: limitBytes / 4,
    },
    configurable: true,
  });
}

function stubDevice(
  patch: Record<string, unknown>,
  heapBytes = 256 * 1024 * 1024
): void {
  stubNavigator(patch);
  stubHeapLimit(heapBytes);
}

const HOME_KEY = 'pedigree.deviceCapability.homeDismissed.v1';
const SETTINGS_KEY = 'pedigree.deviceCapability.settingsDismissed.v1';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.className = '';
});

describe('useDeviceCapability dismissal rules', () => {
  it('will not close either notice on a phone below the minimum', () => {
    stubDevice(OLD_PHONE);
    const { result } = renderHook(() => useDeviceCapability());

    expect(result.current.assessment.tier).toBe(1);
    expect(result.current.canCloseOnHome).toBe(false);
    expect(result.current.canCloseInSettings).toBe(false);

    act(() => {
      result.current.dismissOnHome();
      result.current.dismissInSettings();
    });

    expect(result.current.homeVisible).toBe(true);
    expect(result.current.settingsVisible).toBe(true);
    expect(window.localStorage.getItem(HOME_KEY)).toBeNull();
    expect(window.localStorage.getItem(SETTINGS_KEY)).toBeNull();
  });

  it('lets a survival-mode phone hide the Home notice but keeps Settings permanent', () => {
    stubDevice(SMALL_PHONE);
    const first = renderHook(() => useDeviceCapability());
    expect(first.result.current.assessment.tier).toBe(2);

    act(() => first.result.current.dismissOnHome());
    expect(first.result.current.homeVisible).toBe(false);
    expect(window.localStorage.getItem(HOME_KEY)).toBe('1');
    first.unmount();

    // The dismissal is per device, so it survives a reload.
    const second = renderHook(() => useDeviceCapability());
    expect(second.result.current.homeVisible).toBe(false);

    // Even with the stored flag, a tier that may not close Settings shows it.
    window.localStorage.setItem(SETTINGS_KEY, '1');
    const third = renderHook(() => useDeviceCapability());
    expect(third.result.current.settingsVisible).toBe(true);
    act(() => third.result.current.dismissInSettings());
    expect(third.result.current.settingsVisible).toBe(true);
  });

  it('lets a desktop close both notices and reopen them', () => {
    stubDevice(DESKTOP, 4 * 1024 * 1024 * 1024);
    const { result } = renderHook(() => useDeviceCapability());
    expect(result.current.assessment.tier).toBe(5);

    act(() => {
      result.current.dismissOnHome();
      result.current.dismissInSettings();
    });
    expect(result.current.homeVisible).toBe(false);
    expect(result.current.settingsVisible).toBe(false);

    act(() => {
      result.current.reopenOnHome();
      result.current.reopenInSettings();
    });
    expect(result.current.homeVisible).toBe(true);
    expect(result.current.settingsVisible).toBe(true);
    expect(window.localStorage.getItem(HOME_KEY)).toBeNull();
  });

  it('marks a weak device as low power and clears the mark on a strong one', () => {
    stubDevice(OLD_PHONE);
    const weak = renderHook(() => useDeviceCapability());
    expect(document.documentElement.classList.contains('pedigree-low-power')).toBe(true);
    weak.unmount();
    expect(document.documentElement.classList.contains('pedigree-low-power')).toBe(false);

    stubDevice(DESKTOP, 4 * 1024 * 1024 * 1024);
    renderHook(() => useDeviceCapability());
    expect(document.documentElement.classList.contains('pedigree-low-power')).toBe(false);
  });

  it('re-reads the device when asked to refresh', () => {
    stubDevice(SMALL_PHONE);
    const { result } = renderHook(() => useDeviceCapability());
    expect(result.current.assessment.tier).toBe(2);

    stubDevice(DESKTOP, 4 * 1024 * 1024 * 1024);
    act(() => result.current.refreshDetection());

    expect(result.current.assessment.tier).toBe(5);
    expect(result.current.canCloseInSettings).toBe(true);
  });
});
