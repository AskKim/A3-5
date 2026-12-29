/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The app port helpers the developer console calls, gathered in one place.
 * PART 2 — FOR AI / DEVELOPERS: Local import-fan-out reducer for `DevelopmentScreen.tsx`. Re-exports
 * the same app-port names unchanged so the screen imports them from here instead of nine separate
 * modules. No logic lives here.
 */

export {
  getPausedBackgroundJobs,
  subscribePausedBackgroundJobs,
} from '../app/ports/backgroundFreezeCoordinator';
export type { PausedBackgroundJob } from '../app/ports/backgroundFreezeCoordinator';
export { getDiagnosticsPort } from '../app/ports/diagnostics';
export { detectCurrentBrowserCompatibility } from '../app/ports/deviceCapabilityDetector';
export {
  getCurrentTabId,
  loadAllSyncConflictsFromIdb,
  loadAllSyncOperationsFromIdb,
  subscribeCrossTabDbCommits,
} from '../app/ports/localSyncChannels';
export { terminateIdleArchiveWorker } from '../app/ports/offThreadWorkerClient';
export {
  flushOpfsBackupsToSyncFolder,
  getActiveOpfsHandleCount,
  getActiveTempFiles,
  inspectOpfsNamespaces,
  readOpfsPruneSyncWarning,
  readPriorUseSentinel,
  runOpfsExportCanary,
  sweepOrphanedOpfsTmpOnBoot,
} from '../app/ports/opfsStorage';
export type {
  OpfsNamespacesInspectionReport,
  OpfsPruneSyncWarning,
  PriorUseSentinel,
} from '../app/ports/opfsStorage';
export { usePwaUpdateStatus } from '../app/ports/pwaUpdateManager';
export {
  getTrackedActiveResourceCounts,
  probeBroadcastChannelSupport,
  probeLocalStorageSupport,
  getSafeSessionStorage,
  getSafeWebLocks,
} from '../app/ports/storageProbes';
export {
  isStandalonePwa,
  useConnectivityStatus,
  verifyStorageQuotaForDiagnosticAction,
} from '../app/ports/storageProtection';
export type { DiagnosticQuotaPreflightResult } from '../app/ports/storageProtection';
