/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The verified pre-upgrade backup and the Backup Sync folder controls.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pre-upgrade backup and backup-folder actions, split out of `useSyncActions` by concern.
 */
import { useCallback } from 'react';
import { CURRENT_APP_VERSION } from '../../domain/upgradeGate';
import {
  configureBackupSyncFolder,
  disconnectBackupSyncFolder,
  reauthorizeBackupSyncFolder,
} from '../../storage/localSyncChannels';
import {
  clearOpfsPruneSyncWarning,
  flushOpfsBackupsToSyncFolder,
  isOpfsSupported,
  saveOpfsVaultBackup,
} from '../../storage/opfsStorage';
import { markPreUpgradeBackupVerified } from '../../storage/pwaUpdateManager';
import { loadBackupVault, loadSyncAndExports } from './slicePorts';
import type { SyncActionsDeps } from './syncActionTypes';

export function useSyncBackupFolderActions(deps: SyncActionsDeps) {
  const {
    snapshot,
    hydrateSnapshotForExport,
    mirrorSnapshotToNativeVaultIfWrapped,
    refreshVaultAndColdStore,
    refreshStorageStatus,
    recordBackupExport,
    notify,
    reportPersistenceFailure,
    setBackupSyncStatus,
    setPruneSyncWarning,
  } = deps;

  const createAndVerifyPreUpgradeBackup = useCallback(async (): Promise<{
    verified: boolean;
    checksumSha256: string;
    fileName: string;
  } | null> => {
    if (!snapshot) return null;
    try {
      const hydrated = await hydrateSnapshotForExport(snapshot);
      const [{ buildVerifiedPreUpgradeJsonBackup }, { formatTimestampedBackupSlug }] =
        await Promise.all([loadBackupVault(), loadSyncAndExports()]);
      const { jsonText, verification } = buildVerifiedPreUpgradeJsonBackup(
        hydrated,
        CURRENT_APP_VERSION
      );
      const stampSlug = formatTimestampedBackupSlug();
      const fileName = `pedigree-pre-upgrade-backup-${stampSlug}.json`;
      const { downloadTextFile } = await import('@utils/webFileActions');
      await downloadTextFile(fileName, jsonText, 'application/json');
      const mirroredNative = await mirrorSnapshotToNativeVaultIfWrapped(hydrated, 'pre_upgrade');
      if (isOpfsSupported()) {
        await saveOpfsVaultBackup(hydrated, {
          kind: 'pre_upgrade',
          appVersion: CURRENT_APP_VERSION,
          note: `Pre-upgrade verified (${verification.checksumSha256.slice(0, 12)})`,
        }).catch((error: unknown) => {
          // The downloaded JSON above is the keeper's copy; this is the in-app OPFS mirror, so a
          // failure narrows recovery instead of losing the backup. Report it and carry on.
          reportPersistenceFailure('mirror the pre-upgrade backup', error);
          return null;
        });
        await refreshVaultAndColdStore();
      }
      if (mirroredNative) {
        void refreshStorageStatus();
      }
      await recordBackupExport('json', fileName);
      markPreUpgradeBackupVerified(verification.ok);
      notify(
        `Verified Pre-Upgrade Safety Backup saved (${verification.animalCount} animals · SHA-256 ${verification.checksumSha256.slice(0, 12)}…).`
      );
      return {
        verified: verification.ok,
        checksumSha256: verification.checksumSha256,
        fileName,
      };
    } catch (err) {
      reportPersistenceFailure('create verified pre-upgrade safety backup', err);
      return null;
    }
  }, [
    snapshot,
    hydrateSnapshotForExport,
    mirrorSnapshotToNativeVaultIfWrapped,
    refreshVaultAndColdStore,
    refreshStorageStatus,
    recordBackupExport,
    notify,
    reportPersistenceFailure,
  ]);
  const connectBackupSyncFolder = useCallback(async () => {
    try {
      const nextStatus = await configureBackupSyncFolder();
      const flushRes = await flushOpfsBackupsToSyncFolder();
      await refreshVaultAndColdStore();
      const syncNote =
        flushRes.pushed > 0
          ? ` Synced ${flushRes.pushed} current backup(s) into "${nextStatus.folderName}".`
          : '';
      notify(
        `Connected Backup Sync folder "${nextStatus.folderName}". Expiring local backups will copy there automatically before pruning.${syncNote}`
      );
      return nextStatus;
    } catch (err) {
      reportPersistenceFailure('connect Backup Sync folder', err);
      return null;
    }
  }, [refreshVaultAndColdStore, notify, reportPersistenceFailure]);
  const reauthorizeBackupSyncFolderAction = useCallback(async () => {
    try {
      const nextStatus = await reauthorizeBackupSyncFolder();
      if (nextStatus.permissionState === 'granted') {
        const flushRes = await flushOpfsBackupsToSyncFolder();
        await refreshVaultAndColdStore();
        notify(
          flushRes.pushed > 0
            ? `Re-authorized "${nextStatus.folderName}" and synced ${flushRes.pushed} backup(s).`
            : `Re-authorized "${nextStatus.folderName}" for pre-prune backup copy.`
        );
      } else {
        await refreshVaultAndColdStore();
        notify('Folder permission was not granted.');
      }
      return nextStatus;
    } catch (err) {
      reportPersistenceFailure('re-authorize Backup Sync folder', err);
      return null;
    }
  }, [refreshVaultAndColdStore, notify, reportPersistenceFailure]);
  const disconnectBackupSyncFolderAction = useCallback(async () => {
    try {
      const nextStatus = await disconnectBackupSyncFolder();
      setBackupSyncStatus(nextStatus);
      notify('Disconnected Backup Sync folder.');
    } catch (err) {
      reportPersistenceFailure('disconnect Backup Sync folder', err);
    }
  }, [notify, reportPersistenceFailure]);
  const syncVaultBackupsToSyncNow = useCallback(async () => {
    try {
      const res = await flushOpfsBackupsToSyncFolder();
      await refreshVaultAndColdStore();
      if (res.pushed > 0) {
        notify(`Synced ${res.pushed} backup(s) to connected Backup Sync folder.`);
      } else if (res.skippedReason === 'permission_required') {
        notify('Backup Sync folder needs re-authorization before syncing.');
      } else if (res.skippedReason === 'not_configured') {
        notify('Connect a Backup Sync folder first.');
      } else {
        notify('Local backups are already empty or up to date.');
      }
      return res;
    } catch (err) {
      reportPersistenceFailure('sync backups to folder', err);
      return { pushed: 0, failed: 0 };
    }
  }, [refreshVaultAndColdStore, notify, reportPersistenceFailure]);
  const dismissPruneSyncWarning = useCallback(() => {
    clearOpfsPruneSyncWarning();
    setPruneSyncWarning(null);
  }, []);

  return {
    createAndVerifyPreUpgradeBackup,
    connectBackupSyncFolder,
    reauthorizeBackupSyncFolderAction,
    disconnectBackupSyncFolderAction,
    syncVaultBackupsToSyncNow,
    dismissPruneSyncWarning,
  };
}
