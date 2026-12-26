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
 * Thin composer: JSON/SQLite/CSV exports, ZIP archive exports, restore uploads and restore commits
 * live in the sibling unit files, with shared text helpers, snapshot prep and the params type beside
 * them. The returned key set is unchanged.
 */
import type { useHubBackupActionsParams } from './hubBackupActionsTypes';
import { describeFailedRestore, describeUnreadableBackup } from './backupSentences';
import { createHubBackupSnapshotPrep } from './hubBackupActionHelpers';
import { createHubBackupJsonExportActions } from './useHubBackupJsonExportActions';
import { createHubBackupZipExportActions } from './useHubBackupZipExportActions';
import { createHubBackupRestoreUploadActions } from './useHubBackupRestoreUploadActions';
import { createHubBackupRestoreCommitAction } from './useHubBackupRestoreCommitAction';

/**
 * H5: both restore doors share the sentences in `backupSentences.ts`, so one plain line covers a file
 * that cannot be read and one that read fine but could not be restored. Re-exported here because the
 * hub's own callers import it from this module.
 */
export { describeFailedRestore, describeUnreadableBackup };
export type { useHubBackupActionsParams } from './hubBackupActionsTypes';

export function useHubBackupActions(params: useHubBackupActionsParams) {
  const prep = createHubBackupSnapshotPrep(
    params.loadColdStoreBundlesForExport,
    params.excludeSampleDataFromBackups ?? false
  );
  return {
    ...createHubBackupJsonExportActions(params, prep),
    ...createHubBackupZipExportActions(params, prep),
    ...createHubBackupRestoreUploadActions(params),
    ...createHubBackupRestoreCommitAction(params),
  };
}
