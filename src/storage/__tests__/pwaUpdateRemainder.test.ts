// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The update machinery's unglamorous half — clearing a broken build's caches, the
 * "no update server to ask" answer, the offline tab staying quiet, the worker reporting it is ready,
 * and a registration that announces nothing to swap.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behavioural suite for the `src/storage/pwaUpdateManager.ts` arms the governor suite left dark:
 * `purgePrecacheCaches` (absent Cache Storage, a partial match, a failing delete), the
 * `unavailable` answer from `checkForPwaUpdateNow`, `fetchUpgradeGateDecision` with no fetch at all,
 * `initPwaUpdater`'s offlineReady / registration / installing guards and its offline focus pass, and
 * the `usePwaUpdateStatus` wrappers the banner calls.
 *
 * Every expectation was read from the real export first; the service worker is the fake the app's
 * registration options describe.
 */

import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import {
  attachControllerChangeReloadGuard,
  checkForPwaUpdateNow,
  fetchUpgradeGateDecision,
  getPwaUpdateState,
  initPwaUpdater,
  purgePrecacheCaches,
  resetPwaUpdateManagerForTests,
  setPwaUpdatePolicy,
  usePwaUpdateStatus,
} from '../pwaUpdateManager';
import { resetConnectivityStateForTests, setManualOfflineMode } from '../storageProtection';

beforeEach(() => {
  vi.unstubAllGlobals();
  resetPwaUpdateManagerForTests();
  resetConnectivityStateForTests();
});

afterEach(() => {
  resetPwaUpdateManagerForTests();
  resetConnectivityStateForTests();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('purgePrecacheCaches — clearing a build the origin replaced', () => {
  it('returns zero when the browser has no Cache Storage at all', async () => {
    vi.stubGlobal('caches', undefined);
    await expect(purgePrecacheCaches()).resolves.toBe(0);
  });

  it('deletes only the workbox and precache caches and reports how many went', async () => {
    const deleted: string[] = [];
    vi.stubGlobal('caches', {
      keys: async () => ['workbox-precache-v2', 'keeper-runtime-precache', 'keeper-data'],
      delete: async (key: string) => {
        deleted.push(key);
        return true;
      },
    });

    await expect(purgePrecacheCaches()).resolves.toBe(2);
    expect(deleted).toEqual(['workbox-precache-v2', 'keeper-runtime-precache']);
    expect(deleted).not.toContain('keeper-data');
  });

  it('reports zero rather than failing when the cache list cannot be read', async () => {
    vi.stubGlobal('caches', {
      keys: async () => {
        throw new Error('cache storage is gone');
      },
      delete: async () => true,
    });

    await expect(purgePrecacheCaches()).resolves.toBe(0);
  });
});

describe('attachControllerChangeReloadGuard — the swap the browser forces', () => {
  it('reloads through the default path and marks the exit clean', async () => {
    const reload = vi.fn();
    const original = window.location;
    Object.defineProperty(window, 'location', { configurable: true, value: { ...original, reload } });
    const handlers: Record<string, () => void> = {};

    try {
      // IMP-618 D: a page that booted WITH a worker (an installed app, a returning tab) is the one
      // a takeover replaces; the guard still reloads it exactly once.
      attachControllerChangeReloadGuard({
        controller: { state: 'activated' },
        addEventListener: (event: string, fn: () => void) => {
          handlers[event] = fn;
        },
      });
      handlers.controllerchange?.();
      expect(reload).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(window, 'location', { configurable: true, value: original });
    }
  });
});

describe('checkForPwaUpdateNow — when there is nobody to ask', () => {
  it('answers unavailable when no fetch implementation exists', async () => {
    vi.stubGlobal('fetch', undefined);

    await expect(fetchUpgradeGateDecision()).resolves.toBeNull();
    await expect(checkForPwaUpdateNow()).resolves.toBe('unavailable');
  });
});

describe('initPwaUpdater — the worker reports back', () => {
  it('marks the app offline-ready when the worker says its build is cached', () => {
    let hooks: Parameters<Parameters<typeof initPwaUpdater>[0]>[0] | null = null;
    initPwaUpdater((options) => {
      hooks = options;
      return async () => {};
    });

    act(() => hooks!.onOfflineReady!());

    expect(getPwaUpdateState().offlineReady).toBe(true);
  });

  it('ignores a registration callback with no registration, and one with nothing installing', () => {
    const listeners: Record<string, () => void> = {};
    let hooks: Parameters<Parameters<typeof initPwaUpdater>[0]>[0] | null = null;
    initPwaUpdater((options) => {
      hooks = options;
      return async () => {};
    });

    act(() =>
      hooks!.onRegisteredSW!(
        '/sw.js',
        {
          waiting: null,
          installing: null,
          addEventListener: (type: string, fn: () => void) => {
            listeners[type] = fn;
          },
        } as never
      )
    );
    act(() => listeners.updatefound?.());

    expect(getPwaUpdateState().updateAvailable).toBe(false);
  });

  it('stops the focus auto-check while the owner has marked the device offline', () => {
    setPwaUpdatePolicy('auto');
    setManualOfflineMode(true);
    const update = vi.fn(async () => undefined);
    initPwaUpdater((options) => {
      options?.onRegisteredSW?.('/sw.js', { waiting: null, update } as never);
      return async () => {};
    });

    window.dispatchEvent(new Event('focus'));

    expect(update).not.toHaveBeenCalled();
  });
});

describe('initPwaUpdater — the desktop Tauri shell has no service worker', () => {
  it('does not call registerSW inside the desktop-tauri shell', () => {
    vi.stubGlobal('__TAURI_INTERNALS__', { invoke: vi.fn(async () => undefined) });
    const register = vi.fn(() => async () => {});

    initPwaUpdater(register);

    expect(register).not.toHaveBeenCalled();
    expect(getPwaUpdateState().updateAvailable).toBe(false);
  });
});

describe('usePwaUpdateStatus — the wrappers the banner calls', () => {
  it('reports a policy change to the mounted banner', () => {
    const { result } = renderHook(() => usePwaUpdateStatus());
    expect(result.current.state.policy).toBe('auto');

    act(() => result.current.setPolicy('notify'));

    expect(result.current.state.policy).toBe('notify');
  });

  it('checks for an update and applies nothing when the worker has no waiting build', async () => {
    vi.stubGlobal('fetch', undefined);
    const { result } = renderHook(() => usePwaUpdateStatus());

    await act(async () => {
      await expect(result.current.checkNow(true)).resolves.toBe('unavailable');
      await expect(result.current.applyUpdate()).resolves.toBe(false);
    });
  });
});
