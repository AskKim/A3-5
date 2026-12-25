/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Records crashes and memory warnings on the device, and installs global error handlers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Offline Crash Handler & Event Logger (`src/storage/crashLogger.ts`).
 * Storage/ring-buffer/IDB/toast core lives in `src/storage/crashLogStore.ts` and is re-exported here
 * so existing callers (`main.tsx`, `App.tsx`, and storage suites) keep one import path.
 */

import { generateUuid, nowIsoUtc } from '../domain/models';
import type {
  DiagnosticCategory,
  DiagnosticLogEntry,
  DiagnosticLogLevel,
} from '../domain/supportBundle';
import {
  BackgroundPausedError,
  notifyBackgroundTransition,
  notifyPageHide,
} from './backgroundFreezeCoordinator';
import {
  captureMemoryAndStorageSample,
  captureMemorySample,
  emitAsyncErrorToast,
  getCurrentDiagnosticRoute,
  getDiagnosticConfig,
  appendInMemoryDebugEntry,
  isMemoryLikeError,
  MEMORY_POLL_INTERVAL_MS,
  HEARTBEAT_INTERVAL_MS,
  notifySubscribers,
  persistEntryToIdb,
  getLastPressureBand,
  sanitizeLogString,
  scheduleRetentionSweep,
  SESSION_HEARTBEAT_KEY,
  SESSION_ID,
  setFallbackConsoleError,
  shouldIgnoreConsoleDiagnosticMessage,
  shouldLogPressureSample,
  updateSessionHeartbeat,
  VERBOSE_MEMORY_HEARTBEAT_MS,
  writeRingBufferSync,
  type SessionHeartbeat,
} from './crashLogStore';
import { getSafeLocalStorage, getSafeSessionStorage } from './storageProbes';
import { scopeStorageKey } from './storageNamespace';
import { markBootStable, recordBootEntry } from './bootLog';

export type {
  DiagnosticCategory,
  DiagnosticConfig,
  DiagnosticLogEntry,
  DiagnosticLogLevel,
  DiagnosticSummary,
  LogRetentionDays,
  MemorySample,
} from '../domain/supportBundle';

export {
  DEFAULT_SUPPORT_EMAIL,
  type AsyncErrorNotice,
  subscribeDiagnosticLogs,
  getActiveAsyncErrorToasts,
  dismissAsyncErrorToast,
  subscribeAsyncErrorToasts,
  emitAsyncErrorToast,
  resetAsyncErrorToastsForTests,
  setCurrentDiagnosticRoute,
  getDiagnosticConfig,
  updateDiagnosticConfig,
  captureMemorySample,
  isMemoryLikeError,
  shouldIgnoreConsoleDiagnosticMessage,
  normalizeStoredDiagnosticEntry,
  readEmergencySessionTrace,
  clearEmergencySessionTrace,
  writeEmergencySessionTraceSync,
  pruneExpiredDiagnosticLogs,
  listDiagnosticLogs,
  clearAllDiagnosticLogs,
  getDiagnosticSummary,
} from './crashLogStore';

let handlersInstalled = false;
let memoryIntervalId: ReturnType<typeof setInterval> | null = null;
let heartbeatIntervalId: ReturnType<typeof setInterval> | null = null;
let lastLoggedMemoryBytes: number | null = null;
let lastVerboseMemoryLogMs = 0;
let loggingConsole = false;

