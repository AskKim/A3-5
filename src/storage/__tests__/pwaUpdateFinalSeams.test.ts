/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two quiet answers — an update check whose registration has gone bad, and a
 * worker registration call that arrives with no registration at all.
 * PART 2 — FOR AI / DEVELOPERS: IMP-573, the last two reachable arms of `src/storage/pwaUpdateManager.ts`.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkForPwaUpdateNow,
  getPwaUpdateState,
  initPwaUpdater,
  resetPwaUpdateManagerForTests,
  setPwaUpdatePolicy,
} from '../pwaUpdateManager';
import { resetConnectivityStateForTests, setManualOfflineMode } from '../storageProtection';

beforeEach(() => {
  resetPwaUpdateManagerForTests();
  resetConnectivityStateForTests();
  setManualOfflineMode(false);
});

afterEach(() => {
  resetPwaUpdateManagerForTests();
  resetConnectivityStateForTests();
  vi.unstubAllGlobals();
});

describe('checkForPwaUpdateNow — a registration the browser has invalidated', () => {
  it('answers unavailable instead of throwing when the registration update rejects', async () => {
    setPwaUpdatePolicy('auto');
    const update = vi.fn(async () => {
      throw new Error('registration is no longer valid');
    });

    initPwaUpdater((options) => {
      options?.onRegisteredSW?.('/sw.js', { waiting: null, update } as never);
      return async () => {};
    });

    await expect(checkForPwaUpdateNow()).resolves.toBe('unavailable');
    expect(update).toHaveBeenCalled();
    expect(getPwaUpdateState().checking).toBe(false);
  });
});

describe('initPwaUpdater — a register implementation that reports nothing', () => {
  it('stores no registration and stays quiet when onRegisteredSW gets no registration', () => {
    setPwaUpdatePolicy('auto');

    initPwaUpdater((options) => {
      options?.onRegisteredSW?.('/sw.js', undefined);
      return async () => {};
    });

    expect(getPwaUpdateState().updateAvailable).toBe(false);
    expect(getPwaUpdateState().checking).toBe(false);
  });
});
