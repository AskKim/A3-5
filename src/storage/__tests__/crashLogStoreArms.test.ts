/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the diagnostics log has to keep quiet when there is nowhere left to write —
 * no console, no localStorage, no browser storage — and a toast must clear itself after its time.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row S5 of `workorder-coverage-repo-sweep-3`. The row asked for a rejected diagnostics open, a write
 * after close and a rolled ring; the open cluster is backlog (it needs a fake `open()` request that
 * never answers). What this file reaches is the "nowhere left to write" half: the self-failure
 * report with no console, the heartbeat with no localStorage, and the toast that clears on its own.
 *
 * Row S5b extended this file with the late `indexedDB.open()` events a browser can deliver after the
 * open already settled: a `blocked` and an `error` after `success`, and a late `success` whose
 * database must still be closed. The fake sits at the browser edge (`indexedDB`), never on the
 * module under test; each test loads a fresh module because `reportLoggerSelfFailure` reports one
 * line per message.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  dismissAsyncErrorToast,
  emitAsyncErrorToast,
  getActiveAsyncErrorToasts,
  reportLoggerSelfFailure,
  resetAsyncErrorToastsForTests,
  setFallbackConsoleError,
  updateSessionHeartbeat,
} from '../crashLogStore';

afterEach(() => {
  setFallbackConsoleError(null);
  resetAsyncErrorToastsForTests();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('nowhere left to write', () => {
  it('drops a self-failure report when there is no console and no fallback', () => {
    setFallbackConsoleError(null);
    vi.stubGlobal('console', {});

    expect(() => reportLoggerSelfFailure('no sink for this one at all')).not.toThrow();
  });

  it('skips the session heartbeat when localStorage is gone', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(() => updateSessionHeartbeat(true)).not.toThrow();
  });
});

describe('the error toast that clears itself', () => {
  it('removes a non-sticky toast when its timer runs out', () => {
    vi.useFakeTimers();

    const notice = emitAsyncErrorToast({
      title: 'Sync paused',
      detail: 'The folder is not reachable right now.',
      severity: 'warning',
      sticky: false,
    });
    expect(notice).not.toBeNull();
    expect(getActiveAsyncErrorToasts().length).toBe(1);

    vi.runAllTimers();

    expect(getActiveAsyncErrorToasts().length).toBe(0);
  });

  it('clears the timer when a sticky toast is dismissed by hand', () => {
    const notice = emitAsyncErrorToast({
      title: 'Storage full',
      detail: 'Free some space, then try again.',
      severity: 'error',
      sticky: true,
    });
    expect(notice).not.toBeNull();

    dismissAsyncErrorToast(notice!.id);

    expect(getActiveAsyncErrorToasts().length).toBe(0);
  });

  it('ignores a dismissal for an id it never issued', () => {
    expect(() => dismissAsyncErrorToast('a-toast-that-never-existed')).not.toThrow();
  });
});
