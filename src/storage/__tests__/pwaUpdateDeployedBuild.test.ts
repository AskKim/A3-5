// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When a new build goes live while the app is open, the update check notices
 * the deployed build.json no longer matches the page and offers the update.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `checkDeployedBuildForUpdate` (via `initPwaUpdater`'s interval), the unregister helper, and the
 * failure branches that must stay quiet in `src/storage/pwaUpdateManager.ts`.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  dismissPwaUpdateBanner,
  getPwaUpdateState,
  hasBlockingModalOpen,
  initPwaUpdater,
  rearmDismissedUpdateNotice,
  refreshPrecacheThroughServiceWorker,
  resetPwaUpdateManagerForTests,
  setPwaUpdatePolicy,
  unregisterServiceWorkersAndClearCaches,
} from '../pwaUpdateManager';
import { FRESH_PRECACHE_DONE, FRESH_PRECACHE_REQUEST } from '../../domain/freshShellReloadKeys';
import { resetConnectivityStateForTests } from '../storageProtection';

function scriptTag(src: string): HTMLScriptElement {
  const el = document.createElement('script');
  el.type = 'module';
  el.src = src;
  return el;
}

function jsonResponse(body: unknown, init?: { ok?: boolean; contentType?: string }) {
  return {
    ok: init?.ok ?? true,
    headers: {
      get: (name: string) =>
        name.toLowerCase() === 'content-type' ? init?.contentType ?? 'application/json' : null,
    },
    json: async () => body,
  } as unknown as Response;
}

beforeEach(() => {
  vi.unstubAllGlobals();
  resetPwaUpdateManagerForTests();
  resetConnectivityStateForTests();
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: undefined });
  document.head.querySelectorAll('script[type="module"]').forEach((node) => node.remove());
  document.head.appendChild(scriptTag('/assets/index-running.js'));
});

afterEach(() => {
  vi.useRealTimers();
  resetPwaUpdateManagerForTests();
  resetConnectivityStateForTests();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: undefined });
  document.head.querySelectorAll('script[type="module"]').forEach((node) => node.remove());
});

function startUpdater(): void {
  initPwaUpdater(() => async () => {});
}

describe('deployed build check', () => {
  it('offers the update when the deployed build entry differs from the running shell', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      jsonResponse({ entry: 'index-next.js' })
    );
    vi.stubGlobal('fetch', fetchMock);
    startUpdater();

    await vi.advanceTimersByTimeAsync(15_000);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = String(fetchMock.mock.calls[0]?.[0] ?? '');
    expect(url).toContain('/build.json?_=');
    expect(getPwaUpdateState().updateAvailable).toBe(true);
    expect(getPwaUpdateState().dismissed).toBe(false);
  });

  it('stays quiet when the deployed manifest matches the running entry', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(async () => jsonResponse({ entry: 'index-running.js' }));
    vi.stubGlobal('fetch', fetchMock);
    startUpdater();

    await vi.advanceTimersByTimeAsync(15_000);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getPwaUpdateState().updateAvailable).toBe(false);
  });

  it('stays quiet when the manifest answer is not ok, was redirected to HTML, or is absent', async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ entry: 'next.js' }, { ok: false }))
      .mockResolvedValueOnce(jsonResponse('<!doctype html>', { contentType: 'text/html' }))
      .mockResolvedValueOnce(jsonResponse({ entry: 'index-running.js' }, { contentType: 'text/plain' }))
      .mockRejectedValueOnce(new Error('network down'));
    vi.stubGlobal('fetch', fetchMock);
    startUpdater();

    await vi.advanceTimersByTimeAsync(15_000);
    expect(getPwaUpdateState().updateAvailable).toBe(false);
    await vi.advanceTimersByTimeAsync(15_000);
    expect(getPwaUpdateState().updateAvailable).toBe(false);
    await vi.advanceTimersByTimeAsync(15_000);
    expect(getPwaUpdateState().updateAvailable).toBe(false);
    await vi.advanceTimersByTimeAsync(15_000);
    expect(getPwaUpdateState().updateAvailable).toBe(false);
  });

  it('does not poll the deployed manifest while the policy is pinned', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(async () => jsonResponse({ entry: 'next.js' }));
    vi.stubGlobal('fetch', fetchMock);
    startUpdater();
    setPwaUpdatePolicy('pinned');

    await vi.advanceTimersByTimeAsync(30_000);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(getPwaUpdateState().updateAvailable).toBe(false);
  });
});

