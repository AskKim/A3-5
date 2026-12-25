// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A waiting update must not leave "Applying Update..." stuck, must keep the new
 * worker's offline copy, must wait while a form field is being edited, and must reload the app to a
 * fresh address so the first reload opens the new build instead of the old shell.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Regression suite for Kim's Galaxy A16 Chrome defects (2026-12-17):
 * - UPDATE-APPLY-HUNG-A16-1: timeout/fallback and busy-state clearing;
 * - UPDATE-BACK-DOUBLE-RELOAD-PHOTO-ERROR-1: one fresh reload and the new worker's precache kept;
 * - UPDATE-PRECACHE-EMPTY-1: the waiting worker's precache must not be deleted before takeover.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CURRENT_BACKUP_SCHEMA_VERSION } from '../../domain/models';
import {
  APPLY_UPDATE_TIMEOUT_MS,
  applyPwaUpdateNow,
  attachControllerChangeReloadGuard,
  getPwaUpdateState,
  initPwaUpdater,
  refreshPrecacheThroughServiceWorker,
  resetPwaUpdateManagerForTests,
  setPwaUpdatePolicy,
} from '../pwaUpdateManager';
import {
  resetConnectivityStateForTests,
  setManualOfflineMode,
} from '../storageProtection';

const WORKBOX_CACHE = 'workbox-precache-v2-https://askkim.github.io/A3-5/';

function allowGateFetch(): typeof fetch {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    const body = url.includes('status.json')
      ? { allowUpdates: true, revokedVersions: [] }
      : {
          appVersion: '0.1.0-alpha.3',
          schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
          minDirectUpgradeSchema: 4,
        };
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }) as unknown as typeof fetch;
}

function setupWaitingUpdater(options: { auto?: boolean } = {}): {
  postMessage: ReturnType<typeof vi.fn>;
  triggerWaiting: () => void;
} {
  if (!options.auto) setPwaUpdatePolicy('notify');
  const postMessage = vi.fn();
  const update = vi.fn(async () => undefined);
  let hooks: Parameters<Parameters<typeof initPwaUpdater>[0]>[0] | null = null;

  initPwaUpdater((registerOptions) => {
    hooks = registerOptions;
    registerOptions?.onRegisteredSW?.('/sw.js', {
      waiting: { postMessage },
      installing: null,
      update,
      addEventListener: () => undefined,
    } as never);
    return async () => undefined;
  });

  return {
    postMessage,
    triggerWaiting: () => hooks?.onNeedRefresh?.(),
  };
}

beforeEach(() => {
  resetPwaUpdateManagerForTests();
  resetConnectivityStateForTests();
  document.body.innerHTML = '';
  vi.stubGlobal('caches', {
    keys: async () => [],
    delete: async () => true,
  });
});

