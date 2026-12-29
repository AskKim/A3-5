/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stores, reads, and prunes diagnostic logs, memory samples, and async error toasts on the device.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Public barrel for the offline crash handler, verbose diagnostic & memory logger, and retention
 * manager. The concerns live under `src/storage/crashLogStore/`:
 * - `shared.ts`: types, constants, storage keys, session identity and current route
 * - `selfReport.ts`: logger self-failure fallback
 * - `eventBus.ts`: in-memory debug ring and diagnostic subscribers
 * - `asyncToasts.ts`: async error toast queue and timers
 * - `config.ts`: stored diagnostic config
 * - `sanitize.ts`: log-string sanitization
 * - `memory.ts`: memory/storage sampling and pressure policy
 * - `ringBuffer.ts`: localStorage ring, emergency trace and entry normalization
 * - `idbLogHistory.ts`: IndexedDB history, persistence, pruning and clearing
 * - `lifecycle.ts`: summary, route, config update and session heartbeat
 */

export type {
  DiagnosticCategory,
  DiagnosticConfig,
  DiagnosticLogEntry,
  DiagnosticLogLevel,
  DiagnosticSummary,
  LogRetentionDays,
  MemorySample,
} from './crashLogStore/shared';
export type { AsyncErrorNotice, SessionHeartbeat } from './crashLogStore/shared';
export {
  DEFAULT_SUPPORT_EMAIL,
  SESSION_HEARTBEAT_KEY,
  MEMORY_POLL_INTERVAL_MS,
  HEARTBEAT_INTERVAL_MS,
  VERBOSE_MEMORY_HEARTBEAT_MS,
  SESSION_ID,
} from './crashLogStore/shared';
export { setFallbackConsoleError, reportLoggerSelfFailure } from './crashLogStore/selfReport';
export { appendInMemoryDebugEntry } from './crashLogStore/eventBus';
export { notifySubscribers, subscribeDiagnosticLogs } from './crashLogStore/eventBus';
export {
  getActiveAsyncErrorToasts,
  dismissAsyncErrorToast,
  subscribeAsyncErrorToasts,
  emitAsyncErrorToast,
  resetAsyncErrorToastsForTests,
} from './crashLogStore/asyncToasts';
export { sanitizeLogString } from './crashLogStore/sanitize';
export { getDiagnosticConfig } from './crashLogStore/config';
export {
  captureMemorySample,
  captureMemoryAndStorageSample,
  isMemoryLikeError,
  getLastPressureBand,
  shouldLogPressureSample,
} from './crashLogStore/memory';
export {
  shouldIgnoreConsoleDiagnosticMessage,
  normalizeStoredDiagnosticEntry,
  readEmergencySessionTrace,
  clearEmergencySessionTrace,
  writeEmergencySessionTraceSync,
  writeRingBufferSync,
} from './crashLogStore/ringBuffer';
export {
  persistEntryToIdb,
  scheduleRetentionSweep,
  pruneExpiredDiagnosticLogs,
  listDiagnosticLogs,
  clearAllDiagnosticLogs,
} from './crashLogStore/idbLogHistory';
export {
  setCurrentDiagnosticRoute,
  updateDiagnosticConfig,
  getDiagnosticSummary,
  getCurrentDiagnosticRoute,
  updateSessionHeartbeat,
} from './crashLogStore/lifecycle';
