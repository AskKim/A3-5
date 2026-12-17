// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: With Manual Offline Mode on, opening a screen must not fetch `/build.json`.
 * This suite proves the route-open stale-shell check makes no request while the switch is on, and
 * still checks as before when the switch is off.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defect OFFLINE-NET-2. The gate lives in `detectStaleShell()` and is supplied by the app wiring as
 * `getEffectiveOnlineStatus`; `loadWithSingleRetry` passes the host's `isOnline` check through.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getEffectiveOnlineStatus,
  resetConnectivityStateForTests,
  setManualOfflineMode,
} from '../storageProtection';
import { detectStaleShell, resetStaleShellForTests } from '../../utils/staleShell';
import {
  configureLazyRouteDefaults,
  loadWithSingleRetry,
  resetFailedRouteChunksForTests,
  resetLazyRouteDefaults,
} from '../../utils/lazyRoute';

function buildFetch(): typeof fetch {
  return vi.fn(
    async () =>
      new Response(
        JSON.stringify({ commit: 'cccccccc', entry: 'assets/index-new.js', dev: false }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
  ) as unknown as typeof fetch;
}

function buildJsonCalls(fetchImpl: typeof fetch): unknown[][] {
  return (fetchImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls.filter((call) =>
    String(call[0]).includes('build.json')
  );
}

beforeEach(() => {
  resetConnectivityStateForTests();
  resetStaleShellForTests();
  resetLazyRouteDefaults();
  resetFailedRouteChunksForTests();
});

afterEach(() => {
  resetConnectivityStateForTests();
  resetStaleShellForTests();
  resetLazyRouteDefaults();
  resetFailedRouteChunksForTests();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('stale-shell check under Manual Offline Mode (OFFLINE-NET-2)', () => {
  it('does not fetch /build.json while the switch is on, and checks once it is off', async () => {
    setManualOfflineMode(true);
    const fetchImpl = buildFetch();

    await expect(
      detectStaleShell({
        fetchImpl,
        runningCommit: 'cccccccc',
        runningEntry: 'index-new.js',
        isOnline: getEffectiveOnlineStatus,
      })
    ).resolves.toBe('unknown');
    expect(buildJsonCalls(fetchImpl)).toHaveLength(0);

    setManualOfflineMode(false);
    await expect(
      detectStaleShell({
        fetchImpl,
        runningCommit: 'cccccccc',
        runningEntry: 'index-new.js',
        isOnline: getEffectiveOnlineStatus,
      })
    ).resolves.toBe('current');
    expect(buildJsonCalls(fetchImpl)).toHaveLength(1);
    expect(String(buildJsonCalls(fetchImpl)[0]?.[0])).toContain('build.json');
  });

  it('makes no /build.json fetch on route open while the switch is on', async () => {
    const fetchImpl = buildFetch();
    vi.stubGlobal('fetch', fetchImpl);
    configureLazyRouteDefaults({ isOnline: getEffectiveOnlineStatus });
    setManualOfflineMode(true);

    await loadWithSingleRetry(
      async () => ({ SettingsRouteView: () => null }),
      'SettingsRouteView',
      'Settings',
      0
    );

    expect(buildJsonCalls(fetchImpl)).toHaveLength(0);
  });

  it('still checks /build.json on route open when the switch is off', async () => {
    const fetchImpl = buildFetch();
    vi.stubGlobal('fetch', fetchImpl);
    configureLazyRouteDefaults({ isOnline: getEffectiveOnlineStatus });
    setManualOfflineMode(false);

    await loadWithSingleRetry(
      async () => ({ SettingsRouteView: () => null }),
      'SettingsRouteView',
      'Settings',
      0
    );

    expect(buildJsonCalls(fetchImpl)).toHaveLength(1);
  });
});