afterEach(() => {
  vi.useRealTimers();
  resetPwaUpdateManagerForTests();
  resetConnectivityStateForTests();
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('update apply recovery (Galaxy A16 Chrome, 2026-12-17)', () => {
  it('clears the busy state and shows a fallback message when a waiting worker never reloads', async () => {
    vi.useFakeTimers();
    const { postMessage } = setupWaitingUpdater();

    const applied = await applyPwaUpdateNow({ fetchImpl: allowGateFetch() });

    expect(applied).toBe(true);
    expect(postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    expect(getPwaUpdateState().applying).toBe(true);

    await vi.advanceTimersByTimeAsync(APPLY_UPDATE_TIMEOUT_MS + 1);

    expect(getPwaUpdateState().applying).toBe(false);
    expect(getPwaUpdateState().applyError).toMatch(/Update did not finish/i);
    expect(getPwaUpdateState().applyError).toMatch(/try again/i);
  });

  it('clears the busy state when the reload hook completes the swap', async () => {
    const { postMessage } = setupWaitingUpdater();
    const reload = vi.fn();

    const applied = await applyPwaUpdateNow({
      fetchImpl: allowGateFetch(),
      reloadImpl: reload,
    });

    expect(applied).toBe(true);
    expect(postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    expect(reload).toHaveBeenCalledTimes(1);
    expect(getPwaUpdateState().applying).toBe(false);
    expect(getPwaUpdateState().applyError).toBeNull();
  });

  it('keeps the waiting worker precache instead of deleting it before takeover', async () => {
    const deleted: string[] = [];
    vi.stubGlobal('caches', {
      keys: async () => [WORKBOX_CACHE, 'keeper-data'],
      delete: async (name: string) => {
        deleted.push(name);
        return true;
      },
    });
    setupWaitingUpdater();

    await applyPwaUpdateNow({ fetchImpl: allowGateFetch(), reloadImpl: vi.fn() });

    expect(deleted).not.toContain(WORKBOX_CACHE);
    expect(deleted).not.toContain('keeper-data');
  });

  it('keeps the waiting worker precache during stale-shell precache refresh', async () => {
    const postMessage = vi.fn();
    const deleted: string[] = [];
    vi.stubGlobal('caches', {
      keys: async () => [WORKBOX_CACHE],
      delete: async (name: string) => {
        deleted.push(name);
        return true;
      },
    });
    vi.stubGlobal('navigator', {
      onLine: true,
      serviceWorker: {
        controller: { postMessage },
        addEventListener: () => undefined,
      },
    });
    setupWaitingUpdater();

    await refreshPrecacheThroughServiceWorker(10);

    expect(deleted).not.toContain(WORKBOX_CACHE);
    expect(postMessage).not.toHaveBeenCalledWith(
      { type: 'PEDIGREE_REFRESH_PRECACHE' },
      expect.anything()
    );
  });

  it('keeps the only offline precache when the worker refresh times out (online but unreachable)', async () => {
    const deleted: string[] = [];
    vi.stubGlobal('caches', {
      keys: async () => [WORKBOX_CACHE],
      delete: async (name: string) => {
        deleted.push(name);
        return true;
      },
    });
    const postMessage = vi.fn();
    vi.stubGlobal('navigator', {
      onLine: true,
      serviceWorker: {
        controller: { postMessage },
        addEventListener: () => undefined,
      },
    });

    const cleared = await refreshPrecacheThroughServiceWorker(10);

    expect(cleared).toBe(0);
    expect(postMessage).toHaveBeenCalledWith(
      { type: 'PEDIGREE_REFRESH_PRECACHE' },
      expect.anything()
    );
    expect(deleted).not.toContain(WORKBOX_CACHE);
  });

  it('defers an automatic update while a form field is being edited', async () => {
    const input = document.createElement('input');
    document.body.appendChild(input);
    input.focus();
    expect(document.activeElement).toBe(input);
    vi.stubGlobal('fetch', allowGateFetch());

    vi.useFakeTimers();
    try {
      const { postMessage } = setupWaitingUpdater({ auto: true });

      await vi.advanceTimersByTimeAsync(300);
      expect(postMessage).not.toHaveBeenCalled();

      input.blur();
      input.remove();
      await vi.advanceTimersByTimeAsync(300);
      expect(postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
    } finally {
      vi.useRealTimers();
    }
  });

  it('reloads on controllerchange with a fresh address instead of a plain reload', () => {
    const replace = vi.fn();
    const reload = vi.fn();
    const originalLocation = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        href: 'https://askkim.github.io/A3-5/settings/?route=settings',
        replace,
        reload,
      },
    });
    const handlers: Array<() => void> = [];
    try {
      attachControllerChangeReloadGuard({
        controller: { state: 'activated' },
        addEventListener: (_event: 'controllerchange', fn: () => void) => {
          handlers.push(fn);
        },
      });
      handlers[0]?.();

      expect(reload).not.toHaveBeenCalled();
      expect(replace).toHaveBeenCalledTimes(1);
      const target = new URL(String(replace.mock.calls[0]?.[0]));
      expect(target.pathname).toBe('/A3-5/settings/');
      expect(target.searchParams.get('route')).toBe('settings');
      expect(target.searchParams.has('fresh')).toBe(true);

      // Moved protection: offline uses a plain reload, and a missing replace hook falls back to it.
      resetPwaUpdateManagerForTests();
      setManualOfflineMode(true);
      replace.mockClear();
      reload.mockClear();
      const offlineHandlers: Array<() => void> = [];
      attachControllerChangeReloadGuard({
        controller: { state: 'activated' },
        addEventListener: (_event: 'controllerchange', fn: () => void) => {
          offlineHandlers.push(fn);
        },
      });
      offlineHandlers[0]?.();
      expect(reload).toHaveBeenCalledTimes(1);
      expect(replace).not.toHaveBeenCalled();

      setManualOfflineMode(false);
      resetPwaUpdateManagerForTests();
      const fallbackReload = vi.fn();
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: { reload: fallbackReload },
      });
      const fallbackHandlers: Array<() => void> = [];
      attachControllerChangeReloadGuard({
        controller: { state: 'activated' },
        addEventListener: (_event: 'controllerchange', fn: () => void) => {
          fallbackHandlers.push(fn);
        },
      });
      fallbackHandlers[0]?.();
      expect(fallbackReload).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: originalLocation,
      });
    }
  });
});
