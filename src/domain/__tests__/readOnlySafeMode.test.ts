// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Slice A coverage for Read-Only Safe Mode: URL detection, safe storage fallback, persistence
 * across reads (reload), and explicit exit only.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  READ_ONLY_SAFE_MODE_STORAGE_KEY,
  clearSafeMode,
  getSafeModeReason,
  isSafeModeActive,
  isSafeModeUrlRequest,
  setSafeModeReason,
  subscribeSafeMode,
} from '../readOnlySafeMode';

function resetUrl(search = ''): void {
  window.history.replaceState({}, '', `/${search}`);
}

beforeEach(() => {
  window.localStorage.clear();
  resetUrl();
  clearSafeMode();
  // clearSafeMode leaves the URL strip guard on; a fresh set turns it off for the next test.
});

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
  resetUrl();
  clearSafeMode();
});

describe('readOnlySafeMode', () => {
  it('detects ?safe=1 in the URL and ignores other query values', () => {
    resetUrl('?safe=1');
    expect(isSafeModeUrlRequest()).toBe(true);
    expect(isSafeModeActive()).toBe(true);
    expect(getSafeModeReason()).toBe('url');

    resetUrl('?safe=0');
    expect(isSafeModeUrlRequest()).toBe(false);
    expect(isSafeModeActive()).toBe(false);
  });

  it('stores an explicit reason and stays active across reads (reload)', () => {
    setSafeModeReason('keeper');
    expect(window.localStorage.getItem(READ_ONLY_SAFE_MODE_STORAGE_KEY)).toBe('keeper');
    expect(isSafeModeActive()).toBe(true);
    expect(getSafeModeReason()).toBe('keeper');
    // Reading again does not auto-exit; only clearSafeMode does.
    expect(isSafeModeActive()).toBe(true);
    expect(window.localStorage.getItem(READ_ONLY_SAFE_MODE_STORAGE_KEY)).toBe('keeper');
  });

  it('exits only on explicit clearSafeMode and strips the recovery link parameter', () => {
    resetUrl('?safe=1&route=development');
    setSafeModeReason('recovery-link');
    expect(isSafeModeActive()).toBe(true);

    clearSafeMode();
    expect(isSafeModeActive()).toBe(false);
    expect(isSafeModeUrlRequest()).toBe(false);
    expect(window.location.search).not.toContain('safe=1');
    expect(window.localStorage.getItem(READ_ONLY_SAFE_MODE_STORAGE_KEY)).toBeNull();
  });

  it('falls back safely when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    const remove = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    expect(() => isSafeModeActive()).not.toThrow();
    expect(isSafeModeActive()).toBe(false);
    expect(() => setSafeModeReason('keeper')).not.toThrow();
    expect(isSafeModeActive()).toBe(true);
    expect(() => clearSafeMode()).not.toThrow();
    expect(isSafeModeActive()).toBe(false);
    expect(remove).toHaveBeenCalled();
  });

  it('notifies subscribers on set and clear', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeSafeMode(listener);
    setSafeModeReason('keeper');
    clearSafeMode();
    unsubscribe();
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
