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
 */
import { Archive } from 'lucide-react';
import React from 'react';
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import {
  wrapEncryptedZipContainer,
  tryExtractEncryptedEnvelopeFromZip,
  tryParseEncryptedEnvelopeJson,
  EncryptedPayloadEnvelope,
} from '../../domain/encryptedExport';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { MAX_JSON_BACKUP_BYTES, MAX_SQLITE_DB_BYTES, MAX_ZIP_ARCHIVE_BYTES, validateUploadFileSize } from '../../domain/inputSanitization';
import { AnimalPhoto, WorkspaceSnapshot, todayDateIso } from '../../domain/models';
import { buildCleanCsvExportFileName, exportAnimalsCsv } from '../../domain/csvExport';
import {
  exportWorkspaceBackupJson,
  formatTimestampedBackupSlug,
  generateWorkspaceBackupJsonChunks,
  stripSampleDataFromSnapshot,
} from '../../domain/syncAndExports';
import {
  buildCompleteBackupZipOffThread,
  buildCompleteBackupZipToOpfsTmpOffThread,
  buildPhotosOnlyZipOffThread,
  buildPhotosOnlyZipToOpfsTmpOffThread,
  inspectBackupArchiveOffThread,
} from '../../app/ports/offThreadWorkerClient';
import { decryptBytesWithPassphrase, decryptTextWithPassphrase, encryptBytesWithPassphrase, encryptTextWithPassphrase } from '../../app/ports/passphraseCrypto';
import { stripPhotoDataUrlsFromSnapshot } from '../../app/ports/photoHydration';
import { readBlobAsArrayBuffer, readBlobAsText } from '../../utils/es2018Shims';
import { describeFailedRestore, describeUnreadableBackup } from './backupSentences';
import { buildCompleteArchiveSavedLine } from './backupSavedSentence';
import { mergeColdStoreBundlesIntoExportSnapshot } from '../../domain/backupVaultMerge';
import type { UnpackedColdStoreBundle } from '../../domain/backupVaultMerge';
import { loadOpfsColdBundlesForExport } from '../../app/ports/opfsStorage';
import {
  downloadBinaryFile,
  downloadTempOpfsExport,
  downloadTextChunks,
  downloadTextFile,
} from '../../utils/webFileActions';
import type { Dispatch, SetStateAction } from 'react';
import type { HeavyZipExportGate, TierStoragePolicy } from '../../engine/primitives/deviceCapabilityProfile';
import type { DeviceCapabilityTierNumber } from '../../engine/primitives/deviceCapabilityProfile';

