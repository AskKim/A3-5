/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: when the browser will not open the diagnostics database — it never answers,
 * another tab holds it, its own upgrade fails, or the database on disk is a newer version — the app
 * still works, and the keeper is told once, in plain words, instead of the history quietly getting
 * shorter. The same file proves the "nothing to read" answer when the browser keeps nothing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row S5b of `workorder-coverage-repo-sweep-3`, the rest of the log store split out of S5. The
 * harness is a hand-written `indexedDB.open()`: one request that NEVER fires (the six-second settle
 * guard), one that fires `onblocked`, one whose upgrade throws, one that fires a VersionError and one
 * that fires a plain error. A transaction that throws, that fires `onerror` and whose cursor read
 * errors cover the six self-failure arms at 788/795, 882/877, 927/937/952 and 1003/1009.
 *
 * No mock of the module under test: the fakes sit at the browser edge (`indexedDB`, `localStorage`),
 * and `setFallbackConsoleError` — a public setter — is what the keeper-facing line is read from.
 * `reportLoggerSelfFailure` keeps one line per distinct message, so each test loads a fresh module.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DiagnosticLogEntry } from '../../domain/supportBundle';

/** One open request whose arms this file fires by hand. */
interface FakeOpenRequest {
  result: unknown;
  error: unknown;
  onsuccess: (() => void) | null;
  onerror: (() => void) | null;
  onblocked: (() => void) | null;
  onupgradeneeded: (() => void) | null;
}

function newOpenRequest(): FakeOpenRequest {
  return {
    result: undefined,
    error: null,
    onsuccess: null,
    onerror: null,
    onblocked: null,
    onupgradeneeded: null,
  };
}

/** A database handle whose transaction the test decides what to do with. */
function newDatabase(transaction: () => unknown): Record<string, unknown> {
  return { transaction, close: () => {}, onversionchange: null };
}

/** An open that answers after the current turn, so the module's own handlers are installed first. */
function openingWith(fire: (req: FakeOpenRequest) => void, result: unknown) {
  return () => {
    const req = newOpenRequest();
    req.result = result;
    setTimeout(() => fire(req), 0);
    return req;
  };
}

function entry(overrides: Partial<DiagnosticLogEntry> = {}): DiagnosticLogEntry {
  return {
    id: 's5b-entry-1',
    timestampIso: '2026-12-13T06:00:00.000Z',
    timestampMs: Date.parse('2026-12-13T06:00:00.000Z') - 1_000,
    sessionId: 'session-s5b',
    level: 'error',
    category: 'runtime',
    route: '/herd',
    message: 'Recording saved',
    ...overrides,
  };
}

/** A transaction whose chosen arm fires once the runner has installed its handlers. */
function failingTransaction(error: unknown, arm: 'error' | 'abort') {
  const tx = {
    error,
    oncomplete: null as (() => void) | null,
    onerror: null as (() => void) | null,
    onabort: null as (() => void) | null,
    objectStore: () => ({
      put: () => {},
      clear: () => {},
      index: () => ({ openCursor: () => ({ onsuccess: null, onerror: null, error }) }),
    }),
  };
  setTimeout(() => {
    if (arm === 'error') tx.onerror?.();
    else tx.onabort?.();
  }, 0);
  return tx;
}

/** A fresh module pair, because the self-failure set is per module instance. */
async function loadStore() {
  vi.resetModules();
  const probes = await import('../storageProbes');
  const store = await import('../crashLogStore');
  return { probes, store };
}

/** The toast that clears itself and the one taken off the screen by hand both end the same way. */
describe('a toast timer that is still running', () => {
  it('clears the timer of a toast the keeper dismissed by hand', async () => {
    const { store } = await loadStore();
    store.resetAsyncErrorToastsForTests();
    const notice = store.emitAsyncErrorToast({
      title: 'Sync paused',
      detail: 'The folder is not reachable right now.',
      severity: 'warning',
      sticky: false,
    });
    expect(notice).not.toBeNull();

    store.dismissAsyncErrorToast(notice!.id);

    expect(store.getActiveAsyncErrorToasts()).toEqual([]);
  });
});

