// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: With Manual Offline Mode on, opening the app must not register the service
 * worker, so the browser does not check for a new `/sw.js`. With the switch off, it registers as
 * before.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defect OFFLINE-NET-3. `initPwaUpdater()` calls `registerSWImpl()` at boot, which calls
 * `navigator.serviceWorker.register()` and makes the browser fetch `/sw.js` for an update check.
 * The gate uses the existing `getEffectiveOnlineStatus()` from `storageProtection.ts`.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkForPwaUpdateNow,
  initPwaUpdater,
  resetPwaUpdateManagerForTests,
  setPwaUpdatePolicy,
} from '../pwaUpdateManager';
import { resetConnectivityStateForTests, setManualOfflineMode } from '../storageProtection';

beforeEach(() => {
  resetPwaUpdateManagerForTests();
  resetConnectivityStateForTests();
});

afterEach(() => {
  resetPwaUpdateManagerForTests();
  resetConnectivityStateForTests();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('service worker registration under Manual Offline Mode (OFFLINE-NET-3)', () => {
  it('does not register the worker on boot while the switch is on', () => {
    setManualOfflineMode(true);
    const register = vi.fn(() => vi.fn(async () => {}));

    initPwaUpdater(register);

    expect(register).not.toHaveBeenCalled();
  });

  it('registers the worker on boot when the switch is off', () => {
    setManualOfflineMode(false);
    const register = vi.fn(() => vi.fn(async () => {}));

    initPwaUpdater(register);

    expect(register).toHaveBeenCalledTimes(1);
  });

  it('registers and asks the worker to update when the switch turns off in the same session', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 404 })) as unknown as typeof fetch
    );
    setPwaUpdatePolicy('notify');
    setManualOfflineMode(true);
    const update = vi.fn(async () => undefined);
    const register = vi.fn((options?: Parameters<Parameters<typeof initPwaUpdater>[0]>[0]) => {
      options?.onRegisteredSW?.('/sw.js', { waiting: null, update } as never);
      return async () => {};
    });

    initPwaUpdater(register);
    expect(register).not.toHaveBeenCalled();

    setManualOfflineMode(false);
    await expect(checkForPwaUpdateNow()).resolves.toBe('checked');
    expect(register).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledTimes(1);
  });
});
