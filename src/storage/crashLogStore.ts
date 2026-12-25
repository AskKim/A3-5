/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stores, reads, and prunes diagnostic logs, memory samples, and async error toasts on the device.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Offline Crash Handler, Verbose Diagnostic & Memory Logger, and Retention Manager.
 *
 * Captures:
 * - Uncaught window runtime errors & resource load errors
 * - Unhandled Promise rejections (async IndexedDB / SQLite / image / ZIP errors)
 * - React ErrorBoundary component crashes
 * - Memory pressure warnings (`performance.memory`, `QuotaExceededError`, Allocation failures)
 * - Unclean previous-session exits (detects Android/iOS OS tab kills or silent OOM crashes)
 * - Verbose console error/warning & key storage/backup lifecycle breadcrumbs
 *
 * Storage Guardrails:
 * - Bounded retention window (`3`, `7`, or `14` days; default `7` days) + max entry count (500)
 * - Synchronous `localStorage` ring buffer for critical/error logs so crash data survives sudden kills
 * - IndexedDB store for full verbose history with automatic pruning
 */

import { randomHexToken } from '@engine/primitives/randomToken';
import { generateUuid } from '../domain/models';
import type {
  DiagnosticCategory,
  DiagnosticConfig,
  DiagnosticLogEntry,
  DiagnosticLogLevel,
  DiagnosticSummary,
  LogRetentionDays,
  MemorySample,
} from '../domain/supportBundle';

import {
  getSafeIndexedDb,
  getSafeLocalStorage,
  getSafeSessionStorage,
  getSafeStorageManager,
  isQuotaExceededError,
  trackActiveIdbConnection,
  isVersionError,
  triggerIndexedDbOpfsDump,
} from './storageProbes';
import { runTrackedTx } from '@engine/storage/trackedTransaction';
import { scopeStorageKey } from './storageNamespace';
import { isBootStable, recordBootEntry } from './bootLog';

/** Diagnostic types re-exported for screens that only need the types. */
export type {
  DiagnosticCategory,
  DiagnosticConfig,
  DiagnosticLogEntry,
  DiagnosticLogLevel,
  DiagnosticSummary,
  LogRetentionDays,
  MemorySample,
};

/**
 * Support address shown in diagnostics. Deliberately empty: the address is a framework/hosting
 * concern and no working one exists yet, so the mail draft opens with an empty recipient and the
 * user adds the address they were given (or sends the bundle themselves).
 */
export const DEFAULT_SUPPORT_EMAIL = '';

const LOG_IDB_NAME = scopeStorageKey('pedigree_diagnostics_v1');
const LOG_STORE_NAME = 'diagnostic_logs';
const CONFIG_STORAGE_KEY = scopeStorageKey('pedigree_diagnostic_config_v1');
const RING_STORAGE_KEY = scopeStorageKey('pedigree_crash_ring_v1');
const EMERGENCY_SESSION_TRACE_KEY = scopeStorageKey('pedigree_emergency_trace_v1');
export const SESSION_HEARTBEAT_KEY = scopeStorageKey('pedigree_session_heartbeat_v1');

const MAX_RING_ENTRIES = 60;
const MAX_EMERGENCY_SESSION_ENTRIES = 5;
const MAX_IDB_ENTRIES = 500;
/**
 * Verbose memory samples are kept in memory only. They are the highest-volume writer and the least
 * useful thing to keep: persisting them was evicting real errors from the 500-entry window.
 */
export const MAX_IN_MEMORY_DEBUG_ENTRIES = 30;
/** One pressure log per condition per cooldown; a sustained 75% heap must not log every tick. */
const PRESSURE_LOG_COOLDOWN_MS = 10 * 60_000;
/** Writes between in-session retention prunes; see `scheduleRetentionPrune`. */
const RETENTION_PRUNE_EVERY_N_WRITES = 25;
/** Longest support recipient the settings field will accept before trimming. */
const MAX_SUPPORT_EMAIL_LENGTH = 120;
export const MEMORY_POLL_INTERVAL_MS = 30_000;
export const HEARTBEAT_INTERVAL_MS = 30_000;
export const VERBOSE_MEMORY_HEARTBEAT_MS = 5 * 60_000;
const ASYNC_TOAST_DEDUPE_MS = 4500;
const ASYNC_TOAST_AUTO_DISMISS_MS = 9000;
const MAX_ACTIVE_ASYNC_TOASTS = 2;

/** One toast-worthy async failure. */
export interface AsyncErrorNotice {
  id: string;
  timestampMs: number;
  title: string;
  detail: string;
  severity: 'warning' | 'error';
  sticky: boolean;
  category: DiagnosticCategory;
  canOpenDiagnostics?: boolean;
  canOpenBackups?: boolean;
  actionLabel?: string;
  actionJobId?: string;
}

const DEFAULT_CONFIG: DiagnosticConfig = {
  verboseEnabled: true,
  retentionDays: 7,
  supportEmail: DEFAULT_SUPPORT_EMAIL,
};