/** Writes one diagnostic entry, honouring retention and noise filters. */
export function logDiagnosticEvent(params: {
  level: DiagnosticLogLevel;
  category: DiagnosticCategory;
  message: string;
  error?: unknown;
  componentStack?: string;
  details?: unknown;
}): DiagnosticLogEntry | null {
  const cfg = getDiagnosticConfig();
  const isCritical =
    params.level === 'error' || params.level === 'fatal' || params.category === 'react';

  // When verbose logging is toggled off, still record errors/crashes/memory faults!
  if (!cfg.verboseEnabled && !isCritical && params.category !== 'memory') {
    return null;
  }

  let stack: string | undefined;
  if (params.error instanceof Error) {
    stack = sanitizeLogString(params.error.stack || params.error.message, 2500);
  } else if (params.error !== undefined) {
    stack = sanitizeLogString(params.error, 1500);
  }

  const allowMemoryReclassification =
    params.category !== 'react' &&
    params.category !== 'lifecycle' &&
    (params.level === 'error' || params.level === 'fatal' || params.level === 'warn');
  const memoryFaultDetected =
    allowMemoryReclassification &&
    (isMemoryLikeError(params.message) || (params.error ? isMemoryLikeError(params.error) : false));
  const category: DiagnosticCategory = memoryFaultDetected ? 'memory' : params.category;

  const entry: DiagnosticLogEntry = {
    id: generateUuid(),
    timestampIso: nowIsoUtc(),
    timestampMs: Date.now(),
    sessionId: SESSION_ID,
    level: params.level,
    category,
    route: getCurrentDiagnosticRoute(),
    message: sanitizeLogString(params.message, 600),
    stack,
    componentStack: params.componentStack
      ? sanitizeLogString(params.componentStack, 2500)
      : undefined,
    details:
      params.details !== undefined ? sanitizeLogString(params.details, 1500) : undefined,
    memory: captureMemorySample(),
  };

  if (params.level === 'debug') {
    // Verbose samples live in memory only: not the localStorage ring, not the 500-entry ledger.
    appendInMemoryDebugEntry(entry);
    notifySubscribers();
    return entry;
  }

  if (isCritical || params.level === 'warn' || params.category === 'memory') {
    writeRingBufferSync(entry);
  }

  void persistEntryToIdb(entry).then(() => {
    notifySubscribers();
  });

  if (isCritical || params.level === 'warn') {
    notifySubscribers();
  }

  return entry;
}

/** Records a React error-boundary crash. */
export function recordReactCrash(
  error: Error,
  componentStack?: string
): DiagnosticLogEntry | null {
  return logDiagnosticEvent({
    level: 'fatal',
    category: 'react',
    message: `React Render Crash: ${error.name}: ${error.message}`,
    error,
    componentStack,
    details: { memoryFault: isMemoryLikeError(error) },
  });
}

/** Marks the session as ended cleanly so the next boot is not flagged. */
export function markCleanSessionExit(): void {
  if (heartbeatIntervalId) {
    clearInterval(heartbeatIntervalId);
    heartbeatIntervalId = null;
  }
  if (memoryIntervalId) {
    clearInterval(memoryIntervalId);
    memoryIntervalId = null;
  }
  updateSessionHeartbeat(false);
  // A clean exit is not an interrupted boot (Helium 7-8).
  try {
    getSafeSessionStorage()?.removeItem(scopeStorageKey('pedigree_pending_boot_ts'));
  } catch {
    // Blocked session storage: the guard's own pagehide handler already tried.
  }
}

/** Detects a killed or crashed previous session from the heartbeat. */
export function inspectPreviousSessionUncleanExit(): DiagnosticLogEntry | null {
  const ls = getSafeLocalStorage();
  if (!ls) return null;
  try {
    const raw = ls.getItem(SESSION_HEARTBEAT_KEY);
    if (!raw) return null;
    const prev = JSON.parse(raw) as Partial<SessionHeartbeat>;
    if (prev.active && prev.sessionId && prev.sessionId !== SESSION_ID) {
      const gapMs = prev.lastAliveMs ? Math.max(0, Date.now() - prev.lastAliveMs) : 0;
      const highHeap = (prev.lastHeapPercent ?? 0) >= 70;
      const lastAliveIso = prev.lastAliveMs
        ? new Date(prev.lastAliveMs).toISOString()
        : 'unknown time';
      const reasonHint = highHeap
        ? 'Elevated JS heap — possible out-of-memory reload or mobile OS tab kill.'
        : 'Possible mobile OS tab suspension, browser reload, or iframe unmount.';
      return logDiagnosticEvent({
        level: highHeap ? 'error' : 'warn',
        category: highHeap ? 'memory' : 'lifecycle',
        message: `Previous session (${prev.sessionId}) terminated unexpectedly without clean pagehide (last active ${lastAliveIso}, route "${prev.lastRoute || 'unknown'}"${
          prev.lastHeapPercent !== null && prev.lastHeapPercent !== undefined
            ? `, JS heap ${prev.lastHeapPercent}%`
            : ''
        }). ${reasonHint}`,
        details: {
          backgrounded: Boolean(prev.backgrounded),
          previousSessionId: prev.sessionId,
          lastRoute: prev.lastRoute,
          lastHeapPercent: prev.lastHeapPercent,
          lastHeapBytes: prev.lastHeapBytes,
          downtimeMs: gapMs,
        },
      });
    }
  } catch {
    // Ignore malformed heartbeat
  }
  return null;
}

