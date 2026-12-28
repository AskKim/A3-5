// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The install reminder and standalone check decide whether to show the "Add
 * to Home Screen" advice, and the safety-copy error names what happened when no backup could be
 * taken. These tests pin the platform rules and the install prompt lifecycle.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Platform probes, `shouldShowInstallReminder`, `usePWAInstall` and `SafetyBackupFailedError` in
 * `src/storage/storageProtection.ts`.
 */

import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SafetyBackupFailedError,
  getBrowserOnlineStatus,
  isAndroidBrowser,
  isIosBrowser,
  isStandalonePwa,
  resetConnectivityStateForTests,
  shouldShowInstallReminder,
  usePWAInstall,
} from '../storageProtection';

function setUserAgent(ua: string): void {
  Object.defineProperty(navigator, 'userAgent', { configurable: true, value: ua });
}

function setMaxTouchPoints(value: number): void {
  Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value });
}

beforeEach(() => {
  resetConnectivityStateForTests();
  vi.restoreAllMocks();
});

afterEach(() => {
  cleanup();
  resetConnectivityStateForTests();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete (navigator as unknown as { standalone?: boolean }).standalone;
});

describe('SafetyBackupFailedError', () => {
  it('carries the keeper sentence with both ways out', () => {
    const error = new SafetyBackupFailedError();
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe(
      'No safety copy saved; nothing changed. Free space or download a backup.'
    );
  });
});

describe('platform probes', () => {
  it('reports browser connectivity separately from Manual Offline Mode', () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    expect(getBrowserOnlineStatus()).toBe(true);
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    expect(getBrowserOnlineStatus()).toBe(false);
  });

  it('recognises iPhone/iPad user agents and iPadOS desktop-mode touch devices', () => {
    setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)');
    expect(isIosBrowser()).toBe(true);

    setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)');
    setMaxTouchPoints(5);
    expect(isIosBrowser()).toBe(true);

    setMaxTouchPoints(0);
    expect(isIosBrowser()).toBe(false);
  });

  it('recognises a plain Android browser and excludes WebViews and in-app browsers', () => {
    setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120.0 Mobile Safari/537.36');
    expect(isAndroidBrowser()).toBe(true);

    setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) Chrome/120.0 Mobile Safari/537.36');
    expect(isAndroidBrowser()).toBe(false);

    setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) [FBAN/FB4A;FBAV/400.0]');
    expect(isAndroidBrowser()).toBe(false);

    setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)');
    expect(isAndroidBrowser()).toBe(false);
  });
});

describe('shouldShowInstallReminder', () => {
  it('shows the reminder only when not native, not installed and some install route exists', () => {
    expect(shouldShowInstallReminder(false, false, true, false, false)).toBe(true);
    expect(shouldShowInstallReminder(false, false, false, true, false)).toBe(true);
    expect(shouldShowInstallReminder(false, false, false, false, true)).toBe(true);
    expect(shouldShowInstallReminder(true, false, true, true, true)).toBe(false);
    expect(shouldShowInstallReminder(false, true, true, true, true)).toBe(false);
    expect(shouldShowInstallReminder(false, false, false, false, false)).toBe(false);
  });

  it('reads the Android route from the user agent when not passed', () => {
    setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120.0 Mobile Safari/537.36');
    expect(shouldShowInstallReminder(false, false, false, false)).toBe(true);
  });
});

describe('isStandalonePwa', () => {
  it('reads the legacy navigator.standalone flag', () => {
    Object.defineProperty(navigator, 'standalone', { configurable: true, value: true });
    expect(isStandalonePwa()).toBe(true);
  });

  it('reads the standalone media query and tolerates a refusing matchMedia', () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn(() => ({ matches: true })),
    });
    expect(isStandalonePwa()).toBe(true);

    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn(() => {
        throw new Error('no media query here');
      }),
    });
    expect(isStandalonePwa()).toBe(false);
  });
});

describe('usePWAInstall', () => {
  it('accepts the browser install prompt and reports the chosen outcome', async () => {
    const { result } = renderHook(() => usePWAInstall());
    expect(result.current.canPromptInstall).toBe(false);
    await expect(result.current.promptInstall()).resolves.toBe('unavailable');

    const prompt = vi.fn(async () => undefined);
    const event = new Event('beforeinstallprompt', { cancelable: true });
    Object.assign(event, { prompt, userChoice: Promise.resolve({ outcome: 'accepted', platform: 'web' }) });
    act(() => {
      window.dispatchEvent(event);
    });

    expect(result.current.canPromptInstall).toBe(true);
    await act(async () => {
      await expect(result.current.promptInstall()).resolves.toBe('accepted');
    });
    expect(prompt).toHaveBeenCalled();
    expect(result.current.isInstalled).toBe(true);
    expect(result.current.canPromptInstall).toBe(false);
  });

  it('reports unavailable when the browser rejects the prompt', async () => {
    const { result } = renderHook(() => usePWAInstall());
    const event = new Event('beforeinstallprompt', { cancelable: true });
    Object.assign(event, {
      prompt: vi.fn(async () => {
        throw new Error('prompt withdrawn');
      }),
      userChoice: Promise.resolve({ outcome: 'dismissed', platform: 'web' }),
    });
    act(() => {
      window.dispatchEvent(event);
    });

    await act(async () => {
      await expect(result.current.promptInstall()).resolves.toBe('unavailable');
    });
  });

  it('marks the app installed on appinstalled and drops a pending prompt', () => {
    const { result } = renderHook(() => usePWAInstall());
    const event = new Event('beforeinstallprompt', { cancelable: true });
    Object.assign(event, { prompt: vi.fn(), userChoice: Promise.resolve({ outcome: 'dismissed', platform: 'web' }) });
    act(() => {
      window.dispatchEvent(event);
    });
    expect(result.current.canPromptInstall).toBe(true);

    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });
    expect(result.current.isInstalled).toBe(true);
    expect(result.current.canPromptInstall).toBe(false);
  });

  it('follows the standalone media query through addEventListener and cleans up', () => {
    let listener: ((event: MediaQueryListEvent) => void) | null = null;
    const removeEventListener = vi.fn();
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn((_type: string, fn: (event: MediaQueryListEvent) => void) => {
          listener = fn;
        }),
        removeEventListener,
      })),
    });

    const { result, unmount } = renderHook(() => usePWAInstall());
    expect(result.current.isInstalled).toBe(false);
    act(() => listener?.({ matches: true } as MediaQueryListEvent));
    expect(result.current.isInstalled).toBe(true);
    unmount();
    expect(removeEventListener).toHaveBeenCalled();
  });

  it('falls back to the legacy addListener API and survives a broken media query object', () => {
    const removeListener = vi.fn();
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn(() => ({
        matches: false,
        addListener: vi.fn(),
        removeListener,
      })),
    });
    const legacy = renderHook(() => usePWAInstall());
    legacy.unmount();
    expect(removeListener).toHaveBeenCalled();

    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn(() => {
        throw new Error('matchMedia blocked');
      }),
    });
    const broken = renderHook(() => usePWAInstall());
    expect(broken.result.current.isInstalled).toBe(false);
    broken.unmount();
  });
});
