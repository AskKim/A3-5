// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The boot wiring of the crash logger: `installGlobalCrashHandlers` is only ever called once, from
 * `src/main.tsx`, so nothing else exercises it in CI. These tests install it for real and then drive
 * the DOM the way a dying tab does — an uncaught error, a failed image, a rejected promise, a
 * `pagehide`, a visibility flip — plus the heap sampler it starts, using stubbed `performance.memory`
 * and `navigator.storage` numbers because jsdom reports neither.
 */

import 'fake-indexeddb/auto';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearAllDiagnosticLogs,
  getActiveAsyncErrorToasts,
  installGlobalCrashHandlers,
  listDiagnosticLogs,
  markCleanSessionExit,
  resetAsyncErrorToastsForTests,
  setCurrentDiagnosticRoute,
} from '../crashLogger';

const HEARTBEAT_KEY = 'pedigree_session_heartbeat_v1';

interface Heartbeat {
  sessionId: string;
  active: boolean;
  backgrounded?: boolean;
  lastRoute: string;
  lastHeapPercent: number | null;
}

function readHeartbeat(): Heartbeat | null {
  const raw = window.localStorage.getItem(HEARTBEAT_KEY);
  return raw ? (JSON.parse(raw) as Heartbeat) : null;
}

async function messages(): Promise<string[]> {
  return (await listDiagnosticLogs()).map((e) => e.message);
}

async function flush(): Promise<void> {
  for (let tick = 0; tick < 20; tick += 1) await Promise.resolve();
}

function stubHeap(usedBytes: number, limitBytes = 1_000_000_000): void {
  Object.defineProperty(performance, 'memory', {
    configurable: true,
    value: {
      usedJSHeapSize: usedBytes,
      totalJSHeapSize: usedBytes,
      jsHeapSizeLimit: limitBytes,
    },
  });
}

function stubStorage(usage: number, quota: number): void {
  Object.defineProperty(navigator, 'storage', {
    configurable: true,
    value: { estimate: async () => ({ usage, quota }) },
  });
}

function setVisibility(state: 'visible' | 'hidden'): void {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: state });
}

let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
let consoleWarnSpy: ReturnType<typeof vi.spyOn>;
let clockOffsetMs = 0;
let dateSpy: ReturnType<typeof vi.spyOn>;
const realDateNow = Date.now;