export interface useHubBackupActionsParams {
  activeDeviceTier: DeviceCapabilityTierNumber;
  activeTierPolicy: TierStoragePolicy;
  allPhotos: AnimalPhoto[];
  archiveExportLock: { isSubmitting: boolean; isLockedNow: () => boolean; runLocked: <T>(fn: () => Promise<T> | T) => Promise<{ skipped: boolean; value?: T | undefined; }>; };
  backupExportPassphrase: string;
  encryptBackupExport: boolean;
  /** True when the keeper chose to leave sample animals (and their children) out of backups. */
  excludeSampleDataFromBackups?: boolean;
  heavyZipGate: HeavyZipExportGate;
  /** False when the binder module is switched off, so no archive claims a binder it did not write. */
  includeBinders: boolean;
  /** Loads cold-store bundles so an export carries offloaded animals, photos and care logs. */
  loadColdStoreBundlesForExport?: (
    settings: WorkspaceSnapshot['settings']
  ) => Promise<{ bundles: UnpackedColdStoreBundle[]; unreadableCount: number }>;
  pendingRestoreInspection: { inspection: PreRestoreArchiveInspection; mode: "merge" | "replace"; jsonText?: string | undefined; archiveBytes?: Uint8Array<ArrayBufferLike> | undefined; sqliteBytes?: Uint8Array<ArrayBufferLike> | undefined; } | null;
  pendingRestorePassphrasePrompt: { fileName: string; sourceFormat: "json" | "zip"; mode: "merge" | "replace"; envelope: EncryptedPayloadEnvelope; passphrase: string; error: string | null; } | null;
  restoreCommitLock: { isSubmitting: boolean; isLockedNow: () => boolean; runLocked: <T>(fn: () => Promise<T> | T) => Promise<{ skipped: boolean; value?: T | undefined; }>; };
  setBackupError: Dispatch<SetStateAction<string | null>>;
  setBackupFeedback: Dispatch<SetStateAction<string | null>>;
  setImportError: Dispatch<SetStateAction<string | null>>;
  setImportFeedback: Dispatch<SetStateAction<string | null>>;
  /**
   * The restore's summary lines, handed to the card that outlives this panel. When a caller does not
   * pass it, the lines go to `importFeedback` as before, so no caller loses the words.
   */
  onRestoreSummary?: (lines: string[]) => void;
  setPendingHeavyZipExport: Dispatch<SetStateAction<"complete" | "photos" | null>>;
  setPendingLargeRestore: Dispatch<SetStateAction<{ file: File; kind: "archive" | "sqlite"; mode?: "merge" | "replace" | undefined; } | null>>;
  setPendingRestoreInspection: Dispatch<SetStateAction<{ inspection: PreRestoreArchiveInspection; mode: "merge" | "replace"; jsonText?: string | undefined; archiveBytes?: Uint8Array<ArrayBufferLike> | undefined; sqliteBytes?: Uint8Array<ArrayBufferLike> | undefined; } | null>>;
  setPendingRestorePassphrasePrompt: Dispatch<SetStateAction<{ fileName: string; sourceFormat: "json" | "zip"; mode: "merge" | "replace"; envelope: EncryptedPayloadEnvelope; passphrase: string; error: string | null; } | null>>;
  setRestoreInspectBusy: Dispatch<SetStateAction<boolean>>;
  setZipExportBusy: Dispatch<SetStateAction<"complete" | "json" | "json-light" | "photos" | "csv" | null>>;
  sqliteExportLock: { isSubmitting: boolean; isLockedNow: () => boolean; runLocked: <T>(fn: () => Promise<T> | T) => Promise<{ skipped: boolean; value?: T | undefined; }>; };
  onHydrateSnapshotForExport?: ( targetSnapshot?: WorkspaceSnapshot, filterSpecies?: string ) => Promise<WorkspaceSnapshot>;
  onInspectSqliteRestoreBytes?: ( bytes: Uint8Array, fileName?: string ) => Promise<PreRestoreArchiveInspection>;
  /** Resolves with the import summary lines, when the import produced them. */
  onImportBackupArchive: ( bytes: Uint8Array, fileName: string, mode: 'merge' | 'replace' ) => Promise<string[] | undefined>;
  snapshot: WorkspaceSnapshot;
  onImportSqliteBytes: (bytes: Uint8Array) => Promise<void>;
  onImportJson: (jsonText: string, mode: 'merge' | 'replace') => Promise<string[] | undefined>;
  onExportSqliteBytes: () => Promise<Uint8Array | null>;
  recordBackupExport: ( format: 'zip' | 'sqlite' | 'json', fileName?: string ) => Promise<void> | void;
}

/**
 * Names skipped photos in an export message instead of leaving only a smaller count — an archive
 * that quietly omits an unreadable image still looks complete to the keeper.
 */
function skippedPhotoNote(count: number | undefined): string {
  const skipped = count ?? 0;
  if (skipped <= 0) return '';
  return ` · ${skipped} photo${skipped === 1 ? '' : 's'} skipped (image data unreadable)`;
}

/** Content checks: the backup door follows what the file holds, not its extension. */
function hasSqliteMagicBytes(bytes: Uint8Array): boolean {
  const magic = 'SQLite format 3\0';
  if (bytes.length < magic.length) return false;
  for (let i = 0; i < magic.length; i += 1) {
    if (bytes[i] !== magic.charCodeAt(i)) return false;
  }
  return true;
}

function hasZipMagicBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    (bytes[2] === 0x03 || bytes[2] === 0x05 || bytes[2] === 0x07) &&
    (bytes[3] === 0x04 || bytes[3] === 0x06 || bytes[3] === 0x08)
  );
}

function looksLikeJsonBytes(bytes: Uint8Array): boolean {
  if (bytes.length === 0) return false;
  try {
    const head = new TextDecoder('utf-8').decode(bytes.subarray(0, 64));
    return head.replace(/^\uFEFF/, '').trimStart().startsWith('{');
  } catch {
    // Absence is the answer: bytes that do not decode as UTF-8 are not a JSON backup.
    return false;
  }
}

