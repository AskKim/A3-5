/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one handler that commits an inspected restore — SQLite, JSON or archive — under the restore lock and publishes the summary lines.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useHubBackupActions.ts` so the restore-commit concern owns its imports.
 * The handler is unchanged in body, order, guards, thresholds and messages.
 */
import type { useHubBackupActionsParams } from './hubBackupActionsTypes';
import { describeFailedRestore } from './backupSentences';
import { restoredBackupLine } from './hubBackupActionHelpers';
import { isQuotaExceededError, writeStorageFullKnown } from '../../app/ports/storageProtection';

export type HubBackupRestoreCommitParams = Pick<
  useHubBackupActionsParams,
  | 'onImportBackupArchive'
  | 'onImportJson'
  | 'onImportSqliteBytes'
  | 'onRestoreSummary'
  | 'pendingRestoreInspection'
  | 'restoreCommitLock'
  | 'setImportError'
  | 'setImportFeedback'
  | 'setPendingRestoreInspection'
>;

export function createHubBackupRestoreCommitAction({
  onImportBackupArchive,
  onImportJson,
  onImportSqliteBytes,
  onRestoreSummary,
  pendingRestoreInspection,
  restoreCommitLock,
  setImportError,
  setImportFeedback,
  setPendingRestoreInspection,
}: HubBackupRestoreCommitParams) {
  /**
   * Hands the restore's words to the card when there is one, and otherwise to this panel's own line.
   * The panel's line is cleared in the first case: the card is where the words live now.
   */
  const publishRestoreSummary = (lines: string[]) => {
    if (onRestoreSummary) {
      onRestoreSummary(lines);
      setImportFeedback(null);
      return;
    }
    setImportFeedback(lines.join('\n'));
  };

  const handleConfirmPendingRestore = async () => {
    if (!pendingRestoreInspection) return;
    await restoreCommitLock.runLocked(async () => {
      const pending = pendingRestoreInspection;
      setImportError(null);
      setImportFeedback(
        `Restoring ${pending.inspection.animalCount.toLocaleString()} animal${pending.inspection.animalCount === 1 ? '' : 's'} (${pending.inspection.activeAnimalCount.toLocaleString()} active, ${pending.inspection.archivedAnimalCount.toLocaleString()} archived) from "${pending.inspection.fileName}". This can take a few seconds on a phone — keep this screen open.`
      );
      // One paint before the restore write, so the note is on screen while it runs.
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      try {
        if (pending.sqliteBytes) {
          await onImportSqliteBytes(pending.sqliteBytes);
          publishRestoreSummary([restoredBackupLine('SQLite database', pending.inspection.fileName, pending.inspection)]);
        } else if (pending.jsonText !== undefined) {
          const summaryLines = await onImportJson(pending.jsonText, pending.mode);
          publishRestoreSummary(
            summaryLines && summaryLines.length > 0
              ? summaryLines
              : [
                  pending.mode === 'replace'
                    ? restoredBackupLine('JSON backup', pending.inspection.fileName, pending.inspection)
                    : `Merged JSON backup "${pending.inspection.fileName}".`,
                ]
          );
        } else if (pending.archiveBytes) {
          const summaryLines = await onImportBackupArchive(
            pending.archiveBytes,
            pending.inspection.fileName,
            pending.mode
          );
          publishRestoreSummary(
            summaryLines && summaryLines.length > 0
              ? summaryLines
              : [
                  pending.mode === 'replace'
                    ? restoredBackupLine('archive', pending.inspection.fileName, pending.inspection)
                    : `Merged archive "${pending.inspection.fileName}".`,
                ]
          );
        }
        setPendingRestoreInspection(null);
      } catch (err) {
        if (isQuotaExceededError(err)) writeStorageFullKnown();
        // Surfaced to user via setImportError. The sentence is ours, so no parser text reaches a keeper.
        setImportError(describeFailedRestore(pending.inspection.fileName, err));
      }
    });
  };

  return { handleConfirmPendingRestore };
}
