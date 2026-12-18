// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The crash log a support reader opens — what it keeps, what it scrubs, and
 * how it tells the keeper a background save failed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual coverage for `src/storage/crashLogger.ts`: config validation, redaction and truncation,
 * the verbose-off filter, the toast queue, the unclean-exit heartbeat and the emergency trace ring
 * that `crashLoggerWritePruning.test.ts` does not exercise.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DiagnosticLogEntry } from '../../domain/supportBundle';
import {
  clearAllDiagnosticLogs,
  clearEmergencySessionTrace,
  dismissAsyncErrorToast,
  emitAsyncErrorToast,
  getActiveAsyncErrorToasts,
  getDiagnosticConfig,
  getDiagnosticSummary,
  handleUnhandledRejectionReason,
  inspectPreviousSessionUncleanExit,
  isMemoryLikeError,
  listDiagnosticLogs,
  logDiagnosticEvent,
  markCleanSessionExit,
  normalizeStoredDiagnosticEntry,
  readEmergencySessionTrace,
  resetAsyncErrorToastsForTests,
  shouldIgnoreConsoleDiagnosticMessage,
  updateDiagnosticConfig,
  writeEmergencySessionTraceSync,
} from '../crashLogger';
import { markBootStable, resetBootStableForTests } from '../bootLog';

const HEARTBEAT_KEY = 'pedigree_session_heartbeat_v1';
const EMERGENCY_KEY = 'pedigree_emergency_trace_v1';
const CONFIG_KEY = 'pedigree_diagnostic_config_v1';
const RING_KEY = 'pedigree_crash_ring_v1';

function entry(over: Partial<DiagnosticLogEntry> = {}): DiagnosticLogEntry {
  return {
    id: 'e1',
    timestampIso: new Date().toISOString(),
    timestampMs: Date.now(),
    sessionId: 'sess-test',
    level: 'error',
    category: 'runtime',
    route: 'home',
    message: 'boom',
    ...over,
  };
}