export interface SessionHeartbeat {
  sessionId: string;
  active: boolean;
  /** True when last seen backgrounded: a later kill is still an unclean exit, not a clean one. */
  backgrounded?: boolean;
  startedAtMs: number;
  lastAliveMs: number;
  lastRoute: string;
  lastHeapPercent: number | null;
  lastHeapBytes: number | null;
}

const SESSION_STARTED_AT_MS = Date.now();
export const SESSION_ID = `sess-${SESSION_STARTED_AT_MS.toString(36)}-${randomHexToken(4)}`;

let currentRoute = 'boot';
let writesSinceRetentionPrune = 0;

/**
 * Last-resort writer for this module's own storage failures.
 *
 * `installGlobalCrashHandlers` replaces `console.error` with an interceptor that writes back into
 * `logDiagnosticEvent`, so the persistence catches below cannot call `console.error` themselves: a
 * failing IndexedDB write would re-enter the path that just failed and, while the store stays
 * broken, loop. The fallback is therefore the binding captured immediately before that
 * interception installs (or whatever `console.error` is when handlers never install at all, as in
 * tests and non-DOM contexts), `reportingFallback` covers a console that itself throws, and each
 * message is reported at most once per session so a permanently broken store cannot flood the
 * console. It never writes to the ring buffer or to IndexedDB.
 */
let fallbackConsoleError: ((...args: unknown[]) => void) | null = null;
let reportingFallback = false;
const reportedSelfFailures = new Set<string>();
let quotaHistoryLossNoted = false;

export function setFallbackConsoleError(fn: ((...args: unknown[]) => void) | null): void {
  fallbackConsoleError = fn;
}

export function reportLoggerSelfFailure(message: string, error?: unknown): void {
  if (reportingFallback || reportedSelfFailures.has(message)) return;
  reportedSelfFailures.add(message);
  reportingFallback = true;
  try {
    const write =
      fallbackConsoleError ??
      (typeof console !== 'undefined' && typeof console.error === 'function'
        ? console.error.bind(console)
        : null);
    if (!write) return;
    if (error === undefined) {
      write(`[crashLogger] ${message}`);
    } else {
      write(`[crashLogger] ${message}`, error);
    }
  } catch {
    // A console that throws leaves nowhere left to report; never let this become the crash.
  } finally {
    reportingFallback = false;
  }
}
let retentionPruneInFlight = false;
type MemoryPressureBand = 'none' | 'heap-high' | 'heap-critical' | 'heap-spike' | 'storage-high';
let lastPressureBand: MemoryPressureBand = 'none';
export function getLastPressureBand(): MemoryPressureBand {
  return lastPressureBand;
}
let lastPressureLoggedMs = 0;
let retentionSweepInFlight = false;
const inMemoryDebugEntries: DiagnosticLogEntry[] = [];

/** Adds one debug entry to the in-memory ring, capped at the newest MAX_IN_MEMORY_DEBUG_ENTRIES. */
export function appendInMemoryDebugEntry(entry: DiagnosticLogEntry): void {
  inMemoryDebugEntries.push(entry);
  while (inMemoryDebugEntries.length > MAX_IN_MEMORY_DEBUG_ENTRIES) {
    inMemoryDebugEntries.shift();
  }
}

/** A copy of the in-memory debug entries, so callers cannot mutate the shared ring. */
export function getInMemoryDebugEntries(): DiagnosticLogEntry[] {
  return [...inMemoryDebugEntries];
}

const subscribers = new Set<() => void>();
const asyncToastSubscribers = new Set<(notices: AsyncErrorNotice[]) => void>();
let activeAsyncToasts: AsyncErrorNotice[] = [];
const asyncToastTimers = new Map<string, ReturnType<typeof setTimeout>>();
const lastToastBySignature = new Map<string, number>();

export function notifySubscribers(): void {
  for (const cb of subscribers) {
    try {
      cb();
    } catch {
      // Never let a diagnostic subscriber crash logging
    }
  }
}

/** Notifies after new diagnostic entries are written. */
export function subscribeDiagnosticLogs(callback: () => void): () => void {
  subscribers.add(callback);
  return () => {
    subscribers.delete(callback);
  };
}

function notifyAsyncToastSubscribers(): void {
  const snapshot = [...activeAsyncToasts];
  for (const cb of asyncToastSubscribers) {
    try {
      cb(snapshot);
    } catch {
      // Never let UI subscriber crash error toast emitter
    }
  }
}

/** Current async error toasts, newest first. */
export function getActiveAsyncErrorToasts(): AsyncErrorNotice[] {
  return [...activeAsyncToasts];
}

/** Dismisses one async error toast. */
export function dismissAsyncErrorToast(id: string): void {
  const timer = asyncToastTimers.get(id);
  if (timer !== undefined) {
    clearTimeout(timer);
    asyncToastTimers.delete(id);
  }
  const next = activeAsyncToasts.filter((t) => t.id !== id);
  if (next.length !== activeAsyncToasts.length) {
    activeAsyncToasts = next;
    notifyAsyncToastSubscribers();
  }
}

