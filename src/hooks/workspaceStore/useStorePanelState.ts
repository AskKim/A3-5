/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The state behind the storage, vault, cloud-sync and recovery panels.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Second half of the store's shell state: storage status, sync operations and conflicts, backup
 * reminders, vault listings, wipe-recovery context, export canary, prune warnings and cloud sync
 * state. Split from `useStoreShellState.ts` so each module stays small; hook order is unchanged.
 */
import { useRef, useState } from 'react';
import type { LastBackupMeta } from '../../domain/backupStatus';
import type { ColdStoreIndexEntry, VaultBackupMetadata } from '../../domain/backupVault';
import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import type { BackupSyncStatus } from '../../storage/localSyncChannels';
import {
  getCloudSyncClientState,
  type CloudSyncClientState,
} from '../../storage/cloudAppFolderSync';
import {
  readStorageFullKnown,
  STORAGE_FULL_BANNER_MESSAGE,
  type RollingBackupMeta,
  type StorageProtectionStatus,
} from '../../storage/storageProtection';
import {
  isOpfsSupported,
  readOpfsPruneSyncWarning,
  type OpfsPruneSyncWarning,
  type WipedStorageRecoveryContext,
} from '../../storage/opfsStorage';
import { readStoredLastBackupMeta, readStoredSnoozedUntilMs } from './backupReminder';

export function useStorePanelState() {
  const [storageStatus, setStorageStatus] = useState<StorageProtectionStatus | null>(null);
  const [syncOperations, setSyncOperations] = useState<SyncOperation[]>([]);
  const syncOperationsRef = useRef<SyncOperation[]>([]);
  syncOperationsRef.current = syncOperations;
  const [syncConflicts, setSyncConflicts] = useState<SyncConflictEntry[]>([]);
  const syncConflictsRef = useRef<SyncConflictEntry[]>([]);
  syncConflictsRef.current = syncConflicts;
  const [openAddSpeciesInSettings, setOpenAddSpeciesInSettings] = useState<boolean>(false);
  const [localLastBackupMeta, setLocalLastBackupMeta] = useState<LastBackupMeta | null>(
    readStoredLastBackupMeta
  );
  const [localSnoozedUntilMs, setLocalSnoozedUntilMs] = useState<number>(readStoredSnoozedUntilMs);
  const [opfsSupported] = useState<boolean>(() => isOpfsSupported());
  const [opfsVaultBackups, setOpfsVaultBackups] = useState<VaultBackupMetadata[]>([]);
  const [rollingBackups, setRollingBackups] = useState<RollingBackupMeta[]>([]);
  const [coldStoreBundles, setColdStoreBundles] = useState<ColdStoreIndexEntry[]>([]);
  const [wipedRecoveryContext, setWipedRecoveryContext] =
    useState<WipedStorageRecoveryContext | null>(null);
  const [exportCanaryWarning, setExportCanaryWarning] = useState<string | null>(null);
  const [backupSyncStatus, setBackupSyncStatus] = useState<BackupSyncStatus | null>(null);
  const [pruneSyncWarning, setPruneSyncWarning] = useState<OpfsPruneSyncWarning | null>(() =>
    readOpfsPruneSyncWarning()
  );
  const [cloudSyncState, setCloudSyncState] = useState<CloudSyncClientState>(() =>
    getCloudSyncClientState()
  );
  const [cloudSyncBusy, setCloudSyncBusy] = useState<boolean>(false);
  const cloudBackgroundTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleBackgroundCloudSyncRef = useRef<() => void>(() => {});

  return {
    storageStatus,
    setStorageStatus,
    syncOperations,
    setSyncOperations,
    syncOperationsRef,
    syncConflicts,
    setSyncConflicts,
    syncConflictsRef,
    openAddSpeciesInSettings,
    setOpenAddSpeciesInSettings,
    localLastBackupMeta,
    setLocalLastBackupMeta,
    localSnoozedUntilMs,
    setLocalSnoozedUntilMs,
    opfsSupported,
    opfsVaultBackups,
    setOpfsVaultBackups,
    rollingBackups,
    setRollingBackups,
    coldStoreBundles,
    setColdStoreBundles,
    wipedRecoveryContext,
    setWipedRecoveryContext,
    exportCanaryWarning,
    setExportCanaryWarning,
    backupSyncStatus,
    setBackupSyncStatus,
    pruneSyncWarning,
    setPruneSyncWarning,
    cloudSyncState,
    setCloudSyncState,
    cloudSyncBusy,
    setCloudSyncBusy,
    cloudBackgroundTimerRef,
    scheduleBackgroundCloudSyncRef,
  };
}
