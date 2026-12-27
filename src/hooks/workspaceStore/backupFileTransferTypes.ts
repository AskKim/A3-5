/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared types for backup file transfers — the storage port and the deps the hook takes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useBackupFileTransfers.ts` so the SQLite file actions and the platform import
 * apply action share one deps type and one storage port without importing the hook.
 */
import type { WorkspaceSnapshot } from '../../domain/models';
import type { clearPhotoCache } from './usePhotoCache';
import type { ReloadSelections } from './snapshotReloadDeps';

/** The adapter reads and writes a backup file needs; the full `StorageAdapter` satisfies them. */
export interface BackupFileTransferStoragePort {
  replaceSnapshot(snapshot: WorkspaceSnapshot): Promise<void>;
  saveSettings(settings: WorkspaceSnapshot['settings']): Promise<void>;
  exportRawSqliteBytes(): Promise<Uint8Array | null>;
  inspectRawSqliteBytes?(
    bytes: Uint8Array,
    options?: { lightweightPhotos?: boolean }
  ): Promise<WorkspaceSnapshot>;
  importRawSqliteBytes?(
    bytes: Uint8Array,
    options?: { lightweightPhotos?: boolean }
  ): Promise<WorkspaceSnapshot>;
}

/** The banner the store raises when an import left animals that need a human decision. */
export interface ImportConflictAlertDetail {
  message: string;
  speciesNames: string[];
  conflictedCount: number;
}

export interface BackupFileTransfersDeps {
  snapshot: WorkspaceSnapshot | null;
  snapshotRef: { current: WorkspaceSnapshot | null };
  adapterRef: { current: BackupFileTransferStoragePort | null };
  writeQueueRef: { current: Promise<unknown> };
  photoCacheRef: Parameters<typeof clearPhotoCache>[0];
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  reloadFromAdapter: () => Promise<void>;
  saveSafetyRollingBackup: (targetSnapshot: WorkspaceSnapshot, note?: string) => Promise<unknown>;
  clearLocalSyncAndBackupReminderState: () => Promise<void>;
  refreshStorageStatus: () => void;
  refreshVaultAndColdStore: () => void;
  notify: (message: string) => void;
  reportPersistenceFailure: (actionLabel: string, err: unknown) => void;
  setSnapshot: (snapshot: WorkspaceSnapshot) => void;
  setWipedRecoveryContext: (context: null) => void;
  setImportConflictAlert: (alert: ImportConflictAlertDetail | null) => void;
  setActiveSpeciesName: (name: string) => void;
  setSelectedAnimalId?: (id: string | null) => void;
  setPedigreeAnimalId?: (id: string | null) => void;
  setHighlightedTaskId?: (id: string | null) => void;
  getSelection?: () => ReloadSelections;
}
