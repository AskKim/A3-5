/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Complete and photos-only ZIP export handlers for the Import/Export hub.
 * PART 2 — FOR AI / DEVELOPERS: Extracted module; see parent panel/hook for wiring.
 */
import type { useHubBackupActionsParams } from './hubBackupActionTypes';
import { wrapEncryptedZipContainer } from '../../domain/encryptedExport';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { formatTimestampedBackupSlug } from '../../domain/syncAndExports';
import {
  buildCompleteBackupZipOffThread,
  buildCompleteBackupZipToOpfsTmpOffThread,
  buildPhotosOnlyZipOffThread,
  buildPhotosOnlyZipToOpfsTmpOffThread,
} from '../../app/ports/offThreadWorkerClient';
import { encryptBytesWithPassphrase } from '../../app/ports/passphraseCrypto';
import { buildCompleteArchiveSavedLine } from './backupSavedSentence';
import { downloadBinaryFile, downloadTempOpfsExport } from '@utils/webFileActions';
import { loadPendingKeeperAction } from '../../hooks/workspaceStore/pendingKeeperActionLazy';
import {
  backupPassphraseMissing,
  handleBackupQuotaError,
  skippedPhotoNote,
  unreadableColdStoreNote,
} from './hubBackupMessages';
import { applySampleBackupChoice, includeColdStoreForExport } from './hubBackupExportSnapshot';
import { clearStorageFullKnown } from '../../app/ports/storageProtection';

