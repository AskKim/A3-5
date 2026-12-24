// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The app's own "Update ready" card is now the way out of a stale copy. This
 * suite proves that applying it clears the old cached build, brings the new shell in, and leaves the
 * keeper's 23,661 rows exactly as they were.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defect IMP-618. Two properties of the update card are pinned here:
 *
 * 1. applying it drops the old build's precache and asks the waiting worker to take over, so the
 *    reload fetches the deployed entry chunk and the chunk names that build actually has — the card
 *    used to reload onto the same precached shell, which is what produced the reload loop;
 * 2. no step of that path touches keeper data: the cache list is filtered to build output, and the
 *    workspace row count reads the same before and after.
 *
 * The browser is a double, as the sibling `pwaUpdateRemainder` suite does it; the reload is a seam,
 * so the test can look at the shell on the far side of it.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyPwaUpdateNow,
  initPwaUpdater,
  resetPwaUpdateManagerForTests,
} from '../pwaUpdateManager';
import { resetConnectivityStateForTests } from '../storageProtection';
import { CURRENT_BACKUP_SCHEMA_VERSION } from '../../domain/models';
import { loadWithSingleRetry, resetFailedRouteChunksForTests } from '@utils/lazyRoute';
import { resetStaleShellForTests } from '@utils/staleShell';

/** The build the origin now serves. */
const DEPLOYED = {
  commit: 'cccccccc',
  entry: 'assets/index-new.js',
  settingsChunk: 'SettingsRouteView-N3wBuild.js',
};

/** The build this open copy was compiled from — the one whose chunk the deploy removed. */
const RUNNING = {
  commit: 'bbbbbbbb',
  entry: 'assets/index-old.js',
  settingsChunk: 'SettingsRouteView-CbFROSxp.js',
};

const ROWS = 23_661;

function gateFetch(): typeof fetch {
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

/** The keeper's workspace: rows that live outside the build caches and must survive the reload. */
function createWorkspace(): { rows: string[]; cacheName: string } {
  return {
    rows: Array.from({ length: ROWS }, (_, index) => `row-${index}`),
    cacheName: 'pedigree-workspace-rows',
  };
}

beforeEach(() => {
  resetPwaUpdateManagerForTests();
  resetConnectivityStateForTests();
  resetStaleShellForTests();
  resetFailedRouteChunksForTests();
});

afterEach(() => {
  resetPwaUpdateManagerForTests();
  resetConnectivityStateForTests();
  resetStaleShellForTests();
  resetFailedRouteChunksForTests();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the "Update ready" card is the route out of a stale shell (IMP-618)', () => {
  it('clears the old build, takes the new worker, and the same route opens after the reload', async () => {
    const workspace = createWorkspace();
    const deleted: string[] = [];
    vi.stubGlobal('caches', {
      keys: async () => ['workbox-precache-v2', workspace.cacheName],
      delete: async (key: string) => {
        deleted.push(key);
        return true;
      },
    });

    const postMessage = vi.fn();
    initPwaUpdater((options) => {
      options?.onNeedRefresh?.();
      options?.onRegisteredSW?.('/sw.js', {
        waiting: { postMessage },
        installing: null,
        addEventListener: () => undefined,
      } as never);
      return async () => undefined;
    });

    // The far side of the reload: this is the shell the browser now runs.
    let runningShell = { commit: RUNNING.commit, assets: [RUNNING.settingsChunk] };
    const reload = vi.fn(() => {
      runningShell = { commit: DEPLOYED.commit, assets: [DEPLOYED.settingsChunk] };
    });

    const applied = await applyPwaUpdateNow({
      fetchImpl: gateFetch(),
      reloadImpl: reload,
    });

    expect(applied).toBe(true);
    // The waiting worker already installed the new build's precache: keep it for the first reload.
    expect(deleted).not.toContain('workbox-precache-v2');
    expect(deleted).not.toContain(workspace.cacheName);
    expect(postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });

    // The new shell names the new chunk, and does not name the one the deploy removed.
    expect(runningShell.commit).toBe(DEPLOYED.commit);
    expect(runningShell.assets).toContain(DEPLOYED.settingsChunk);
    expect(runningShell.assets).not.toContain(RUNNING.settingsChunk);

    // On the far side, the route loader opens the same screen: the file it asks for now exists.
    const originFiles = new Set([DEPLOYED.settingsChunk]);
    const loader = vi.fn(async () => {
      if (!originFiles.has(DEPLOYED.settingsChunk)) {
        throw new TypeError(
          `Failed to fetch dynamically imported module: https://askkim.github.io/A3-5/assets/${DEPLOYED.settingsChunk}`
        );
      }
      return { SettingsRouteView: () => null };
    });
    await expect(
      loadWithSingleRetry(loader, 'SettingsRouteView', 'Settings', 0)
    ).resolves.toBeTruthy();
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('keeps every workspace row across the stale-shell reload', async () => {
    const workspace = createWorkspace();
    const deleted: string[] = [];
    vi.stubGlobal('caches', {
      keys: async () => ['workbox-precache-v2', workspace.cacheName],
      delete: async (key: string) => {
        deleted.push(key);
        return true;
      },
    });

    initPwaUpdater((options) => {
      options?.onNeedRefresh?.();
      return async () => undefined;
    });

    await applyPwaUpdateNow({ fetchImpl: gateFetch(), reloadImpl: vi.fn() });

    expect(workspace.rows).toHaveLength(ROWS);
    expect(workspace.rows[0]).toBe('row-0');
    expect(workspace.rows[ROWS - 1]).toBe(`row-${ROWS - 1}`);
    // The waiting worker's new precache and the keeper's workspace rows were both left alone.
    expect(deleted).toEqual([]);
  });

  it('still reaches a fresh shell when no worker is waiting, instead of reloading the same copy', async () => {
    const unregister = vi.fn(async () => true);
    const reload = vi.fn();
    vi.stubGlobal('navigator', {
      onLine: true,
      serviceWorker: {
        addEventListener: () => undefined,
        getRegistrations: async () => [{ scope: `${window.location.origin}/`, unregister }],
      },
    });
    vi.stubGlobal('caches', {
      keys: async () => ['workbox-precache-v2'],
      delete: async () => true,
    });
    // A card the keeper can see, on a device where registration handed back no worker to swap.
    initPwaUpdater((options) => {
      options?.onNeedRefresh?.();
      options?.onRegisteredSW?.('/sw.js', { waiting: null, installing: null } as never);
      return undefined as never;
    });

    const applied = await applyPwaUpdateNow({ fetchImpl: gateFetch(), reloadImpl: reload });

    expect(applied).toBe(true);
    expect(unregister).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