describe('unregisterServiceWorkersAndClearCaches', () => {
  it('unregisters this deployment worker and deletes its precache entries', async () => {
    const scope = `${location.origin}${import.meta.env.BASE_URL || '/'}`;
    const unregister = vi.fn(async () => true);
    const getRegistrations = vi.fn(async () => [
      { scope, unregister },
      { scope: `${location.origin}/other/`, unregister: vi.fn(async () => true) },
    ]);
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { getRegistrations },
    });
    const ours = `workbox-precache-v2-${scope}`;
    const deleted: string[] = [];
    vi.stubGlobal('caches', {
      keys: async () => [ours, 'workbox-precache-v2-https://elsewhere.example/', 'keeper-data'],
      open: async () => ({ keys: async () => [], delete: async () => false }),
      delete: async (key: string) => {
        deleted.push(key);
        return true;
      },
    });

    await unregisterServiceWorkersAndClearCaches();

    expect(getRegistrations).toHaveBeenCalled();
    expect(unregister).toHaveBeenCalledTimes(1);
    expect(deleted).toEqual([ours]);
  });
});


describe('refreshPrecacheThroughServiceWorker', () => {
  it('returns zero when there is no service worker controller to ask', async () => {
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: undefined });
    await expect(refreshPrecacheThroughServiceWorker(10)).resolves.toBe(0);
  });

  it('asks the waiting worker to update and reports a refusal as -1', async () => {
    const update = vi.fn(async () => {
      throw new Error('update refused');
    });
    initPwaUpdater((options) => {
      options?.onRegisteredSW?.('/sw.js', {
        waiting: {},
        addEventListener: () => undefined,
        update,
      } as never);
      return update;
    });

    await expect(refreshPrecacheThroughServiceWorker(10)).resolves.toBe(-1);
    expect(update).toHaveBeenCalledWith(true);
  });

  it('posts the precache request to the controller and reads the cleared count back', async () => {
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        controller: {
          postMessage: vi.fn((_message: unknown, transfer?: Transferable[]) => {
            const port = transfer?.[0] as MessagePort | undefined;
            port?.postMessage({ type: FRESH_PRECACHE_DONE, cleared: 3 });
          }),
        },
      },
    });

    await expect(refreshPrecacheThroughServiceWorker(200)).resolves.toBe(3);
    const controller = navigator.serviceWorker.controller as unknown as {
      postMessage: ReturnType<typeof vi.fn>;
    };
    expect(controller.postMessage).toHaveBeenCalledWith(
      { type: FRESH_PRECACHE_REQUEST },
      [expect.anything()]
    );
  });

  it('answers zero when the worker does not reply before the timeout', async () => {
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { controller: { postMessage: vi.fn() } },
    });

    await expect(refreshPrecacheThroughServiceWorker(5)).resolves.toBe(0);
  });
});

describe('notice dismissal and modal guard', () => {
  it('dismisses the notice, keeps it quiet inside the rearm window and brings it back after', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-27T10:00:00.000Z'));
    initPwaUpdater((options) => {
      options?.onNeedRefresh?.();
      return async () => {};
    });
    expect(getPwaUpdateState().updateAvailable).toBe(true);

    dismissPwaUpdateBanner();
    expect(getPwaUpdateState().dismissed).toBe(true);
    expect(rearmDismissedUpdateNotice(Date.now() + 60_000)).toBe(false);
    expect(getPwaUpdateState().dismissed).toBe(true);
    expect(rearmDismissedUpdateNotice(Date.now() + 24 * 60 * 60_000)).toBe(true);
    expect(getPwaUpdateState().dismissed).toBe(false);
  });

  it('detects a blocking dialog in the document', () => {
    expect(hasBlockingModalOpen()).toBe(false);
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    document.body.appendChild(dialog);
    try {
      expect(hasBlockingModalOpen()).toBe(true);
    } finally {
      dialog.remove();
    }
  });
});
