/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The storage panel's four reads and one write: what the browser grants us, what
 * backups exist, and how to ask for a persistent lock.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Storage status, vault listings and the persistent-storage request, extracted from
 * `useWorkspaceStore` (Q7 slice: storage status).
 *
 * Every listing is best-effort: `refreshVaultAndColdStore` settles all four reads together and keeps
 * whatever succeeded, so a browser without OPFS still shows its rolling IDB backups and a missing
 * sync-status read never blanks the vault list. The persistent-storage request is the only action
 * here that writes, and it reports both outcomes to the user because a refusal is normal.
 */
import { useCallback, useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import type { ColdStoreIndexEntry, VaultBackupMetadata } from '../../domain/backupVault';
import type { BackupSyncStatus } from '../../storage/localSyncChannels';
import { getPersistedBackupSyncStatus } from '../../storage/localSyncChannels';
import { purgeOpfsTmp } from '../../storage/opfsTempStream';
import {
  listOpfsColdBundles,
  listOpfsVaultBackups,
  readOpfsPruneSyncWarning,
  type OpfsPruneSyncWarning,
} from '../../storage/opfsStorage';
import {
  checkStorageStatus,
  listRollingSnapshotBackups,
  requestPersistentStorage,
  type RollingBackupMeta,
  type StorageProtectionStatus,
} from '../../storage/storageProtection';

interface StorageStatusDeps {
  setStorageStatus: Dispatch<SetStateAction<StorageProtectionStatus | null>>;
  setOpfsVaultBackups: Dispatch<SetStateAction<VaultBackupMetadata[]>>;
  setRollingBackups: Dispatch<SetStateAction<RollingBackupMeta[]>>;
  setColdStoreBundles: Dispatch<SetStateAction<ColdStoreIndexEntry[]>>;
  setBackupSyncStatus: Dispatch<SetStateAction<BackupSyncStatus | null>>;
  setPruneSyncWarning: Dispatch<SetStateAction<OpfsPruneSyncWarning | null>>;
  notify: (message: string) => void;
}

interface StorageStatus {
  refreshStorageStatus: () => Promise<StorageProtectionStatus>;
  purgeOpfsTempWorkspace: () => Promise<{ filesRemoved: number; bytesFreed: number }>;
  refreshVaultAndColdStore: () => Promise<void>;
  triggerPersistentStorageRequest: () => Promise<StorageProtectionStatus>;
}

export async function refreshStorageStatusAction(
  deps: Pick<StorageStatusDeps, 'setStorageStatus'>,
  isMounted: () => boolean = () => true
): Promise<StorageProtectionStatus> {
  const status = await checkStorageStatus();
  if (isMounted()) deps.setStorageStatus(status);
  return status;
}

export async function purgeOpfsTempWorkspaceAction(
  deps: Pick<StorageStatusDeps, 'setStorageStatus'>
): Promise<{ filesRemoved: number; bytesFreed: number }> {
  const result = await purgeOpfsTmp();
  await refreshStorageStatusAction(deps);
  return result;
}

/** Settle all four listings together; a failed read leaves its previous list in place. */
export async function refreshVaultAndColdStoreAction(
  deps: Pick<
    StorageStatusDeps,
    'setOpfsVaultBackups' | 'setRollingBackups' | 'setColdStoreBundles' | 'setBackupSyncStatus' | 'setPruneSyncWarning'
  >,
  isMounted: () => boolean = () => true
): Promise<void> {
  const [opfsRes, rollingRes, archivesRes, syncRes] = await Promise.allSettled([
    listOpfsVaultBackups(),
    listRollingSnapshotBackups(),
    listOpfsColdBundles(),
    getPersistedBackupSyncStatus(),
  ]);
  // Callers start this refresh without awaiting it (startup probes, reloads, backup actions).
  // If the store unmounted while the reads were in flight, a late setState reaches React after
  // its jsdom document is gone and throws `window is not defined`; drop the result instead.
  if (!isMounted()) return;
  if (opfsRes.status === 'fulfilled') deps.setOpfsVaultBackups(opfsRes.value);
  if (rollingRes.status === 'fulfilled') deps.setRollingBackups(rollingRes.value);
  if (archivesRes.status === 'fulfilled') deps.setColdStoreBundles(archivesRes.value);
  if (syncRes.status === 'fulfilled') deps.setBackupSyncStatus(syncRes.value);
  deps.setPruneSyncWarning(readOpfsPruneSyncWarning());
}

export async function triggerPersistentStorageRequestAction(
  deps: Pick<StorageStatusDeps, 'setStorageStatus' | 'notify'>
): Promise<StorageProtectionStatus> {
  const status = await requestPersistentStorage();
  deps.setStorageStatus(status);
  deps.notify(
    status.persisted
      ? 'Persistent local storage lock granted by browser.'
      : 'Browser kept standard storage mode. Install to Home Screen to elevate storage protection.'
  );
  return status;
}

export function useStorageStatus(deps: StorageStatusDeps): StorageStatus {
  const {
    setStorageStatus,
    setOpfsVaultBackups,
    setRollingBackups,
    setColdStoreBundles,
    setBackupSyncStatus,
    setPruneSyncWarning,
    notify,
  } = deps;

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const refreshStorageStatus = useCallback(
    () => refreshStorageStatusAction({ setStorageStatus }, () => isMountedRef.current),
    [setStorageStatus]
  );

  const purgeOpfsTempWorkspace = useCallback(
    () => purgeOpfsTempWorkspaceAction({ setStorageStatus }),
    [setStorageStatus]
  );

  const refreshVaultAndColdStore = useCallback(
    () =>
      refreshVaultAndColdStoreAction(
        {
          setOpfsVaultBackups,
          setRollingBackups,
          setColdStoreBundles,
          setBackupSyncStatus,
          setPruneSyncWarning,
        },
        () => isMountedRef.current
      ),
    [
      setOpfsVaultBackups,
      setRollingBackups,
      setColdStoreBundles,
      setBackupSyncStatus,
      setPruneSyncWarning,
    ]
  );

  const triggerPersistentStorageRequest = useCallback(
    () => triggerPersistentStorageRequestAction({ setStorageStatus, notify }),
    [setStorageStatus, notify]
  );

  return {
    refreshStorageStatus,
    purgeOpfsTempWorkspace,
    refreshVaultAndColdStore,
    triggerPersistentStorageRequest,
  };
}
