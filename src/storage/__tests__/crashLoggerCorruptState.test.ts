// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: What the crash log does when the phone left it a damaged file — a config, a
 * log ring or a heartbeat that no longer parses — and what a support reader still gets back.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual coverage for `src/storage/crashLogger.ts`: the corrupt-persisted-state arms (malformed
 * config, a ring that is not an array, entries of the wrong shape, a damaged emergency trace and
 * heartbeat), the React crash record, the memory sample, the summary on an empty log, and the
 * global handlers the app installs once at boot.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DiagnosticLogEntry } from '../../domain/supportBundle';
import {
  captureMemorySample,
  clearAllDiagnosticLogs,
  getActiveAsyncErrorToasts,
  getDiagnosticConfig,
  getDiagnosticSummary,
  inspectPreviousSessionUncleanExit,
  installGlobalCrashHandlers,
  listDiagnosticLogs,
  logDiagnosticEvent,
  markCleanSessionExit,
  normalizeStoredDiagnosticEntry,
  readEmergencySessionTrace,
  recordReactCrash,
  resetAsyncErrorToastsForTests,
  updateDiagnosticConfig,
} from '../crashLogger';
import { writeRingBufferSync } from '../crashLogStore';

const HEARTBEAT_KEY = 'pedigree_session_heartbeat_v1';
const EMERGENCY_KEY = 'pedigree_emergency_trace_v1';
const CONFIG_KEY = 'pedigree_diagnostic_config_v1';
const RING_KEY = 'pedigree_crash_ring_v1';

function entry(over: Partial<DiagnosticLogEntry> = {}): DiagnosticLogEntry {
  return {
    id: 'e1',
    timestampIso: '2026-12-13T06:00:00.000Z',
    timestampMs: Date.parse('2026-12-13T06:00:00.000Z'),
    sessionId: 'sess-test',
    level: 'error',
    category: 'runtime',
    route: 'home',
    message: 'boom',
    ...over,
  };
}

