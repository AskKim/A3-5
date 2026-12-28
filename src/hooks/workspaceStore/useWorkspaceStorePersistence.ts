/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The store's saving and storage-status wiring: outbox, write queue, notices and the storage panel.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Persistence and storage-status wiring, split by job out of `useWorkspaceStore`.
 *
 * The order is the one the store had inline: `useSyncOutbox`, `useStorePersistence`, `notify`, the
 * `setStorageWriteHandlers` effect and `useStorageStatus`.
 */
import {
  useCallback,
  useEffect,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from 'react';
import { clearSaveFailureNotice } from '../../app/saveFailureNoticeStore';
import type { LastBackupMeta } from '../../domain/backupStatus';
import type {
  ColdStoreIndexEntry,
  VaultBackupMetadata,
} from '../../domain/backupVault';
import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import type { BackupSyncStatus } from '../../storage/localSyncChannels';
import type { CloudSyncClientState } from '../../storage/cloudAppFolderSyncClientState';
import type { StorageAdapter } from '../../storage/storageAdapter';
import {
  setStorageWriteHandlers,
  STORAGE_FULL_BANNER_MESSAGE,
  type RollingBackupMeta,
  type StorageProtectionStatus,
} from '../../storage/storageProtection';
import type { OpfsPruneSyncWarning } from '../../storage/opfsStorage';
import { useSyncOutbox } from './useSyncOutbox';
import { useStorePersistence } from './useStorePersistence';
import { useStorageStatus } from './useStorageStatus';

export interface UseWorkspaceStorePersistenceDeps {
  adapterRef: MutableRefObject<StorageAdapter | null>;
  writeQueueRef: MutableRefObject<Promise<unknown>>;
  reloadFromAdapterSilentlyRef: MutableRefObject<() => Promise<void>>;
  syncOperationsRef: MutableRefObject<SyncOperation[]>;
  setSyncOperations: Dispatch<SetStateAction<SyncOperation[]>>;
  syncConflictsRef: MutableRefObject<SyncConflictEntry[]>;
  setSyncConflicts: Dispatch<SetStateAction<SyncConflictEntry[]>>;
  cloudBackgroundTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  scheduleBackgroundCloudSyncRef: MutableRefObject<() => void>;
  setErrorMessage: Dispatch<SetStateAction<string | null>>;
  setStatusMessage: Dispatch<SetStateAction<string | null>>;
  setCloudSyncState: Dispatch<SetStateAction<CloudSyncClientState>>;
  setLocalLastBackupMeta: Dispatch<SetStateAction<LastBackupMeta | null>>;
  setLocalSnoozedUntilMs: Dispatch<SetStateAction<number>>;
  deviceId: string;
  setStorageStatus: Dispatch<SetStateAction<StorageProtectionStatus | null>>;
  setOpfsVaultBackups: Dispatch<SetStateAction<VaultBackupMetadata[]>>;
  setRollingBackups: Dispatch<SetStateAction<RollingBackupMeta[]>>;
  setColdStoreBundles: Dispatch<SetStateAction<ColdStoreIndexEntry[]>>;
  setBackupSyncStatus: Dispatch<SetStateAction<BackupSyncStatus | null>>;
  setPruneSyncWarning: Dispatch<SetStateAction<OpfsPruneSyncWarning | null>>;
}

export function useWorkspaceStorePersistence(deps: UseWorkspaceStorePersistenceDeps) {
  const {
    adapterRef,
    writeQueueRef,
    reloadFromAdapterSilentlyRef,
    syncOperationsRef,
    setSyncOperations,
    syncConflictsRef,
    setSyncConflicts,
    cloudBackgroundTimerRef,
    scheduleBackgroundCloudSyncRef,
    setErrorMessage,
    setStatusMessage,
    setCloudSyncState,
    setLocalLastBackupMeta,
    setLocalSnoozedUntilMs,
    deviceId,
    setStorageStatus,
    setOpfsVaultBackups,
    setRollingBackups,
    setColdStoreBundles,
    setBackupSyncStatus,
    setPruneSyncWarning,
  } = deps;

  const {
    replaceSyncOperationsWithRetention,
    rebuildMaxRevIndex,
    mergeMaxRevIndex,
    loadSyncOperationsFromIdbAndIndex,
    ensureMaxRevIndexInitialized,
    nextEntityRev,
    clearMaxRevIndex,
    syncOperationsHydratedRef,
  } = useSyncOutbox({ syncOperationsRef, setSyncOperations, deviceId });

  const [
    enqueueStoreMutation,
    reportPersistenceFailure,
    recordOutboxOps,
    clearLocalSyncAndBackupReminderState,
  ] = useStorePersistence(
    adapterRef,
    writeQueueRef,
    reloadFromAdapterSilentlyRef,
    syncOperationsRef,
    setSyncOperations,
    syncConflictsRef,
    setSyncConflicts,
    cloudBackgroundTimerRef,
    scheduleBackgroundCloudSyncRef,
    setErrorMessage,
    setStatusMessage,
    setCloudSyncState,
    setLocalLastBackupMeta,
    setLocalSnoozedUntilMs,
    mergeMaxRevIndex,
    syncOperationsHydratedRef,
    clearMaxRevIndex
  );

  const notify = useCallback((msg: string) => {
    setErrorMessage(null);
    setStatusMessage(msg);
    // The save went through: the short line at the control has nothing left to warn about.
    clearSaveFailureNotice();
  }, []);

  // =============================================================================================
  // Persistence primitives: revision index, mutation queue, toasts and failure reporting
  // =============================================================================================

  useEffect(() => {
    setStorageWriteHandlers(reportPersistenceFailure, () => {
      setErrorMessage((prev) => (prev === STORAGE_FULL_BANNER_MESSAGE ? null : prev));
    });
    return () => setStorageWriteHandlers(null, null);
  }, [reportPersistenceFailure]);

  const {
    refreshStorageStatus,
    purgeOpfsTempWorkspace,
    refreshVaultAndColdStore,
    triggerPersistentStorageRequest,
  } = useStorageStatus({
    setStorageStatus,
    setOpfsVaultBackups,
    setRollingBackups,
    setColdStoreBundles,
    setBackupSyncStatus,
    setPruneSyncWarning,
    notify,
  });

  return {
    replaceSyncOperationsWithRetention,
    rebuildMaxRevIndex,
    mergeMaxRevIndex,
    loadSyncOperationsFromIdbAndIndex,
    ensureMaxRevIndexInitialized,
    nextEntityRev,
    clearMaxRevIndex,
    syncOperationsHydratedRef,
    enqueueStoreMutation,
    reportPersistenceFailure,
    recordOutboxOps,
    clearLocalSyncAndBackupReminderState,
    notify,
    refreshStorageStatus,
    purgeOpfsTempWorkspace,
    refreshVaultAndColdStore,
    triggerPersistentStorageRequest,
  };
}