/** Notifies when the async error toast list changes. */
export function subscribeAsyncErrorToasts(
  callback: (notices: AsyncErrorNotice[]) => void
): () => void {
  asyncToastSubscribers.add(callback);
  try {
    callback([...activeAsyncToasts]);
  } catch {
    // Ignore initial callback error
  }
  return () => {
    asyncToastSubscribers.delete(callback);
  };
}

/**
 * Emits a deduplicated, memory-bounded UI notice for uncaught async errors or paused background work.
 * Minor warnings auto-dismiss after 9s; severity issues (storage/quota/memory/write failure) remain
 * sticky until dismissed.
 */
export function emitAsyncErrorToast(params: {
  title: string;
  detail: string;
  severity: 'warning' | 'error';
  sticky?: boolean;
  category?: DiagnosticCategory;
  canOpenDiagnostics?: boolean;
  canOpenBackups?: boolean;
  actionLabel?: string;
  actionJobId?: string;
}): AsyncErrorNotice | null {
  const cleanTitle = sanitizeLogString(params.title, 120);
  const cleanDetail = sanitizeLogString(params.detail, 260);
  const signature = `${params.severity}|${cleanTitle}|${cleanDetail}`.toLowerCase();
  const now = Date.now();

  const lastShown = lastToastBySignature.get(signature);
  if (lastShown !== undefined && now - lastShown < ASYNC_TOAST_DEDUPE_MS) {
    return null;
  }
  lastToastBySignature.set(signature, now);
  if (lastToastBySignature.size > 32) {
    // Keep signature map tightly bounded
    const oldestKey = lastToastBySignature.keys().next().value;
    if (oldestKey !== undefined) {
      lastToastBySignature.delete(oldestKey);
    }
  }

  // Nothing raised while the app is still opening may auto-vanish: before the workspace has
  // painted, a keeper cannot read a toast that dismisses itself in nine seconds. It also goes into
  // the boot record, because the toast is the only place some failures are ever reported.
  const bootInProgress = !isBootStable();
  const sticky = params.sticky ?? (params.severity === 'error' || bootInProgress);
  if (bootInProgress) {
    recordBootEntry({
      kind: 'notice',
      raised: params.title,
      message: params.detail,
      screen: currentRoute,
    });
  }
  const notice: AsyncErrorNotice = {
    id: generateUuid(),
    timestampMs: now,
    title: cleanTitle,
    detail: cleanDetail,
    severity: params.severity,
    sticky,
    category: params.category || 'promise',
    canOpenDiagnostics: params.canOpenDiagnostics ?? params.severity === 'error',
    canOpenBackups: params.canOpenBackups ?? false,
    actionLabel: params.actionLabel,
    actionJobId: params.actionJobId,
  };

  while (activeAsyncToasts.length >= MAX_ACTIVE_ASYNC_TOASTS) {
    // Drop oldest non-sticky notice first, otherwise oldest notice
    const nonStickyIdx = activeAsyncToasts.findIndex((t) => !t.sticky);
    const dropIdx = nonStickyIdx >= 0 ? nonStickyIdx : 0;
    const [dropped] = activeAsyncToasts.splice(dropIdx, 1);
    if (dropped) {
      const oldTimer = asyncToastTimers.get(dropped.id);
      if (oldTimer !== undefined) {
        clearTimeout(oldTimer);
        asyncToastTimers.delete(dropped.id);
      }
    }
  }

  activeAsyncToasts = [...activeAsyncToasts, notice];
  if (!sticky) {
    const timer = setTimeout(() => {
      asyncToastTimers.delete(notice.id);
      dismissAsyncErrorToast(notice.id);
    }, ASYNC_TOAST_AUTO_DISMISS_MS);
    asyncToastTimers.set(notice.id, timer);
  }
  notifyAsyncToastSubscribers();
  return notice;
}

/** Clears toast state between tests. */
export function resetAsyncErrorToastsForTests(): void {
  for (const timer of asyncToastTimers.values()) {
    clearTimeout(timer);
  }
  asyncToastTimers.clear();
  lastToastBySignature.clear();
  activeAsyncToasts = [];
  notifyAsyncToastSubscribers();
}

/** Records the active route on subsequent diagnostic entries. */
export function setCurrentDiagnosticRoute(route: string): void {
  currentRoute = route || 'unknown';
  const hidden =
    typeof document !== 'undefined' && document.visibilityState === 'hidden';
  updateSessionHeartbeat(true, hidden);
}

/** Reads the stored diagnostic config, falling back to defaults. */
export function getDiagnosticConfig(): DiagnosticConfig {
  const ls = getSafeLocalStorage();
  if (!ls) return { ...DEFAULT_CONFIG };
  try {
    const raw = ls.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CONFIG };
    const parsed = JSON.parse(raw) as Partial<DiagnosticConfig>;
    const days = parsed.retentionDays === 3 || parsed.retentionDays === 7 || parsed.retentionDays === 14
      ? parsed.retentionDays
      : DEFAULT_CONFIG.retentionDays;
    return {
      verboseEnabled: parsed.verboseEnabled !== false,
      retentionDays: days,
      supportEmail: normalizeSupportEmail(parsed.supportEmail),
    };
  } catch {
    // Absence is the answer: unreadable crash-logger config falls back to defaults.
    return { ...DEFAULT_CONFIG };
  }
}

