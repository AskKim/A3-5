/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Getting whole databases in and out of the browser — a platform export, a
 * SQLite file — without ever letting a bad file replace the live workspace silently.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Backup file transfers and platform import apply, extracted from `useWorkspaceStore`
 * (Q7 slice: backup file transfers).
 *
 * Three rules live here:
 * 1. A SQLite export is refused when the serialized database holds no animals but the live workspace
 *    does. That mismatch is the symptom of a save still in flight, and shipping an empty file over a
 *    full herd is unrecoverable.
 * 2. Every file that replaces the workspace is inspected first (`inspectSqliteRestoreBytes`) and the
 *    import writes a safety rolling backup before the adapter is asked to accept the bytes.
 * 3. A platform import merges instead of replacing: conflicts are resolved by the caller's choices,
 *    imported animals get attention flags, and the merge still takes a safety rolling backup
 *    first, because merged rows can overwrite local ones.
 *
 * The transfer functions are plain actions over ports; `useBackupFileTransfers` is the memoised
 * adapter the store spreads its shared ports into. The action bodies live in
 * `backupFileTransferUnits.ts` and `backupFileTransferUnits.ts`.
 */

import { useCallback } from 'react';
import type { AnimalPhoto } from '../../domain/models';
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import type { ConflictSelectionMap } from '../../domain/importers/conflictResolver';
import type {
  PlatformImportApplySummary,
  PlatformImportPreview,
} from '../../domain/importers/importerTypes';
import type { BackupFileTransfersDeps } from './backupFileTransferTypes';
import type { ImportBatchRollbackOutcome } from './backupFileTransferUnits';

export type {
  BackupFileTransferStoragePort,
  BackupFileTransfersDeps,
} from './backupFileTransferTypes';
export type { ImportBatchRollbackOutcome } from './backupFileTransferUnits';

type BackupFileTransferUnits = typeof import('./backupFileTransferUnits');
let backupFileTransferUnitsPromise: Promise<BackupFileTransferUnits> | null = null;
const loadBackupFileTransferUnits = () => {
  backupFileTransferUnitsPromise ??= import('./backupFileTransferUnits');
  return backupFileTransferUnitsPromise;
};

/**
 * Read the SQLite bytes only after every queued write has settled. A zero-animal file is rejected
 * when the live snapshot still holds animals: that pair means the serialize raced a pending save.
 */
export async function exportSqliteBytesAction(
  deps: Parameters<BackupFileTransferUnits['exportSqliteBytesAction']>[0]
): ReturnType<BackupFileTransferUnits['exportSqliteBytesAction']> {
  const { exportSqliteBytesAction: run } = await loadBackupFileTransferUnits();
  return run(deps);
}

/** Compare an incoming file with the live workspace before anything is replaced. */
export async function inspectSqliteRestoreBytesAction(
  ...args: Parameters<BackupFileTransferUnits['inspectSqliteRestoreBytesAction']>
): ReturnType<BackupFileTransferUnits['inspectSqliteRestoreBytesAction']> {
  const { inspectSqliteRestoreBytesAction: run } = await loadBackupFileTransferUnits();
  return run(...args);
}

/**
 * Replace the workspace with a SQLite file. The safety rolling backup is written first, the incoming
 * settings are stripped of the old reminder state, and the sync outbox is cleared so the restored
 * rows are not re-uploaded as edits.
 */
export async function importSqliteBytesAction(
  ...args: Parameters<BackupFileTransferUnits['importSqliteBytesAction']>
): ReturnType<BackupFileTransferUnits['importSqliteBytesAction']> {
  const { importSqliteBytesAction: run } = await loadBackupFileTransferUnits();
  return run(...args);
}

interface BackupFileTransfers {
  applyPlatformImportPreview: (
    preview: PlatformImportPreview,
    optimizedPhotos?: AnimalPhoto[],
    conflictSelections?: ConflictSelectionMap
  ) => Promise<PlatformImportApplySummary | void>;
  rollbackImportBatch: (batchId: string) => Promise<ImportBatchRollbackOutcome>;
  exportSqliteBytes: () => Promise<Uint8Array | null>;
  inspectSqliteRestoreBytes: (
    bytes: Uint8Array,
    fileName?: string
  ) => Promise<PreRestoreArchiveInspection>;
  importSqliteBytes: (bytes: Uint8Array) => Promise<void>;
}

export function useBackupFileTransfers(deps: BackupFileTransfersDeps): BackupFileTransfers {
  const { adapterRef, enqueueStoreMutation, notify, reloadFromAdapter, reportPersistenceFailure, snapshot, snapshotRef, writeQueueRef } = deps;
  const applyPlatformImportPreview = useCallback(
    async (
      preview: PlatformImportPreview,
      optimizedPhotos: AnimalPhoto[] = [],
      conflictSelections: ConflictSelectionMap = {}
    ) => {
      const { applyPlatformImportPreviewAction } = await loadBackupFileTransferUnits();
      return applyPlatformImportPreviewAction(deps, preview, optimizedPhotos, conflictSelections);
    },
    [enqueueStoreMutation, reloadFromAdapter, notify, reportPersistenceFailure]
  );

  const rollbackImportBatch = useCallback(
    async (batchId: string): Promise<ImportBatchRollbackOutcome> => {
      const { rollbackImportBatchAction } = await loadBackupFileTransferUnits();
      return rollbackImportBatchAction(deps, batchId);
    },
    [enqueueStoreMutation, reloadFromAdapter, notify, reportPersistenceFailure, deps.saveSafetyRollingBackup]
  );

  const exportSqliteBytes = useCallback(
    () => exportSqliteBytesAction(deps),
    [writeQueueRef, snapshotRef, adapterRef]
  );

  const inspectSqliteRestoreBytes = useCallback(
    (bytes: Uint8Array, fileName = 'backup.sqlite') =>
      inspectSqliteRestoreBytesAction(deps, bytes, fileName),
    [snapshot, snapshotRef, adapterRef]
  );

  const importSqliteBytes = useCallback(
    (bytes: Uint8Array) => importSqliteBytesAction(deps, bytes),
    [
      snapshot,
      snapshotRef,
      adapterRef,
      writeQueueRef,
      deps.photoCacheRef,
      enqueueStoreMutation,
      reloadFromAdapter,
      deps.saveSafetyRollingBackup,
      deps.clearLocalSyncAndBackupReminderState,
      deps.refreshStorageStatus,
      deps.refreshVaultAndColdStore,
      notify,
      reportPersistenceFailure,
      deps.setSnapshot,
      deps.setWipedRecoveryContext,
      deps.setImportConflictAlert,
      deps.setActiveSpeciesName,
      deps.getSelection,
    ]
  );

  return { applyPlatformImportPreview, rollbackImportBatch, exportSqliteBytes, inspectSqliteRestoreBytes, importSqliteBytes };
}