beforeEach(() => {
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-13T06:00:00.000Z'));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('the diagnostics database that will not open', () => {
  it(
    'gives up after six seconds when the browser never answers the open',
    { timeout: 20_000 },
    async () => {
      const { store } = await loadStore();
      const sink = vi.fn();
      store.setFallbackConsoleError(sink);
      vi.stubGlobal('localStorage', undefined);
      // The request is handed back but no arm ever fires: the state a frozen browser leaves behind.
      vi.stubGlobal('indexedDB', { open: () => newOpenRequest() });
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      const pending = store.persistEntryToIdb(entry());
      await vi.advanceTimersByTimeAsync(6_000);
      await pending;
      vi.useRealTimers();

      expect(sink).toHaveBeenCalledTimes(1);
      expect(String(sink.mock.calls[0][0])).toContain(
        'Diagnostic entry could not be persisted to IndexedDB'
      );
      expect((sink.mock.calls[0][1] as Error).message).toBe(
        'Diagnostics IndexedDB open timeout'
      );
    }
  );

  it('surfaces the upgrade failure and dumps what it can', async () => {
    const { probes, store } = await loadStore();
    const sink = vi.fn();
    store.setFallbackConsoleError(sink);
    vi.stubGlobal('localStorage', undefined);
    const upgrades: string[] = [];
    probes.registerIndexedDbOpfsDumper(async (_dbName, reason) => {
      upgrades.push(reason);
    });
    const upgradeError = new Error('schema upgrade failed');
    const brokenDatabase = {
      objectStoreNames: { contains: () => false },
      createObjectStore: () => {
        throw upgradeError;
      },
      close: () => {},
    };
    vi.stubGlobal('indexedDB', {
      open: openingWith((req) => req.onupgradeneeded?.(), brokenDatabase),
    });

    await store.persistEntryToIdb(entry());

    expect(upgrades).toEqual(['Diagnostics IndexedDB schema upgrade failed']);
    expect(sink).toHaveBeenCalledTimes(1);
    expect(sink.mock.calls[0][1]).toBe(upgradeError);

    // Moved protection: blocked open reports its message; synchronous open throw is reported too.
    const blocked = await loadStore();
    const blockedSink = vi.fn();
    blocked.store.setFallbackConsoleError(blockedSink);
    vi.stubGlobal('indexedDB', { open: openingWith((req) => req.onblocked?.(), undefined) });
    await blocked.store.persistEntryToIdb(entry());
    expect((blockedSink.mock.calls[0][1] as Error).message).toBe(
      'Diagnostics IndexedDB open blocked'
    );

    const thrownStore = await loadStore();
    const thrownSink = vi.fn();
    thrownStore.store.setFallbackConsoleError(thrownSink);
    const thrown = new Error('open threw at once');
    vi.stubGlobal('indexedDB', {
      open: () => {
        throw thrown;
      },
    });
    await thrownStore.store.persistEntryToIdb(entry());
    expect(thrownSink.mock.calls[0][1]).toBe(thrown);
  });

  it('takes a dump and reports the database own error when it is a VersionError', async () => {
    const { probes, store } = await loadStore();
    const sink = vi.fn();
    store.setFallbackConsoleError(sink);
    vi.stubGlobal('localStorage', undefined);
    const dumps: { dbName: string; reason: string }[] = [];
    probes.registerIndexedDbOpfsDumper(async (dbName, reason) => {
      dumps.push({ dbName, reason });
    });
    const versionError = new DOMException(
      'The requested version (1) is less than the existing version (2).',
      'VersionError'
    );
    vi.stubGlobal('indexedDB', {
      open: () => {
        const req = newOpenRequest();
        req.error = versionError;
        setTimeout(() => req.onerror?.(), 0);
        return req;
      },
    });

    await store.persistEntryToIdb(entry());

    expect(dumps.length).toBe(1);
    expect(dumps[0].dbName.length).toBeGreaterThan(0);
    expect(dumps[0].reason).toBe('Diagnostics IndexedDB VersionError');
    expect(sink.mock.calls[0][1]).toBe(versionError);
  });

  it('reports a plain open error without dumping, because the database is not a version problem', async () => {
    const { probes, store } = await loadStore();
    const sink = vi.fn();
    store.setFallbackConsoleError(sink);
    vi.stubGlobal('localStorage', undefined);
    let dumpCount = 0;
    probes.registerIndexedDbOpfsDumper(async () => {
      dumpCount += 1;
    });
    const openError = new Error('the disk said no');
    vi.stubGlobal('indexedDB', {
      open: () => {
        const req = newOpenRequest();
        req.error = openError;
        setTimeout(() => req.onerror?.(), 0);
        return req;
      },
    });

    await store.persistEntryToIdb(entry());

    expect(dumpCount).toBe(0);
    expect(sink.mock.calls[0][1]).toBe(openError);

    // Moved protection: late events after an open settled are ignored; a late success after a
    // blocked open closes its handle and reports the blocked error once.
    const committing = () => {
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
    };

    const lateBlocked = await loadStore();
    const lateBlockedSink = vi.fn();
    lateBlocked.store.setFallbackConsoleError(lateBlockedSink);
    const { db: blockedDb, put: blockedPut, close: blockedClose } = committing();
    vi.stubGlobal('indexedDB', {
      open: () => {
        const req = newOpenRequest();
        req.result = blockedDb;
        setTimeout(() => {
          req.onsuccess?.();
          req.onblocked?.();
        }, 0);
        return req;
      },
    });
    await lateBlocked.store.persistEntryToIdb(entry());
    expect(blockedPut).toHaveBeenCalledTimes(1);
    expect(blockedClose).toHaveBeenCalledTimes(1);
    expect(lateBlockedSink).not.toHaveBeenCalled();

    const lateError = await loadStore();
    const lateErrorSink = vi.fn();
    lateError.store.setFallbackConsoleError(lateErrorSink);
    const { db: errorDb, put: errorPut } = committing();
    vi.stubGlobal('indexedDB', {
      open: () => {
        const req = newOpenRequest();
        req.result = errorDb;
        setTimeout(() => {
          req.onsuccess?.();
          req.error = new Error('late plain open error');
          req.onerror?.();
        }, 0);
        return req;
      },
    });
    await lateError.store.persistEntryToIdb(entry());
    expect(errorPut).toHaveBeenCalledTimes(1);
    expect(lateErrorSink).not.toHaveBeenCalled();

    const lateSuccess = await loadStore();
    const lateSuccessSink = vi.fn();
    lateSuccess.store.setFallbackConsoleError(lateSuccessSink);
    const lateSuccessClose = vi.fn(() => {
      throw new Error('already closed');
    });
    vi.stubGlobal('indexedDB', {
      open: () => {
        const req = newOpenRequest();
        req.result = { close: lateSuccessClose };
        setTimeout(() => {
          req.onblocked?.();
          req.onsuccess?.();
        }, 0);
        return req;
      },
    });
    await lateSuccess.store.persistEntryToIdb(entry());
    expect(lateSuccessClose).toHaveBeenCalledTimes(1);
    expect(lateSuccessSink).toHaveBeenCalledTimes(1);
    expect((lateSuccessSink.mock.calls[0][1] as Error).message).toBe(
      'Diagnostics IndexedDB open blocked'
    );
  });
});

