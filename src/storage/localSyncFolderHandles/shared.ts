/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared constants, lock wrapper and read/write failure helpers for local sync storage.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared constants and helpers moved verbatim out of `src/storage/localSyncFolderHandles.ts` (R10(a));
 * submodules import from here, never from the barrel.
 */

import { withCrossTabLock as withCrossTabLockCore } from '@engine/storage/crossTabSync';
import { logDiagnosticEvent } from '../crashLogger';
import { isQuotaExceededError, reportStorageWriteFailure } from '../storageProtection';
import { scopeStorageKey } from '../storageNamespace';

export const SYNC_IDB_NAME = scopeStorageKey('pedigree_sync_v1');
export const SYNC_IDB_VERSION = 3;
export const STORE_OUTBOX = 'sync_outbox';
export const STORE_CONFLICTS = 'sync_conflicts';
export const STORE_HANDLES = 'sync_handles';
export const STORE_CHECKPOINTS = 'sync_checkpoints';
/**
 * Pending operations kept. A guard far beyond any normal session: it stops an outbox that never
 * drains from growing without bound, and the trim is reported through diagnostics when it happens.
 */
export const MAX_SYNC_OUTBOX_OPERATIONS = 5000;
export const BACKUP_SYNC_HANDLE_KEY = 'backup_sync_folder';
export const BACKUP_SYNC_ARCHIVE_SUBDIR = 'pedigree-vault-archive';
export const BACKUP_SYNC_META_LS_KEY = scopeStorageKey('pedigree.backupSyncMeta.v1');
/** Highest logical counter per device that a written delta file already carried. */
export const SYNC_EXPORTED_COUNTERS_LS_KEY = scopeStorageKey('pedigree.syncExportedCounters.v1');
export const DEVICE_ID_LS_KEY = scopeStorageKey('pedigree_device_id_v1');
export const LOGICAL_COUNTER_LS_KEY = scopeStorageKey('pedigree_logical_counter_v1');
export const SYNC_IDB_TIMEOUT_MS = 7000;
export const SYNC_TX_ABORTED = 'Transaction aborted';
export const INVALID_DELTA_MESSAGE = 'Selected file is not a valid Pedigree delta log.';
export const BACKUP_SYNC_FOLDER_NAME = 'Backup Sync Folder';

export function reportSyncWriteFailure(err: unknown): void {
  if (isQuotaExceededError(err)) reportStorageWriteFailure('save sync state', err);
}
export const SYNC_OUTBOX_LOCK_NAME = scopeStorageKey('pedigree_sync_outbox_v1');
export function withCrossTabLock<T>(
  lockName: string,
  task: () => Promise<T>,
  options?: { timeoutMs?: number; allowUnlockedFallback?: boolean }
): Promise<T> {
  return withCrossTabLockCore(lockName, task, options);
}
/** One warning for a failed IndexedDB read, said once even when onerror and onabort both fire. */
export function createReadFailureReporter(): (message: string, error?: unknown) => void {
  let reportedFailure = false;
  return (message, error) => {
    if (reportedFailure) return;
    reportedFailure = true;
    logDiagnosticEvent({ level: 'warn', category: 'storage', message, error });
  };
}