export function createHubBackupArchiveActions(params: useHubBackupActionsParams) {
  const {
    archiveExportLock,
    backupExportPassphrase,
    encryptBackupExport,
    heavyZipGate,
    includeBinders,
    onHydrateSnapshotForExport,
    allPhotos,
    recordBackupExport,
    setBackupError,
    setBackupFeedback,
    setPendingHeavyZipExport,
    setZipExportBusy,
    snapshot,
  } = params;

  const prepareSnapshot = async () => {
    const hydratedSnapshot = onHydrateSnapshotForExport
      ? await onHydrateSnapshotForExport()
      : snapshot;
    const { snapshot: coldSnapshot, unreadableColdCount } =
      await includeColdStoreForExport(params, hydratedSnapshot);
    return [coldSnapshot, unreadableColdCount] as const;
  };

  const completeSavedLine = (
    filename: string,
    archive: {
      animalCount: number;
      photoCount: number;
      binderCount: number;
      skippedPhotoCount?: number;
      oversizeWarning?: string | null;
    },
    sizeBytes: number,
    encrypted: boolean,
    unreadableColdCount: number
  ) =>
    buildCompleteArchiveSavedLine({
      filename,
      animalCount: archive.animalCount,
      photoCount: archive.photoCount,
      binderCount: archive.binderCount,
      binderExportEnabled: includeBinders,
      sizeText: formatByteSizePure(sizeBytes),
      skippedPhotoNote: skippedPhotoNote(archive.skippedPhotoCount) + unreadableColdStoreNote(unreadableColdCount),
      encrypted,
      oversizeWarning: archive.oversizeWarning,
    });

  const canStartZip = (kind: 'complete' | 'photos', skipCaution: boolean) => {
    if (archiveExportLock.isLockedNow()) return false;
    setBackupError(null);
    if (backupPassphraseMissing(encryptBackupExport, backupExportPassphrase, setBackupError)) return false;
    if (!skipCaution && heavyZipGate.requiresConfirmation) {
      setPendingHeavyZipExport(kind);
      return false;
    }
    return true;
  };

  const buildEncryptedZip = async (bytes: Uint8Array, baseFilename: string) => {
    const env = await encryptBytesWithPassphrase(bytes, backupExportPassphrase, {
      payloadKind: 'zip_archive',
      originalFileName: baseFilename,
    });
    return wrapEncryptedZipContainer(env, baseFilename);
  };

  const handleDownloadCompleteZip = async (skipCaution = false) => {
    if (!canStartZip('complete', skipCaution)) return;
    await archiveExportLock.runLocked(async () => {
      setPendingHeavyZipExport(null);
      setZipExportBusy('complete');
      try {
        const [coldSnapshot, unreadableColdCount] = await prepareSnapshot();
        if (snapshot.animals.length > 0 && coldSnapshot.animals.length === 0) {
          setBackupError(
            'The archive was not saved because the app could not read the herd records in memory. Wait for pending saves, or reload the page, then try again.'
          );
          return;
        }
        const exportSnapshot = applySampleBackupChoice(params, coldSnapshot);
        await (await loadPendingKeeperAction()).b('backup', exportSnapshot);
        const stampSlug = formatTimestampedBackupSlug();
        const baseFilename = `pedigree-archive-${stampSlug}.zip`;
        if (encryptBackupExport) {
          const archive = await buildCompleteBackupZipOffThread(exportSnapshot, undefined, {
            includeBinders,
          });
          const finalBytes = await buildEncryptedZip(archive.bytes, baseFilename);
          const filename = `pedigree-archive-${stampSlug}-encrypted.zip`;
          await downloadBinaryFile(filename, finalBytes, 'application/zip');
          await recordBackupExport('zip', filename);
          setBackupFeedback(
            completeSavedLine(filename, archive, finalBytes.byteLength, true, unreadableColdCount)
          );
        } else {
          const archive = await buildCompleteBackupZipToOpfsTmpOffThread(
            exportSnapshot,
            undefined,
            { includeBinders }
          );
          await downloadTempOpfsExport(baseFilename, archive, 'application/zip');
          await recordBackupExport('zip', baseFilename);
          setBackupFeedback(
            completeSavedLine(baseFilename, archive, archive.byteSize, false, unreadableColdCount)
          );
        }
        clearStorageFullKnown();
      } catch (err: unknown) {
        handleBackupQuotaError(err);
        // Surfaced to user via setBackupError.
        setBackupError(
          heavyZipGate.requiresConfirmation
            ? 'Could not build the complete archive (.ZIP) on this device or browser, so use Timestamped Full Backup (.JSON) instead.'
            : 'Could not build the complete archive (.ZIP), so use Timestamped Full Backup (.JSON) instead.'
        );
      } finally {
        await (await loadPendingKeeperAction()).c();
        setZipExportBusy(null);
      }
    });
  };

  const handleDownloadPhotosOnlyZip = async (skipCaution = false) => {
    if (!canStartZip('photos', skipCaution)) return;
    await archiveExportLock.runLocked(async () => {
      setPendingHeavyZipExport(null);
      setZipExportBusy('photos');
      try {
        const [coldSnapshot, unreadableColdCount] = await prepareSnapshot();
        const exportSnapshot = applySampleBackupChoice(params, coldSnapshot);
        if ((exportSnapshot.animalPhotos ?? []).length === 0 && allPhotos.length === 0) {
          setBackupError('No animal photos to archive yet. Add a photo first.');
          return;
        }
        const stampSlug = formatTimestampedBackupSlug();
        const baseFilename = `pedigree-photos-${stampSlug}.zip`;
        if (encryptBackupExport) {
          const archive = await buildPhotosOnlyZipOffThread(exportSnapshot);
          const finalBytes = await buildEncryptedZip(archive.bytes, baseFilename);
          const filename = `pedigree-photos-${stampSlug}-encrypted.zip`;
          await downloadBinaryFile(filename, finalBytes, 'application/zip');
          setBackupFeedback(
            `Saved encrypted ${filename} to your browser's Downloads folder (${archive.photoCount} organized image files across ${archive.animalCount} animals · ${formatByteSizePure(finalBytes.byteLength)}${skippedPhotoNote(archive.skippedPhotoCount)}${unreadableColdStoreNote(unreadableColdCount)}).${archive.oversizeWarning ? ` ${archive.oversizeWarning}` : ''}`
          );
        } else {
          const archive = await buildPhotosOnlyZipToOpfsTmpOffThread(exportSnapshot);
          await downloadTempOpfsExport(baseFilename, archive, 'application/zip');
          setBackupFeedback(
            `Saved ${baseFilename} to your browser's Downloads folder (${archive.photoCount} organized image files across ${archive.animalCount} animals · ${formatByteSizePure(archive.byteSize)}${skippedPhotoNote(archive.skippedPhotoCount)}${unreadableColdStoreNote(unreadableColdCount)}).${archive.oversizeWarning ? ` ${archive.oversizeWarning}` : ''}`
          );
        }
        clearStorageFullKnown();
      } catch (err: unknown) {
        handleBackupQuotaError(err);
        // Surfaced to user via setBackupError.
        setBackupError(
          heavyZipGate.requiresConfirmation
            ? 'Could not build the photos-only archive (.ZIP) on this device or browser, so use Timestamped Full Backup (.JSON) instead.'
            : 'Could not build the photos-only archive (.ZIP), so use Timestamped Full Backup (.JSON) instead.'
        );
      } finally {
        setZipExportBusy(null);
      }
    });
  };

  return [handleDownloadCompleteZip, handleDownloadPhotosOnlyZip] as const;
}