/** Patches and persists the diagnostic config. */
export function updateDiagnosticConfig(patch: Partial<DiagnosticConfig>): DiagnosticConfig {
  const next: DiagnosticConfig = {
    ...getDiagnosticConfig(),
    ...patch,
  };
  next.supportEmail = normalizeSupportEmail(next.supportEmail);
  if (next.retentionDays !== 3 && next.retentionDays !== 7 && next.retentionDays !== 14) {
    next.retentionDays = 7;
  }
  const ls = getSafeLocalStorage();
  if (ls) {
    try {
      ls.setItem(CONFIG_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota issue while saving config
    }
  }
  void pruneExpiredDiagnosticLogs();
  notifySubscribers();
  return next;
}

/**
 * Keeps the support recipient a single usable address, or nothing at all.
 *
 * The default stays empty while no support address exists (see `DEFAULT_SUPPORT_EMAIL`), so the
 * draft opens unaddressed; once the user types the address they were given it is persisted here
 * rather than edited into the code.
 */
function normalizeSupportEmail(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().replace(/\s+/g, '');
  if (!trimmed || trimmed.length > MAX_SUPPORT_EMAIL_LENGTH) return '';
  return trimmed.includes('@') ? trimmed : '';
}

export function sanitizeLogString(raw: unknown, maxLen: number): string {
  let str: string;
  if (typeof raw === 'string') {
    str = raw;
  } else if (raw instanceof Error) {
    str = `${raw.name}: ${raw.message}`;
  } else {
    try {
      str = JSON.stringify(raw);
    } catch {
      // Fallback: unserializable log value falls back to String() without logging.
      str = String(raw ?? '');
    }
  }
  // Scrub large base64 data URIs so logs never cause memory bloat
  str = str.replace(/data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]{80,}/g, '[image-data-uri omitted]');
  if (str.length > maxLen) {
    return `${str.slice(0, maxLen)}… [truncated]`;
  }
  return str;
}

/** Samples JS heap and storage estimates when the browser exposes them. */
export function captureMemorySample(): MemorySample {
  const perfMem =
    typeof performance !== 'undefined'
      ? (performance as Performance & {
          memory?: {
            usedJSHeapSize?: number;
            totalJSHeapSize?: number;
            jsHeapSizeLimit?: number;
          };
        }).memory
      : undefined;

  const usedHeapBytes =
    perfMem && typeof perfMem.usedJSHeapSize === 'number' ? perfMem.usedJSHeapSize : null;
  const totalHeapBytes =
    perfMem && typeof perfMem.totalJSHeapSize === 'number' ? perfMem.totalJSHeapSize : null;
  const heapLimitBytes =
    perfMem && typeof perfMem.jsHeapSizeLimit === 'number' ? perfMem.jsHeapSizeLimit : null;
  const heapPercent =
    usedHeapBytes !== null && heapLimitBytes && heapLimitBytes > 0
      ? Math.round((usedHeapBytes / heapLimitBytes) * 1000) / 10
      : null;

  const nav =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { deviceMemory?: number })
      : undefined;
  const deviceMemoryGb = nav && typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null;

  return {
    usedHeapBytes,
    totalHeapBytes,
    heapLimitBytes,
    heapPercent,
    deviceMemoryGb,
  };
}

/** Memory sample plus origin storage usage and quota. */
export async function captureMemoryAndStorageSample(): Promise<MemorySample> {
  const base = captureMemorySample();
  const storage = getSafeStorageManager();
  if (storage && typeof storage.estimate === 'function') {
    try {
      const est = await storage.estimate();
      base.storageUsageBytes = Number(est.usage) || 0;
      base.storageQuotaBytes = Number(est.quota) || 0;
    } catch {
      // Ignore storage estimate failures
    }
  }
  return base;
}

/** True for quota, allocation and out-of-memory failures. */
export function isMemoryLikeError(errOrMessage: unknown): boolean {
  const text =
    errOrMessage instanceof Error
      ? `${errOrMessage.name} ${errOrMessage.message}`
      : String(errOrMessage ?? '');
  // OOM/allocation-specific only: bare "memory" and every RangeError mislabelled ordinary bugs.
  return /out of memory|\boom\b|allocation failed|array buffer allocation|cannot allocate|insufficient memory|low memory|memory limit|quotaexceeded|ns_error_dom_quota/i.test(
    text
  );
}

function getCutoffTimestampMs(retentionDays: number): number {
  return Date.now() - Math.max(1, retentionDays) * 86_400_000;
}

/**
 * Decides whether one memory/storage pressure sample is worth a log entry. A band change always is
 * (an escalation is the signal); a repeat waits for the cooldown so a device parked at 76% heap
 * logs twice an hour instead of twice a minute.
 */
export function shouldLogPressureSample(band: MemoryPressureBand, nowMs: number): boolean {
  const changedBand = band !== lastPressureBand;
  const cooledDown = nowMs - lastPressureLoggedMs >= PRESSURE_LOG_COOLDOWN_MS;
  lastPressureBand = band;
  if (!changedBand && !cooledDown) return false;
  lastPressureLoggedMs = nowMs;
  return true;
}

