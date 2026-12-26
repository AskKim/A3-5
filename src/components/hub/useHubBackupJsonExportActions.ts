/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The record-file export handlers — timestamped full JSON backup, records-only JSON backup, the SQLite database file and the herd roster spreadsheet.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useHubBackupActions.ts` so the JSON, SQLite and CSV export concerns own their
 * imports. Handlers are unchanged in body, order, guards, thresholds and messages.
 */
import type { useHubBackupActionsParams } from './hubBackupActionsTypes';
import { WorkspaceSnapshot, todayDateIso } from '../../domain/models';
import { buildCleanCsvExportFileName, exportAnimalsCsv } from '../../domain/csvExport';
import {
  exportWorkspaceBackupJson,
  formatTimestampedBackupSlug,
  generateWorkspaceBackupJsonChunks,
} from '../../domain/syncAndExports';
import { encryptTextWithPassphrase } from '../../app/ports/passphraseCrypto';
import {
  downloadBinaryFile,
  downloadTextChunks,
  downloadTextFile,
} from '@utils/webFileActions';
import { stripPhotoDataUrlsFromSnapshot } from '../../app/ports/photoHydration';
import { isQuotaExceededError, writeStorageFullKnown } from '../../app/ports/storageProtection';
import { embeddedPhotosNote, unreadableColdStoreNote } from './hubBackupActionHelpers';

export type HubBackupJsonExportParams = useHubBackupActionsParams & {
  includeColdStoreForExport: (
    base: WorkspaceSnapshot
  ) => Promise<{ snapshot: WorkspaceSnapshot; unreadableColdCount: number }>;
  applySampleBackupChoice: (base: WorkspaceSnapshot) => WorkspaceSnapshot;
};

export function createHubBackupJsonExportActions(
  params: useHubBackupActionsParams,
  prep: Pick<HubBackupJsonExportParams, 'includeColdStoreForExport' | 'applySampleBackupChoice'>
) {
  const {
  archiveExportLock,
  backupExportPassphrase,
  encryptBackupExport,
  onExportSqliteBytes,
  onHydrateSnapshotForExport,
  recordBackupExport,
  setBackupError,
  setBackupFeedback,
  setZipExportBusy,
  snapshot,
  sqliteExportLock,
  } = params;
  const { includeColdStoreForExport, applySampleBackupChoice } = prep;
  const passphraseRefused = () => {
    if (encryptBackupExport && backupExportPassphrase.length < 8) {
      setBackupError(
        'Enter an encryption passphrase of at least 8 characters before exporting an encrypted backup.'
      );
      return true;
    }
    return false;
  };
  const handleDownloadTimestampedFullBackup = async () => {
    await archiveExportLock.runLocked(async () => {
      setBackupError(null);
      if (passphraseRefused()) return;
      setZipExportBusy('json');
      try {
        const hydratedSnapshot = onHydrateSnapshotForExport
          ? await onHydrateSnapshotForExport()
          : snapshot;
        const { snapshot: coldSnapshot, unreadableColdCount } =
          await includeColdStoreForExport(hydratedSnapshot);
        if (snapshot.animals.length > 0 && coldSnapshot.animals.length === 0) {
          setBackupError(
            'The backup was not saved because the app could not read the herd records in memory. Wait for pending saves, or reload the page, then try again.'
          );
          return;
        }
        const exportSnapshot = applySampleBackupChoice(coldSnapshot);
        const stampSlug = formatTimestampedBackupSlug();
        const baseFilename = `pedigree-full-backup-${stampSlug}.json`;
        if (encryptBackupExport) {
          const rawJson = exportWorkspaceBackupJson(exportSnapshot);
          const filename = `pedigree-full-backup-${stampSlug}-encrypted.json`;
          const outputJson = JSON.stringify(
            await encryptTextWithPassphrase(rawJson, backupExportPassphrase, {
              payloadKind: 'json_backup',
              originalFileName: baseFilename,
            }),
            null,
            2
          );
          await downloadTextFile(filename, outputJson, 'application/json');
          void recordBackupExport('json', filename);
          setBackupFeedback(
            `Saved encrypted ${filename} to your browser's Downloads folder (${exportSnapshot.animals.length} animals, ${embeddedPhotosNote((exportSnapshot.animalPhotos ?? []).length)}${unreadableColdStoreNote(unreadableColdCount)}).`
          );
        } else {
          await downloadTextChunks(
            baseFilename,
            generateWorkspaceBackupJsonChunks(exportSnapshot),
            'application/json'
          );
          void recordBackupExport('json', baseFilename);
          setBackupFeedback(
            `Saved ${baseFilename} to your browser's Downloads folder (${exportSnapshot.animals.length} animals, ${embeddedPhotosNote((exportSnapshot.animalPhotos ?? []).length)}${unreadableColdStoreNote(unreadableColdCount)}).`
          );
        }
      } catch (err: unknown) {
        if (isQuotaExceededError(err)) writeStorageFullKnown();
        // Surfaced to user via setBackupError.
        setBackupError('Could not prepare the full JSON backup. Nothing was changed; try again.');
      } finally {
        setZipExportBusy(null);
      }
    });
  };

  const handleDownloadDatabaseOnlyBackup = async () => {
    await archiveExportLock.runLocked(async () => {
      setBackupError(null);
      if (passphraseRefused()) return;
      setZipExportBusy('json-light');
      try {
        const flushedSnapshot = onHydrateSnapshotForExport
          ? await onHydrateSnapshotForExport()
          : snapshot;
        const { snapshot: recordSnapshot, unreadableColdCount } =
          await includeColdStoreForExport(flushedSnapshot);
        const lightRecords = stripPhotoDataUrlsFromSnapshot(recordSnapshot);
        if (snapshot.animals.length > 0 && lightRecords.animals.length === 0) {
          setBackupError(
            'The backup was not saved because the app could not read the herd records in memory. Wait for pending saves, or reload the page, then try again.'
          );
          return;
        }
        const lightSnapshot = applySampleBackupChoice(lightRecords);
        const stampSlug = formatTimestampedBackupSlug();
        const baseFilename = `pedigree-records-only-${stampSlug}.json`;
        if (encryptBackupExport) {
          const rawJson = exportWorkspaceBackupJson(lightSnapshot);
          const filename = `pedigree-records-only-${stampSlug}-encrypted.json`;
          const outputJson = JSON.stringify(
            await encryptTextWithPassphrase(rawJson, backupExportPassphrase, {
              payloadKind: 'json_backup',
              originalFileName: baseFilename,
            }),
            null,
            2
          );
          await downloadTextFile(filename, outputJson, 'application/json');
          void recordBackupExport('json', filename);
          setBackupFeedback(
            `Saved encrypted lightweight records-only JSON to your browser's Downloads folder (${lightSnapshot.animals.length} animals; full-res photos skipped to preserve tab memory${unreadableColdStoreNote(unreadableColdCount)}).`
          );
        } else {
          await downloadTextChunks(
            baseFilename,
            generateWorkspaceBackupJsonChunks(lightSnapshot),
            'application/json'
          );
          void recordBackupExport('json', baseFilename);
          setBackupFeedback(
            `Saved lightweight records-only JSON to your browser's Downloads folder (${lightSnapshot.animals.length} animals; full-res photos skipped to preserve tab memory${unreadableColdStoreNote(unreadableColdCount)}).`
          );
        }
      } catch (err: unknown) {
        if (isQuotaExceededError(err)) writeStorageFullKnown();
        // Surfaced to user via setBackupError.
        setBackupError('Could not prepare the records-only JSON backup. Nothing was changed; try again.');
      } finally {
        setZipExportBusy(null);
      }
    });
  };

  const handleDownloadSqlite = async () => {
    await sqliteExportLock.runLocked(async () => {
      setBackupError(null);
      try {
        const bytes = await onExportSqliteBytes();
        if (!bytes) {
          setBackupError('Could not export the database file here. Use Timestamped Backup (.JSON) instead.');
          return;
        }
        const stampSlug = formatTimestampedBackupSlug();
        const filename = `pedigree-${stampSlug}.sqlite`;
        await downloadBinaryFile(filename, bytes, 'application/x-sqlite3');
        void recordBackupExport('sqlite', filename);
        setBackupFeedback(`Saved raw SQLite database to your browser's Downloads folder (${filename}).`);
      } catch (err: unknown) {
        if (isQuotaExceededError(err)) writeStorageFullKnown();
        // Surfaced to user via setBackupError.
        setBackupError('Could not export the database file. Try again, or use Timestamped Backup (.JSON).');
      }
    });
  };

  // The herd roster as a spreadsheet. It is an export, not a restore point, so it deliberately does
  // not record a backup export: a CSV-only week must not make the backup reminder look satisfied.
  const handleDownloadRecordsCsv = async () => {
    setBackupError(null);
    try {
      setZipExportBusy('csv');
      // The CSV only writes labels and photo file names, so it reads the light snapshot: hydrating
      // full-resolution photos for a spreadsheet is exactly the memory spike this export avoids.
      // Cold-store animals are added so the roster is not missing offloaded records.
      const { snapshot: coldSnapshot, unreadableColdCount } =
        await includeColdStoreForExport(snapshot);
      const exportSnapshot = applySampleBackupChoice(coldSnapshot);
      const filename = buildCleanCsvExportFileName(
        exportSnapshot.settings.workspaceName,
        undefined,
        todayDateIso()
      );
      await downloadTextFile(
        filename,
        exportAnimalsCsv(
          exportSnapshot.animals,
          exportSnapshot.speciesProfiles,
          exportSnapshot.settings,
          undefined,
          exportSnapshot.animalPhotos ?? []
        ),
        'text/csv;charset=utf-8'
      );
      setBackupFeedback(
        `Saved ${filename} to your browser's Downloads folder — ${exportSnapshot.animals.length} animal row(s) as a spreadsheet. A CSV opens in any spreadsheet app but cannot restore the workspace; keep a .JSON or .ZIP backup for that.${unreadableColdStoreNote(unreadableColdCount)}`
      );
    } catch (err: unknown) {
      if (isQuotaExceededError(err)) writeStorageFullKnown();
      // Surfaced to user via setBackupError.
      setBackupError(`${err instanceof Error ? err.message : 'Could not prepare records CSV.'} Try again.`);
    } finally {
      setZipExportBusy(null);
    }
  };

  return {
    handleDownloadRecordsCsv,
    handleDownloadTimestampedFullBackup,
    handleDownloadDatabaseOnlyBackup,
    handleDownloadSqlite,
  };
}
