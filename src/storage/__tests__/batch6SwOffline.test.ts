// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Update recovery must only touch this deployment, must not lose the
 * Pause App Updates switch or shared files, and must never reload over an open edit.
 * PART 2 — FOR AI / DEVELOPERS: Red-first batch 6 (Helium 7-2, 7-4..7-10).
 */
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

const GUARD = fs.readFileSync(path.resolve(process.cwd(), 'public/boot/guard.js'), 'utf8');
const ORIGIN = window.location.origin;

function loadGuard(nav: unknown, scriptSrc?: string): void {
  document.body.innerHTML = '<div id="root"></div><div id="pedigree-preflight-guard"></div>';
  Object.defineProperty(document, 'currentScript', {
    configurable: true,
    get: () => (scriptSrc ? { src: scriptSrc } : null),
  });
  const realCreate = document.createElement.bind(document);
  document.createElement = ((tag: string) => {
    const el = realCreate(tag) as HTMLElement & { noModule?: boolean };
    if (tag === 'script') el.noModule = true;
    return el;
  }) as typeof document.createElement;
  try {
    new Function('window', 'document', 'navigator', GUARD)(window, document, nav);
  } finally {
    document.createElement = realCreate;
  }
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetModules();
  sessionStorage.clear();
  localStorage.clear();
  document.body.innerHTML = '';
  window.history.replaceState(null, '', '/');
  Object.defineProperty(document, 'currentScript', { configurable: true, get: () => null });
  delete (window as unknown as Record<string, unknown>).__PEDIGREE_PREFLIGHT__;
  delete (window as unknown as Record<string, unknown>).__PEDIGREE_PREFLIGHT_BLOCKED__;
  delete (window as unknown as Record<string, unknown>).__PEDIGREE_BOOT_OK__;
  delete (window as unknown as Record<string, unknown>).__PEDIGREE_MARK_BOOT_STABLE__;
  delete (window as unknown as Record<string, unknown>).__PEDIGREE_RECORD_BOOT_CRASH__;
});

describe('batch6 guard.js', () => {
  it('7-2/7-10 emergency reset purges only this deployment, preserves keeper caches, clears preboot key', async () => {
    window.history.replaceState(null, '', '/A3-5/?emergency_reset=true');
    sessionStorage.setItem('a3-5__pedigree_preboot_reload_ts', '123');
    const unregistered: string[] = [];
    const deletedCaches: string[] = [];
    const deletedEntries: string[] = [];
    const cacheFor = (name: string) => ({
      keys: async () => [
        { url: `${ORIGIN}/A3-5/assets/x.js` },
        { url: `${ORIGIN}/Pedigree/assets/y.js` },
      ],
      delete: async (req: { url: string }) => {
        deletedEntries.push(`${name}:${req.url}`);
        return true;
      },
    });
    Object.defineProperty(window, 'caches', {
      configurable: true,
      value: {
        keys: async () => [
          `workbox-precache-v2-${ORIGIN}/A3-5/`,
          `workbox-precache-v2-${ORIGIN}/Pedigree/`,
          'pedigree-manual-offline',
          'pedigree-share-inbox',
          'on-demand-chunks',
        ],
        delete: async (name: string) => {
          deletedCaches.push(name);
          return true;
        },
        open: async (name: string) => cacheFor(name),
      },
    });
    const nav = {
      onLine: true,
      serviceWorker: {
        getRegistrations: async () => [
          { scope: `${ORIGIN}/A3-5/`, unregister: async () => unregistered.push('a3-5') },
          { scope: `${ORIGIN}/Pedigree/`, unregister: async () => unregistered.push('pedigree') },
        ],
      },
    };
    loadGuard(nav, `${ORIGIN}/A3-5/boot/guard.js`);
    await vi.waitFor(() => expect(unregistered).toEqual(['a3-5']));
    await vi.waitFor(() =>
      expect(deletedCaches).toEqual([`workbox-precache-v2-${ORIGIN}/A3-5/`])
    );
    expect(deletedEntries).toEqual([`on-demand-chunks:${ORIGIN}/A3-5/assets/x.js`]);
    expect(sessionStorage.getItem('a3-5__pedigree_preboot_reload_ts')).toBeNull();
  });

  it('7-5/7-8 scoped boot keys; pagehide clears pending boot', () => {
    vi.useFakeTimers();
    window.history.replaceState(null, '', '/A3-5/');
    loadGuard({ onLine: true }, `${ORIGIN}/A3-5/boot/guard.js`);
    expect(sessionStorage.getItem('a3-5__pedigree_pending_boot_ts')).not.toBeNull();
    expect(sessionStorage.getItem('pedigree_pending_boot_ts')).toBeNull();
    window.dispatchEvent(new Event('pagehide'));
    expect(sessionStorage.getItem('a3-5__pedigree_pending_boot_ts')).toBeNull();
  });

  it('7-8 watchdog shows the card without spending the one-shot reload', () => {
    vi.useFakeTimers();
    loadGuard({ onLine: true }, `${ORIGIN}/boot/guard.js`);
    vi.advanceTimersByTime(30_000);
    expect(sessionStorage.getItem('pedigree_preboot_reload_ts')).toBeNull();
    expect(document.getElementById('pedigree-preflight-guard')?.textContent).toContain(
      'Could Not Finish'
    );
  });

  it('7-4 hidden-route redirector: no trailing slash + raw camelCase name', () => {
    const line = GUARD.trim().split('\n').pop() ?? '';
    const source = line.replace('%OFF_SCREEN_NAMES%', '\\u005b\\"import-export\\"\\u005d');
    const replaced: string[] = [];
    const fakeLocation = {
      search: '?route=importExport',
      pathname: '/Pedigree',
      replace: (url: string) => replaced.push(url),
    };
    const fakeDocument = { currentScript: { src: `${ORIGIN}/Pedigree/boot/guard.js` } };
    new Function('location', 'document', source)(fakeLocation, fakeDocument);
    expect(replaced).toEqual(['/Pedigree/import-export/']);
  });
});

