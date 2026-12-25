// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The About build stamp must answer honestly about updates. A newer deployed
 * build is named as ready to reload, even when the entry file name stayed the same. A check that
 * cannot get a fresh copy from the server says "Could not check", never "up to date". The request
 * asks the server for a fresh copy every time, and the reload takes the deployed build.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defect UPDATE-CHECK-STALE-1. This suite drives the comparison and the words on the stamp:
 * - the deployed build is compared by commit as well as by entry chunk, so a newer build whose
 *   entry file name did not change is still reported as newer;
 * - each check appends a one-time query so no cache the service worker or browser holds can answer
 *   for the deploy;
 * - a missing or unreadable manifest is "Could not check", never "up to date";
 * - the reload clears the old worker and caches and opens a fresh address, so the new build id and
 *   build time are the ones the About panel then shows.
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminBuildStamp, reloadFromNetwork } from '../AdminBuildStamp';
import {
  getRecordedClockSkewMs,
  recordServerDateHeaderSkew,
  resetConnectivityStateForTests,
  setManualOfflineMode,
} from '../../storage/storageProtection';

const adminEnabled = vi.fn((): boolean => true);

vi.mock('../../app/ModuleHider', () => ({
  isAppRouteEnabled: () => adminEnabled(),
  PEDIGREE_APP_CONFIG: { metadata: { appVersion: '0.1.0-alpha.3' } },
}));

const RUNNING_ENTRY = 'index-BgdWjW-J.js';
const RUNNING_COMMIT = '89d99461';
const DEPLOYED_COMMIT = 'c65ba75e';

function extractScript(): HTMLScriptElement {
  const script = document.createElement('script');
  script.type = 'module';
  script.src = `/A3-5/assets/${RUNNING_ENTRY}`;
  document.head.appendChild(script);
  return script;
}

function jsonResponse(payload: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function datedJsonResponse(payload: Record<string, unknown>, dateMs: number): Response {
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: {
      'content-type': 'application/json',
      date: new Date(dateMs).toUTCString(),
    },
  });
}

function matchingManifest(): Record<string, unknown> {
  return {
    entry: `assets/${RUNNING_ENTRY}`,
    commit: RUNNING_COMMIT,
    builtAt: '2026-12-15T18:02:01.950Z',
    dev: false,
  };
}

let runningScript: HTMLScriptElement;

beforeEach(() => {
  resetConnectivityStateForTests();
  adminEnabled.mockReturnValue(true);
  vi.stubEnv('VITE_BUILD_COMMIT', RUNNING_COMMIT);
  runningScript = extractScript();
});

