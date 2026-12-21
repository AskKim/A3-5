/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The import, sync and exporter action group — delta file uploads, the resumable directory sync, the directory sync entry point and the exporter runner.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Handler group lifted verbatim from `ImportExportHubScreen.tsx` on 2026-12-02 (IMP-572). The screen
 * owns the state; this hook receives the bindings it reads and returns the same handlers it did,
 * unchanged in body, order, guards, thresholds and messages.
 */
import { useRef } from 'react';
import type { ExternalExporterDescriptor } from '../../domain/exporters/exporterTypes';
import { PedigreeGenerationDepth } from '../../domain/models';
import { runExternalExporter } from '../../domain/exporters/registry';
import { formatReadableByteLimit, MAX_DELTA_BATCH_FILES, MAX_DELTA_BATCH_TOTAL_BYTES, MAX_DELTA_JSON_BYTES, validateUploadFileSize } from '../../domain/inputSanitization';
import { WorkspaceSnapshot, WorkspaceSettings } from '../../domain/models';
import { exportWorkspaceBackupJson } from '../../domain/syncAndExports';
import type { SyncOperation } from '../../domain/syncOutbox';
import {
  BackgroundPausedError,
  clearPausedBackgroundJob,
  registerPausedBackgroundJob,
} from '../../app/ports/backgroundFreezeCoordinator';
import { getDiagnosticsPort } from '../../app/ports/diagnostics';
import { EncryptedSyncPassphraseError, parseDeltaFileTextAsync, reauthorizeBackupSyncFolder, resumePersistedDirectorySyncIfGranted, syncWithPickedDirectory } from '../../app/ports/localSyncChannels';
import { stripPhotoDataUrlsFromSnapshot } from '../../app/ports/photoHydration';
import { getAdjustedNowMs } from '../../app/ports/storageProtection';
import { readBlobAsText } from '../../utils/es2018Shims';
import { downloadBinaryFile, downloadTextFile, shareTextFileOrDownload } from '../../utils/webFileActions';
import type { Dispatch, SetStateAction } from 'react';
import type { DeviceCapabilityTierNumber } from '../../engine/primitives/deviceCapabilityProfile';

export interface useHubImportActionsParams {
  activeDeviceTier: DeviceCapabilityTierNumber;
  binderIncludeArchived: boolean;
  deltaUploadLock: { isSubmitting: boolean; isLockedNow: () => boolean; runLocked: <T>(fn: () => Promise<T> | T) => Promise<{ skipped: boolean; value?: T | undefined; }>; };
  encryptOutgoingSync: boolean;
  exporterActionLock: { lockedKeys: string[]; hasAnyLocked: boolean; isKeyLocked: (key: string) => boolean; runKeyLocked: <T>(key: string, fn: () => Promise<T> | T) => Promise<{ skipped: boolean; value?: T | undefined; }>; };
  exporterAnimalId: string;
  exporterGenerations: PedigreeGenerationDepth;
  exporterSpeciesScope: string;
  folderSyncLock: { isSubmitting: boolean; isLockedNow: () => boolean; runLocked: <T>(fn: () => Promise<T> | T) => Promise<{ skipped: boolean; value?: T | undefined; }>; };
  resolvedBinderSpecies: string;
  setExporterError: Dispatch<SetStateAction<string | null>>;
  setExporterFeedback: Dispatch<SetStateAction<{ message: string; warnings: string[]; } | null>>;
  setFolderSyncBusy: Dispatch<SetStateAction<boolean>>;
  setSyncError: Dispatch<SetStateAction<string | null>>;
  setSyncFeedback: Dispatch<SetStateAction<string | null>>;
  setSyncNeutral: Dispatch<SetStateAction<string | null>>;
  settings: WorkspaceSettings;
  syncOperations: SyncOperation[];
  syncPassphrase: string;
  onHydrateSnapshotForExport?: ( targetSnapshot?: WorkspaceSnapshot, filterSpecies?: string ) => Promise<WorkspaceSnapshot>;
  onImportDeltaOperations: (ops: SyncOperation[]) => Promise<void>;
  deviceId: string;
  snapshot: WorkspaceSnapshot;
}