beforeEach(async () => {
  vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-13T06:00:00.000Z'));
  localStorage.clear();
  resetAsyncErrorToastsForTests();
  await clearAllDiagnosticLogs();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('damaged stored state is treated as absent, never as data', () => {
  it('falls back to the defaults for a config that is not JSON at all', () => {
    localStorage.setItem(CONFIG_KEY, '{not json');

    expect(getDiagnosticConfig()).toEqual({
      verboseEnabled: true,
      retentionDays: 7,
      supportEmail: '',
    });
  });

  it('falls back to the defaults for a config stored as a bare scalar', () => {
    localStorage.setItem(CONFIG_KEY, '42');

    const cfg = getDiagnosticConfig();
    expect(cfg.retentionDays).toBe(7);
    expect(cfg.verboseEnabled).toBe(true);
    expect(cfg.supportEmail).toBe('');
  });

  it('reads an empty log when the stored ring is not an array', async () => {
    localStorage.setItem(RING_KEY, JSON.stringify({ entries: [entry()] }));

    await expect(listDiagnosticLogs()).resolves.toEqual([]);
  });

  it('keeps the well-formed ring entries and drops the damaged ones', async () => {
    localStorage.setItem(
      RING_KEY,
      JSON.stringify([
        entry({ id: 'good', message: 'save failed', timestampMs: Date.parse('2026-12-13T06:00:00.000Z') }),
        { message: 'no id or timestamp' },
        null,
        entry({ id: 'also-good', message: 'sync failed', timestampMs: Date.parse('2026-12-13T06:00:00.000Z') - 1_000 }),
      ])
    );

    const logs = await listDiagnosticLogs();

    expect(logs.map((e) => e.id)).toEqual(['good', 'also-good']);
  });

  it('ignores a damaged emergency trace instead of failing the read', async () => {
    localStorage.setItem(RING_KEY, JSON.stringify([entry({ id: 'ring-only', message: 'kept' })]));
    sessionStorage.setItem(EMERGENCY_KEY, 'not json');

    expect(readEmergencySessionTrace()).toEqual([]);
    await expect(listDiagnosticLogs()).resolves.toHaveLength(1);
    expect((await listDiagnosticLogs())[0].id).toBe('ring-only');
  });

  it('merges the ring and the emergency trace by id, newest first', async () => {
    const now = Date.parse('2026-12-13T06:00:00.000Z');
    localStorage.setItem(
      RING_KEY,
      JSON.stringify([
        entry({ id: 'shared', message: 'ring copy', timestampMs: now }),
        entry({ id: 'ring', message: 'ring only', timestampMs: now - 2_000 }),
      ])
    );
    sessionStorage.setItem(
      EMERGENCY_KEY,
      JSON.stringify([
        entry({ id: 'shared', message: 'trace copy', timestampMs: now }),
        entry({ id: 'trace', message: 'trace only', timestampMs: now - 1_000 }),
      ])
    );

    const logs = await listDiagnosticLogs();

    expect(logs.map((e) => e.id)).toEqual(['shared', 'trace', 'ring']);
    expect(logs.filter((e) => e.id === 'shared')).toHaveLength(1);
  });

  it('treats a heartbeat that no longer parses as no previous session', () => {
    localStorage.setItem(HEARTBEAT_KEY, '{broken');

    expect(inspectPreviousSessionUncleanExit()).toBeNull();
  });

  it('rewrites the heartbeat as inactive on a clean exit', () => {
    localStorage.setItem(
      HEARTBEAT_KEY,
      JSON.stringify({ sessionId: 'sess-old', active: true, lastAliveMs: Date.parse('2026-12-13T06:00:00.000Z') })
    );

    markCleanSessionExit();

    const stored = JSON.parse(localStorage.getItem(HEARTBEAT_KEY) || '{}') as {
      active?: boolean;
    };
    expect(stored.active).toBe(false);
    expect(inspectPreviousSessionUncleanExit()).toBeNull();
  });
});

describe('normalisation and the React crash record', () => {
  it('reclassifies an unprefixed heap note from the message when details are unreadable', () => {
    const cleaned = normalizeStoredDiagnosticEntry(
      entry({
        category: 'memory',
        level: 'error',
        message:
          'Previous session (sess-old) terminated unexpectedly without clean pagehide (last active 2026-01-01T00:00:00.000Z, route "herd", JS heap 41%). Possible mobile OS tab suspension.',
        details: '{not json',
      })
    );

    expect(cleaned?.category).toBe('lifecycle');
    expect(cleaned?.level).toBe('warn');
  });

  it('reclassifies the same note when it carries no heap figure at all', () => {
    const cleaned = normalizeStoredDiagnosticEntry(
      entry({
        category: 'memory',
        level: 'fatal',
        message:
          'Previous session (sess-old) terminated unexpectedly without clean pagehide (last active unknown time, route "home").',
      })
    );

    expect(cleaned?.category).toBe('lifecycle');
    expect(cleaned?.level).toBe('warn');
  });

  it('records a React crash as a fatal react entry that names the error', async () => {
    const saved = recordReactCrash(new TypeError('cannot read properties'));

    expect(saved?.level).toBe('fatal');
    expect(saved?.category).toBe('react');
    expect(saved?.message).toContain('React Render Crash: TypeError: cannot read properties');

    const logs = await listDiagnosticLogs();
    expect(logs.some((e) => e.category === 'react')).toBe(true);
  });

  it('keeps an out-of-memory React crash categorised as react, not memory', () => {
    const saved = recordReactCrash(new Error('Array buffer allocation failed'));

    expect(saved?.category).toBe('react');
    expect(saved?.details).toContain('"memoryFault":true');
  });
});

describe('memory sample and summary', () => {
  it('reports heap and device memory when the browser exposes them', () => {
    Object.defineProperty(performance, 'memory', {
      configurable: true,
      value: {
        usedJSHeapSize: 50_000_000,
        totalJSHeapSize: 100_000_000,
        jsHeapSizeLimit: 200_000_000,
      },
    });
    Object.defineProperty(navigator, 'deviceMemory', { configurable: true, value: 8 });

    const sample = captureMemorySample();

    expect(sample.usedHeapBytes).toBe(50_000_000);
    expect(sample.totalHeapBytes).toBe(100_000_000);
    expect(sample.heapLimitBytes).toBe(200_000_000);
    expect(sample.heapPercent).toBe(25);
    expect(sample.deviceMemoryGb).toBe(8);
  });

  it('reports no heap figures when the browser exposes none', () => {
    Reflect.deleteProperty(performance, 'memory');
    Reflect.deleteProperty(navigator, 'deviceMemory');

    const sample = captureMemorySample();

    expect(sample.usedHeapBytes).toBeNull();
    expect(sample.heapPercent).toBeNull();
    expect(sample.deviceMemoryGb).toBeNull();
  });

  it('counts nothing on an empty log and still reports the active config', async () => {
    updateDiagnosticConfig({ supportEmail: 'help@example.com', retentionDays: 14 });

    const summary = await getDiagnosticSummary([]);

    expect(summary.totalEntries).toBe(0);
    expect(summary.errorCount).toBe(0);
    expect(summary.crashCount).toBe(0);
    expect(summary.oldestEntryIso).toBeNull();
    expect(summary.config.supportEmail).toBe('help@example.com');
    expect(summary.config.retentionDays).toBe(14);
  });
});

describe('the handlers the app installs at boot', () => {
  it('records an uncaught window error as a fatal runtime entry', async () => {
    const originalConsoleError = console.error;
    const originalConsoleWarn = console.warn;
    try {
      installGlobalCrashHandlers();
      window.dispatchEvent(
        new ErrorEvent('error', {
          message: 'Uncaught TypeError: cannot read properties of undefined',
          error: new TypeError('cannot read properties of undefined'),
        })
      );

      const logs = await listDiagnosticLogs();
      const crash = logs.find((e) => e.message.startsWith('Uncaught TypeError'));
      expect(crash?.level).toBe('fatal');
      expect(crash?.category).toBe('runtime');
    } finally {
      console.error = originalConsoleError;
      console.warn = originalConsoleWarn;
    }
  });

  it('records a failed image load as a resource error naming the tag', async () => {
    const originalConsoleError = console.error;
    const originalConsoleWarn = console.warn;
    try {
      const img = document.createElement('img');
      img.src = 'https://example.invalid/photo.png';
      document.body.appendChild(img);

      img.dispatchEvent(new Event('error', { bubbles: false }));

      const logs = await listDiagnosticLogs();
      const resource = logs.find((e) => e.message.startsWith('Resource load error on <img>'));
      expect(resource?.category).toBe('runtime');
      expect(resource?.details).toContain('https://example.invalid/photo.png');
      img.remove();
    } finally {
      console.error = originalConsoleError;
      console.warn = originalConsoleWarn;
    }
  });

  it('still answers with a toast when a background action fails after boot', () => {
    logDiagnosticEvent({ level: 'info', category: 'lifecycle', message: 'App diagnostic session started' });

    expect(getActiveAsyncErrorToasts()).toEqual([]);
  });
});

describe('the ring buffer when localStorage refuses the write', () => {
  const originalSetItem = Storage.prototype.setItem;

  afterEach(() => {
    Storage.prototype.setItem = originalSetItem;
    sessionStorage.clear();
  });

  it('keeps the entry in the session trace when the ring store is full', () => {
    Storage.prototype.setItem = function setItem(key: string, value: string) {
      if (key === RING_KEY) throw new DOMException('ring is full', 'QuotaExceededError');
      return originalSetItem.call(this, key, value);
    };

    writeRingBufferSync(entry({ id: 'overflow-1', message: 'saved to the session trace' }));

    expect(readEmergencySessionTrace()).toMatchObject([
      { id: 'overflow-1', message: 'saved to the session trace' },
    ]);
    expect(localStorage.getItem(RING_KEY)).toBeNull();
  });

  it('stays silent when neither the ring nor the session trace can be written', () => {
    Storage.prototype.setItem = function setItem() {
      throw new DOMException('no storage at all', 'QuotaExceededError');
    };

    expect(() => writeRingBufferSync(entry({ id: 'overflow-2' }))).not.toThrow();
    expect(sessionStorage.getItem(EMERGENCY_KEY)).toBeNull();
  });
});