beforeEach(async () => {
  localStorage.clear();
  resetAsyncErrorToastsForTests();
  await clearAllDiagnosticLogs();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('diagnostic config — what the keeper chose', () => {
  it('falls back to a seven-day window and no recipient for a bad stored config', () => {
    localStorage.setItem(
      CONFIG_KEY,
      JSON.stringify({ verboseEnabled: 'yes', retentionDays: 5, supportEmail: 'not-an-address' })
    );

    const cfg = getDiagnosticConfig();

    expect(cfg.retentionDays).toBe(7);
    expect(cfg.supportEmail).toBe('');
    expect(cfg.verboseEnabled).toBe(true);
  });

  it('keeps a usable support address and refuses a window the app does not offer', () => {
    const saved = updateDiagnosticConfig({ supportEmail: ' help@example.com ', retentionDays: 3 });
    expect(saved.supportEmail).toBe('help@example.com');
    expect(getDiagnosticConfig().retentionDays).toBe(3);

    localStorage.setItem(CONFIG_KEY, JSON.stringify({ retentionDays: 9 }));
    expect(getDiagnosticConfig().retentionDays).toBe(7);
  });
});

describe('logDiagnosticEvent — retention, redaction and the verbose switch', () => {
  it('drops routine info when verbose logging is off but still records the error', async () => {
    updateDiagnosticConfig({ verboseEnabled: false });

    expect(
      logDiagnosticEvent({ level: 'info', category: 'runtime', message: 'routine tick' })
    ).toBeNull();
    const error = logDiagnosticEvent({ level: 'error', category: 'runtime', message: 'save failed' });
    expect(error).not.toBeNull();

    const logs = await listDiagnosticLogs();
    expect(logs.some((e) => e.message === 'save failed')).toBe(true);
    expect(logs.some((e) => e.message === 'routine tick')).toBe(false);
  });

  it('still keeps a memory entry when verbose logging is off', () => {
    updateDiagnosticConfig({ verboseEnabled: false });

    const saved = logDiagnosticEvent({
      level: 'info',
      category: 'memory',
      message: 'memory snapshot',
    });

    expect(saved).not.toBeNull();
    expect(saved?.category).toBe('memory');
  });

  it('scrubs an embedded base64 image and truncates an oversized message', async () => {
    const payload = `data:image/png;base64,${'A'.repeat(140)}`;
    logDiagnosticEvent({ level: 'error', category: 'runtime', message: `Boom ${payload}` });
    logDiagnosticEvent({ level: 'error', category: 'runtime', message: 'x'.repeat(700) });

    const logs = await listDiagnosticLogs();
    const scrubbed = logs.find((e) => e.message.startsWith('Boom '));
    expect(scrubbed?.message).toContain('[image-data-uri omitted]');
    expect(scrubbed?.message).not.toContain('AAAAAAAAAA');
    const truncated = logs.find((e) => e.message.startsWith('xxx'));
    expect(truncated?.message.endsWith('… [truncated]')).toBe(true);
    expect(truncated?.message.length).toBeLessThan(700);
  });

  it('keeps a debug sample readable but out of the synchronous crash ring', async () => {
    const saved = logDiagnosticEvent({
      level: 'debug',
      category: 'memory',
      message: 'periodic snapshot',
    });

    expect(saved).not.toBeNull();
    expect(localStorage.getItem(RING_KEY)).toBeNull();
    const logs = await listDiagnosticLogs();
    expect(logs.some((e) => e.message === 'periodic snapshot')).toBe(true);
  });

  it('counts errors, memory warnings and crashes for the diagnostics screen', async () => {
    const summary = await getDiagnosticSummary([
      entry({ id: 'a', level: 'error', category: 'runtime' }),
      entry({ id: 'b', level: 'warn', category: 'memory' }),
      entry({ id: 'c', level: 'fatal', category: 'react' }),
      entry({ id: 'd', level: 'info', category: 'lifecycle' }),
    ]);

    expect(summary.totalEntries).toBe(4);
    expect(summary.errorCount).toBe(2);
    expect(summary.memoryWarningCount).toBe(1);
    expect(summary.crashCount).toBe(1);
  });
});

describe('stored-entry normalisation', () => {
  it('drops an entry with no id and a harmless Vite socket message', () => {
    expect(normalizeStoredDiagnosticEntry(null)).toBeNull();
    expect(normalizeStoredDiagnosticEntry(undefined)).toBeNull();
    expect(
      normalizeStoredDiagnosticEntry(
        entry({ category: 'console', message: '[vite] failed to connect to websocket' })
      )
    ).toBeNull();
    expect(shouldIgnoreConsoleDiagnosticMessage('[vite] hmr update /src/main.tsx')).toBe(false);
    expect(shouldIgnoreConsoleDiagnosticMessage('')).toBe(false);
  });

  it('reclassifies a low-heap unclean exit as a lifecycle warning', () => {
    const cleaned = normalizeStoredDiagnosticEntry(
      entry({
        category: 'memory',
        level: 'error',
        message:
          'Previous session (sess-old) terminated unexpectedly without clean pagehide (last active 2026-01-01T00:00:00.000Z, route "herd", JS heap 41%). Possible mobile OS tab suspension.',
      })
    );

    expect(cleaned?.category).toBe('lifecycle');
    expect(cleaned?.level).toBe('warn');
  });

  it('keeps a high-heap unclean exit as a memory fault', () => {
    const kept = normalizeStoredDiagnosticEntry(
      entry({
        category: 'memory',
        level: 'error',
        message:
          'Previous session (sess-old) terminated unexpectedly without clean pagehide (last active 2026-01-01T00:00:00.000Z, route "herd", JS heap 87%). Elevated JS heap.',
        details: JSON.stringify({ lastHeapPercent: 87 }),
      })
    );

    expect(kept?.category).toBe('memory');
    expect(kept?.level).toBe('error');
  });
});

describe('unclean-exit heartbeat', () => {
  it('flags the previous session when it died with a high heap and clears after a clean exit', () => {
    localStorage.setItem(
      HEARTBEAT_KEY,
      JSON.stringify({
        sessionId: 'sess-previous',
        active: true,
        startedAtMs: Date.now() - 3_600_000,
        lastAliveMs: Date.now() - 60_000,
        lastRoute: 'herd',
        lastHeapPercent: 88,
        lastHeapBytes: 900_000_000,
      })
    );

    const flagged = inspectPreviousSessionUncleanExit();
    expect(flagged?.category).toBe('memory');
    expect(flagged?.level).toBe('error');
    expect(flagged?.message).toContain('sess-previous');

    localStorage.setItem(
      HEARTBEAT_KEY,
      JSON.stringify({
        sessionId: 'sess-previous',
        active: true,
        startedAtMs: Date.now() - 3_600_000,
        lastAliveMs: Date.now() - 60_000,
        lastRoute: 'herd',
        lastHeapPercent: 30,
        lastHeapBytes: 100_000_000,
      })
    );
    expect(inspectPreviousSessionUncleanExit()?.category).toBe('lifecycle');

    markCleanSessionExit();
    expect(inspectPreviousSessionUncleanExit()).toBeNull();
  });
});

describe('async failure toasts', () => {
  it('deduplicates the same failure and drops the oldest non-sticky notice beyond two', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-10T12:00:00.000Z'));

    const first = emitAsyncErrorToast({ title: 'Backup failed', detail: 'disk', severity: 'warning' });
    expect(first).not.toBeNull();
    expect(emitAsyncErrorToast({ title: 'Backup failed', detail: 'disk', severity: 'warning' })).toBeNull();

    emitAsyncErrorToast({ title: 'Sync failed', detail: 'peer', severity: 'warning' });
    emitAsyncErrorToast({ title: 'Photo failed', detail: 'vault', severity: 'warning' });

    const active = getActiveAsyncErrorToasts();
    expect(active).toHaveLength(2);
    expect(active.map((t) => t.title)).toEqual(['Sync failed', 'Photo failed']);
  });

  it('makes an error sticky and auto-dismisses a warning after nine seconds', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-10T12:00:00.000Z'));
    // Once the workspace has painted a warning may dismiss itself; during boot it may not.
    markBootStable();

    const warning = emitAsyncErrorToast({
      title: 'Slow save',
      detail: 'retrying',
      severity: 'warning',
    });
    expect(warning?.sticky).toBe(false);
    expect(warning?.canOpenDiagnostics).toBe(false);

    const error = emitAsyncErrorToast({ title: 'Save failed', detail: 'quota', severity: 'error' });
    expect(error?.sticky).toBe(true);
    expect(error?.canOpenDiagnostics).toBe(true);

    vi.advanceTimersByTime(9_000);
    expect(getActiveAsyncErrorToasts().map((t) => t.title)).toEqual(['Save failed']);

    dismissAsyncErrorToast(error!.id);
    expect(getActiveAsyncErrorToasts()).toHaveLength(0);
    resetBootStableForTests();
  });
});