export function useHubImportActions({
  activeDeviceTier,
  binderIncludeArchived,
  deltaUploadLock,
  encryptOutgoingSync,
  exporterActionLock,
  exporterAnimalId,
  exporterGenerations,
  exporterSpeciesScope,
  folderSyncLock,
  resolvedBinderSpecies,
  setExporterError,
  setExporterFeedback,
  setFolderSyncBusy,
  setSyncError,
  setSyncFeedback,
  setSyncNeutral,
  settings,
  syncOperations,
  syncPassphrase,
  onHydrateSnapshotForExport,
  onImportDeltaOperations,
  deviceId,
  snapshot,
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
          const check = validateUploadFileSize(
            file.name,
            file.size,
            MAX_DELTA_JSON_BYTES,
            'a delta sync JSON file'
          );
          if (!check.ok) {
            setSyncError(check.error);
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
            err instanceof Error ? err.message : 'Could not parse delta sync JSON file.'
          );
        }
      }
    });
  };

  const syncContextRef = useRef({
    snapshot,
    syncOperations,
    deviceId,
    activeDeviceTier,
    encryptOutgoingSync,
    syncPassphrase,
    onHydrateSnapshotForExport,
    onImportDeltaOperations,
  });
  syncContextRef.current = {
    snapshot,
    syncOperations,
    deviceId,
    activeDeviceTier,
    encryptOutgoingSync,
    syncPassphrase,
    onHydrateSnapshotForExport,
    onImportDeltaOperations,
  };

  const executeResumeDirectorySync = async (triggerReauthorize: boolean) => {
    setSyncError(null);
    setFolderSyncBusy(true);
    try {
      if (triggerReauthorize) {
        await reauthorizeBackupSyncFolder();
      }
      const ctx = syncContextRef.current;
      const exportSnapshot =
        ctx.activeDeviceTier === 1
          ? stripPhotoDataUrlsFromSnapshot(ctx.snapshot)
          : ctx.onHydrateSnapshotForExport
          ? await ctx.onHydrateSnapshotForExport(ctx.snapshot)
          : ctx.snapshot;
      const activePass =
        ctx.encryptOutgoingSync && ctx.syncPassphrase.length >= 4
          ? ctx.syncPassphrase
          : undefined;
      const resumed = await resumePersistedDirectorySyncIfGranted({
        deviceId: ctx.deviceId,
        localOperations: ctx.syncOperations,
        masterBackupJson: exportWorkspaceBackupJson(exportSnapshot),
        passphrase: activePass,
      });
      if (!resumed.resumed) {
        if (resumed.reason === 'permission_required') {
          const reasonMsg = `Folder write permission for "${resumed.folderName || 'Sync Folder'}" must be re-confirmed before finishing sync.`;
          registerPausedBackgroundJob({
            taskId: 'directory_sync',
            label: 'Folder Sync',
            pausedAtMs: getAdjustedNowMs(),
            severity: 'severity',
            severityReason: reasonMsg,
            resumeHandler: () => executeResumeDirectorySync(true),
          });
          getDiagnosticsPort().emitAsyncErrorToast({
            title: 'Folder Sync Paused — Permission Needed',
            detail: reasonMsg,
            severity: 'error',
            sticky: true,
            category: 'storage',
            canOpenDiagnostics: false,
          });
        }
        return;
      }
      if (resumed.incomingOps.length > 0) {
        await ctx.onImportDeltaOperations(resumed.incomingOps);
      }
      clearPausedBackgroundJob('directory_sync');
      const encNote = resumed.wroteEncrypted ? ' (AES-GCM encrypted)' : '';
      const skipNote =
        resumed.encryptedPeersSkipped > 0
          ? ` Note: ${resumed.encryptedPeersSkipped} encrypted peer delta(s) skipped — enable Sync Encryption with matching passphrase.`
          : '';
      setSyncFeedback(
        `Resumed & synced folder "${resumed.folderName}"${encNote}: read ${resumed.peerFilesRead} peer delta file(s) and wrote delta_${ctx.deviceId}.json.${skipNote}`
      );
    } catch (err: unknown) {
      if (err instanceof BackgroundPausedError) {
        registerPausedBackgroundJob({
          taskId: 'directory_sync',
          label: 'Folder Sync',
          pausedAtMs: getAdjustedNowMs(),
          severity: err.severityIssue ? 'severity' : 'minor',
          severityReason: err.severityIssue ?? undefined,
          resumeHandler: () => executeResumeDirectorySync(Boolean(err.severityIssue)),
        });
        getDiagnosticsPort().emitAsyncErrorToast({
          title: 'Folder Sync Paused',
          detail: err.checkpointSummary || err.message,
          severity: err.severityIssue ? 'error' : 'warning',
          sticky: Boolean(err.severityIssue),
          category: 'lifecycle',
          canOpenDiagnostics: Boolean(err.severityIssue),
        });
      } else {
        const msg = err instanceof Error ? err.message : 'Folder sync failed to resume.';
        registerPausedBackgroundJob({
          taskId: 'directory_sync',
          label: 'Folder Sync',
          pausedAtMs: getAdjustedNowMs(),
          severity: 'severity',
          severityReason: msg,
          resumeHandler: () => executeResumeDirectorySync(false),
        });
        getDiagnosticsPort().emitAsyncErrorToast({
          title: 'Folder Sync Resume Failed',
          detail: msg,
          severity: 'error',
          sticky: true,
          category: 'storage',
        });
        setSyncError(msg);
      }
    } finally {
      setFolderSyncBusy(false);
    }
  };

  const handleDirectorySync = async () => {
    if (encryptOutgoingSync && syncPassphrase.length < 8) {
      setSyncError(
        'Enter a sync passphrase of at least 8 characters or turn off encrypted folder sync.'
      );
      return;
    }
    await folderSyncLock.runLocked(async () => {
      setSyncError(null);
      setSyncFeedback(null);
      setSyncNeutral(null);
      setFolderSyncBusy(true);
      try {
        const exportSnapshot =
          activeDeviceTier === 1
            ? stripPhotoDataUrlsFromSnapshot(snapshot)
            : onHydrateSnapshotForExport
            ? await onHydrateSnapshotForExport(snapshot)
            : snapshot;
        const res = await syncWithPickedDirectory({
          deviceId,
          localOperations: syncOperations,
          masterBackupJson: exportWorkspaceBackupJson(exportSnapshot),
          passphrase: encryptOutgoingSync ? syncPassphrase : undefined,
        });
        if (res.incomingOps.length > 0) {
          await onImportDeltaOperations(res.incomingOps);
        }
        clearPausedBackgroundJob('directory_sync');
        const encNote = res.wroteEncrypted ? ' (AES-GCM encrypted)' : '';
        const skipNote =
          res.encryptedPeersSkipped > 0
            ? ` Note: ${res.encryptedPeersSkipped} encrypted peer delta(s) skipped — enable Sync Encryption with matching passphrase.`
            : '';
        setSyncFeedback(
          `Synced folder "${res.folderName}"${encNote}: read ${res.peerFilesRead} peer delta file(s) and wrote delta_${deviceId}.json.${skipNote}`
        );
      } catch (err: unknown) {
        if (err instanceof BackgroundPausedError) {
          const hasSeverity = Boolean(err.severityIssue);
          registerPausedBackgroundJob({
            taskId: 'directory_sync',
            label: 'Folder Sync',
            pausedAtMs: getAdjustedNowMs(),
            severity: hasSeverity ? 'severity' : 'minor',
            severityReason: err.severityIssue ?? undefined,
            resumeHandler: () => executeResumeDirectorySync(hasSeverity),
          });
          setSyncFeedback(
            hasSeverity
              ? err.message
              : 'Folder sync paused cleanly when app moved to background and will auto-resume when you return.'
          );
          getDiagnosticsPort().emitAsyncErrorToast({
            title: 'Folder Sync Paused',
            detail: err.checkpointSummary || err.message,
            severity: hasSeverity ? 'error' : 'warning',
            sticky: hasSeverity,
            category: 'lifecycle',
            canOpenDiagnostics: hasSeverity,
          });
        } else if ((err as { name?: string })?.name === 'AbortError') {
          setSyncNeutral(
            'Folder not connected — the picker was closed without a choice, so nothing was read or written.'
          );
        } else {
          setSyncError(
            err instanceof Error ? err.message : 'Local folder sync could not complete.'
          );
        }
      } finally {
        setFolderSyncBusy(false);
      }
    });
  };

  // =========================================================================
  // Section 3: Extensible Non-Native Exporters Runner
  // =========================================================================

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

  // Framework capabilities are modules too, so hiding one drops its panel here instead of leaving a
  // surface that runs code the owner switched off. The native JSON / ZIP / SQLite backup, restore and
  // peer-delta core is the app's own disaster recovery and stays even when an external format module
  // is hidden; what goes is the capability's own section tab, panel and format cards.

  return {
    handleDeltaFilesUpload,
    syncContextRef,
    executeResumeDirectorySync,
    handleDirectorySync,
    handleRunExporter,
  };
}