export function scheduleRetentionSweep(): void {
  if (retentionSweepInFlight) return;
  retentionSweepInFlight = true;
  void pruneExpiredDiagnosticLogs().finally(() => {
    retentionSweepInFlight = false;
  });
}

/** Filters noisy console messages that are not worth retaining. */
export function shouldIgnoreConsoleDiagnosticMessage(message: string): boolean {
  const trimmed = String(message || '').trim();
  if (!trimmed) return false;
  // Vite dev-client logs harmless WebSocket messages when HMR/WS is disabled behind an HTTP preview proxy
  return /^\[vite\]\s+(?:failed to connect to websocket|server connection lost|connecting\.\.\.)/i.test(
    trimmed
  );
}

/** Validates a stored entry and drops ignored console noise. */
export function normalizeStoredDiagnosticEntry(
  entry: DiagnosticLogEntry | null | undefined
): DiagnosticLogEntry | null {
  if (!entry || typeof entry.id !== 'string' || typeof entry.timestampMs !== 'number') {
    return null;
  }
  if (entry.category === 'console' && shouldIgnoreConsoleDiagnosticMessage(entry.message)) {
    return null;
  }
  if (
    entry.category === 'memory' &&
    /^Previous session \([^)]+\) terminated unexpectedly without clean pagehide/i.test(
      entry.message || ''
    )
  ) {
    let heapPct: number | null = null;
    if (entry.details) {
      try {
        const parsed = JSON.parse(entry.details) as { lastHeapPercent?: unknown };
        if (typeof parsed.lastHeapPercent === 'number' && Number.isFinite(parsed.lastHeapPercent)) {
          heapPct = parsed.lastHeapPercent;
        }
      } catch {
        // Ignore unparseable details JSON
      }
    }
    if (heapPct === null) {
      const match = /JS heap\s+([0-9]+(?:\.[0-9]+)?)%/i.exec(entry.message || '');
      if (match) {
        heapPct = Number(match[1]);
      }
    }
    if (heapPct === null || heapPct < 70) {
      return {
        ...entry,
        category: 'lifecycle',
        level: entry.level === 'error' || entry.level === 'fatal' ? 'warn' : entry.level,
      };
    }
  }
  return entry;
}

function readRingBuffer(): DiagnosticLogEntry[] {
  const ls = getSafeLocalStorage();
  if (!ls) return [];
  try {
    const raw = ls.getItem(RING_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cutoff = getCutoffTimestampMs(getDiagnosticConfig().retentionDays);
    const normalized: DiagnosticLogEntry[] = [];
    for (const item of parsed) {
      const clean = normalizeStoredDiagnosticEntry(item as DiagnosticLogEntry);
      if (clean && clean.timestampMs >= cutoff) {
        normalized.push(clean);
      }
    }
    return normalized;
  } catch {
    // Absence is the answer: unreadable crash-log list returns empty.
    return [];
  }
}

/** Reads the synchronous session trace written before a crash. */
export function readEmergencySessionTrace(
  sessionStore: Pick<Storage, 'getItem'> | null | undefined = getSafeSessionStorage()
): DiagnosticLogEntry[] {
  if (!sessionStore) return [];
  try {
    const raw = sessionStore.getItem(EMERGENCY_SESSION_TRACE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item: unknown): item is DiagnosticLogEntry =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as { id?: unknown }).id === 'string' &&
        typeof (item as { timestampMs?: unknown }).timestampMs === 'number'
    );
  } catch {
    // Absence is the answer: unreadable emergency session trace returns empty.
    return [];
  }
}

/** Clears the emergency session trace after it is imported. */
export function clearEmergencySessionTrace(
  sessionStore: Pick<Storage, 'removeItem'> | null | undefined = getSafeSessionStorage()
): void {
  if (!sessionStore) return;
  try {
    sessionStore.removeItem(EMERGENCY_SESSION_TRACE_KEY);
  } catch {
    // Ignore
  }
}

/** Writes a compact entry synchronously so it survives a tab kill. */
export function writeEmergencySessionTraceSync(
  entry: DiagnosticLogEntry,
  sessionStore: Pick<Storage, 'getItem' | 'setItem'> | null | undefined = getSafeSessionStorage()
): boolean {
  if (!sessionStore) return false;
  const compactEntry: DiagnosticLogEntry = {
    id: entry.id,
    timestampIso: entry.timestampIso,
    timestampMs: entry.timestampMs,
    sessionId: entry.sessionId,
    level: entry.level,
    category: entry.category,
    route: entry.route,
    message: sanitizeLogString(entry.message, 240),
    stack: entry.stack ? sanitizeLogString(entry.stack, 240) : undefined,
  };
  try {
    const existing = readEmergencySessionTrace(sessionStore).filter((e) => e.id !== entry.id);
    const next = [...existing, compactEntry].slice(-MAX_EMERGENCY_SESSION_ENTRIES);
    sessionStore.setItem(EMERGENCY_SESSION_TRACE_KEY, JSON.stringify(next));
    return true;
  } catch {
    // Fallback: trimmed single-entry emergency trace when full trace exceeds quota.
    try {
      sessionStore.setItem(EMERGENCY_SESSION_TRACE_KEY, JSON.stringify([compactEntry]));
      return true;
    } catch {
      // Best-effort cleanup/fallback: sessionStorage unavailable; must not recurse into logger.
      return false;
    }
  }
}

