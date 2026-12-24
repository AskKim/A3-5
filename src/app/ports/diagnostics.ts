/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Collects crashes and error messages in one place that both the screens and the crash screen can reach.
 * PART 2 — FOR AI / DEVELOPERS:
 * Diagnostics capability port.
 *
 * The error boundaries and the async-error toast host reached straight into `src/storage/crashLogger.ts`,
 * `backgroundFreezeCoordinator.ts` and `offThreadWorkerClient.ts`. Error boundaries are class components, so
 * a React context would not reach their render/catch paths; the port is therefore a module-level
 * injectable: the storage implementation is active by default, and a test (or another host shell) can
 * swap in its own with `setDiagnosticsPort` and restore it with `resetDiagnosticsPort`.
 */
import {
  clearAllDiagnosticLogs,
  dismissAsyncErrorToast,
  emitAsyncErrorToast,
  getActiveAsyncErrorToasts,
  getDiagnosticConfig,
  getDiagnosticSummary,
  isMemoryLikeError,
  listDiagnosticLogs,
  logDiagnosticEvent,
  markCleanSessionExit,
  readEmergencySessionTrace,
  recordReactCrash,
  subscribeAsyncErrorToasts,
  subscribeDiagnosticLogs,
  updateDiagnosticConfig,
  type AsyncErrorNotice,
  type DiagnosticLogEntry,
  type DiagnosticSummary,
  type LogRetentionDays,
} from '../../storage/crashLogger';
import {
  getPausedBackgroundJobs,
  resumePausedBackgroundJob,
  subscribePausedBackgroundJobs,
  type PausedBackgroundJob,
} from '../../storage/backgroundFreezeCoordinator';
import { buildSupportBundleZipOffThread } from '../../storage/offThreadWorkerClient';
import {
  bootLogAsPlainText,
  readBootLog,
  type BootLogEntry,
} from '../../storage/bootLog';

export type {
  AsyncErrorNotice,
  BootLogEntry,
  DiagnosticLogEntry,
  DiagnosticSummary,
  LogRetentionDays,
  PausedBackgroundJob,
};

/** Everything the crash surfaces need to log, summarise, export and dismiss. */
export interface DiagnosticsPort {
  recordReactCrash: typeof recordReactCrash;
  logDiagnosticEvent: typeof logDiagnosticEvent;
  getDiagnosticConfig: typeof getDiagnosticConfig;
  updateDiagnosticConfig: typeof updateDiagnosticConfig;
  subscribeDiagnosticLogs: typeof subscribeDiagnosticLogs;
  readEmergencySessionTrace: typeof readEmergencySessionTrace;
  clearAllDiagnosticLogs: typeof clearAllDiagnosticLogs;
  listDiagnosticLogs: typeof listDiagnosticLogs;
  getDiagnosticSummary: typeof getDiagnosticSummary;
  isMemoryLikeError: typeof isMemoryLikeError;
  markCleanSessionExit: typeof markCleanSessionExit;
  getActiveAsyncErrorToasts: typeof getActiveAsyncErrorToasts;
  dismissAsyncErrorToast: typeof dismissAsyncErrorToast;
  emitAsyncErrorToast: typeof emitAsyncErrorToast;
  subscribeAsyncErrorToasts: typeof subscribeAsyncErrorToasts;
  getPausedBackgroundJobs: typeof getPausedBackgroundJobs;
  resumePausedBackgroundJob: typeof resumePausedBackgroundJob;
  subscribePausedBackgroundJobs: typeof subscribePausedBackgroundJobs;
  buildSupportBundleZipOffThread: typeof buildSupportBundleZipOffThread;
  /** The boot and crash record, read through the port so a screen never imports storage itself. */
  readBootLog: typeof readBootLog;
  bootLogAsPlainText: typeof bootLogAsPlainText;
}

/** The browser implementation over the real offline log and freeze-coordinator stores. */
export const browserDiagnosticsPort: DiagnosticsPort = {
  recordReactCrash,
  emitAsyncErrorToast,
  logDiagnosticEvent,
  getDiagnosticConfig,
  updateDiagnosticConfig,
  subscribeDiagnosticLogs,
  readEmergencySessionTrace,
  clearAllDiagnosticLogs,
  listDiagnosticLogs,
  getDiagnosticSummary,
  isMemoryLikeError,
  markCleanSessionExit,
  getActiveAsyncErrorToasts,
  dismissAsyncErrorToast,
  subscribeAsyncErrorToasts,
  getPausedBackgroundJobs,
  resumePausedBackgroundJob,
  subscribePausedBackgroundJobs,
  buildSupportBundleZipOffThread,
  readBootLog,
  bootLogAsPlainText,
};

let activePort: DiagnosticsPort = browserDiagnosticsPort;

export function getDiagnosticsPort(): DiagnosticsPort {
  return activePort;
}

/** Swaps the port (tests, alternate shells). Returns the previous port for easy restoration. */
export function setDiagnosticsPort(next: DiagnosticsPort): DiagnosticsPort {
  const previous = activePort;
  activePort = next;
  return previous;
}

export function resetDiagnosticsPort(): void {
  activePort = browserDiagnosticsPort;
}
