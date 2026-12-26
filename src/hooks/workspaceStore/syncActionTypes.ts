/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The input list the sync actions hook takes from the store.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Dependency type for `useSyncActions` and its sub-hooks, split out so the composer imports one
 * type module instead of every storage and domain type the actions describe.
 */
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import type {
  OpfsPruneSyncWarning,
  WipedStorageRecoveryContext,
} from '../../storage/opfsStorage';
import type { BackupSyncStatus } from '../../storage/localSyncChannels';
import type { CloudSyncClientState } from '../../storage/cloudAppFolderSync';
import type { BackupExportFormat } from './useBackupReminderActions';
import type { StorageAdapter } from '../../storage/storageAdapter';
import type { clearPhotoCache } from './usePhotoCache';
import type { SliceCorePorts } from './slicePorts';

export interface SyncActionsDeps extends SliceCorePorts {
  adapterRef: MutableRefObject<StorageAdapter | null>;
  snapshot: WorkspaceSnapshot | null;
  hydrateSnapshotForExport: (
    snapshot?: WorkspaceSnapshot,
    filterSpecies?: string
  ) => Promise<WorkspaceSnapshot>;
  mirrorSnapshotToNativeVaultIfWrapped: (
    snapshot: WorkspaceSnapshot,
    kind: 'manual' | 'monthly' | 'pre_reset' | 'pre_upgrade'
  ) => Promise<boolean>;
  clearLocalSyncAndBackupReminderState: () => Promise<void>;
  loadSyncOperationsFromIdbAndIndex: () => Promise<SyncOperation[]>;
  replaceSyncOperationsWithRetention: (operations: SyncOperation[]) => Promise<SyncOperation[] | void>;
  rebuildMaxRevIndex: (operations: SyncOperation[]) => void;
  refreshStorageStatus: () => Promise<unknown>;
  refreshVaultAndColdStore: () => Promise<void>;
  syncOperationsRef: MutableRefObject<SyncOperation[]>;
  syncOperationsHydratedRef: MutableRefObject<boolean>;
  cloudBackgroundTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  snapshotRef: MutableRefObject<WorkspaceSnapshot | null>;
  restoreOpfsVaultBackupUnqueued: (key: string) => Promise<void>;
  photoCacheRef: Parameters<typeof clearPhotoCache>[0];
  recordBackupExport: (format: BackupExportFormat, fileName?: string) => Promise<void>;
  syncOperations: SyncOperation[];
  wipedRecoveryContext: WipedStorageRecoveryContext | null;
  setBackupSyncStatus: Dispatch<SetStateAction<BackupSyncStatus | null>>;
  setCloudSyncBusy: Dispatch<SetStateAction<boolean>>;
  setCloudSyncState: Dispatch<SetStateAction<CloudSyncClientState>>;
  setErrorMessage: Dispatch<SetStateAction<string | null>>;
  setPruneSyncWarning: Dispatch<SetStateAction<OpfsPruneSyncWarning | null>>;
  setRoute: (route: 'home') => void;
  setSelectedAnimalId: Dispatch<SetStateAction<string | null>>;
  setPedigreeAnimalId: Dispatch<SetStateAction<string | null>>;
  setActiveSpeciesName: Dispatch<SetStateAction<string>>;
  setSnapshot: Dispatch<SetStateAction<WorkspaceSnapshot | null>>;
  setSyncConflicts: Dispatch<SetStateAction<SyncConflictEntry[]>>;
  setSyncOperations: Dispatch<SetStateAction<SyncOperation[]>>;
  setWipedRecoveryContext: Dispatch<SetStateAction<WipedStorageRecoveryContext | null>>;
}