afterEach(() => {
  runningScript.remove();
  cleanup();
  resetConnectivityStateForTests();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('About build stamp — check for update (UPDATE-CHECK-STALE-1)', () => {
  it('calls a same-entry build outdated when the deployed commit moved on', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({
          entry: `assets/${RUNNING_ENTRY}`,
          commit: DEPLOYED_COMMIT,
          builtAt: '2026-12-15T19:43:25.000Z',
          dev: false,
        })
      )
    );

    render(<AdminBuildStamp />);

    await screen.findByText(/A new version is ready\. Reload to update\./);
    expect(screen.queryByText(/up to date/i)).toBeNull();
    expect(screen.getByRole('button', { name: /reload/i })).toBeTruthy();
  });

  it('replaces a stale recorded skew with the fresh server date when the check loads', async () => {
    recordServerDateHeaderSkew(new Date(Date.now() + 26 * 60_000).toUTCString());
    expect(Math.abs(getRecordedClockSkewMs() ?? 0)).toBeGreaterThan(5 * 60_000);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => datedJsonResponse(matchingManifest(), Date.now()))
    );

    render(<AdminBuildStamp />);

    await screen.findByText(/up to date/i);
    expect(Math.abs(getRecordedClockSkewMs() ?? Infinity)).toBeLessThan(5_000);
  });

  it('does not say up to date on a matching build when the measured clock skew is too large', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => datedJsonResponse(matchingManifest(), Date.now() + 26 * 60_000))
    );

    render(<AdminBuildStamp />);

    await waitFor(() => {
      const stamp = screen.getByRole('status', { name: 'Build version' });
      expect(stamp.textContent).toContain(
        'This device\'s clock is off, so this check cannot confirm the app is current.'
      );
    });
    expect(screen.queryByText(/up to date/i)).toBeNull();
  });

  it('still calls a newer deployed build outdated even when a large skew was recorded', async () => {
    recordServerDateHeaderSkew(new Date(Date.now() + 26 * 60_000).toUTCString());
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        datedJsonResponse(
          {
            entry: `assets/${RUNNING_ENTRY}`,
            commit: DEPLOYED_COMMIT,
            builtAt: '2026-12-15T19:43:25.000Z',
            dev: false,
          },
          Date.now() + 26 * 60_000
        )
      )
    );

    render(<AdminBuildStamp />);

    await screen.findByText(/A new version is ready\. Reload to update\./);
    expect(screen.queryByText(/up to date/i)).toBeNull();
  });

  it('still reads a matching build as current when the clock is near server time', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => datedJsonResponse(matchingManifest(), Date.now()))
    );

    render(<AdminBuildStamp />);

    await screen.findByText(/up to date/i);
    expect(Math.abs(getRecordedClockSkewMs() ?? Infinity)).toBeLessThan(5_000);
  });

  it('re-measures the skew and re-checks when the app returns to the foreground', async () => {
    let serverDateMs = Date.now() + 26 * 60_000;
    const fetchMock = vi.fn(async () =>
      datedJsonResponse(matchingManifest(), serverDateMs)
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminBuildStamp />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    serverDateMs = Date.now();
    document.dispatchEvent(new Event('visibilitychange'));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await screen.findByText(/up to date/i);
    expect(Math.abs(getRecordedClockSkewMs() ?? Infinity)).toBeLessThan(5_000);
  });

  it('asks for a fresh build.json on every check so no cached copy can answer', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        jsonResponse({
          entry: `assets/${RUNNING_ENTRY}`,
          commit: RUNNING_COMMIT,
          builtAt: '2026-12-15T18:02:01.950Z',
          dev: false,
        })
      );
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminBuildStamp />);
    await screen.findByText(/up to date/i);

    fireEvent.click(screen.getByRole('button', { name: /check for update/i }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    const firstUrl = String(fetchMock.mock.calls[0]?.[0]);
    const secondUrl = String(fetchMock.mock.calls[1]?.[0]);
    expect(firstUrl).toContain('build.json?');
    expect(secondUrl).toContain('build.json?');
    expect(firstUrl).not.toBe(secondUrl);
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ cache: 'no-store' });
    expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({ cache: 'no-store' });
  });

  it('says it could not check while offline, never up to date, when the worker answers from its cache', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse(matchingManifest()))
    );

    render(<AdminBuildStamp />);

    const stamp = await screen.findByRole('status', { name: 'Build version' });
    await waitFor(() => {
      expect(stamp.textContent).toContain('Could not check while offline.');
    });
    expect(stamp.textContent).toContain('The app is using the copy already installed.');
    expect(stamp.textContent).toContain('Connect to the internet and check again.');
    expect(stamp.textContent).not.toMatch(/up to date/i);

    fireEvent.click(screen.getByRole('button', { name: /check for update/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /check for update/i })).toBeTruthy();
    });
    expect(stamp.textContent).not.toMatch(/up to date|checked just now/i);
  });

  it('says it could not check while Manual Offline Mode is on without calling build.json (NETWORK-GAIN-LOSS-1-T)', async () => {
    setManualOfflineMode(true);
    const fetchMock = vi.fn(async () => jsonResponse(matchingManifest()));
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminBuildStamp />);

    const stamp = await screen.findByRole('status', { name: 'Build version' });
    await waitFor(() => {
      expect(stamp.textContent).toContain('Could not check while offline.');
    });
    expect(stamp.textContent).toContain('The app is using the copy already installed.');
    expect(stamp.textContent).not.toMatch(/up to date/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('says Could not check, never up to date, when the manifest has no comparable build', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ builtAt: '2026-12-15T18:02:01.950Z' }))
    );

    render(<AdminBuildStamp />);

    await screen.findByText(/Could not check/i);
    expect(screen.queryByText(/up to date/i)).toBeNull();
  });