beforeAll(() => {
  // Installed before the first install() so the captured originals stay silent in test output.
  consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

beforeEach(async () => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  resetAsyncErrorToastsForTests();
  await clearAllDiagnosticLogs();
  setVisibility('visible');
  // Each test runs five minutes after the last one: the verbose memory snapshot is throttled to a
  // five minute heartbeat, so without this the second quiet sample would be swallowed.
  clockOffsetMs += 5 * 60_000;
  dateSpy = vi.spyOn(Date, 'now').mockImplementation(() => realDateNow() + clockOffsetMs);
  // Idempotent: the first call in the file installs, every later call is the early return.
  installGlobalCrashHandlers();
});

afterEach(() => {
  dateSpy.mockRestore();
});

afterAll(() => {
  markCleanSessionExit();
  vi.restoreAllMocks();
});

describe('global crash handlers', () => {
  it('installs once and announces a single session start', async () => {
    const patchedConsoleError = console.error;
    installGlobalCrashHandlers();
    expect(console.error).toBe(patchedConsoleError);

    const starts = (await messages()).filter((m) => m.startsWith('App diagnostic session started'));
    expect(starts).toHaveLength(1);

    const heartbeat = readHeartbeat();
    expect(heartbeat?.active).toBe(true);
    expect(heartbeat?.sessionId).toMatch(/^sess-/);
  });

  it('records an uncaught runtime error with its source position', async () => {
    window.dispatchEvent(
      new ErrorEvent('error', {
        message: 'Cannot read properties of undefined',
        error: new TypeError('Cannot read properties of undefined'),
        filename: 'https://app.test/assets/index.js',
        lineno: 42,
        colno: 7,
      })
    );

    const logged = (await listDiagnosticLogs()).find(
      (e) => e.message === 'Cannot read properties of undefined'
    );
    expect(logged).toMatchObject({ level: 'fatal', category: 'runtime' });
    expect(logged?.details).toContain('https://app.test/assets/index.js');
    expect(logged?.details).toContain('42');
  });

  it('records a failed resource instead of treating it as a script crash', async () => {
    const image = document.createElement('img');
    image.src = '/missing-photo.png';
    document.body.appendChild(image);

    image.dispatchEvent(new Event('error'));

    const logged = (await listDiagnosticLogs()).find((e) =>
      e.message.startsWith('Resource load error on <img>')
    );
    expect(logged?.level).toBe('error');
    expect(logged?.details).toContain('missing-photo.png');
    image.remove();
  });

  it('routes an unhandled rejection into a log entry and a toast', async () => {
    const event = new Event('unhandledrejection') as Event & { reason?: unknown };
    Object.defineProperty(event, 'reason', { value: new Error('worker blew up') });
    window.dispatchEvent(event);
    await flush();

    expect(await messages()).toContain('Unhandled Promise Rejection: Error: worker blew up');
    const toasts = getActiveAsyncErrorToasts();
    expect(toasts.some((t) => t.title === 'Background Task Did Not Finish')).toBe(true);
    const unfinished = toasts.find((t) => t.title === 'Background Task Did Not Finish');
    expect(unfinished?.detail).toBe(
      'Open Diagnostics for details, or try again.'
    );
    expect(unfinished?.detail).not.toContain('worker blew up');
  });

  it('captures console output but drops the Vite proxy noise', async () => {
    console.error('Import failed on row 12');
    console.warn('Zip worker is slow');
    console.error('[vite] failed to connect to websocket');

    expect(consoleErrorSpy).toHaveBeenCalledWith('Import failed on row 12');
    expect(consoleWarnSpy).toHaveBeenCalledWith('Zip worker is slow');

    const lines = await messages();
    expect(lines).toContain('Import failed on row 12');
    expect(lines).toContain('Zip worker is slow');
    expect(lines.some((m) => m.includes('failed to connect to websocket'))).toBe(false);
  });

  it('marks the session clean on pagehide and dirty again on resume', async () => {
    setCurrentDiagnosticRoute('/herd');
    window.dispatchEvent(new Event('pagehide'));
    expect(readHeartbeat()?.active).toBe(false);

    document.dispatchEvent(new Event('resume'));
    const heartbeat = readHeartbeat();
    expect(heartbeat?.active).toBe(true);
    expect(heartbeat?.lastRoute).toBe('/herd');
  });

  it('keeps the heartbeat active-but-backgrounded while hidden and revives it when visible', async () => {
    setVisibility('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    // Backgrounding is not a clean exit: an OS kill while hidden must still be reported.
    expect(readHeartbeat()?.active).toBe(true);
    expect(readHeartbeat()?.backgrounded).toBe(true);

    setVisibility('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(readHeartbeat()?.active).toBe(true);

    document.dispatchEvent(new Event('freeze'));
    expect(readHeartbeat()?.active).toBe(false);
  });
});

describe('memory sampling', () => {
  it('escalates critical, high, storage and spike pressure in one resume at a time', async () => {
    stubStorage(0, 0);

    stubHeap(900_000_000);
    document.dispatchEvent(new Event('resume'));
    await flush();
    expect((await messages()).some((m) => m.startsWith('Critical JS heap memory pressure'))).toBe(
      true
    );

    stubHeap(800_000_000);
    document.dispatchEvent(new Event('resume'));
    await flush();
    expect((await messages()).some((m) => m.startsWith('High JS heap memory usage'))).toBe(true);

    // A drop is not a spike, so the high storage estimate is the next thing worth reporting.
    stubHeap(500_000_000);
    stubStorage(900, 1000);
    document.dispatchEvent(new Event('resume'));
    await flush();
    expect((await messages()).some((m) => m.startsWith('Browser local storage quota high'))).toBe(
      true
    );

    // 60 MB since the last sample trips the spike guard before the storage guard can run again.
    stubHeap(560_000_000);
    document.dispatchEvent(new Event('resume'));
    await flush();
    expect((await messages()).some((m) => m.startsWith('Sudden JS heap spike'))).toBe(true);
  });

  it('reports a sustained pressure band once per cooldown instead of every tick', async () => {
    stubStorage(0, 0);
    stubHeap(800_000_000);

    const highPressure = async (): Promise<number> =>
      (await messages()).filter((m) => m.startsWith('High JS heap memory usage')).length;

    document.dispatchEvent(new Event('resume'));
    await flush();
    const firstCount = await highPressure();
    expect(firstCount).toBeGreaterThan(0);

    // Same band, same clock: the repeat is dropped rather than written again.
    document.dispatchEvent(new Event('resume'));
    await flush();
    expect(await highPressure()).toBe(firstCount);

    // Past the cooldown the sustained condition is reported again.
    clockOffsetMs += 11 * 60_000;
    document.dispatchEvent(new Event('resume'));
    await flush();
    expect(await highPressure()).toBe(firstCount + 1);
  });

  it('falls back to a verbose snapshot when every pressure guard is quiet', async () => {
    stubHeap(100_000_000);
    stubStorage(10, 1000);
    document.dispatchEvent(new Event('resume'));
    await flush();

    expect(
      (await messages()).some((m) => m.startsWith('Periodic memory & storage snapshot'))
    ).toBe(true);
  });

  it('survives a storage manager that refuses to estimate', async () => {
    stubHeap(120_000_000);
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: {
        estimate: async () => {
          throw new Error('estimate denied');
        },
      },
    });

    document.dispatchEvent(new Event('resume'));
    await flush();

    const snapshot = (await messages()).find((m) =>
      m.startsWith('Periodic memory & storage snapshot')
    );
    expect(snapshot).toMatch(/^Periodic memory & storage snapshot \(.*% storage\)$/);
  });
});