export function writeRingBufferSync(entry: DiagnosticLogEntry): void {
  let localWriteOk = false;
  const ls = getSafeLocalStorage();
  if (ls) {
    try {
      const existing = readRingBuffer();
      const cutoff = getCutoffTimestampMs(getDiagnosticConfig().retentionDays);
      const filtered = [
        ...existing.filter((e) => e.id !== entry.id && e.timestampMs >= cutoff),
        entry,
      ].slice(-MAX_RING_ENTRIES);
      ls.setItem(RING_STORAGE_KEY, JSON.stringify(filtered));
      localWriteOk = true;
    } catch {
      // If localStorage is completely full, trim aggressively and retry once
      try {
        ls.setItem(RING_STORAGE_KEY, JSON.stringify([entry]));
        localWriteOk = true;
      } catch {
        // Best-effort mirror: localStorage failure must not recurse into crash logger.
        localWriteOk = false;
      }
    }
  }
  if (!localWriteOk) {
    writeEmergencySessionTraceSync(entry);
  }
}

function openLogsIdb(): Promise<IDBDatabase> {
  return openLogsIdbNamed(LOG_IDB_NAME);
}

function openLogsIdbNamed(dbName: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const idb = getSafeIndexedDb();
    if (!idb) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error('Diagnostics IndexedDB open timeout'));
    }, 6000);

    try {
      const req = idb.open(dbName, 1);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(LOG_STORE_NAME)) {
            const store = db.createObjectStore(LOG_STORE_NAME, { keyPath: 'id' });
            store.createIndex('timestampMs', 'timestampMs', { unique: false });
          }
        } catch (upgradeErr) {
          // Recorded via triggerIndexedDbOpfsDump and finishReject.
          triggerIndexedDbOpfsDump(
            dbName,
            'Diagnostics IndexedDB schema upgrade failed'
          );
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            reject(upgradeErr);
          }
        }
      };
      req.onblocked = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(new Error('Diagnostics IndexedDB open blocked'));
      };
      req.onsuccess = () => {
        if (settled) {
          try {
            req.result.close();
          } catch {
            // Ignore
          }
          return;
        }
        settled = true;
        clearTimeout(timer);
        resolve(req.result);
      };
      req.onerror = () => {
        const err = req.error;
        if (isVersionError(err)) {
          triggerIndexedDbOpfsDump(dbName, 'Diagnostics IndexedDB VersionError');
        }
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err);
      };
    } catch (err) {
      // Propagates IDB open error via finishReject when not already settled.
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    }
  });
}

/**
 * Names a lost diagnostic entry in the crash log the keeper can read when a full browser store
 * blocks the IndexedDB history write. The synchronous ring buffer is the readable fallback, so
 * one plain line lands in Developer -> Diagnostic & Crash Logs. Written once per session and
 * never routed through `logDiagnosticEvent`, which would re-enter the failing write.
 */
function noteQuotaHistoryLoss(entry: DiagnosticLogEntry): void {
  if (quotaHistoryLossNoted) return;
  quotaHistoryLossNoted = true;
  const subject = sanitizeLogString(entry.message, 120);
  writeRingBufferSync({
    id: generateUuid(),
    timestampIso: new Date().toISOString(),
    timestampMs: Date.now(),
    sessionId: SESSION_ID,
    level: 'error',
    category: 'storage',
    route: currentRoute,
    message: `Could not save the error log entry for "${subject}" because browser storage is full. Free some space, or export a backup first.`,
    memory: captureMemorySample(),
  });
  notifySubscribers();
}

export async function persistEntryToIdb(entry: DiagnosticLogEntry): Promise<void> {
  if (!getSafeIndexedDb()) return;
  let db: IDBDatabase | null = null;
  let untrackDb: (() => void) | null = null;
  try {
    const openedDb = await openLogsIdb();
    db = openedDb;
    untrackDb = trackActiveIdbConnection(openedDb);
    await runTrackedTx<void>(
      openedDb,
      LOG_STORE_NAME,
      'readwrite',
      (tx) => {
        tx.objectStore(LOG_STORE_NAME).put(entry);
      },
      undefined,
      {
        settleOnFailure: (error) => {
          if (isQuotaExceededError(error)) noteQuotaHistoryLoss(entry);
          reportLoggerSelfFailure('Diagnostic entry could not be persisted to IndexedDB', error);
        },
      }
    );
    scheduleRetentionPrune();
  } catch (err) {
    // The ring buffer already holds critical entries synchronously, but a verbose-only entry is
    // now lost without a word — say so instead of swallowing the failure.
    if (isQuotaExceededError(err)) noteQuotaHistoryLoss(entry);
    reportLoggerSelfFailure('Diagnostic entry could not be persisted to IndexedDB', err);
  } finally {
    untrackDb?.();
    db?.close();
  }
}

