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

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminBuildStamp } from '../AdminBuildStamp';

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

let runningScript: HTMLScriptElement;

beforeEach(() => {
  adminEnabled.mockReturnValue(true);
  vi.stubEnv('VITE_BUILD_COMMIT', RUNNING_COMMIT);
  runningScript = extractScript();
});

afterEach(() => {
  runningScript.remove();
  cleanup();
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

  it('says Could not check, never up to date, when the manifest has no comparable build', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ builtAt: '2026-12-15T18:02:01.950Z' }))
    );

    render(<AdminBuildStamp />);

    await screen.findByText(/Could not check/i);
    expect(screen.queryByText(/up to date/i)).toBeNull();
  });

  it('says Could not check, never up to date, when the server response fails', async () => {
    vi.stubEnv('DEV', false);
    vi.stubGlobal('fetch', vi.fn(async () => new Response('blocked', { status: 503 })));

    render(<AdminBuildStamp />);

    await screen.findByText(/Could not check/i);
    expect(screen.queryByText(/up to date/i)).toBeNull();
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

  it('reloads onto the deployed build and shows its build id and time afterwards', async () => {
    const unregister = vi.fn(async () => true);
    const deleteCache = vi.fn(async () => true);
    const replace = vi.fn();
    vi.stubGlobal('navigator', {
      serviceWorker: { getRegistrations: async () => [{ unregister }] },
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
});