describe('unhandled rejections and the emergency trace', () => {
  it('ignores an aborted file picker but tells the keeper when storage is full', () => {
    const abort = Object.assign(new Error('The user aborted a request.'), { name: 'AbortError' });
    handleUnhandledRejectionReason(abort);
    expect(getActiveAsyncErrorToasts()).toHaveLength(0);

    const quota = Object.assign(new Error('QuotaExceededError: disk full'), {
      name: 'QuotaExceededError',
    });
    handleUnhandledRejectionReason(quota);

    const toast = getActiveAsyncErrorToasts()[0];
    expect(toast.title).toBe('Device Storage Full');
    expect(toast.canOpenBackups).toBe(true);
    expect(isMemoryLikeError(quota)).toBe(true);
  });

  it('tells the keeper a background action ran out of memory', () => {
    handleUnhandledRejectionReason(new Error('Array buffer allocation failed'));

    expect(getActiveAsyncErrorToasts()[0].title).toBe('Low Memory During Background Action');
    expect(getActiveAsyncErrorToasts()[0].detail).toBe(
      'Close other tabs, or open Settings → Device Storage, Photos & Memory and choose Compact View · 960px, then try again.'
    );
  });

  it('keeps only the five newest emergency entries and replaces a repeated id', () => {
    const store = new Map<string, string>();
    const sessionStore = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
    };

    for (let i = 0; i < 7; i += 1) {
      writeEmergencySessionTraceSync(entry({ id: `e${i}`, message: `crash ${i}` }), sessionStore);
    }
    const kept = readEmergencySessionTrace(sessionStore);
    expect(kept.map((e) => e.id)).toEqual(['e2', 'e3', 'e4', 'e5', 'e6']);

    writeEmergencySessionTraceSync(entry({ id: 'e6', message: 'crash again' }), sessionStore);
    const replaced = readEmergencySessionTrace(sessionStore);
    expect(replaced).toHaveLength(5);
    expect(replaced.filter((e) => e.id === 'e6')).toHaveLength(1);
    expect(replaced[4].message).toBe('crash again');

    clearEmergencySessionTrace(sessionStore);
    expect(store.has(EMERGENCY_KEY)).toBe(false);
  });

  it('reports that it could not keep the trace when no session storage exists', () => {
    expect(writeEmergencySessionTraceSync(entry(), null)).toBe(false);
    expect(readEmergencySessionTrace(null)).toEqual([]);
  });
});