/**
 * Re-applies the retention window and entry cap while the app keeps running.
 *
 * `installGlobalCrashHandlers` prunes at boot and `updateDiagnosticConfig` prunes when the window
 * changes, but neither runs again during a long session — so before this, a store that grew past
 * the cap while the app stayed open was only trimmed on the next restart. Counting verbose-store
 * writes bounds the cost of the prune (which reads every entry) while keeping the store within
 * `RETENTION_PRUNE_EVERY_N_WRITES - 1` entries of the cap. An in-flight prune suppresses a second
 * one rather than queueing it.
 */
function scheduleRetentionPrune(): void {
  writesSinceRetentionPrune += 1;
  if (retentionPruneInFlight || writesSinceRetentionPrune < RETENTION_PRUNE_EVERY_N_WRITES) {
    return;
  }
  writesSinceRetentionPrune = 0;
  retentionPruneInFlight = true;
  void pruneExpiredDiagnosticLogs().finally(() => {
    retentionPruneInFlight = false;
  });
}

/** Enforces the retention window and entry cap. */
export async function pruneExpiredDiagnosticLogs(): Promise<void> {
  const cfg = getDiagnosticConfig();
  const cutoff = getCutoffTimestampMs(cfg.retentionDays);

  const ls = getSafeLocalStorage();
  if (ls) {
    try {
      const ring = readRingBuffer().filter((e) => e.timestampMs >= cutoff);
      ls.setItem(RING_STORAGE_KEY, JSON.stringify(ring));
    } catch {
      // Ignore
    }
  }

  if (!getSafeIndexedDb()) return;
  let db: IDBDatabase | null = null;
  let untrackDb: (() => void) | null = null;
  try {
    const openedDb = await openLogsIdb();
    db = openedDb;
    untrackDb = trackActiveIdbConnection(openedDb);
    await runTrackedTx<void>(
      openedDb,
      LOG_STORE_NAME,
      'readwrite',
      (tx) => {
        const store = tx.objectStore(LOG_STORE_NAME);
        // Walk the timestamp index and delete as we go: `getAll()` materialised every stored row,
        // stacks included, just to drop a few of them.
        const byTimestamp = store.index('timestampMs');
        const expired = byTimestamp.openCursor();
        expired.onsuccess = () => {
          const cursor = expired.result;
          if (cursor) {
            if (Number(cursor.key) < cutoff) cursor.delete();
            cursor.continue();
            return;
          }
          // Then hold the entry cap from the newest end, so one long session cannot outgrow it
          // between launches.
          let seen = 0;
          const newestFirst = byTimestamp.openCursor(null, 'prev');
          newestFirst.onsuccess = () => {
            const capCursor = newestFirst.result;
            if (!capCursor) return;
            seen += 1;
            if (seen > MAX_IDB_ENTRIES) capCursor.delete();
            capCursor.continue();
          };
        };
      },
      undefined,
      {
        settleOnFailure: (error) => reportLoggerSelfFailure('Diagnostic log pruning failed', error),
      }
    );
  } catch (err) {
    // Pruning is best-effort, but a prune that never runs is how the store outgrows its cap.
    reportLoggerSelfFailure('Diagnostic log pruning failed', err);
  } finally {
    untrackDb?.();
    db?.close();
  }
}

/** Reads stored diagnostic entries, newest first. */
export async function listDiagnosticLogs(): Promise<DiagnosticLogEntry[]> {
  const cfg = getDiagnosticConfig();
  const cutoff = getCutoffTimestampMs(cfg.retentionDays);
  const ring = readRingBuffer();
  const byId = new Map<string, DiagnosticLogEntry>();
  for (const e of ring) {
    if (e.timestampMs >= cutoff) byId.set(e.id, e);
  }

  if (getSafeIndexedDb()) {
    let db: IDBDatabase | null = null;
    let untrackDb: (() => void) | null = null;
    try {
      const openedDb = await openLogsIdb();
      db = openedDb;
      untrackDb = trackActiveIdbConnection(openedDb);
      const idbItems = await runTrackedTx<DiagnosticLogEntry[]>(
        openedDb,
        LOG_STORE_NAME,
        'readonly',
        (tx, resolve) => {
          const collected: DiagnosticLogEntry[] = [];
          // Same index walk as the prune: newest first, stopping at the entry cap, so the read never
          // materialises more rows than the store is allowed to hold.
          const req = tx
            .objectStore(LOG_STORE_NAME)
            .index('timestampMs')
            .openCursor(null, 'prev');
          req.onsuccess = () => {
            const cursor = req.result;
            if (!cursor || collected.length >= MAX_IDB_ENTRIES) {
              resolve(collected);
              return;
            }
            collected.push(cursor.value as DiagnosticLogEntry);
            cursor.continue();
          };
          req.onerror = () => {
            reportLoggerSelfFailure(
              'Diagnostic history could not be read from IndexedDB',
              req.error
            );
            resolve(collected);
          };
        },
        undefined,
        {
          settleOnFailure: (error) => {
            reportLoggerSelfFailure('Diagnostic history could not be read from IndexedDB', error);
            return [];
          },
        }
      );
      for (const e of idbItems) {
        const clean = normalizeStoredDiagnosticEntry(e);
        if (clean && clean.timestampMs >= cutoff) {
          byId.set(clean.id, clean);
        }
      }
    } catch (err) {
      // The ring buffer still answers, so the caller gets its entries — but the verbose history
      // silently just got shorter, and that is exactly the kind of loss a diagnostics screen must
      // be able to attribute.
      reportLoggerSelfFailure('Diagnostic history could not be read from IndexedDB', err);
    } finally {
      untrackDb?.();
      db?.close();
    }
  }

  for (const e of inMemoryDebugEntries) {
    if (e.timestampMs >= cutoff && !byId.has(e.id)) {
      byId.set(e.id, e);
    }
  }

  for (const e of readEmergencySessionTrace()) {
    const clean = normalizeStoredDiagnosticEntry(e);
    if (clean && clean.timestampMs >= cutoff && !byId.has(clean.id)) {
      byId.set(clean.id, clean);
    }
  }

  return Array.from(byId.values()).sort((a, b) => b.timestampMs - a.timestampMs);
}

