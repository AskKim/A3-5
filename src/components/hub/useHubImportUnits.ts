/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The two small import-hub handlers kept together — the delta sync file upload and the optional exporter runner.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useHubImportActions.ts`; the delta upload and exporter runner share one file so the
 * bundle does not pay for two more module wrappers. Each hook keeps its own params subset and the
 * same behavior, guards, limits and messages as before.
 */
import {
  formatReadableByteLimit,
  MAX_DELTA_BATCH_FILES,
  MAX_DELTA_BATCH_TOTAL_BYTES,
  MAX_DELTA_JSON_BYTES,
  hasJsonMagic,
  sanitizeFileName,
  validateUploadFileSize,
} from '../../domain/inputSanitization';
import type { SyncOperation } from '../../domain/syncOutbox';
import {
  EncryptedSyncPassphraseError,
  parseDeltaFileTextAsync,
} from '../../app/ports/localSyncChannels';
import type { ExternalExporterDescriptor } from '../../domain/exporters/exporterTypes';
import { runExternalExporter } from '../../domain/exporters/registry';
import { downloadBinaryFile, downloadTextFile, shareTextFileOrDownload } from '@utils/webFileActions';
import { readBlobAsArrayBuffer, readBlobAsText } from '@utils/es2018Shims';
import type { useHubImportActionsParams } from './hubImportActionsTypes';

export function createHubDeltaUpload({
  deltaUploadLock,
  syncPassphrase,
  onImportDeltaOperations,
  setSyncError,
  setSyncFeedback,
}: useHubImportActionsParams) {
  const handleDeltaFilesUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    await deltaUploadLock.runLocked(async () => {
      setSyncError(null);
      setSyncFeedback(null);
      try {
        const list = Array.from(files);
        if (list.length > MAX_DELTA_BATCH_FILES) {
          setSyncError(
            `Selected ${list.length} delta files; upload at most ${MAX_DELTA_BATCH_FILES} per batch to protect mobile memory.`
          );
          return;
        }
        let totalBytes = 0;
        for (const file of list) {
          const safeName = sanitizeFileName(file.name);
          const check = validateUploadFileSize(
            safeName,
            file.size,
            MAX_DELTA_JSON_BYTES,
            'a delta sync JSON file'
          );
          if (!check.ok) {
            setSyncError(check.error);
            return;
          }
          if (!safeName.toLowerCase().endsWith('.json')) {
            setSyncError(
              `File "${safeName}" is not a delta sync JSON file. Pick a .JSON delta file exported by this app.`
            );
            return;
          }
          let head: Uint8Array;
          try {
            head = new Uint8Array(await readBlobAsArrayBuffer(file.slice(0, 64)));
          } catch {
            // A slice that cannot be read has no proven JSON magic, so refuse it with the plain sentence.
            setSyncError(
              `File "${safeName}" could not be read as a delta sync JSON file.`
            );
            return;
          }
          if (!hasJsonMagic(head)) {
            setSyncError(
              `File "${safeName}" is not valid JSON, so it is not a delta sync file. Pick a .JSON delta file exported by this app.`
            );
            return;
          }
          totalBytes += file.size;
          if (totalBytes > MAX_DELTA_BATCH_TOTAL_BYTES) {
            setSyncError(
              `Combined delta batch exceeds ${formatReadableByteLimit(MAX_DELTA_BATCH_TOTAL_BYTES)}.`
            );
            return;
          }
        }
        const combinedOps: SyncOperation[] = [];
        let decryptedFileCount = 0;
        for (const file of list) {
          const text = await readBlobAsText(file);
          const parsed = await parseDeltaFileTextAsync(text, syncPassphrase || undefined);
          if (parsed.wasEncrypted) decryptedFileCount += 1;
          combinedOps.push(...parsed.operations);
        }
        await onImportDeltaOperations(combinedOps);
        setSyncFeedback(
          `Processed ${combinedOps.length} operation(s) across ${list.length} delta file(s)${
            decryptedFileCount > 0 ? ` (${decryptedFileCount} encrypted)` : ''
          }.`
        );
      } catch (err: unknown) {
        // Surfaced to user via setSyncError.
        if (err instanceof EncryptedSyncPassphraseError) {
          setSyncError(err.message);
        } else {
          setSyncError(
            err instanceof Error
              ? err.message
              : 'Could not parse delta sync JSON file. Check the file and try again.'
          );
        }
      }
    });
  };

  return { handleDeltaFilesUpload };
}

export function createHubExporterRunner({
  activeDeviceTier,
  binderIncludeArchived,
  exporterActionLock,
  exporterAnimalId,
  exporterGenerations,
  exporterSpeciesScope,
  resolvedBinderSpecies,
  snapshot,
  settings,
  onHydrateSnapshotForExport,
  setExporterError,
  setExporterFeedback,
}: useHubImportActionsParams) {
  const handleRunExporter = async (descriptor: ExternalExporterDescriptor) => {
    await exporterActionLock.runKeyLocked(descriptor.id, async () => {
      setExporterError(null);
      setExporterFeedback(null);
      try {
        let workingSnapshot = snapshot;
        const isAnimalTransfer = descriptor.id === 'single-animal-transfer-file';
        if (
          (isAnimalTransfer ||
            (descriptor.category === 'pedigree_document' &&
              (descriptor.id === 'breeder-showcase-html' ||
                settings.includePhotoOnPedigree !== false))) &&
          activeDeviceTier >= 2 &&
          onHydrateSnapshotForExport
        ) {
          const hydrateTarget =
            descriptor.scopeMode === 'species_required'
              ? resolvedBinderSpecies
              : exporterSpeciesScope || undefined;
          workingSnapshot = await onHydrateSnapshotForExport(snapshot, hydrateTarget);
        }

        const appBaseUrl =
          typeof window !== 'undefined'
            ? `${window.location.origin}${window.location.pathname}`
            : undefined;

        const targetSpecies =
          descriptor.scopeMode === 'species_required'
            ? resolvedBinderSpecies
            : exporterSpeciesScope || undefined;

        const artifact = runExternalExporter(descriptor.id, {
          snapshot: workingSnapshot,
          speciesName: targetSpecies,
          animalId: exporterAnimalId || undefined,
          generations: exporterGenerations,
          includeArchived: binderIncludeArchived,
          appBaseUrl,
        });

        let message = artifact.summary;
        if (artifact.binaryContent) {
          await downloadBinaryFile(artifact.filename, artifact.binaryContent, artifact.mimeType);
        } else if (isAnimalTransfer) {
          // The transfer file goes to the share sheet (email, messages, nearby share) and falls
          // back to a normal download where no share sheet is offered.
          const outcome = await shareTextFileOrDownload({
            filename: artifact.filename,
            content: artifact.content,
            mimeType: artifact.mimeType,
            title: descriptor.name,
          });
          if (outcome === 'shared') message += ' Opened the share sheet.';
        } else {
          await downloadTextFile(artifact.filename, artifact.content, artifact.mimeType);
        }
        setExporterFeedback({ message, warnings: artifact.warnings });
      } catch (err: unknown) {
        // Surfaced to user via setExporterError. An exporter with no rows throws its own plain
        // "Nothing to export" sentence; keep it instead of calling the empty export a failure.
        setExporterError(
          err instanceof Error && err.message.startsWith('Nothing to export:')
            ? err.message
            : `Could not export ${descriptor.name}. Try again, or use a JSON backup instead.`
        );
      }
    });
  };

  return { handleRunExporter };
}
