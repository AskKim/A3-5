// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the crash log says so out loud when its own storage breaks.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Diagnostic logger self-reporting (`src/storage/__tests__/crashLoggerSelfReporting.test.ts`).
 *
 * This module is the last resort, so it cannot hand a failure to `logDiagnosticEvent` without
 * re-entering the path that just failed, and calling the intercepted `console.error` would loop
 * straight back into it. Every storage failure therefore ends in `reportLoggerSelfFailure`, which
 * writes through the binding captured before the interceptor installs, at most once per message
 * per session, and never touches the ring buffer or IndexedDB.
 *
 * Each case breaks IndexedDB the one way its catch can observe — a rejected `open` request — and
 * asserts two things together: the public function still resolves with its documented fallback
 * value (no error path may start throwing), and the failure reached the console exactly once.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearAllDiagnosticLogs,
  listDiagnosticLogs,
  logDiagnosticEvent,
  pruneExpiredDiagnosticLogs,
} from '../crashLogger';

const FALLBACK_PREFIX = '[crashLogger]';

interface StubOpenRequest {
  error: Error;
  result?: IDBDatabase;
  onsuccess: (() => void) | null;
  onerror: (() => void) | null;
  onupgradeneeded: (() => void) | null;
  onblocked: (() => void) | null;
}

/**
 * Replaces `indexedDB` with a factory whose every open request fails, which is what
 * `openLogsIdb` turns into a rejected promise — the arm each storage helper catches.
 */
function stubFailingIndexedDb(): void {
  vi.stubGlobal('indexedDB', {
    open: (): StubOpenRequest => {
      const request: StubOpenRequest = {
        error: new DOMException('the diagnostics database is unavailable', 'InvalidStateError'),
        onsuccess: null,
        onerror: null,
        onupgradeneeded: null,
        onblocked: null,
      };
      queueMicrotask(() => request.onerror?.());
      return request;
    },
  });
}

function stubQuotaFailingIndexedDb(): void {
  vi.stubGlobal('indexedDB', {
    open: (): StubOpenRequest => {
      const request: StubOpenRequest = {
        error: new DOMException('the quota has been exceeded', 'QuotaExceededError'),
        onsuccess: null,
        onerror: null,
        onupgradeneeded: null,
        onblocked: null,
      };
      queueMicrotask(() => request.onerror?.());
      return request;
    },
  });
}

function spyOnConsoleError(): ReturnType<typeof vi.spyOn> {
  return vi.spyOn(console, 'error').mockImplementation(() => undefined);
}

/** Fallback lines only — the app's own console noise is not this test's subject. */
function fallbackLines(spy: { mock: { calls: unknown[][] } }): string[] {
  return spy.mock.calls
    .map((call) => String(call[0]))
    .filter((line) => line.startsWith(FALLBACK_PREFIX));
}

async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve, 0));
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// Each fallback message is reported at most once per session, so a case must not spend another
// case's message: the stub is always removed before a read that is not the subject at hand.
describe('crashLogger self-reporting', () => {
  it('reports a failed verbose write once and never feeds the failure back into the log', async () => {
    const consoleError = spyOnConsoleError();
    stubFailingIndexedDb();

    expect(() =>
      logDiagnosticEvent({ level: 'error', category: 'runtime', message: 'first crash' })
    ).not.toThrow();
    logDiagnosticEvent({ level: 'error', category: 'runtime', message: 'second crash' });
    await settle();

    const persisted = fallbackLines(consoleError).filter((line) =>
      line.includes('could not be persisted')
    );
    // Two lost writes, one message: a permanently broken store cannot flood the console.
    expect(persisted).toHaveLength(1);

    // Recursion would land the fallback text in the log it failed to write to. Restore IndexedDB
    // first so this read cannot spend its own once-per-session fallback message.
    vi.unstubAllGlobals();
    const listed = await listDiagnosticLogs();
    expect(listed.map((entry) => entry.message)).toEqual(
      expect.arrayContaining(['first crash', 'second crash'])
    );
    expect(listed.every((entry) => !entry.message.startsWith(FALLBACK_PREFIX))).toBe(true);
  });

  it('still answers the read from the ring buffer and names the missing verbose history', async () => {
    logDiagnosticEvent({ level: 'error', category: 'runtime', message: 'kept in the ring' });
    await settle();
    stubFailingIndexedDb();
    const consoleError = spyOnConsoleError();

    const listed = await listDiagnosticLogs();

    expect(listed.map((entry) => entry.message)).toContain('kept in the ring');
    expect(
      fallbackLines(consoleError).filter((line) => line.includes('could not be read'))
    ).toHaveLength(1);
  });

  it('reports a prune that could not run instead of ignoring it', async () => {
    stubFailingIndexedDb();
    const consoleError = spyOnConsoleError();

    await expect(pruneExpiredDiagnosticLogs()).resolves.toBeUndefined();

    expect(
      fallbackLines(consoleError).filter((line) => line.includes('pruning failed'))
    ).toHaveLength(1);
  });

  it('reports a clear that could not reach IndexedDB', async () => {
    logDiagnosticEvent({ level: 'error', category: 'runtime', message: 'to be cleared' });
    await settle();
    stubFailingIndexedDb();
    const consoleError = spyOnConsoleError();

    await expect(clearAllDiagnosticLogs()).resolves.toBeUndefined();
    await settle();

    expect(
      fallbackLines(consoleError).filter((line) => line.includes('could not be cleared'))
    ).toHaveLength(1);
    expect(await listDiagnosticLogs()).toEqual([]);
  });

  it('names a full-store history loss in the crash log the keeper can read', async () => {
    spyOnConsoleError();
    stubQuotaFailingIndexedDb();

    logDiagnosticEvent({ level: 'error', category: 'storage', message: 'save Biscuit 390 failed' });
    logDiagnosticEvent({ level: 'error', category: 'storage', message: 'save backup snapshot failed' });
    await settle();

    vi.unstubAllGlobals();
    const listed = await listDiagnosticLogs();
    const lossLines = listed.filter((entry) =>
      entry.message.startsWith('Could not save the error log entry')
    );
    expect(lossLines).toHaveLength(1);
    expect(lossLines[0]).toMatchObject({
      level: 'error',
      category: 'storage',
      message:
        'Could not save the error log entry for "save Biscuit 390 failed" because browser storage is full. Free some space, or export a backup first.',
    });
  });
});
