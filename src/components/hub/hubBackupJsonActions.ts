/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: JSON, SQLite and CSV export handlers for the Import/Export hub.
 * PART 2 — FOR AI / DEVELOPERS: Extracted module; see parent panel/hook for wiring.
 */
import type { useHubBackupActionsParams } from './hubBackupActionTypes';
import { buildCleanCsvExportFileName, exportAnimalsCsv } from '../../domain/csvExport';
import { encryptTextWithPassphrase } from '../../app/ports/passphraseCrypto';
import { stripPhotoDataUrlsFromSnapshot } from '../../app/ports/photoHydration';
import {
  exportWorkspaceBackupJson,
  formatTimestampedBackupSlug,
  generateWorkspaceBackupJsonChunks,
} from '../../domain/syncAndExports';
import { todayDateIso, type WorkspaceSnapshot } from '../../domain/models';
import { downloadBinaryFile, downloadTextChunks, downloadTextFile } from '@utils/webFileActions';
import {
  backupPassphraseMissing,
  embeddedPhotosNote,
  handleBackupQuotaError,
  unreadableColdStoreNote,
} from './hubBackupMessages';
import { applySampleBackupChoice, includeColdStoreForExport } from './hubBackupExportSnapshot';
import { clearStorageFullKnown } from '../../app/ports/storageProtection';

const EMPTY_HERD_BACKUP_MESSAGE =
  'The backup was not saved because the app could not read the herd records in memory. Wait for pending saves, or reload the page, then try again.';

export function createHubBackupJsonActions(params: useHubBackupActionsParams) {
  const {
    archiveExportLock,
    backupExportPassphrase,
    encryptBackupExport,
    onHydrateSnapshotForExport,
    onExportSqliteBytes,
    recordBackupExport,
    setBackupError,
    setBackupFeedback,
    setZipExportBusy,
    snapshot,
    sqliteExportLock,
  } = params;

  const canStartJson = () => {
    setBackupError(null);
    return !backupPassphraseMissing(encryptBackupExport, backupExportPassphrase, setBackupError);
  };

  const prepareExportSnapshot = async (recordsOnly: boolean) => {
    const hydrated = onHydrateSnapshotForExport ? await onHydrateSnapshotForExport() : snapshot;
    const { snapshot: coldSnapshot, unreadableColdCount } = await includeColdStoreForExport(params, hydrated);
    const baseSnapshot = recordsOnly ? stripPhotoDataUrlsFromSnapshot(coldSnapshot) : coldSnapshot;
    if (snapshot.animals.length > 0 && baseSnapshot.animals.length === 0) {
      setBackupError(EMPTY_HERD_BACKUP_MESSAGE);
      return null;
    }
    return [applySampleBackupChoice(params, baseSnapshot), unreadableColdCount] as const;
  };

  const saveJsonSnapshot = async (
    exportSnapshot: WorkspaceSnapshot,
    stampSlug: string,
    kind: 'full-backup' | 'records-only'
  ) => {
    const baseFilename = `pedigree-${kind}-${stampSlug}.json`;
    // A records-only file carries no photo image data, so the file says so on its own header.
    const exportMeta = kind === 'records-only' ? { photosOmitted: true } : undefined;
    if (encryptBackupExport) {
      const filename = `pedigree-${kind}-${stampSlug}-encrypted.json`;
      const outputJson = JSON.stringify(
        await encryptTextWithPassphrase(exportWorkspaceBackupJson(exportSnapshot, exportMeta), backupExportPassphrase, {
          payloadKind: 'json_backup',
          originalFileName: baseFilename,
        }),
        null,
        2
      );
      await downloadTextFile(filename, outputJson, 'application/json');
      void recordBackupExport('json', filename);
      clearStorageFullKnown();
      return [filename, true] as const;
    }
    await downloadTextChunks(
      baseFilename,
      generateWorkspaceBackupJsonChunks(exportSnapshot, exportMeta),
      'application/json'
    );
    void recordBackupExport('json', baseFilename);
    clearStorageFullKnown();
    return [baseFilename, false] as const;
  };

  const handleDownloadTimestampedFullBackup = async () => {
    await archiveExportLock.runLocked(async () => {
      if (!canStartJson()) return;
      setZipExportBusy('json');
      try {
        const prepared = await prepareExportSnapshot(false);
        if (!prepared) return;
        const [exportSnapshot, unreadableColdCount] = prepared;
        const [filename, encrypted] = await saveJsonSnapshot(
          exportSnapshot,
          formatTimestampedBackupSlug(),
          'full-backup'
        );
        setBackupFeedback(
          `${encrypted ? 'Saved encrypted' : 'Saved'} ${filename} to your browser's Downloads folder (${exportSnapshot.animals.length} animals, ${embeddedPhotosNote((exportSnapshot.animalPhotos ?? []).length)}${unreadableColdStoreNote(unreadableColdCount)}).`
        );
      } catch (err: unknown) {
        handleBackupQuotaError(err);
        // Surfaced to user via setBackupError.
        setBackupError('Could not prepare the full JSON backup. Nothing was changed; try again.');
      } finally {
        setZipExportBusy(null);
      }
    });
  };

  const handleDownloadDatabaseOnlyBackup = async () => {
    await archiveExportLock.runLocked(async () => {
      if (!canStartJson()) return;
      setZipExportBusy('json-light');
      try {
        const prepared = await prepareExportSnapshot(true);
        if (!prepared) return;
        const [lightSnapshot, unreadableColdCount] = prepared;
        const [filename, encrypted] = await saveJsonSnapshot(
          lightSnapshot,
          formatTimestampedBackupSlug(),
          'records-only'
        );
        setBackupFeedback(
          `${encrypted ? 'Saved encrypted ' : 'Saved '}lightweight records-only JSON to your browser's Downloads folder (${lightSnapshot.animals.length} animals; full-res photos skipped to preserve tab memory${unreadableColdStoreNote(unreadableColdCount)}).`
        );
      } catch (err: unknown) {
        handleBackupQuotaError(err);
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
        clearStorageFullKnown();
        setBackupFeedback(`Saved raw SQLite database to your browser's Downloads folder (${filename}).`);
      } catch (err: unknown) {
        handleBackupQuotaError(err);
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
        await includeColdStoreForExport(params, snapshot);
      const exportSnapshot = applySampleBackupChoice(params, coldSnapshot);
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
          exportSnapshot.animalPhotos ?? [],
          exportSnapshot.shows ?? [],
          exportSnapshot.careLogs ?? []
        ),
        'text/csv;charset=utf-8'
      );
      clearStorageFullKnown();
      setBackupFeedback(
        `Saved ${filename} to your browser's Downloads folder — ${exportSnapshot.animals.length} animal row(s) as a spreadsheet. A CSV opens in any spreadsheet app but cannot restore the workspace; keep a .JSON or .ZIP backup for that.${unreadableColdStoreNote(unreadableColdCount)}`
      );
    } catch (err: unknown) {
      handleBackupQuotaError(err);
      // Surfaced to user via setBackupError.
      setBackupError(err instanceof Error ? `${err.message} Try again.` : 'Could not prepare records CSV. Try again.');
    } finally {
      setZipExportBusy(null);
    }
  };

  return [
    handleDownloadRecordsCsv,
    handleDownloadTimestampedFullBackup,
    handleDownloadDatabaseOnlyBackup,
    handleDownloadSqlite,
  ] as const;
}