/** Deletes every stored diagnostic entry. */
export async function clearAllDiagnosticLogs(): Promise<void> {
  inMemoryDebugEntries.length = 0;
  clearEmergencySessionTrace();
  const ls = getSafeLocalStorage();
  if (ls) {
    try {
      ls.removeItem(RING_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  if (getSafeIndexedDb()) {
    let db: IDBDatabase | null = null;
    let untrackDb: (() => void) | null = null;
    try {
      const openedDb = await openLogsIdb();
      db = openedDb;
      untrackDb = trackActiveIdbConnection(openedDb);
      await runTrackedTx<void>(
        openedDb,
        LOG_STORE_NAME,
        'readwrite',
        (tx) => {
          tx.objectStore(LOG_STORE_NAME).clear();
        },
        undefined,
        {
          settleOnFailure: (error) =>
            reportLoggerSelfFailure('Diagnostic history could not be cleared', error),
        }
      );
    } catch (err) {
      // The screen clears and re-reads, so a failed clear looks like entries that came back from
      // nowhere unless the failure itself is reported.
      reportLoggerSelfFailure('Diagnostic history could not be cleared', err);
    } finally {
      untrackDb?.();
      db?.close();
    }
  }
  notifySubscribers();
}

/** Aggregates counts, retention and memory state for the diagnostics screen. */
export async function getDiagnosticSummary(
  prefetchedEntries?: DiagnosticLogEntry[]
): Promise<DiagnosticSummary> {
  const entries = prefetchedEntries ?? (await listDiagnosticLogs());
  const cfg = getDiagnosticConfig();
  const currentMemory = await captureMemoryAndStorageSample();
  const errorCount = entries.filter((e) => e.level === 'error' || e.level === 'fatal').length;
  const memoryWarningCount = entries.filter(
    (e) => e.category === 'memory' && (e.level === 'warn' || e.level === 'error' || e.level === 'fatal')
  ).length;
  const crashCount = entries.filter(
    (e) => e.level === 'fatal' || e.category === 'react'
  ).length;

  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  const ua = nav?.userAgent || 'Unknown browser';
  const cores = nav?.hardwareConcurrency ? `${nav.hardwareConcurrency} cores` : 'unknown cores';
  const viewport =
    typeof window !== 'undefined'
      ? `${window.innerWidth}x${window.innerHeight} @${window.devicePixelRatio || 1}x`
      : 'non-DOM';

  return {
    totalEntries: entries.length,
    errorCount,
    memoryWarningCount,
    crashCount,
    oldestEntryIso: entries.length ? entries[entries.length - 1].timestampIso : null,
    newestEntryIso: entries.length ? entries[0].timestampIso : null,
    currentMemory,
    config: cfg,
    sessionId: SESSION_ID,
    userAgent: ua,
    platformInfo: `${viewport} · ${cores}${currentMemory.deviceMemoryGb ? ` · ${currentMemory.deviceMemoryGb}GB RAM` : ''}`,
  };
}

export function getCurrentDiagnosticRoute(): string {
  return currentRoute;
}

export function updateSessionHeartbeat(active: boolean, backgrounded = false): void {
  const ls = getSafeLocalStorage();
  if (!ls) return;
  try {
    const mem = captureMemorySample();
    const hb: SessionHeartbeat = {
      sessionId: SESSION_ID,
      active,
      backgrounded: active && backgrounded,
      startedAtMs: SESSION_STARTED_AT_MS,
      lastAliveMs: Date.now(),
      lastRoute: currentRoute,
      lastHeapPercent: mem.heapPercent,
      lastHeapBytes: mem.usedHeapBytes,
    };
    ls.setItem(SESSION_HEARTBEAT_KEY, JSON.stringify(hb));
  } catch {
    // Ignore storage quota / private mode
  }
}

