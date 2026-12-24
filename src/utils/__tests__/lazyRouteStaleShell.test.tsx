// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When a screen cannot load because the app was updated after this copy opened,
 * the keeper sees one calm sentence that names the file and one button that fixes it. This suite
 * proves that, and proves the app stops asking for the same missing file.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defect IMP-618. The route loader (`src/utils/lazyRoute.tsx`) used to rethrow the browser's raw
 * `TypeError: Failed to fetch dynamically imported module: …` after its retry, so the React crash
 * boundary treated it as an app crash and logged a render crash. These checks hold the loader to
 * three rules from the defect: the failure leaves the loader as a typed `RouteChunkError` that names
 * the file, a known-stale shell is not retried at all, and one route is never fetched more than twice.
 */

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  RouteChunkError,
  RouteErrorBoundary,
  configureLazyRouteDefaults,
  extractChunkFileName,
  loadWithSingleRetry,
  resetFailedRouteChunksForTests,
  resetLazyRouteDefaults,
  routeChunkSentence,
} from '../lazyRoute';
import { FRESH_RELOAD_PARAM } from '../freshShellReload';
import { FRESH_RELOAD_STORAGE_KEY } from '../../domain/freshShellReloadKeys';
import { markShellStale, resetStaleShellForTests } from '../staleShell';

const SETTINGS_CHUNK = 'SettingsRouteView-CbFROSxp.js';
const MISSING_CHUNK_MESSAGE = `Failed to fetch dynamically imported module: https://askkim.github.io/A3-5/assets/${SETTINGS_CHUNK}`;

beforeEach(() => {
  configureLazyRouteDefaults({ freshReloadStorageKey: FRESH_RELOAD_STORAGE_KEY });
});

