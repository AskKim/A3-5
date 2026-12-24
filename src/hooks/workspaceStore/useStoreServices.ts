/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Connects the storage panel and the shell effects that keep the page in step.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Wire-up of `useStorageStatus` and `useWorkspaceShellEffects`, moved from `useWorkspaceStore.ts`
 * unchanged and kept together so the hook order matches the original store.
 */
import type { SyncOperation } from '../../domain/syncOutbox';
import { useStorageStatus } from './useStorageStatus';
import { useWorkspaceShellEffects } from './useWorkspaceShellEffects';
import type { StoreState } from './storeTypes';

interface StoreServicesDeps {
  state: StoreState;
  notify: (msg: string) => void;
  syncOperationsHydratedRef: { current: boolean };
  loadSyncOperationsFromIdbAndIndex: () => Promise<SyncOperation[]>;
}

export function useStoreServices({
  state,
  notify,
  syncOperationsHydratedRef,
  loadSyncOperationsFromIdbAndIndex,
}: StoreServicesDeps) {
  const {
    setStorageStatus,
    setOpfsVaultBackups,
    setRollingBackups,
    setColdStoreBundles,
    setBackupSyncStatus,
    setPruneSyncWarning,
    route,
    isLoading,
    snapshot,
    statusMessage,
    statusMessageId,
    setStatusMessage,
    setGoogleAuthConnected,
    setGoogleUserEmail,
    syncOperationsRef,
    setSyncOperations,
  } = state;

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

  // Sync active route into diagnostic logger
  useWorkspaceShellEffects({
    route,
    isLoading,
    snapshot,
    statusMessage,
    statusMessageId,
    setStatusMessage,
    setGoogleAuthConnected,
    setGoogleUserEmail,
    syncOperationsRef,
    syncOperationsHydratedRef,
    setSyncOperations,
    loadSyncOperationsFromIdbAndIndex,
  });

  return {
    refreshStorageStatus,
    purgeOpfsTempWorkspace,
    refreshVaultAndColdStore,
    triggerPersistentStorageRequest,
  };
}
