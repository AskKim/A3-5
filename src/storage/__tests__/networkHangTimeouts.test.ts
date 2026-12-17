// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A slow or dead signal must not leave the update check saying "checking" forever.
 * PART 2 — FOR AI / DEVELOPERS: Defect NETWORK-GAIN-LOSS-1-UPDATE-CHECK-HANG-1. `fetchJsonNoStore` had no
 * timeout, so a hanging fetch held `checkForPwaUpdateNow()` (and its busy state) open indefinitely.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkForPwaUpdateNow, resetPwaUpdateManagerForTests } from '../pwaUpdateManager';
import { resetConnectivityStateForTests } from '../storageProtection';

beforeEach(() => {
  vi.useFakeTimers();
  resetPwaUpdateManagerForTests();
  resetConnectivityStateForTests();
});

afterEach(() => {
  resetPwaUpdateManagerForTests();
  resetConnectivityStateForTests();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('NETWORK-GAIN-LOSS-1-UPDATE-CHECK-HANG-1', () => {
  it('settles the update check as unavailable when the manifest fetch never answers', async () => {
    const hangingFetch = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
          });
        })
    ) as unknown as typeof fetch;
    const check = checkForPwaUpdateNow({ fetchImpl: hangingFetch });
    await vi.advanceTimersByTimeAsync(9_000);
    await expect(check).resolves.toBe('unavailable');
  });
});
