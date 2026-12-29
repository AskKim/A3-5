/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared diagnostic types, settings and helpers for the crash log store, plus the session identity and current route.
 * PART 2 — FOR AI / DEVELOPERS: Shared diagnostic types, constants, session identity and current route for the crash log store.
 */

import { randomHexToken } from '@engine/primitives/randomToken';
import { scopeStorageKey } from '../storageNamespace';
import type {
  DiagnosticCategory,
  DiagnosticConfig,
  DiagnosticLogEntry,
  DiagnosticLogLevel,
  DiagnosticSummary,
  LogRetentionDays,
  MemorySample,
} from '../../domain/supportBundle';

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

export const LOG_IDB_NAME = scopeStorageKey('pedigree_diagnostics_v1');
export const LOG_STORE_NAME = 'diagnostic_logs';
export const CONFIG_STORAGE_KEY = scopeStorageKey('pedigree_diagnostic_config_v1');
export const RING_STORAGE_KEY = scopeStorageKey('pedigree_crash_ring_v1');
export const EMERGENCY_SESSION_TRACE_KEY = scopeStorageKey('pedigree_emergency_trace_v1');
export const SESSION_HEARTBEAT_KEY = scopeStorageKey('pedigree_session_heartbeat_v1');

export const MAX_RING_ENTRIES = 60;
export const MAX_EMERGENCY_SESSION_ENTRIES = 5;
export const MAX_IDB_ENTRIES = 500;
/**
 * Verbose memory samples are kept in memory only. They are the highest-volume writer and the least
 * useful thing to keep: persisting them was evicting real errors from the 500-entry window.
 */
export const MAX_IN_MEMORY_DEBUG_ENTRIES = 30;
/** One pressure log per condition per cooldown; a sustained 75% heap must not log every tick. */
export const PRESSURE_LOG_COOLDOWN_MS = 10 * 60_000;
/** Writes between in-session retention prunes; see `scheduleRetentionPrune`. */
export const RETENTION_PRUNE_EVERY_N_WRITES = 25;
/** Longest support recipient the settings field will accept before trimming. */
export const MAX_SUPPORT_EMAIL_LENGTH = 120;
export const MEMORY_POLL_INTERVAL_MS = 30_000;
export const HEARTBEAT_INTERVAL_MS = 30_000;
export const VERBOSE_MEMORY_HEARTBEAT_MS = 5 * 60_000;
export const ASYNC_TOAST_DEDUPE_MS = 4500;
export const ASYNC_TOAST_AUTO_DISMISS_MS = 9000;
export const MAX_ACTIVE_ASYNC_TOASTS = 2;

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

export const DEFAULT_CONFIG: DiagnosticConfig = {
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

export const SESSION_STARTED_AT_MS = Date.now();
export const SESSION_ID = `sess-${SESSION_STARTED_AT_MS.toString(36)}-${randomHexToken(4)}`;

let currentRoute = 'boot';

export function getCurrentRoute(): string {
  return currentRoute;
}

export function setCurrentRoute(route: string): void {
  currentRoute = route;
}

export function getCutoffTimestampMs(retentionDays: number): number {
  return Date.now() - Math.max(1, retentionDays) * 86_400_000;
}
