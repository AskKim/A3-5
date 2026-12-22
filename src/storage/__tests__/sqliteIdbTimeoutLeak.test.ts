/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When a browser answers an IndexedDB open after the 8-second timeout, the
 * late connection must be closed instead of left dangling.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row 1 of `workorder-scanner-posttag.md` — IDB-TIMEOUT-LEAK-1. `openSqliteIdb()` rejects on the
 * 8s timeout; if `req.onsuccess` fires later, the result was never closed. This test holds the
 * open request pending past the timeout, then delivers a late success and asserts the connection
 * is closed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { idbGet } from '../sqliteIdbPersistence';

describe('IndexedDB open timeout leak', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('closes a connection that opens after the 8s timeout', async () => {
    const close = vi.fn();
    type OpenRequest = {
      onupgradeneeded: (() => void) | null;
      onblocked: (() => void) | null;
      onsuccess: (() => void) | null;
      onerror: (() => void) | null;
      result: { close: () => void } | undefined;
      error: Error | null;
    };
    const requests: OpenRequest[] = [];

    vi.stubGlobal('indexedDB', {
      open: () => {
        const request: OpenRequest = {
          onupgradeneeded: null,
          onblocked: null,
          onsuccess: null,
          onerror: null,
          result: undefined,
          error: null,
        };
        requests.push(request);
        return request;
      },
    });

    const pending = idbGet('key');
    const caught = pending.catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(8000);
    await expect(caught).resolves.toBeInstanceOf(Error);

    const openRequest = requests[0];
    openRequest.result = { close };
    openRequest.onsuccess?.();

    expect(close).toHaveBeenCalledTimes(1);
  });
});