// Renumbered from NETWORK-GAIN-LOSS-1-I: main's open edge-case rows use H-N.
  it('says Could not check, never up to date, when the server response fails', async () => {
    vi.stubEnv('DEV', false);
    vi.stubGlobal('fetch', vi.fn(async () => new Response('blocked', { status: 503 })));

    render(<AdminBuildStamp />);

    await screen.findByText(/Could not check/i);
    expect(screen.queryByText(/up to date/i)).toBeNull();
  });

  it('does not record clock skew from an error or captive response (NETWORK-GAIN-LOSS-1-X)', async () => {
    const skewed = new Date(Date.now() + 26 * 60_000).toUTCString();
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () => new Response('unavailable', { status: 503, headers: { date: skewed } })
      )
    );

    render(<AdminBuildStamp />);
    await screen.findByText(/Could not check/i);
    expect(getRecordedClockSkewMs()).toBeNull();
    cleanup();

    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response('<html>captive portal</html>', {
            status: 200,
            headers: { 'content-type': 'text/html', date: skewed },
          })
      )
    );

    render(<AdminBuildStamp />);
    await screen.findByText(/Could not check/i);
    expect(getRecordedClockSkewMs()).toBeNull();
  });

  it('stops checking after a stalled request and leaves the button ready to retry (NETWORK-GAIN-LOSS-1-P)', async () => {
    let calls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
        calls += 1;
        if (calls === 1) return Promise.resolve(jsonResponse(matchingManifest()));
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError'))
          );
        });
      })
    );

    render(<AdminBuildStamp />);
    await screen.findByText(/up to date/i);

    vi.useFakeTimers();
    try {
      fireEvent.click(screen.getByRole('button', { name: /Check for update/i }));
      expect(screen.getByText('Checking…')).toBeTruthy();
      expect(
        (screen.getByRole('button', { name: /Check for update/i }) as HTMLButtonElement).disabled
      ).toBe(true);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(9_000);
      });

      expect(screen.queryByText('Checking…')).toBeNull();
      expect(screen.getByText(/Could not check/i)).toBeTruthy();
      expect(
        (screen.getByRole('button', { name: /Check for update/i }) as HTMLButtonElement).disabled
      ).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('says Could not check, never up to date, when the reader cannot tell locally', async () => {
    vi.stubEnv('VITE_BUILD_COMMIT', 'unknown');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({
          entry: `assets/${RUNNING_ENTRY}`,
          commit: DEPLOYED_COMMIT,
          builtAt: '2026-12-15T19:43:25.000Z',
          dev: false,
        })
      )
    );

    render(<AdminBuildStamp />);

    await screen.findByText(/Could not check/i);
    expect(screen.queryByText(/up to date/i)).toBeNull();
  });

  it('keeps the installed worker and caches when Reload runs offline (NETWORK-GAIN-LOSS-1-W)', async () => {
    const unregister = vi.fn(async () => true);
    const deleteCache = vi.fn(async () => true);
    vi.stubGlobal('navigator', {
      onLine: false,
      serviceWorker: { getRegistrations: async () => [{ scope: `${window.location.origin}/`, unregister }] },
    });
    vi.stubGlobal('caches', { keys: async () => ['workbox-precache-v2'], delete: deleteCache });
    const replace = vi.fn();
    const reload = vi.fn();
    vi.stubGlobal('location', {
      href: 'https://askkim.github.io/A3-5/settings/',
      replace,
      reload,
    });

    await expect(reloadFromNetwork()).resolves.toBe(false);

    expect(unregister).not.toHaveBeenCalled();
    expect(deleteCache).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('shows a plain offline message and keeps caches when the network drops before Reload (NETWORK-GAIN-LOSS-1-W)', async () => {
    const unregister = vi.fn(async () => true);
    const deleteCache = vi.fn(async () => true);
    const navigatorStub = {
      onLine: true,
      serviceWorker: { getRegistrations: async () => [{ scope: `${window.location.origin}/`, unregister }] },
    };
    vi.stubGlobal('navigator', navigatorStub);
    vi.stubGlobal('caches', { keys: async () => ['workbox-precache-v2'], delete: deleteCache });
    vi.stubGlobal('location', {
      href: 'https://askkim.github.io/A3-5/settings/',
      replace: vi.fn(),
      reload: vi.fn(),
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({
          entry: 'assets/index-c65ba75e.js',
          commit: DEPLOYED_COMMIT,
          builtAt: '2026-12-15T19:43:25.000Z',
          dev: false,
        })
      )
    );

    render(<AdminBuildStamp />);
    await screen.findByText(/A new version is ready\. Reload to update\./);
    navigatorStub.onLine = false;
    fireEvent.click(screen.getByRole('button', { name: /reload/i }));

    await screen.findByText(/You are offline\. The app stays on the copy already installed\./);
    expect(unregister).not.toHaveBeenCalled();
    expect(deleteCache).not.toHaveBeenCalled();
  });

  it('still reloads from the outdated banner when worker and cache cleanup hangs', async () => {
    const replace = vi.fn();
    const reload = vi.fn();
    vi.stubGlobal('navigator', {
      onLine: true,
      serviceWorker: {
        getRegistrations: () => new Promise(() => {}),
      },
    });
    vi.stubGlobal('caches', { keys: async () => [], delete: async () => true });
    vi.stubGlobal('location', {
      href: 'https://askkim.github.io/A3-5/settings/',
      replace,
      reload,
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({
          entry: 'assets/index-c65ba75e.js',
          commit: DEPLOYED_COMMIT,
          builtAt: '2026-12-15T19:43:25.000Z',
          dev: false,
        })
      )
    );

    render(<AdminBuildStamp />);
    await screen.findByText(/A new version is ready\. Reload to update\./);
    fireEvent.click(screen.getByRole('button', { name: /reload/i }));

    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1), { timeout: 2_500 });
    expect(new URL(String(replace.mock.calls[0]?.[0])).searchParams.has('fresh')).toBe(true);
    expect(reload).not.toHaveBeenCalled();
  });

  it('shows a visible reason when the browser blocks the outdated-banner reload', async () => {
    vi.stubGlobal('navigator', {
      onLine: true,
      serviceWorker: { getRegistrations: async () => [] },
    });
    vi.stubGlobal('caches', { keys: async () => [], delete: async () => true });
    vi.stubGlobal('location', {
      href: 'https://askkim.github.io/A3-5/settings/',
      replace: () => {
        throw new Error('navigation blocked');
      },
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({
          entry: 'assets/index-c65ba75e.js',
          commit: DEPLOYED_COMMIT,
          builtAt: '2026-12-15T19:43:25.000Z',
          dev: false,
        })
      )
    );

    render(<AdminBuildStamp />);
    await screen.findByText(/A new version is ready\. Reload to update\./);
    fireEvent.click(screen.getByRole('button', { name: /reload/i }));

    await screen.findByText(/Could not reload automatically/i);
  });

  it('reloads onto the deployed build and shows its build id and time afterwards', async () => {
    const unregister = vi.fn(async () => true);
    const deleteCache = vi.fn(async () => true);
    const replace = vi.fn();
    vi.stubGlobal('navigator', {
      serviceWorker: { getRegistrations: async () => [{ scope: `${window.location.origin}/`, unregister }] },
    });
    vi.stubGlobal('caches', { keys: async () => ['workbox-precache-v2'], delete: deleteCache });
    vi.stubGlobal('location', {
      href: 'https://askkim.github.io/A3-5/?route=settings',
      replace,
      reload: vi.fn(),
    });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          entry: `assets/${RUNNING_ENTRY}`,
          commit: RUNNING_COMMIT,
          builtAt: '2026-12-15T18:02:01.950Z',
          dev: false,
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          entry: 'assets/index-c65ba75e.js',
          commit: DEPLOYED_COMMIT,
          builtAt: '2026-12-15T19:43:25.000Z',
          dev: false,
        })
      );
    vi.stubGlobal('fetch', fetchMock);

    render(<AdminBuildStamp />);
    await screen.findByText(/up to date/i);
    fireEvent.click(screen.getByRole('button', { name: /check for update/i }));
    await screen.findByText(/A new version is ready\. Reload to update\./);

    fireEvent.click(screen.getByRole('button', { name: /reload/i }));
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));

    expect(unregister).toHaveBeenCalledTimes(1);
    expect(deleteCache).toHaveBeenCalledWith('workbox-precache-v2');
    const reloadUrl = String(replace.mock.calls[0]?.[0]);
    expect(reloadUrl).toContain('fresh=');

    // The page on the far side of the reload boots the deployed entry and asks the deploy again.
    runningScript.remove();
    runningScript = document.createElement('script');
    runningScript.type = 'module';
    runningScript.src = '/A3-5/assets/index-c65ba75e.js';
    document.head.appendChild(runningScript);
    vi.stubEnv('VITE_BUILD_COMMIT', DEPLOYED_COMMIT);
    fetchMock.mockResolvedValue(
      jsonResponse({
        entry: 'assets/index-c65ba75e.js',
        commit: DEPLOYED_COMMIT,
        builtAt: '2026-12-15T19:43:25.000Z',
        dev: false,
      })
    );

    cleanup();
    render(<AdminBuildStamp />);
    await screen.findByText(/up to date/i);
    const stamp = screen.getByRole('status', { name: 'Build version' });
    expect(stamp.textContent).toContain('c65ba75e');
    expect(stamp.textContent).toContain('built 2026-12-15');
  });

  it('NETWORK-GAIN-LOSS-1-BUILD-STAMP-HANG-1: a hanging check ends as Could not check, not checking forever', async () => {
    vi.useFakeTimers();
    const hangingFetch = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
          });
        })
    );
    vi.stubGlobal('fetch', hangingFetch);
    try {
      render(<AdminBuildStamp />);
      expect(screen.getByRole('status', { name: 'Build version' }).textContent).toContain(
        'checking…'
      );
      await act(async () => {
        await vi.advanceTimersByTimeAsync(9_000);
      });
      const stamp = screen.getByRole('status', { name: 'Build version' });
      expect(stamp.textContent).toContain('Could not check');
      expect(stamp.textContent).not.toContain('checking…');
    } finally {
      vi.useRealTimers();
    }
  });
});