afterEach(() => {
  resetLazyRouteDefaults();
  resetStaleShellForTests();
  resetFailedRouteChunksForTests();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('a route chunk the deploy removed (IMP-618)', () => {
  it('leaves the loader as a typed error that names the file, not a raw TypeError', async () => {
    const loader = vi.fn(async () => {
      throw new TypeError(MISSING_CHUNK_MESSAGE);
    });

    let caught: unknown = null;
    try {
      await loadWithSingleRetry(loader, 'SettingsRouteView', 'Settings', 0);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(RouteChunkError);
    const chunkError = caught as RouteChunkError;
    expect(chunkError.fileName).toBe(SETTINGS_CHUNK);
    expect(chunkError.routeLabel).toBe('Settings');
    // One retry is allowed while the shell is not known stale; a loop is not.
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it('does not retry a known-stale shell at all, because the same file cannot come back', async () => {
    markShellStale();
    const loader = vi.fn(async () => {
      throw new TypeError(MISSING_CHUNK_MESSAGE);
    });

    await expect(
      loadWithSingleRetry(loader, 'SettingsRouteView', 'Settings', 0)
    ).rejects.toBeInstanceOf(RouteChunkError);
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('refuses to fetch the same failed route a third time', async () => {
    const loader = vi.fn(async () => {
      throw new TypeError(MISSING_CHUNK_MESSAGE);
    });

    await expect(
      loadWithSingleRetry(loader, 'SettingsRouteView', 'Settings', 0)
    ).rejects.toBeInstanceOf(RouteChunkError);
    expect(loader).toHaveBeenCalledTimes(2);

    await expect(
      loadWithSingleRetry(loader, 'SettingsRouteView', 'Settings', 0)
    ).rejects.toBeInstanceOf(RouteChunkError);
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it('marks the shell stale, asks for a fresh precache, and reloads once with a marker', async () => {
    const replaced: string[] = [];
    const reload = vi.fn();
    Object.defineProperty(window, 'location', {
      value: {
        href: 'https://askkim.github.io/A3-5/Settings/',
        replace: (url: string) => {
          replaced.push(url);
        },
        reload,
      },
      configurable: true,
    });
    window.sessionStorage.clear();
    const order: string[] = [];
    const onRefreshPrecache = vi.fn(async () => {
      order.push('fresh-precache');
    });
    configureLazyRouteDefaults({ onRefreshPrecache });

    const loader = vi.fn(async () => {
      throw new TypeError(MISSING_CHUNK_MESSAGE);
    });
    await expect(
      loadWithSingleRetry(loader, 'SettingsRouteView', 'Settings', 0)
    ).rejects.toBeInstanceOf(RouteChunkError);

    await waitFor(() => expect(replaced).toHaveLength(1));
    expect(onRefreshPrecache).toHaveBeenCalledTimes(1);
    // IMP-618 A: a deep link into Settings recovers the same way, and the reload keeps the path.
    const target = new URL(replaced[0]);
    expect(target.pathname).toBe('/A3-5/Settings/');
    expect(target.searchParams.has(FRESH_RELOAD_PARAM)).toBe(true);
    // The marker outlives the reload, so a second failure can be recognised instead of looped.
    expect(window.sessionStorage.getItem(FRESH_RELOAD_STORAGE_KEY)).toBeTruthy();
    expect(order).toEqual(['fresh-precache']);
    expect(reload).not.toHaveBeenCalled();
  });

  it('reloads at most once: a marked copy that fails again shows the notice, not a loop', async () => {
    const replaced: string[] = [];
    Object.defineProperty(window, 'location', {
      value: {
        href: 'https://askkim.github.io/A3-5/Settings/',
        replace: (url: string) => {
          replaced.push(url);
        },
        reload: vi.fn(),
      },
      configurable: true,
    });
    window.sessionStorage.clear();
    window.sessionStorage.setItem(FRESH_RELOAD_STORAGE_KEY, String(Date.now()));

    const loader = vi.fn(async () => {
      throw new TypeError(MISSING_CHUNK_MESSAGE);
    });

    await expect(
      loadWithSingleRetry(loader, 'SettingsRouteView', 'Settings', 0)
    ).rejects.toBeInstanceOf(RouteChunkError);
    expect(replaced).toHaveLength(0);
  });

  it('clears the marker once a route finally loads, so a later deploy can recover again', async () => {
    Object.defineProperty(window, 'location', {
      value: {
        href: 'https://askkim.github.io/A3-5/Settings/?fresh=123',
        replace: vi.fn(),
        reload: vi.fn(),
      },
      configurable: true,
    });
    window.sessionStorage.clear();
    window.sessionStorage.setItem(FRESH_RELOAD_STORAGE_KEY, String(Date.now()));

    const SettingsRouteView = () => null;
    await expect(
      loadWithSingleRetry(async () => ({ SettingsRouteView }), 'SettingsRouteView', 'Settings', 0)
    ).resolves.toBeTruthy();

    expect(window.sessionStorage.getItem(FRESH_RELOAD_STORAGE_KEY)).toBeNull();
  });

  it('shows the plain sentence with the file name and one reload action, not the crash panel', async () => {
    const reload = vi.fn();
    Object.defineProperty(window, 'location', {
      value: { reload },
      configurable: true,
    });
    const onApplyUpdate = vi.fn(async () => undefined);
    const onReactCrash = vi.fn();
    const onCleanSessionExit = vi.fn();
    configureLazyRouteDefaults({ onApplyUpdate, onReactCrash, onCleanSessionExit });

    const MissingChunk = () => {
      throw new RouteChunkError('Settings', SETTINGS_CHUNK, true);
    };

    render(
      <RouteErrorBoundary routeLabel="Settings" routeKey="settings">
        <MissingChunk />
      </RouteErrorBoundary>
    );

    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.getByText(/Settings could not open/i)).toBeTruthy();
    const sentence = screen.getByText(/could not load because the app has been updated/i);
    expect(sentence.textContent).toContain(SETTINGS_CHUNK);
    expect(sentence.textContent).toContain('Your records are safe.');
    // The raw browser error must never be the keeper's screen.
    expect(screen.queryByText(/Failed to fetch dynamically imported module/i)).toBeNull();

    fireEvent.click(screen.getByText('Reload to update'));

    await waitFor(() => expect(onApplyUpdate).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
  });

  it('keeps the notice on screen without reloading or clearing the precache while offline', async () => {
    const replaced: string[] = [];
    const onRefreshPrecache = vi.fn(async () => undefined);
    vi.stubGlobal('navigator', { onLine: false });
    Object.defineProperty(window, 'location', {
      value: {
        href: 'https://askkim.github.io/A3-5/herd/',
        replace: (url: string) => {
          replaced.push(url);
        },
        reload: vi.fn(),
      },
      configurable: true,
    });
    window.sessionStorage.clear();
    configureLazyRouteDefaults({ onRefreshPrecache, isOnline: () => false });

    const loader = vi.fn(async () => {
      throw new TypeError(
        'Failed to fetch dynamically imported module: https://askkim.github.io/A3-5/assets/AdminScreen-uVPd_qko.js'
      );
    });

    await expect(
      loadWithSingleRetry(loader, 'AdminScreen', 'Admin', 0)
    ).rejects.toBeInstanceOf(RouteChunkError);
    await new Promise((resolve) => setTimeout(resolve, 30));

    expect(onRefreshPrecache).not.toHaveBeenCalled();
    expect(replaced).toHaveLength(0);
  });

  it('names the screen instead of a blank full stop when Safari reports a module script failure', () => {
    const fileName = extractChunkFileName(
      new TypeError('Importing a module script failed.'),
      'Admin'
    );
    expect(fileName).not.toBe('.');
    expect(fileName).toBe('the Admin screen file');

    const sentence = routeChunkSentence({ routeLabel: 'Admin', fileName, staleShell: true });
    expect(sentence).not.toMatch(/fetch\s*\./);
    expect(sentence).toContain('the Admin screen file');
    expect(sentence).toMatch(/Connect to the internet/i);
    expect(sentence).toContain('Your records are safe.');
  });

  it('falls back to a plain reload when the address cannot be replaced and the worker refresh rejects', async () => {
    const reload = vi.fn();
    Object.defineProperty(window, 'location', {
      value: {
        href: 'https://askkim.github.io/A3-5/Settings/',
        reload,
      },
      configurable: true,
    });
    window.sessionStorage.clear();
    configureLazyRouteDefaults({
      onRefreshPrecache: async () => {
        throw new Error('refresh failed');
      },
    });
    const loader = vi.fn(async () => {
      throw new TypeError(MISSING_CHUNK_MESSAGE);
    });

    await expect(
      loadWithSingleRetry(loader, 'SettingsRouteView', 'Settings', 0)
    ).rejects.toBeInstanceOf(RouteChunkError);

    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
  });
});
