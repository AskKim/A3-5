/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The vault storage primitives, the lookup-by-key helper and the restore migration note.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useOpfsVaultActions.ts` so the save action, the restore actions and the hook share
 * one OPFS storage port and the pure description helpers without importing the hook.
 */
import type { VaultBackupMetadata } from '../../domain/backupVault';
import { deleteOpfsVaultBackup, isOpfsSupported, loadOpfsVaultBackup, readOpfsVaultBackupBlob, saveOpfsVaultBackup } from '../../storage/opfsStorage';
import { saveRollingSnapshotBackup, clearStorageFullKnown } from '../../storage/storageProtection';
import { downloadBlobDirect } from '@utils/webFileActions';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { beginDatabaseWrite } from '../../storage/databaseChange';
import { loadPendingKeeperAction } from './pendingKeeperActionLazy';
import type { OpfsVaultDeps } from './opfsVaultDeps';
import { formatAnimalCountsByHerd } from '../../domain/models';
import { runDestructiveRestore } from './restoreOrchestrator';
import { runMutation } from './slicePorts';

/** The OPFS vault + download primitives this slice calls. */
export interface OpfsVaultStoragePort {
  isOpfsSupported: typeof isOpfsSupported;
  saveRollingSnapshotBackup: typeof saveRollingSnapshotBackup;
  saveOpfsVaultBackup: typeof saveOpfsVaultBackup;
  loadOpfsVaultBackup: typeof loadOpfsVaultBackup;
  readOpfsVaultBackupBlob: typeof readOpfsVaultBackupBlob;
  deleteOpfsVaultBackup: typeof deleteOpfsVaultBackup;
  downloadBlobDirect: typeof downloadBlobDirect;
}

export const OPFS_VAULT_STORAGE_PORT: OpfsVaultStoragePort = {
  isOpfsSupported,
  saveRollingSnapshotBackup,
  saveOpfsVaultBackup,
  loadOpfsVaultBackup,
  readOpfsVaultBackupBlob,
  deleteOpfsVaultBackup,
  downloadBlobDirect,
};

/**
 * Describe a stored backup the way the vault list speaks about it: a key may arrive as the entry
 * key or as its file name (restored archives and downloads use both).
 */
export function describeOpfsVaultBackup(
  backups: readonly VaultBackupMetadata[],
  key: string
): VaultBackupMetadata | null {
  return backups.find((backup) => backup.key === key || backup.fileName === key) ?? null;
}

/** Migration suffix shown after a restore that had to upgrade the file's schema. */
export function formatRestoreMigrationNote(
  migratedFromVersion: number,
  schemaVersion: number
): string {
  return migratedFromVersion < schemaVersion
    ? ` (migrated v${migratedFromVersion} → v${schemaVersion})`
    : '';
}

const resolveOpfsVaultStorage = (deps: OpfsVaultDeps): OpfsVaultStoragePort =>
  deps.storage ?? OPFS_VAULT_STORAGE_PORT;

/**
 * Save a manual vault snapshot. Returns the OPFS metadata when it was written there, or `null`
 * when the browser has no OPFS and the rolling IndexedDB vault is the only destination. An OPFS
 * refusal or missing write is reported as a failure, never as a fallback success.
 */
export async function saveManualOpfsVaultBackupAction(
  deps: OpfsVaultDeps,
  note?: string
): Promise<VaultBackupMetadata | null> {
  const { reportPersistenceFailure, snapshot } = deps;
  if (!snapshot) return null;
  const action = 'save backup snapshot';
  const finish = beginDatabaseWrite();
  try {
    await (await loadPendingKeeperAction()).b('backup', snapshot);
    const hydrated = await deps.hydrateSnapshotForExport(snapshot);
    const storage = resolveOpfsVaultStorage(deps);
    const opfsSupported = storage.isOpfsSupported();
    const [rollingRes, opfsRes, nativeRes] = await Promise.allSettled([
      storage.saveRollingSnapshotBackup(hydrated),
      opfsSupported
        ? storage.saveOpfsVaultBackup(hydrated, {
            kind: 'manual',
            note: note?.trim() || 'Manual Backup Copy saved',
          })
        : Promise.resolve(null),
      deps.mirrorToNativeVault(hydrated),
    ]);
    const meta = opfsRes.status === 'fulfilled' ? opfsRes.value : null;
    const noCopyMessage =
      'No Backup Copy saved; download a backup.';
    const rollingSaved = rollingRes.status === 'fulfilled' && rollingRes.value;
    const mirroredNative = nativeRes.status === 'fulfilled' && nativeRes.value;
    await deps.refreshVaultAndColdStore();
    if (mirroredNative) {
      void deps.refreshStorageStatus();
    }
    if (opfsSupported && meta === null) {
      reportPersistenceFailure(
        action,
        opfsRes.status === 'rejected' ? opfsRes.reason : new Error()
      );
      return null;
    }
    if (!opfsSupported && !rollingSaved && !mirroredNative) {
      // The rolling write reports failure by resolving false, not by rejecting: without this
      // check the keeper was told a Backup Copy was saved when nothing landed anywhere.
      reportPersistenceFailure(
        action,
        rollingRes.status === 'rejected'
          ? rollingRes.reason
          : new Error(
              noCopyMessage
            )
      );
      return null;
    }
    await (await loadPendingKeeperAction()).c();
    clearStorageFullKnown();
    deps.notify(
      meta
        ? `Saved Backup Copy (${meta.animalCount} animal${meta.animalCount === 1 ? '' : 's'}, ${meta.photoCount} photo${meta.photoCount === 1 ? '' : 's'} · ${formatByteSizePure(meta.byteSize)}).`
        : mirroredNative
          ? 'Saved Backup Copy.'
          : 'Saved Backup Copy to browser storage (local file storage unavailable here).'
    );
    return meta || null;
  } catch (err) {
    reportPersistenceFailure(action, err);
    throw err;
  } finally {
    finish();
  }
}


/**
 * Restore without touching the mutation queue. Callers that already hold the queue (the
 * wiped-recovery path) use this so the restore never waits on its own lock.
 */
export async function restoreOpfsVaultBackupUnqueued(
  deps: OpfsVaultDeps,
  key: string
): Promise<void> {
  const { snapshotRef } = deps;
  await runDestructiveRestore(
    {
      snapshotRef: snapshotRef,
      wipedRecoveryDetected: deps.wipedRecoveryDetected,
      saveSafetyRollingBackup: deps.saveSafetyRollingBackup,
      clearPhotoCache: deps.clearPhotoCache,
      replaceSnapshot: deps.replaceSnapshot,
      clearLocalSyncAndBackupReminderState: deps.clearLocalSyncAndBackupReminderState,
      clearWipedRecoveryContext: deps.clearWipedRecoveryContext,
      reloadFromAdapter: deps.reloadFromAdapter,
      readCommittedSnapshot: deps.readCommittedSnapshot,
      notify: deps.notify,
      reportPersistenceFailure: deps.reportPersistenceFailure,
    },
    {
      action: 'restore backup',
      missingMessage: 'Could not verify that backup file. Pick another backup.',
      safetyNote: 'Backup Copy before restore',
      verifyRowCounts: true,
      verifyChecksum: true,
      afterReplace: (payload) =>
        deps.setActiveSpeciesName(payload.migrated.snapshot.settings.defaultSpecies || 'Rabbit'),
      busyLoadingMessage: 'Restoring from local backup…',
      busyMessage: (payload) => {
        return `Restoring ${formatAnimalCountsByHerd(payload.migrated.snapshot.animals)} from local backup…`;
      },
      successMessage: (payload) => {
        const migrated = payload.migrated;
        const photos = (migrated.snapshot.animalPhotos ?? []).length;
        return `Restored ${formatAnimalCountsByHerd(migrated.snapshot.animals)} & ${photos} photo${photos === 1 ? '' : 's'} from local backup${formatRestoreMigrationNote(
          migrated.migratedFromVersion,
          migrated.schemaVersion
        )}.`;
      },
    },
    async () => {
      const loaded = await resolveOpfsVaultStorage(deps).loadOpfsVaultBackup(
        key,
        snapshotRef.current?.settings
      );
      return loaded ? { snapshot: loaded.migrated.snapshot, migrated: loaded.migrated } : null;
    }
  );
}

/** Restore a vault backup, serialized with every other store mutation. */
export function restoreOpfsVaultBackupAction(
  deps: OpfsVaultDeps,
  key: string
): Promise<void> {
  return runMutation(deps, () => restoreOpfsVaultBackupUnqueued(deps, key));
}

/** Download a stored vault backup, preferring the listed file name over the blob's own. */
export async function downloadOpfsVaultBackupAction(
  deps: OpfsVaultDeps,
  key: string
): Promise<void> {
  const { notify } = deps;
  const storage = resolveOpfsVaultStorage(deps);
  const res = await storage.readOpfsVaultBackupBlob(key);
  if (!res) {
    notify('Could not read that backup file. Reload and try again.');
    return;
  }
  const matched = describeOpfsVaultBackup(deps.opfsVaultBackups, key);
  const fileName = matched?.fileName || res.fileName;
  await storage.downloadBlobDirect(fileName, res.blob);
  notify(`Downloaded ${fileName}.`);
}

/** Delete a stored vault backup and refresh the vault listing. */
export async function deleteOpfsVaultBackupAction(
  deps: OpfsVaultDeps,
  key: string
): Promise<void> {
  const removed = await resolveOpfsVaultStorage(deps).deleteOpfsVaultBackup(key);
  await deps.refreshVaultAndColdStore();
  if (!removed) {
    deps.reportPersistenceFailure('delete backup snapshot', 'Delete failed.');
    return;
  }
  deps.notify('Removed backup from this browser.');
}


