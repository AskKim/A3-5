/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The backup and restore action group — the timestamped full backup, database-only, complete and photos-only zips, the SQLite dump, the archive upload, the decrypt-and-inspect dry run, the pending-restore commit and the SQLite upload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Handler group lifted verbatim from `ImportExportHubScreen.tsx` on 2026-12-02 (IMP-572). The screen
 * owns the state; this hook receives the bindings it reads and returns the same handlers it did,
 * unchanged in body, order, guards, thresholds and messages.
 *
 * The handlers are split by concern into JSON/SQLite/CSV exports, ZIP archive exports and native
 * import/restore actions under this folder; this file keeps the public contract and composes them.
 */
import type { useHubBackupActionsParams } from './hubBackupActionTypes';
import { createHubBackupJsonActions } from './hubBackupJsonActions';
import { createHubBackupArchiveActions } from './hubBackupArchiveActions';
import { createHubBackupImportActions } from './hubBackupImportActions';

export type { useHubBackupActionsParams } from './hubBackupActionTypes';

/**
 * H5: both restore doors share the sentences in `backupSentences.ts`, so one plain line covers a file
 * that cannot be read and one that read fine but could not be restored. Re-exported here because the
 * hub's own callers import it from this module.
 */
export { describeFailedRestore, describeUnreadableBackup } from './backupSentences';

export function useHubBackupActions(params: useHubBackupActionsParams) {
  const [handleDownloadRecordsCsv, handleDownloadTimestampedFullBackup, handleDownloadDatabaseOnlyBackup, handleDownloadSqlite] =
    createHubBackupJsonActions(params);
  const [handleDownloadCompleteZip, handleDownloadPhotosOnlyZip] =
    createHubBackupArchiveActions(params);
  const [handleBackupArchiveUpload, handleDecryptAndInspectBackup, handleConfirmPendingRestore, handleSqliteUpload] =
    createHubBackupImportActions(params);

  return {
    handleDownloadRecordsCsv,
    handleDownloadTimestampedFullBackup,
    handleDownloadDatabaseOnlyBackup,
    handleDownloadCompleteZip,
    handleDownloadPhotosOnlyZip,
    handleDownloadSqlite,
    handleBackupArchiveUpload,
    handleDecryptAndInspectBackup,
    handleConfirmPendingRestore,
    handleSqliteUpload,
  };
}