async function sampleMemoryPressure(): Promise<void> {
  const mem = await captureMemoryAndStorageSample();
  const cfg = getDiagnosticConfig();
  const used = mem.usedHeapBytes;
  const heapPct = mem.heapPercent;

  const deltaBytes =
    used !== null && lastLoggedMemoryBytes !== null ? used - lastLoggedMemoryBytes : 0;
  if (used !== null) {
    lastLoggedMemoryBytes = used;
  }

  const storagePct =
    mem.storageUsageBytes && mem.storageQuotaBytes && mem.storageQuotaBytes > 0
      ? Math.round((mem.storageUsageBytes / mem.storageQuotaBytes) * 1000) / 10
      : 0;

  const sampledAtMs = Date.now();
  if (heapPct !== null && heapPct >= 88) {
    if (!shouldLogPressureSample('heap-critical', sampledAtMs)) return;
    logDiagnosticEvent({
      level: 'error',
      category: 'memory',
      message: `Critical JS heap memory pressure (${heapPct}% of browser heap limit)`,
      details: { ...mem, deltaBytes, storagePct },
    });
    return;
  }

  if (heapPct !== null && heapPct >= 75) {
    if (!shouldLogPressureSample('heap-high', sampledAtMs)) return;
    logDiagnosticEvent({
      level: 'warn',
      category: 'memory',
      message: `High JS heap memory usage (${heapPct}% of browser heap limit)`,
      details: { ...mem, deltaBytes, storagePct },
    });
    return;
  }

  if (deltaBytes >= 45 * 1024 * 1024) {
    if (!shouldLogPressureSample('heap-spike', sampledAtMs)) return;
    logDiagnosticEvent({
      level: 'warn',
      category: 'memory',
      message: `Sudden JS heap spike (+${Math.round(deltaBytes / 1048576)} MB since last sample)`,
      details: { ...mem, deltaBytes, storagePct },
    });
    return;
  }

  if (storagePct >= 85) {
    if (!shouldLogPressureSample('storage-high', sampledAtMs)) return;
    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message: `Browser local storage quota high (${storagePct}% used)`,
      details: { ...mem, storagePct },
    });
    return;
  }

  // Recovery is an edge too: one info line when every band clears, so the log shows where a
  // pressure episode ended instead of leaving a burst of warnings dangling.
  if (getLastPressureBand() !== 'none') {
    shouldLogPressureSample('none', sampledAtMs);
    logDiagnosticEvent({
      level: 'info',
      category: 'memory',
      message: `Memory and storage pressure cleared (${heapPct !== null ? `${heapPct}% heap` : 'n/a'}, ${storagePct}% storage)`,
      details: { ...mem, storagePct },
    });
  }

  const now = Date.now();
  if (cfg.verboseEnabled && now - lastVerboseMemoryLogMs >= VERBOSE_MEMORY_HEARTBEAT_MS) {
    lastVerboseMemoryLogMs = now;
    logDiagnosticEvent({
      level: 'debug',
      category: 'memory',
      message: `Periodic memory & storage snapshot (${heapPct !== null ? `${heapPct}% heap` : 'n/a'}, ${storagePct}% storage)`,
      details: { ...mem, storagePct },
    });
  }
}