describe('batch6 staleShell', () => {
  it('7-9 non-JSON content-type is unknown, not parsed', async () => {
    const shell = await import('../../utils/staleShell');
    shell.resetStaleShellForTests();
    const fetchImpl = vi.fn(
      async () =>
        new Response(JSON.stringify({ commit: 'bbbb', entry: 'index-b.js' }), {
          status: 200,
          headers: { 'content-type': 'text/html' },
        })
    ) as unknown as typeof fetch;
    await expect(
      shell.detectStaleShell({ fetchImpl, runningCommit: 'aaaa', runningEntry: 'index-a.js' })
    ).resolves.toBe('unknown');
  });

  it('7-4 blocked sessionStorage falls back to the ?fresh= marker', async () => {
    const shell = await import('../../utils/staleShell');
    const now = Date.now();
    window.history.replaceState(null, '', `/?fresh=${now}`);
    const descriptor = Object.getOwnPropertyDescriptor(window, 'sessionStorage');
    Object.defineProperty(window, 'sessionStorage', {
      configurable: true,
      get: () => {
        throw new Error('blocked');
      },
    });
    try {
      expect(shell.freshReloadPending(now)).toBe(true);
    } finally {
      if (descriptor) Object.defineProperty(window, 'sessionStorage', descriptor);
    }
  });
});

describe('batch6 deployment cache purge', () => {
  it('7-2 preserve flag keeps manual-offline and share-inbox caches whole', async () => {
    const opened: string[] = [];
    const deleted: string[] = [];
    vi.stubGlobal('caches', {
      keys: async () => [
        'pedigree-manual-offline',
        'pedigree-share-inbox',
        `workbox-precache-v2-${ORIGIN}/`,
      ],
      delete: async (name: string) => {
        deleted.push(name);
        return true;
      },
      open: async (name: string) => {
        opened.push(name);
        return { keys: async () => [{ url: `${ORIGIN}/__manual-offline` }], delete: async () => true };
      },
    });
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { getRegistrations: async () => [] },
    });
    const { clearDeploymentWorkerAndCaches } = await import('../storageNamespace');
    await clearDeploymentWorkerAndCaches(true, true);
    expect(deleted).toEqual([`workbox-precache-v2-${ORIGIN}/`]);
    expect(opened).toEqual([]);
  });
});

describe('batch6 manual offline toggle', () => {
  it('7-7 re-sends OFFLINE on controllerchange when toggle had no controller', async () => {
    const listeners: Array<() => void> = [];
    const postMessage = vi.fn();
    const sw: Record<string, unknown> = {
      controller: null,
      addEventListener: (_event: string, fn: () => void) => listeners.push(fn),
    };
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: sw });
    const protection = await import('../storageProtection');
    protection.setManualOfflineMode(true);
    expect(postMessage).not.toHaveBeenCalled();
    sw.controller = { postMessage };
    listeners.forEach((fn) => fn());
    expect(postMessage).toHaveBeenCalledWith({ type: 'OFFLINE', on: true });
    protection.setManualOfflineMode(false);
  });
});

describe('batch6 pwa update manager', () => {
  it('7-6 offline-helper marker resolves against the deployment base, not the route', async () => {
    window.history.replaceState(null, '', '/herd/');
    const match = vi.fn(async () => undefined);
    vi.stubGlobal('caches', { match });
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { controller: null, addEventListener: () => undefined, getRegistration: async () => undefined },
    });
    const protection = await import('../storageProtection');
    protection.setManualOfflineMode(true);
    const pwa = await import('../pwaUpdateManager');
    pwa.initPwaUpdater((() => async () => undefined) as never);
    await vi.waitFor(() => expect(match).toHaveBeenCalled());
    expect(match).toHaveBeenCalledWith(`${ORIGIN}/__offline-helper-downloaded`, {
      cacheName: 'pedigree-manual-offline',
    });
    protection.setManualOfflineMode(false);
  });

  it('7-6 waiting-worker update failure is reported, not swallowed as 0', async () => {
    const pwa = await import('../pwaUpdateManager');
    pwa.resetPwaUpdateManagerForTests();
    let options: Record<string, unknown> = {};
    const registerSW = (opts: Record<string, unknown>) => {
      options = opts;
      return async () => {
        throw new Error('update failed');
      };
    };
    pwa.initPwaUpdater(registerSW as never);
    (options.onRegisteredSW as (url: string, reg: unknown) => void)('/sw.js', {
      waiting: { postMessage: () => undefined },
      addEventListener: () => undefined,
    });
    await expect(pwa.refreshPrecacheThroughServiceWorker(10)).resolves.toBe(-1);
    pwa.resetPwaUpdateManagerForTests();
  });
});
