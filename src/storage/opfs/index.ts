/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared door to the app's private browser storage (OPFS): the lock that keeps writes in order, the backup vault list and cleanup, the quiet export check, emergency rescue dumps and a read-only storage report.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Public barrel for the OPFS namespace lock, vault index, export canary, rescue dump and inspection; callers import from here instead of the folder's internal files.
 * Concerns live under `src/storage/opfs/`:
 * - `shared.ts`: small shared helpers
 * - `pruneWarning.ts`: backup-sync prune warning state
 * - `namespaceLock.ts`: namespace lock and storage policy
 * - `vault.ts`: vault index, retention, save and import
 * - `canary.ts`: idle background export canary
 * - `rawDump.ts`: IndexedDB rescue dumps
 * - `inspection.ts`: read-only namespace inspection
 */

import type { VaultBackupMetadata } from '../../domain/backupVault';
import { registerIndexedDbOpfsDumper } from '../storageProbes';

export {
  EXPORT_CANARY_INTERVAL_MS,
  CANARY_FAILURE_COOLDOWN_MS,
  shouldRunExportCanary,
  runOpfsExportCanary,
} from './canary';

export {
  isValidIsoDateString,
  compareCreatedAtIsoDesc,
} from './shared';

export type { OpfsPruneSyncWarning } from './pruneWarning';
export {
  readOpfsPruneSyncWarning,
  clearOpfsPruneSyncWarning,
} from './pruneWarning';

export {
  withOpfsNamespaceLock,
  resolveEffectiveStoragePolicy,
  reportLostOpfsRead,
} from './namespaceLock';

export type { PrePruneOffloadHandler } from './vault';
export {
  readVaultIndex,
  writeVaultIndex,
  enforceVaultRetention,
  sweepOrphanedZeroByteVaultFilesOnBoot,
  saveOpfsVaultBackup,
  importOpfsVaultBackup,
} from './vault';

export { isVersionError } from '../storageProbes';
export type { RawStoreBatch } from './rawDump';
export type {
  OpfsNamespaceEntryInfo,
  OpfsNamespaceSummary,
  OpfsNamespacesInspectionReport,
} from './inspection';

type OpfsLazyActions = typeof import('./inspection');
const loadOpfsLazyActions = (): Promise<OpfsLazyActions> => import('./inspection');

/**
 * Dumps salvaged snapshot or raw IndexedDB object stores to OPFS `/backups/recovery-pre-reset-*.json`
 * when a schema migration or IndexedDB `VersionError` aborts before attempting any reset.
 */
export async function dumpRawRecordsToOpfsRecoveryBackup(
  params: Parameters<
    typeof import('./rawDump')['dumpRawRecordsToOpfsRecoveryBackup']
  >[0]
): Promise<VaultBackupMetadata | null> {
  const { dumpRawRecordsToOpfsRecoveryBackup: run } = await loadOpfsLazyActions();
  return run(params);
}

/**
 * Attempts a version-less `indexedDB.open(dbName)` (opening at whatever disk version exists)
 * to extract surviving object store contents into OPFS `/backups/recovery-pre-reset-*.json`
 * when a `VersionError` or `onupgradeneeded` failure happens.
 */
export async function dumpIndexedDbDatabaseToOpfs(
  dbName: string,
  reason: string
): Promise<VaultBackupMetadata | null> {
  const { dumpIndexedDbDatabaseToOpfs: run } = await loadOpfsLazyActions();
  return run(dbName, reason);
}

/**
 * Inspects `/tmp`, `/backups`, and `/cold` OPFS namespaces read-only, reporting per-file
 * byte footprints without modifying handles or locks.
 */
export async function inspectOpfsNamespaces(): Promise<import('./inspection').OpfsNamespacesInspectionReport> {
  const { inspectOpfsNamespaces: run } = await loadOpfsLazyActions();
  return run();
}

// Keep the rescue dumper registered at boot without keeping the dump code in the boot chunk.
registerIndexedDbOpfsDumper((dbName, reason) =>
  loadOpfsLazyActions().then(({ dumpIndexedDbDatabaseToOpfs: run }) => run(dbName, reason))
);
