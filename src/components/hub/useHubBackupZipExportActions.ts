/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The ZIP archive export handlers — the complete archive and the photos-only archive, each plain or encrypted.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useHubBackupActions.ts` so the ZIP archive export concern owns its imports.
 * Handlers are unchanged in body, order, guards, thresholds and messages.
 */
import { formatTimestampedBackupSlug } from '../../domain/syncAndExports';
import {
  wrapEncryptedZipContainer,
} from '../../domain/encryptedExport';
import {
  buildCompleteBackupZipOffThread,
  buildCompleteBackupZipToOpfsTmpOffThread,
  buildPhotosOnlyZipOffThread,
  buildPhotosOnlyZipToOpfsTmpOffThread,
} from '../../app/ports/offThreadWorkerClient';
import { encryptBytesWithPassphrase } from '../../app/ports/passphraseCrypto';
import { downloadBinaryFile, downloadTempOpfsExport } from '@utils/webFileActions';
import { isQuotaExceededError, writeStorageFullKnown } from '../../app/ports/storageProtection';
import { loadPendingKeeperAction } from '../../hooks/workspaceStore/pendingKeeperActionLazy';
import {
  archiveSizeText,
  completeArchiveSavedLine,
  skippedPhotoNote,
  unreadableColdStoreNote,
} from './hubBackupActionHelpers';
import type { HubBackupZipExportParams } from './hubBackupZipExportTypes';
import type { useHubBackupActionsParams } from './hubBackupActionsTypes';

export type { HubBackupZipExportParams } from './hubBackupZipExportTypes';

export function createHubBackupZipExportActions(
  params: useHubBackupActionsParams,
  prep: Pick<HubBackupZipExportParams, 'includeColdStoreForExport' | 'applySampleBackupChoice'>
) {
  const {
  allPhotos,
  archiveExportLock,
  backupExportPassphrase,
  encryptBackupExport,
  heavyZipGate,
  includeBinders,
  onHydrateSnapshotForExport,
  recordBackupExport,
  setBackupError,
  setBackupFeedback,
  setPendingHeavyZipExport,
  setZipExportBusy,
  snapshot,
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
  const handleDownloadCompleteZip = async (skipCaution = false) => {
    if (archiveExportLock.isLockedNow()) return;
    setBackupError(null);
    if (passphraseRefused()) return;
    if (!skipCaution && heavyZipGate.requiresConfirmation) {
      setPendingHeavyZipExport('complete');
      return;
    }
    await archiveExportLock.runLocked(async () => {
      setPendingHeavyZipExport(null);
      setZipExportBusy('complete');
      try {
        const hydratedSnapshot = onHydrateSnapshotForExport
          ? await onHydrateSnapshotForExport()
          : snapshot;
        const { snapshot: coldSnapshot, unreadableColdCount } =
          await includeColdStoreForExport(hydratedSnapshot);
        if (snapshot.animals.length > 0 && coldSnapshot.animals.length === 0) {
          setBackupError(
            'The archive was not saved because the app could not read the herd records in memory. Wait for pending saves, or reload the page, then try again.'
          );
          return;
        }
        const exportSnapshot = applySampleBackupChoice(coldSnapshot);
        await (await loadPendingKeeperAction()).b('backup', exportSnapshot);
        const stampSlug = formatTimestampedBackupSlug();
        const baseFilename = `pedigree-archive-${stampSlug}.zip`;
        if (encryptBackupExport) {
          const archive = await buildCompleteBackupZipOffThread(exportSnapshot, undefined, {
            includeBinders,
          });
          const env = await encryptBytesWithPassphrase(archive.bytes, backupExportPassphrase, {
            payloadKind: 'zip_archive',
            originalFileName: baseFilename,
          });
          const finalBytes = wrapEncryptedZipContainer(env, baseFilename);
          const filename = `pedigree-archive-${stampSlug}-encrypted.zip`;
          await downloadBinaryFile(filename, finalBytes, 'application/zip');
          await recordBackupExport('zip', filename);
          setBackupFeedback(
            completeArchiveSavedLine({
              filename,
              animalCount: archive.animalCount,
              photoCount: archive.photoCount,
              binderCount: archive.binderCount,
              binderExportEnabled: includeBinders,
              sizeText: archiveSizeText(finalBytes.byteLength),
              skippedPhotoNote:
                skippedPhotoNote(archive.skippedPhotoCount) +
                unreadableColdStoreNote(unreadableColdCount),
              encrypted: true,
              oversizeWarning: archive.oversizeWarning,
            })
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
            completeArchiveSavedLine({
              filename: baseFilename,
              animalCount: archive.animalCount,
              photoCount: archive.photoCount,
              binderCount: archive.binderCount,
              binderExportEnabled: includeBinders,
              sizeText: archiveSizeText(archive.byteSize),
              skippedPhotoNote:
                skippedPhotoNote(archive.skippedPhotoCount) +
                unreadableColdStoreNote(unreadableColdCount),
              oversizeWarning: archive.oversizeWarning,
            })
          );
        }
      } catch (err: unknown) {
        if (isQuotaExceededError(err)) writeStorageFullKnown();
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
    if (archiveExportLock.isLockedNow()) return;
    setBackupError(null);
    if (passphraseRefused()) return;
    if (!skipCaution && heavyZipGate.requiresConfirmation) {
      setPendingHeavyZipExport('photos');
      return;
    }
    await archiveExportLock.runLocked(async () => {
      setPendingHeavyZipExport(null);
      setZipExportBusy('photos');
      try {
        const hydratedSnapshot = onHydrateSnapshotForExport
          ? await onHydrateSnapshotForExport()
          : snapshot;
        const { snapshot: coldSnapshot, unreadableColdCount } =
          await includeColdStoreForExport(hydratedSnapshot);
        const exportSnapshot = applySampleBackupChoice(coldSnapshot);
        if ((exportSnapshot.animalPhotos ?? []).length === 0 && allPhotos.length === 0) {
          setBackupError('No animal photos to archive yet. Add a photo first.');
          return;
        }
        const stampSlug = formatTimestampedBackupSlug();
        const baseFilename = `pedigree-photos-${stampSlug}.zip`;
        if (encryptBackupExport) {
          const archive = await buildPhotosOnlyZipOffThread(exportSnapshot);
          const env = await encryptBytesWithPassphrase(archive.bytes, backupExportPassphrase, {
            payloadKind: 'zip_archive',
            originalFileName: baseFilename,
          });
          const finalBytes = wrapEncryptedZipContainer(env, baseFilename);
          const filename = `pedigree-photos-${stampSlug}-encrypted.zip`;
          await downloadBinaryFile(filename, finalBytes, 'application/zip');
          setBackupFeedback(
            `Saved encrypted ${filename} to your browser's Downloads folder (${archive.photoCount} organized image files across ${archive.animalCount} animals · ${archiveSizeText(finalBytes.byteLength)}${skippedPhotoNote(archive.skippedPhotoCount)}${unreadableColdStoreNote(unreadableColdCount)}).`
          );
        } else {
          const archive = await buildPhotosOnlyZipToOpfsTmpOffThread(exportSnapshot);
          await downloadTempOpfsExport(baseFilename, archive, 'application/zip');
          setBackupFeedback(
            `Saved ${baseFilename} to your browser's Downloads folder (${archive.photoCount} organized image files across ${archive.animalCount} animals · ${archiveSizeText(archive.byteSize)}${skippedPhotoNote(archive.skippedPhotoCount)}${unreadableColdStoreNote(unreadableColdCount)}).`
          );
        }
      } catch (err: unknown) {
        if (isQuotaExceededError(err)) writeStorageFullKnown();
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

  return {
    handleDownloadCompleteZip,
    handleDownloadPhotosOnlyZip,
  };
}
