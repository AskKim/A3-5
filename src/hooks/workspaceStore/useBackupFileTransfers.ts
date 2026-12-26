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
import {
  exportSqliteBytesAction,
  importSqliteBytesAction,
  inspectSqliteRestoreBytesAction,
} from './backupFileTransferUnits';
import { applyPlatformImportPreviewAction } from './backupFileTransferUnits';

export type {
  BackupFileTransferStoragePort,
  BackupFileTransfersDeps,
} from './backupFileTransferTypes';
export {
  exportSqliteBytesAction,
  importSqliteBytesAction,
  inspectSqliteRestoreBytesAction,
} from './backupFileTransferUnits';

interface BackupFileTransfers {
  applyPlatformImportPreview: (
    preview: PlatformImportPreview,
    optimizedPhotos?: AnimalPhoto[],
    conflictSelections?: ConflictSelectionMap
  ) => Promise<PlatformImportApplySummary | void>;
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
      return applyPlatformImportPreviewAction(deps, preview, optimizedPhotos, conflictSelections);
    },
    [enqueueStoreMutation, reloadFromAdapter, notify, reportPersistenceFailure]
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
    ]
  );

  return { applyPlatformImportPreview, exportSqliteBytes, inspectSqliteRestoreBytes, importSqliteBytes };
}