describe('the ring the browser does not keep', () => {
  it('answers with the in-memory entries when there is no localStorage at all', async () => {
    const { store } = await loadStore();
    vi.stubGlobal('localStorage', undefined);
    vi.stubGlobal('indexedDB', undefined);
    store.appendInMemoryDebugEntry(entry({ id: 's5b-memory-only' }));

    const rows = await store.listDiagnosticLogs();

    expect(rows.map((row) => row.id)).toEqual(['s5b-memory-only']);
  });

  it('answers empty when the saved ring cannot be read back', async () => {
    const { store } = await loadStore();
    vi.stubGlobal('localStorage', {
      getItem: () => '{not a list',
      setItem: () => {},
      removeItem: () => {},
    });
    vi.stubGlobal('indexedDB', undefined);

    const rows = await store.listDiagnosticLogs();

    expect(rows).toEqual([]);
  });
});

describe('a logger that cannot reach its own store', () => {
  function throwingDatabase(error: Error) {
    return newDatabase(() => {
      throw error;
    });
  }

  it('reports an unreadable history and still answers from the ring', async () => {
    const { store } = await loadStore();
    const sink = vi.fn();
    store.setFallbackConsoleError(sink);
    vi.stubGlobal('localStorage', undefined);
    store.appendInMemoryDebugEntry(entry({ id: 's5b-survivor' }));
    const database = throwingDatabase(new Error('read store closed'));
    vi.stubGlobal('indexedDB', { open: openingWith((req) => req.onsuccess?.(), database) });

    const rows = await store.listDiagnosticLogs();

    expect(sink.mock.calls[0][0]).toBe(
      '[crashLogger] Diagnostic history could not be read from IndexedDB'
    );
    expect(rows.map((row) => row.id)).toEqual(['s5b-survivor']);
  });

  it('reports a read the transaction refuses', async () => {
    const { store } = await loadStore();
    const sink = vi.fn();
    store.setFallbackConsoleError(sink);
    vi.stubGlobal('localStorage', undefined);
    const readError = new Error('read transaction failed');
    const database = newDatabase(() => failingTransaction(readError, 'error'));
    vi.stubGlobal('indexedDB', { open: openingWith((req) => req.onsuccess?.(), database) });

    const rows = await store.listDiagnosticLogs();

    expect(sink.mock.calls[0][1]).toBe(readError);
    expect(rows).toEqual([]);
  });

  it('reports a cursor read that errors part way through', async () => {
    const { store } = await loadStore();
    const sink = vi.fn();
    store.setFallbackConsoleError(sink);
    vi.stubGlobal('localStorage', undefined);
    const cursorError = new Error('cursor read failed');
    const cursorRequest: {
      onsuccess: (() => void) | null;
      onerror: (() => void) | null;
      error: unknown;
    } = { onsuccess: null, onerror: null, error: cursorError };
    const database = newDatabase(() => {
      // The error is queued from inside the transaction, so it fires after the read has installed
      // its own handlers on the cursor request.
      setTimeout(() => cursorRequest.onerror?.(), 0);
      return {
        oncomplete: null,
        onerror: null,
        onabort: null,
        error: null,
        objectStore: () => ({
          index: () => ({ openCursor: () => cursorRequest }),
        }),
      };
    });
    vi.stubGlobal('indexedDB', { open: openingWith((req) => req.onsuccess?.(), database) });

    const rows = await store.listDiagnosticLogs();

    expect(sink.mock.calls[0][0]).toBe(
      '[crashLogger] Diagnostic history could not be read from IndexedDB'
    );
    expect(rows).toEqual([]);
  });
});
