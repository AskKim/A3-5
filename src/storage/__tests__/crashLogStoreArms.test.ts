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
import type { DiagnosticLogEntry } from '../../domain/supportBundle';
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

  it('writes a self-failure report through the console it was given', () => {
    const sink = vi.fn();
    setFallbackConsoleError(sink);

    reportLoggerSelfFailure('a message the keeper may see', new Error('cause'));

    expect(sink).toHaveBeenCalledTimes(1);
    expect(String(sink.mock.calls[0][0])).toContain('a message the keeper may see');
    expect(sink.mock.calls[0][1]).toBeInstanceOf(Error);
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

function entry(): DiagnosticLogEntry {
  return {
    id: 's5b-arms-entry-1',
    timestampIso: '2026-12-13T06:00:00.000Z',
    timestampMs: Date.now() - 1_000,
    sessionId: 'session-s5b',
    level: 'error',
    category: 'runtime',
    route: '/herd',
    message: 'Recording saved',
  };
}

/** A database whose transaction commits on the next turn, so the save settles cleanly. */
function committingDatabase() {
  const put = vi.fn();
  const close = vi.fn();
  const tx = {
    error: null as unknown,
    oncomplete: null as (() => void) | null,
    onerror: null as (() => void) | null,
    onabort: null as (() => void) | null,
    objectStore: () => ({ put }),
  };
  const db = {
    transaction: () => {
      setTimeout(() => tx.oncomplete?.(), 0);
      return tx;
    },
    close,
    onversionchange: null,
  };
  return { db, put, close };
}

describe('a diagnostics open that settles before its last event', () => {
  async function loadFreshStore() {
    vi.resetModules();
    return import('../crashLogStore');
  }

  it('keeps the saved entry and ignores a blocked event after the database opened', async () => {
    const store = await loadFreshStore();
    const sink = vi.fn();
    store.setFallbackConsoleError(sink);
    vi.stubGlobal('localStorage', undefined);
    const { db, put, close } = committingDatabase();
    vi.stubGlobal('indexedDB', {
      open: () => {
        const req = {
          result: db,
          error: null,
          onsuccess: null as (() => void) | null,
          onerror: null as (() => void) | null,
          onblocked: null as (() => void) | null,
          onupgradeneeded: null as (() => void) | null,
        };
        setTimeout(() => {
          req.onsuccess?.();
          req.onblocked?.();
        }, 0);
        return req;
      },
    });

    await store.persistEntryToIdb(entry());

    expect(put).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
    expect(sink).not.toHaveBeenCalled();
  });

  it('closes a database that answers after another tab already blocked the open', async () => {
    const store = await loadFreshStore();
    const sink = vi.fn();
    store.setFallbackConsoleError(sink);
    vi.stubGlobal('localStorage', undefined);
    const close = vi.fn(() => {
      throw new Error('already closed');
    });
    vi.stubGlobal('indexedDB', {
      open: () => {
        const req = {
          result: { close },
          error: null,
          onsuccess: null as (() => void) | null,
          onerror: null as (() => void) | null,
          onblocked: null as (() => void) | null,
          onupgradeneeded: null as (() => void) | null,
        };
        setTimeout(() => {
          req.onblocked?.();
          req.onsuccess?.();
        }, 0);
        return req;
      },
    });

    await store.persistEntryToIdb(entry());

    expect(close).toHaveBeenCalledTimes(1);
    expect(sink).toHaveBeenCalledTimes(1);
    expect((sink.mock.calls[0][1] as Error).message).toBe(
      'Diagnostics IndexedDB open blocked'
    );
  });

  it('keeps the saved entry and ignores an error event after the database opened', async () => {
    const store = await loadFreshStore();
    const sink = vi.fn();
    store.setFallbackConsoleError(sink);
    vi.stubGlobal('localStorage', undefined);
    const { db, put } = committingDatabase();
    vi.stubGlobal('indexedDB', {
      open: () => {
        const req = {
          result: db,
          error: null as unknown,
          onsuccess: null as (() => void) | null,
          onerror: null as (() => void) | null,
          onblocked: null as (() => void) | null,
          onupgradeneeded: null as (() => void) | null,
        };
        setTimeout(() => {
          req.onsuccess?.();
          req.error = new Error('late plain open error');
          req.onerror?.();
        }, 0);
        return req;
      },
    });

    await store.persistEntryToIdb(entry());

    expect(put).toHaveBeenCalledTimes(1);
    expect(sink).not.toHaveBeenCalled();
  });
});