/**
 * Names a cold-store bundle that could not be read during an export, so a file never silently
 * misses an offloaded animal while its sentence still reads complete.
 */
function unreadableColdStoreNote(count: number | undefined): string {
  const skipped = count ?? 0;
  if (skipped <= 0) return '';
  return ` · ${skipped} offloaded animal backup${skipped === 1 ? '' : 's'} skipped (could not be read)`;
}

/**
 * H5: both restore doors share the sentences in `backupSentences.ts`, so one plain line covers a file
 * that cannot be read and one that read fine but could not be restored. Re-exported here because the
 * hub's own callers import it from this module.
 */
export { describeFailedRestore, describeUnreadableBackup };

export function useHubBackupActions({
  activeDeviceTier,
  activeTierPolicy,
  allPhotos,
  archiveExportLock,
  backupExportPassphrase,
  encryptBackupExport,
  excludeSampleDataFromBackups = false,
  heavyZipGate,
  includeBinders,
  loadColdStoreBundlesForExport,
  pendingRestoreInspection,
  pendingRestorePassphrasePrompt,
  restoreCommitLock,
  setBackupError,
  setBackupFeedback,
  setImportError,
  setImportFeedback,
  onRestoreSummary,
  setPendingHeavyZipExport,
  setPendingLargeRestore,
  setPendingRestoreInspection,
  setPendingRestorePassphrasePrompt,
  setRestoreInspectBusy,
  setZipExportBusy,
  sqliteExportLock,
  onHydrateSnapshotForExport,
  onInspectSqliteRestoreBytes,
  onImportBackupArchive,
  snapshot,
  onImportSqliteBytes,
  onImportJson,
  onExportSqliteBytes,
  recordBackupExport,
}: useHubBackupActionsParams) {
  const readColdStoreBundles = loadColdStoreBundlesForExport ?? loadOpfsColdBundlesForExport;
  /** Adds every cold-store bundle to the snapshot an export writes, so nothing offloaded is left out. */
  const includeColdStoreForExport = async (base: WorkspaceSnapshot) => {
    let loaded: { bundles: UnpackedColdStoreBundle[]; unreadableCount: number };
    try {
      loaded = await readColdStoreBundles(base.settings);
    } catch {
      // A failed cold-store read is counted, not hidden: the export sentence names it.
      loaded = { bundles: [], unreadableCount: 1 };
    }
    const merged = mergeColdStoreBundlesIntoExportSnapshot(base, loaded.bundles);
    return { snapshot: merged.snapshot, unreadableColdCount: loaded.unreadableCount };
  };
  /** Applies the keeper's sample-data choice after the empty-export guard has run. */
  const applySampleBackupChoice = (base: WorkspaceSnapshot): WorkspaceSnapshot =>
    excludeSampleDataFromBackups ? stripSampleDataFromSnapshot(base) : base;

  const handleDownloadTimestampedFullBackup = async () => {
    await archiveExportLock.runLocked(async () => {
      setBackupError(null);
      if (encryptBackupExport && backupExportPassphrase.length < 8) {
        setBackupError(
          'Enter an encryption passphrase of at least 8 characters before exporting an encrypted backup.'
        );
        return;
      }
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
            `Saved encrypted ${filename} to your browser's Downloads folder (${exportSnapshot.animals.length} animals, ${(exportSnapshot.animalPhotos ?? []).length} embedded photos${unreadableColdStoreNote(unreadableColdCount)}).`
          );
        } else {
          await downloadTextChunks(
            baseFilename,
            generateWorkspaceBackupJsonChunks(exportSnapshot),
            'application/json'
          );
          void recordBackupExport('json', baseFilename);
          setBackupFeedback(
            `Saved ${baseFilename} to your browser's Downloads folder (${exportSnapshot.animals.length} animals, ${(exportSnapshot.animalPhotos ?? []).length} embedded photos${unreadableColdStoreNote(unreadableColdCount)}).`
          );
        }
      } catch (err: unknown) {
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
      if (encryptBackupExport && backupExportPassphrase.length < 8) {
        setBackupError(
          'Enter an encryption passphrase of at least 8 characters before exporting an encrypted backup.'
        );
        return;
      }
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
        // Surfaced to user via setBackupError.
        setBackupError('Could not prepare the records-only JSON backup. Nothing was changed; try again.');
      } finally {
        setZipExportBusy(null);
      }
    });
  };

  const handleDownloadCompleteZip = async (skipCaution = false) => {
    if (archiveExportLock.isLockedNow()) return;
    setBackupError(null);
    if (encryptBackupExport && backupExportPassphrase.length < 8) {
      setBackupError(
        'Enter an encryption passphrase of at least 8 characters before exporting an encrypted backup.'
      );
      return;
    }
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
          void recordBackupExport('zip', filename);
          setBackupFeedback(
            buildCompleteArchiveSavedLine({
              filename,
              animalCount: archive.animalCount,
              photoCount: archive.photoCount,
              binderCount: archive.binderCount,
              binderExportEnabled: includeBinders,
              sizeText: formatByteSizePure(finalBytes.byteLength),
              skippedPhotoNote:
                skippedPhotoNote(archive.skippedPhotoCount) +
                unreadableColdStoreNote(unreadableColdCount),
              encrypted: true,
            })
          );
        } else {
          const archive = await buildCompleteBackupZipToOpfsTmpOffThread(
            exportSnapshot,
            undefined,
            { includeBinders }
          );
          await downloadTempOpfsExport(baseFilename, archive, 'application/zip');
          void recordBackupExport('zip', baseFilename);
          setBackupFeedback(
            buildCompleteArchiveSavedLine({
              filename: baseFilename,
              animalCount: archive.animalCount,
              photoCount: archive.photoCount,
              binderCount: archive.binderCount,
              binderExportEnabled: includeBinders,
              sizeText: formatByteSizePure(archive.byteSize),
              skippedPhotoNote:
                skippedPhotoNote(archive.skippedPhotoCount) +
                unreadableColdStoreNote(unreadableColdCount),
            })
          );
        }
      } catch (err: unknown) {
        // Surfaced to user via setBackupError.
        setBackupError(
          heavyZipGate.requiresConfirmation
            ? 'Could not build the complete archive (.ZIP); this device or browser is older or low-memory, so use Timestamped Backup (.JSON) instead.'
            : 'Could not build the complete archive (.ZIP). Try again, or use Timestamped Backup (.JSON).'
        );
      } finally {
        setZipExportBusy(null);
      }
    });
  };

  const handleDownloadPhotosOnlyZip = async (skipCaution = false) => {
    if (archiveExportLock.isLockedNow()) return;
    setBackupError(null);
    if (encryptBackupExport && backupExportPassphrase.length < 8) {
      setBackupError(
        'Enter an encryption passphrase of at least 8 characters before exporting an encrypted backup.'
      );
      return;
    }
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
          setBackupError('No animal photos stored yet to archive.');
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
            `Saved encrypted ${filename} to your browser's Downloads folder (${archive.photoCount} organized image files across ${archive.animalCount} animals · ${formatByteSizePure(finalBytes.byteLength)}${skippedPhotoNote(archive.skippedPhotoCount)}${unreadableColdStoreNote(unreadableColdCount)}).`
          );
        } else {
          const archive = await buildPhotosOnlyZipToOpfsTmpOffThread(exportSnapshot);
          await downloadTempOpfsExport(baseFilename, archive, 'application/zip');
          setBackupFeedback(
            `Saved ${baseFilename} to your browser's Downloads folder (${archive.photoCount} organized image files across ${archive.animalCount} animals · ${formatByteSizePure(archive.byteSize)}${skippedPhotoNote(archive.skippedPhotoCount)}${unreadableColdStoreNote(unreadableColdCount)}).`
          );
        }
      } catch (err: unknown) {
        // Surfaced to user via setBackupError.
        setBackupError(
          heavyZipGate.requiresConfirmation
            ? 'Could not build the photos-only archive (.ZIP); this device or browser is older or low-memory, so use Timestamped Backup (.JSON) instead.'
            : 'Could not build the photos-only archive (.ZIP). Try again, or use Timestamped Backup (.JSON).'
        );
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
        // Surfaced to user via setBackupError.
        setBackupError('Could not export the database file. Try again, or use Timestamped Backup (.JSON).');
      }
    });
  };

  // =========================================================================
  // Section 2: Native Imports & Sync Handlers
  // =========================================================================

  const handleBackupArchiveUpload = async (
    file: File | undefined,
    mode: 'merge' | 'replace',
    skipTierCheck = false
  ) => {
    if (!file) return;
    setImportError(null);
    setImportFeedback(null);
    setPendingRestorePassphrasePrompt(null);
    setPendingRestoreInspection(null);
    let jsonText: string | null = null;
    try {
      const lower = file.name.toLowerCase();
      let headBytes = new Uint8Array(0);
      try {
        headBytes = new Uint8Array(await readBlobAsArrayBuffer(file.slice(0, 64)));
      } catch {
        // Fall back to the extension when the browser cannot peek the first bytes.
      }
      if (hasSqliteMagicBytes(headBytes)) {
        await handleSqliteUpload(file, skipTierCheck);
        return;
      }
      const hasZipMagic = hasZipMagicBytes(headBytes);
      const hasJsonStart = looksLikeJsonBytes(headBytes);
      const isJson = hasZipMagic
        ? false
        : hasJsonStart
        ? true
        : lower.endsWith('.json') && !lower.endsWith('.zip');
      const sizeCheck = validateUploadFileSize(
        file.name,
        file.size,
        isJson ? MAX_JSON_BACKUP_BYTES : MAX_ZIP_ARCHIVE_BYTES,
        isJson ? 'a JSON backup file' : 'a backup .ZIP archive'
      );
      if (!sizeCheck.ok) {
        setImportError(sizeCheck.error);
        return;
      }
      if (
        !skipTierCheck &&
        activeDeviceTier <= 2 &&
        file.size > activeTierPolicy.maxSafeImportBytesHint
      ) {
        setPendingLargeRestore({ file, kind: 'archive', mode });
        return;
      }
      setPendingLargeRestore(null);
      if (isJson) {
        const text = await readBlobAsText(file);
        jsonText = text;
        const encryptedEnvelope = tryParseEncryptedEnvelopeJson(text);
        if (encryptedEnvelope) {
          setPendingRestorePassphrasePrompt({
            fileName: file.name,
            sourceFormat: 'json',
            mode,
            envelope: encryptedEnvelope,
            passphrase: '',
            error: null,
          });
          return;
        }
        setRestoreInspectBusy(true);
        const bytes = new TextEncoder().encode(text);
        const { inspection } = await inspectBackupArchiveOffThread(
          bytes,
          file.name,
          snapshot,
          false
        );
        setPendingRestoreInspection({
          inspection,
          mode,
          jsonText: text,
        });
      } else {
        const buf = await readBlobAsArrayBuffer(file);
        const rawBytes = new Uint8Array(buf);
        const encryptedEnvelope = tryExtractEncryptedEnvelopeFromZip(rawBytes, file.name);
        if (encryptedEnvelope) {
          setPendingRestorePassphrasePrompt({
            fileName: file.name,
            sourceFormat: 'zip',
            mode,
            envelope: encryptedEnvelope,
            passphrase: '',
            error: null,
          });
          return;
        }
        setRestoreInspectBusy(true);
        const { inspection } = await inspectBackupArchiveOffThread(
          rawBytes,
          file.name,
          snapshot,
          false
        );
        setPendingRestoreInspection({
          inspection,
          mode,
          archiveBytes: rawBytes,
        });
      }
    } catch (err) {
      // Surfaced to user via setImportError. The sentence is ours, so no parser text reaches a keeper,
      // and the merge input says the same words as the restore input. The error is passed only so a
      // whole file refused for its schema is not called half a backup.
      setImportError(describeUnreadableBackup(file.name, jsonText, err));
    } finally {
      setRestoreInspectBusy(false);
    }
  };

  const handleDecryptAndInspectBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingRestorePassphrasePrompt) return;
    const prompt = pendingRestorePassphrasePrompt;
    setRestoreInspectBusy(true);
    try {
      if (prompt.sourceFormat === 'json') {
        const plainText = await decryptTextWithPassphrase(prompt.envelope, prompt.passphrase);
        const plainBytes = new TextEncoder().encode(plainText);
        const { inspection } = await inspectBackupArchiveOffThread(
          plainBytes,
          prompt.fileName,
          snapshot,
          true
        );
        setPendingRestorePassphrasePrompt(null);
        setPendingRestoreInspection({
          inspection,
          mode: prompt.mode,
          jsonText: plainText,
        });
      } else {
        const plainBytes = await decryptBytesWithPassphrase(prompt.envelope, prompt.passphrase);
        const { inspection } = await inspectBackupArchiveOffThread(
          plainBytes,
          prompt.fileName,
          snapshot,
          true
        );
        setPendingRestorePassphrasePrompt(null);
        setPendingRestoreInspection({
          inspection,
          mode: prompt.mode,
          archiveBytes: plainBytes,
        });
      }
    } catch {
      // Surfaced to user via passphrase prompt error state. A decrypt error is never shown: its text
      // names cipher internals, so the keeper gets the one sentence that says what to try next.
      setPendingRestorePassphrasePrompt((prev) =>
        prev
          ? { ...prev, error: 'Incorrect passphrase or damaged encrypted archive. Try again.' }
          : null
      );
    } finally {
      setRestoreInspectBusy(false);
    }
  };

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
          publishRestoreSummary([`Restored SQLite database "${pending.inspection.fileName}".`]);
        } else if (pending.jsonText !== undefined) {
          const summaryLines = await onImportJson(pending.jsonText, pending.mode);
          publishRestoreSummary(
            summaryLines && summaryLines.length > 0
              ? summaryLines
              : [`${pending.mode === 'replace' ? 'Restored' : 'Merged'} JSON backup "${pending.inspection.fileName}".`]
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
              : [`${pending.mode === 'replace' ? 'Restored' : 'Merged'} archive "${pending.inspection.fileName}".`]
          );
        }
        setPendingRestoreInspection(null);
      } catch (err) {
        // Surfaced to user via setImportError. The sentence is ours, so no parser text reaches a keeper.
        setImportError(describeFailedRestore(pending.inspection.fileName, err));
      }
    });
  };

  const handleSqliteUpload = async (file: File | undefined, skipTierCheck = false) => {
    if (!file) return;
    setImportError(null);
    setImportFeedback(null);
    setPendingRestorePassphrasePrompt(null);
    setPendingRestoreInspection(null);
    try {
      const sizeCheck = validateUploadFileSize(
        file.name,
        file.size,
        MAX_SQLITE_DB_BYTES,
        'a SQLite database'
      );
      if (!sizeCheck.ok) {
        setImportError(sizeCheck.error);
        return;
      }
      if (
        !skipTierCheck &&
        activeDeviceTier <= 2 &&
        file.size > activeTierPolicy.maxSafeImportBytesHint
      ) {
        setPendingLargeRestore({ file, kind: 'sqlite' });
        return;
      }
      setPendingLargeRestore(null);
      const buf = await readBlobAsArrayBuffer(file);
      const sqliteBytes = new Uint8Array(buf);
      if (
        !hasSqliteMagicBytes(sqliteBytes) &&
        (hasZipMagicBytes(sqliteBytes) || looksLikeJsonBytes(sqliteBytes))
      ) {
        // A JSON or ZIP backup renamed to `.sqlite` is still a JSON or ZIP backup.
        await handleBackupArchiveUpload(
          new File([sqliteBytes], file.name, { type: file.type || 'application/octet-stream' }),
          'replace',
          skipTierCheck
        );
        return;
      }
      if (onInspectSqliteRestoreBytes) {
        setRestoreInspectBusy(true);
        const inspection = await onInspectSqliteRestoreBytes(sqliteBytes, file.name);
        setPendingRestoreInspection({
          inspection,
          mode: 'replace',
          sqliteBytes,
        });
      } else {
        await onImportSqliteBytes(sqliteBytes);
      }
    } catch (err) {
      // Surfaced to user via setImportError. The sentence is ours, so no parser text reaches a keeper.
      setImportError(describeUnreadableBackup(file.name, null, err));
    } finally {
      setRestoreInspectBusy(false);
    }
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
      // Surfaced to user via setBackupError.
      setBackupError(err instanceof Error ? err.message : 'Could not prepare records CSV.');
    } finally {
      setZipExportBusy(null);
    }
  };

  // A file opened with the installed PWA (`file_handlers`) or handed over by the Android shell never
  // touches a file input, so it enters through the same inspection/restore path the buttons use.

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