/** Classifies and logs an unhandled promise rejection. */
export function handleUnhandledRejectionReason(reason: unknown): void {
  const errName = reason && typeof reason === 'object' ? String((reason as { name?: string }).name || '') : '';
  // Skip intentional user file-picker cancellations cleanly
  if (errName === 'AbortError') {
    return;
  }

  const rawMsg =
    reason instanceof Error
      ? `${reason.name}: ${reason.message}`
      : sanitizeLogString(reason, 400);

  if (reason instanceof BackgroundPausedError || errName === 'BackgroundPausedError') {
    const pausedErr = reason as BackgroundPausedError;
    const isSeverity = Boolean(pausedErr.severityIssue);
    logDiagnosticEvent({
      level: isSeverity ? 'warn' : 'info',
      category: 'lifecycle',
      message: rawMsg,
    });
    emitAsyncErrorToast({
      title: isSeverity ? `${pausedErr.taskName} Needs Attention` : `${pausedErr.taskName} Paused`,
      detail: isSeverity
        ? `${pausedErr.severityIssue} Tap Resume when ready.`
        : 'Progress was checkpointed when the app moved to the background and will resume automatically.',
      severity: isSeverity ? 'error' : 'warning',
      sticky: isSeverity,
      category: 'lifecycle',
      canOpenDiagnostics: isSeverity,
    });
    return;
  }

  const quotaLike =
    /quotaexceeded|ns_error_dom_quota/i.test(rawMsg) ||
    errName === 'QuotaExceededError' ||
    errName === 'NS_ERROR_DOM_QUOTA_REACHED';
  const memoryLike = isMemoryLikeError(reason || rawMsg);

  logDiagnosticEvent({
    level: 'error',
    category: memoryLike ? 'memory' : quotaLike ? 'storage' : 'promise',
    message: `Unhandled Promise Rejection: ${rawMsg}`,
    error: reason,
  });

  if (quotaLike) {
    emitAsyncErrorToast({
      title: 'Device Storage Full',
      detail:
        'A background save could not fit in browser storage. Open Recovery & Backups to download a .JSON copy or free space.',
      severity: 'error',
      sticky: true,
      category: 'storage',
      canOpenDiagnostics: false,
      canOpenBackups: true,
    });
  } else if (memoryLike) {
    emitAsyncErrorToast({
      title: 'Low Memory During Background Action',
      detail:
        'Close tabs, or use Settings -> Device Storage, Photos & Memory -> Compact View · 960px.',
      severity: 'error',
      sticky: true,
      category: 'memory',
      canOpenDiagnostics: true,
    });
  } else {
    emitAsyncErrorToast({
      title: 'Background Task Did Not Finish',
      detail: 'Open Diagnostics for details, or try again.',
      severity: 'error',
      sticky: true,
      category: 'promise',
      canOpenDiagnostics: true,
    });
  }
}

