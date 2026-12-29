/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Opens a downloaded `.vault.zip` from the device into Local Backups after
 * checking the whole file, then the panel sends it through the existing restore path.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Kept out of the boot store so the keeper entry chunk stays inside its ceiling. Refuses a cut,
 * edited or wrong-kind file with one plain sentence and writes nothing.
 */
import { verifyDownloadedVaultBackupZip, type VaultBackupMetadata } from '../../domain/backupVault';
import type { WorkspaceSettings } from '../../domain/models';
import { importOpfsVaultBackup } from '../../storage/opfsStorage';
import {
  isQuotaExceededError,
  reportStorageWriteFailure,
} from '../../storage/storageProtection';

interface DownloadedBackupCopyImportOptions {
  settings?: WorkspaceSettings;
  importBackup?: typeof importOpfsVaultBackup;
}

export async function importDownloadedOpfsVaultBackupAction(
  bytes: Uint8Array,
  fileName: string,
  options: DownloadedBackupCopyImportOptions = {}
): Promise<VaultBackupMetadata> {
  const verified = verifyDownloadedVaultBackupZip(bytes, fileName, options.settings);
  let saved;
  try {
    saved = await (options.importBackup ?? importOpfsVaultBackup)(bytes, verified.meta);
  } catch (err) {
    if (isQuotaExceededError(err)) reportStorageWriteFailure('save Backup Copy', err);
    throw err;
  }
  if (!saved) {
    throw new Error(
      'Could not save this Backup Copy in Local Backups. Nothing in your records were changed.'
    );
  }
  return saved;
}
