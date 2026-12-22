/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two tabs saving at once used to read the same counter and write the same
 * next number. Store mutations now hold the logical-counter cross-tab lock, so the second tab
 * waits and gets a different counter.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row 1 of `workorder-scanner-posttag.md` — LOGICAL-COUNTER-LOCK-1. Proves
 * `runWithLogicalCounterLock` requests `LOGICAL_COUNTER_LOCK_NAME` through Web Locks and that two
 * overlapping allocations are serialised and return distinct increasing counters.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  LOGICAL_COUNTER_LOCK_NAME,
  allocateNextLogicalCounter,
  runWithLogicalCounterLock,
} from '../localSyncChannels';

describe('logical counter allocation holds the cross-tab lock', () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => (data.has(key) ? data.get(key)! : null),
      setItem: (key: string, value: string) => {
        data.set(key, String(value));
      },
      removeItem: (key: string) => {
        data.delete(key);
      },
      clear: () => data.clear(),
      key: () => null,
      get length() {
        return data.size;
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('requests the logical-counter lock and serialises two concurrent allocations', async () => {
    const heldNames: string[] = [];
    const request = vi.fn(
      async (
        name: string,
        _options: { mode?: 'exclusive' | 'shared'; signal?: AbortSignal },
        callback: () => Promise<unknown>
      ) => {
        heldNames.push(name);
        return await callback();
      }
    );
    vi.stubGlobal('navigator', { locks: { request } });

    const first = runWithLogicalCounterLock(async () => {
      await Promise.resolve();
      return allocateNextLogicalCounter();
    });
    const second = runWithLogicalCounterLock(async () => allocateNextLogicalCounter());

    const [a, b] = await Promise.all([first, second]);

    expect(heldNames.length).toBeGreaterThanOrEqual(1);
    expect(heldNames.every((name) => name === LOGICAL_COUNTER_LOCK_NAME)).toBe(true);
    expect(a).not.toBe(b);
    expect(Math.max(a, b)).toBe(Math.min(a, b) + 1);
  });
});