/** Installs window error, rejection and pagehide handlers once. */
export function installGlobalCrashHandlers(): void {
  if (typeof window === 'undefined' || handlersInstalled) return;
  handlersInstalled = true;

  inspectPreviousSessionUncleanExit();
  updateSessionHeartbeat(true);
  scheduleRetentionSweep();

  logDiagnosticEvent({
    level: 'info',
    category: 'lifecycle',
    message: `App diagnostic session started (${SESSION_ID})`,
  });

  window.__PEDIGREE_MARK_BOOT_STABLE__ = () => {
    // The shell has painted the workspace: from here on, warnings may dismiss themselves.
    markBootStable();
  };

  // 1. Global uncaught errors & resource load errors
  window.addEventListener(
    'error',
    (event: ErrorEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && target !== (window as unknown) && 'tagName' in target) {
        const src = (target as HTMLImageElement).src || (target as HTMLScriptElement).src || '';
        logDiagnosticEvent({
          level: 'error',
          category: 'runtime',
          message: `Resource load error on <${target.tagName.toLowerCase()}>`,
          details: { src },
        });
        return;
      }

      const errObj = event.error;
      const msg = event.message || (errObj instanceof Error ? errObj.message : 'Uncaught runtime error');
      recordBootEntry({
        kind: 'crash',
        raised: 'uncaught error',
        message: msg,
        screen: getCurrentDiagnosticRoute(),
      });
      logDiagnosticEvent({
        level: 'fatal',
        category: isMemoryLikeError(errObj || msg) ? 'memory' : 'runtime',
        message: msg,
        error: errObj,
        details: {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
        },
      });
    },
    true
  );

  // 2. Unhandled Promise rejections
  window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
    handleUnhandledRejectionReason(event.reason);
  });

  // 3. Intercept console.error and console.warn safely
  const origConsoleError = console.error.bind(console);
  const origConsoleWarn = console.warn.bind(console);
  // Bind the self-reporting fallback to the pre-interception writer before swapping it out.
  setFallbackConsoleError(origConsoleError);

  console.error = (...args: unknown[]) => {
    origConsoleError(...args);
    if (loggingConsole) return;
    loggingConsole = true;
    try {
      const firstErr = args.find((a) => a instanceof Error);
      const summary = args.map((a) => sanitizeLogString(a, 300)).join(' ');
      if (shouldIgnoreConsoleDiagnosticMessage(summary)) {
        return;
      }
      logDiagnosticEvent({
        level: 'error',
        category: isMemoryLikeError(firstErr || summary) ? 'memory' : 'console',
        message: summary || 'console.error triggered',
        error: firstErr,
      });
    } finally {
      loggingConsole = false;
    }
  };

  console.warn = (...args: unknown[]) => {
    origConsoleWarn(...args);
    if (loggingConsole) return;
    loggingConsole = true;
    try {
      const summary = args.map((a) => sanitizeLogString(a, 300)).join(' ');
      if (summary && !shouldIgnoreConsoleDiagnosticMessage(summary)) {
        logDiagnosticEvent({
          level: 'warn',
          category: isMemoryLikeError(summary) ? 'memory' : 'console',
          message: summary,
        });
      }
    } finally {
      loggingConsole = false;
    }
  };

  const startVisibleWatchdogs = () => {
    if (document.visibilityState === 'hidden') return;
    scheduleRetentionSweep();
    if (!heartbeatIntervalId) {
      heartbeatIntervalId = setInterval(() => {
        if (document.visibilityState === 'visible') {
          updateSessionHeartbeat(true);
        }
      }, HEARTBEAT_INTERVAL_MS);
    }
    if (!memoryIntervalId) {
      memoryIntervalId = setInterval(() => {
        if (document.visibilityState === 'visible') {
          void sampleMemoryPressure();
        }
      }, MEMORY_POLL_INTERVAL_MS);
    }
  };

  const handleBackgroundHide = () => {
    // Backgrounding is not a clean exit: if the OS kills the hidden tab, the next boot
    // must still see an active (backgrounded) heartbeat and report the kill.
    updateSessionHeartbeat(true, true);
    notifyBackgroundTransition('hidden');
  };

  const handleCleanPageHide = () => {
    markCleanSessionExit();
    notifyPageHide();
  };

  // 4. bfcache-safe pagehide / freeze / visibilitychange lifecycle hooks (avoid beforeunload)
  window.addEventListener('pagehide', handleCleanPageHide);

  document.addEventListener('freeze', handleCleanPageHide);

  document.addEventListener('resume', () => {
    updateSessionHeartbeat(true);
    void sampleMemoryPressure();
    startVisibleWatchdogs();
    notifyBackgroundTransition('visible');
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      handleBackgroundHide();
    } else {
      updateSessionHeartbeat(true);
      void sampleMemoryPressure();
      startVisibleWatchdogs();
      notifyBackgroundTransition('visible');
    }
  });

  // 5. Start heartbeat + memory watchdog only while foregrounded
  startVisibleWatchdogs();
}
