// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The factory-wipe port is the one door the Settings and Storage Stress pages
 * call to erase this browser's data and reload to the first-run page.
 * PART 2 — FOR AI / DEVELOPERS: Pins that the wipe delegates to the storage implementation and
 * returns its report unchanged, and that the reload uses the build base path with a plain reload
 * fallback when navigation is refused.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { wipeAppOriginStorage } from '../../../storage/factoryWipe';
import { reloadToFirstRun, wipeEverythingInThisBrowser } from '../factoryWipe';

vi.mock('../../../storage/factoryWipe', () => ({
  wipeAppOriginStorage: vi.fn(),
}));

const wipeMock = vi.mocked(wipeAppOriginStorage);
const realLocation = window.location;

afterEach(() => {
  vi.unstubAllEnvs();
  wipeMock.mockReset();
  Object.defineProperty(window, 'location', {
    value: realLocation,
    configurable: true,
    writable: true,
  });
});

describe('factoryWipe port', () => {
  it('returns the wipe report from the storage implementation', async () => {
    const report = {
      databasesDeleted: ['pedigree'],
      databasesStillPresent: [],
      localStorageKeysRemoved: 2,
      sessionStorageKeysRemoved: 1,
      cachesDeleted: 1,
      serviceWorkersUnregistered: 1,
      opfsEntriesRemoved: 2,
      opfsEntriesStillPresent: [],
      idbConnectionsClosed: 1,
      failures: ['cache: in use'],
    };
    wipeMock.mockResolvedValueOnce(report);

    await expect(wipeEverythingInThisBrowser()).resolves.toBe(report);
    expect(wipeMock).toHaveBeenCalledTimes(1);
  });

  it('reloads to the app base path and never falls back when navigation succeeds', () => {
    const replace = vi.fn();
    const reload = vi.fn();
    Object.defineProperty(window, 'location', {
      value: { replace, reload },
      configurable: true,
      writable: true,
    });

    reloadToFirstRun();

    expect(replace).toHaveBeenLastCalledWith('/');
    expect(reload).not.toHaveBeenCalled();
  });

  it('uses a plain reload when navigation is refused', () => {
    const replace = vi.fn(() => {
      throw new Error('navigation blocked');
    });
    const reload = vi.fn();
    Object.defineProperty(window, 'location', {
      value: { replace, reload },
      configurable: true,
      writable: true,
    });

    reloadToFirstRun();

    expect(replace).toHaveBeenCalledWith('/');
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
