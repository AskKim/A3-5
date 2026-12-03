// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The memory watchdog the crash log runs every thirty seconds: it speaks once
 * when the JS heap crosses into danger, once when it climbs, once for a sudden spike, and once more
 * when the pressure clears — but not once a minute for the same band.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual coverage for `src/storage/crashLogger.ts`. The other crash-log suites never drive the
 * memory poll: `sampleMemoryPressure` and `shouldLogPressureSample` are reached only through
 * `installGlobalCrashHandlers`' interval. This suite fakes `performance.memory` and
 * `navigator.storage.estimate`, advances the poll interval, and reads the log a support reader gets.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DiagnosticLogEntry } from '../../domain/supportBundle';

const HEAP_LIMIT_BYTES = 1_000_000_000;
const MB = 1024 * 1024;

type CrashLoggerModule = typeof import('../crashLogger');

function setHeap(usedBytes: number): void {
  Object.defineProperty(performance, 'memory', {
    configurable: true,
    value: {
      usedJSHeapSize: usedBytes,
      totalJSHeapSize: usedBytes,
      jsHeapSizeLimit: HEAP_LIMIT_BYTES,
    },
  });
}

function setStorageEstimate(usage: number, quota: number): void {
  Object.defineProperty(navigator, 'storage', {
    configurable: true,
    value: { estimate: async () => ({ usage, quota }) },
  });
}

async function boot(): Promise<CrashLoggerModule> {
  vi.resetModules();
  const mod = await import('../crashLogger');
  mod.installGlobalCrashHandlers();
  return mod;
}

async function messages(mod: CrashLoggerModule): Promise<string[]> {
  const entries: DiagnosticLogEntry[] = await mod.listDiagnosticLogs();
  return entries.map((entry) => entry.message);
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  Reflect.deleteProperty(performance, 'memory');
  Reflect.deleteProperty(navigator, 'storage');
  document.documentElement.dataset.route = 'home';
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  Reflect.deleteProperty(performance, 'memory');
  Reflect.deleteProperty(navigator, 'storage');
});

describe('the memory watchdog', () => {
  it('logs a critical heap sample once per band change', async () => {
    setHeap(Math.round(HEAP_LIMIT_BYTES * 0.9));
    const mod = await boot();

    await vi.advanceTimersByTimeAsync(30_000);
    let entries = await mod.listDiagnosticLogs();
    const critical = entries.filter((entry) => entry.message.includes('Critical JS heap memory pressure'));
    expect(critical).toHaveLength(1);
    expect(critical[0].level).toBe('error');
    expect(critical[0].category).toBe('memory');
    expect(critical[0].message).toContain('90% of browser heap limit');

    // Same band, inside the ten-minute cooldown: the log must not repeat.
    await vi.advanceTimersByTimeAsync(30_000);
    entries = await mod.listDiagnosticLogs();
    expect(entries.filter((entry) => entry.message.includes('Critical JS heap memory pressure'))).toHaveLength(1);

    // A band change is always worth a line, even inside the cooldown.
    setHeap(Math.round(HEAP_LIMIT_BYTES * 0.8));
    await vi.advanceTimersByTimeAsync(30_000);
    entries = await mod.listDiagnosticLogs();
    const high = entries.filter((entry) => entry.message.includes('High JS heap memory usage'));
    expect(high).toHaveLength(1);
    expect(high[0].level).toBe('warn');
    expect(high[0].message).toContain('80% of browser heap limit');

    // Clearing every band is an edge too: one info line closes the episode.
    setHeap(Math.round(HEAP_LIMIT_BYTES * 0.5));
    await vi.advanceTimersByTimeAsync(30_000);
    entries = await mod.listDiagnosticLogs();
    const cleared = entries.filter((entry) => entry.message.includes('Memory and storage pressure cleared'));
    expect(cleared).toHaveLength(1);
    expect(cleared[0].level).toBe('info');
    expect(cleared[0].message).toContain('50% heap');

    // Quiet band, nothing logged, and the verbose snapshot is off by default.
    const quietCount = entries.length;
    await vi.advanceTimersByTimeAsync(30_000);
    expect((await mod.listDiagnosticLogs()).length).toBe(quietCount);
  });

  it('logs a sudden heap spike with the delta against the previous sample', async () => {
    setHeap(100 * MB);
    const mod = await boot();
    await vi.advanceTimersByTimeAsync(30_000);
    // 10% of the limit: nothing to say on the first quiet sample.
    expect((await messages(mod)).some((message) => message.includes('heap spike'))).toBe(false);

    setHeap(150 * MB);
    await vi.advanceTimersByTimeAsync(30_000);
    const spike = (await mod.listDiagnosticLogs()).filter((entry) => entry.message.includes('heap spike'));
    expect(spike).toHaveLength(1);
    expect(spike[0].level).toBe('warn');
    expect(spike[0].message).toContain('+50 MB since last sample');
  });

  it('warns on a full local storage quota and closes it when storage clears', async () => {
    setHeap(10 * MB);
    setStorageEstimate(900, 1000);
    const mod = await boot();
    await vi.advanceTimersByTimeAsync(30_000);

    const storage = (await mod.listDiagnosticLogs()).filter((entry) =>
      entry.message.includes('Browser local storage quota high'),
    );
    expect(storage).toHaveLength(1);
    expect(storage[0].category).toBe('storage');
    expect(storage[0].message).toContain('90% used');

    setStorageEstimate(100, 1000);
    await vi.advanceTimersByTimeAsync(30_000);
    const cleared = (await mod.listDiagnosticLogs()).filter((entry) =>
      entry.message.includes('Memory and storage pressure cleared'),
    );
    expect(cleared).toHaveLength(1);
    expect(cleared[0].message).toContain('10% storage');
  });

  it('writes the periodic snapshot when verbose logging is on', async () => {
    setHeap(20 * MB);
    vi.resetModules();
    const mod = await import('../crashLogger');
    mod.updateDiagnosticConfig({ verboseEnabled: true });
    mod.installGlobalCrashHandlers();
    await vi.advanceTimersByTimeAsync(30_000);

    const snapshot = (await mod.listDiagnosticLogs()).filter((entry) =>
      entry.message.includes('Periodic memory & storage snapshot'),
    );
    expect(snapshot).toHaveLength(1);
    expect(snapshot[0].level).toBe('debug');
  });
});
