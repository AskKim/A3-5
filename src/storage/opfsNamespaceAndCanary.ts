/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared door to the app's private browser storage (OPFS): the lock that keeps writes in order, the backup vault list and cleanup, the quiet export check, emergency rescue dumps and a read-only storage report.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Public barrel for the OPFS namespace lock, vault index, export canary, rescue dump and inspection; callers import from here instead of the folder's internal files.
 * Concerns live under `src/storage/opfsNamespaceAndCanary/`:
 * - `shared.ts`: small shared helpers
 * - `pruneWarning.ts`: backup-sync prune warning state
 * - `namespaceLock.ts`: namespace lock and storage policy
 * - `vault.ts`: vault index, retention, save and import
 * - `canary.ts`: idle background export canary
 * - `rawDump.ts`: IndexedDB rescue dumps
 * - `inspection.ts`: read-only namespace inspection
 */

export {
  EXPORT_CANARY_INTERVAL_MS,
  CANARY_FAILURE_COOLDOWN_MS,
  shouldRunExportCanary,
  runOpfsExportCanary,
} from './opfsNamespaceAndCanary/canary';

export {
  isValidIsoDateString,
  compareCreatedAtIsoDesc,
} from './opfsNamespaceAndCanary/shared';

export type { OpfsPruneSyncWarning } from './opfsNamespaceAndCanary/pruneWarning';
export {
  readOpfsPruneSyncWarning,
  clearOpfsPruneSyncWarning,
} from './opfsNamespaceAndCanary/pruneWarning';

export {
  withOpfsNamespaceLock,
  resolveEffectiveStoragePolicy,
  reportLostOpfsRead,
} from './opfsNamespaceAndCanary/namespaceLock';

export type { PrePruneOffloadHandler } from './opfsNamespaceAndCanary/vault';
export {
  readVaultIndex,
  writeVaultIndex,
  enforceVaultRetention,
  sweepOrphanedZeroByteVaultFilesOnBoot,
  saveOpfsVaultBackup,
  importOpfsVaultBackup,
} from './opfsNamespaceAndCanary/vault';

export type { RawStoreBatch } from './opfsNamespaceAndCanary/rawDump';
export {
  dumpRawRecordsToOpfsRecoveryBackup,
  dumpIndexedDbDatabaseToOpfs,
  isVersionError,
} from './opfsNamespaceAndCanary/rawDump';

export type {
  OpfsNamespaceEntryInfo,
  OpfsNamespaceSummary,
  OpfsNamespacesInspectionReport,
} from './opfsNamespaceAndCanary/inspection';
export { inspectOpfsNamespaces } from './opfsNamespaceAndCanary/inspection';
