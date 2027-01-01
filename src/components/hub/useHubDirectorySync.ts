/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The folder sync handlers — the resumable directory sync, the picked-folder sync, and their pause and resume cards.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useHubImportActions.ts` so the directory sync concern owns its own imports.
 * Behaviour, guards, limits and messages are unchanged.
 */
import { useRef } from 'react';
import { exportWorkspaceBackupJson } from '../../domain/syncAndExports';
import {
  BackgroundPausedError,
  clearPausedBackgroundJob,
  registerPausedBackgroundJob,
} from '../../app/ports/backgroundFreezeCoordinator';
import { getDiagnosticsPort } from '../../app/ports/diagnostics';
import {
  reauthorizeBackupSyncFolder,
  resumePersistedDirectorySyncIfGranted,
  syncWithPickedDirectory,
} from '../../app/ports/localSyncChannels';
import { stripPhotoDataUrlsFromSnapshot } from '../../app/ports/photoHydration';
import { getAdjustedNowMs } from '../../app/ports/storageProtection';
import type { useHubImportActionsParams } from './hubImportActionsTypes';

export type { HubDirectorySyncParams } from './hubDirectorySyncTypes';

/** One rule for both ways in: an encrypted folder sync needs this many characters, or none at all. */
export const SYNC_PASSPHRASE_MIN_LENGTH = 8;

/** Says plainly which sync file was skipped, so a keeper can tell one device from another. */
function skippedEncryptedFilesNote(skipped: number): string {
  if (skipped <= 0) return '';
  const one = skipped === 1;
  return ` Note: ${skipped} password-locked sync ${one ? 'file' : 'files'} from other devices ${
    one ? 'was' : 'were'
  } skipped. Turn on Sync Encryption with the same passphrase to read ${one ? 'it' : 'them'}.`;
}

export function useHubDirectorySync({
  activeDeviceTier,
  encryptOutgoingSync,
  folderSyncLock,
  syncPassphrase,
  onHydrateSnapshotForExport,
  onImportDeltaOperations,
  deviceId,
  snapshot,
  syncOperations,
  setSyncError,
  setSyncFeedback,
  setSyncNeutral,
  setFolderSyncBusy,
}: useHubImportActionsParams) {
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
      if (ctx.encryptOutgoingSync && ctx.syncPassphrase.length < SYNC_PASSPHRASE_MIN_LENGTH) {
        setSyncError(
          `Enter a sync passphrase of at least ${SYNC_PASSPHRASE_MIN_LENGTH} characters before resuming password-locked folder sync, or turn encryption off. Nothing was read or written.`
        );
        return;
      }
      const exportSnapshot =
        ctx.activeDeviceTier === 1
          ? stripPhotoDataUrlsFromSnapshot(ctx.snapshot)
          : ctx.onHydrateSnapshotForExport
          ? await ctx.onHydrateSnapshotForExport(ctx.snapshot)
          : ctx.snapshot;
      const activePass = ctx.encryptOutgoingSync ? ctx.syncPassphrase : undefined;
      const resumed = await resumePersistedDirectorySyncIfGranted({
        deviceId: ctx.deviceId,
        localOperations: ctx.syncOperations,
        masterBackupJson: exportWorkspaceBackupJson(
          exportSnapshot,
          ctx.activeDeviceTier === 1 ? { photosOmitted: true } : undefined
        ),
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
      const encNote = resumed.wroteEncrypted ? ' (password-locked)' : '';
      const skipNote = skippedEncryptedFilesNote(resumed.encryptedPeersSkipped);
      const readNote =
        resumed.peerFilesRead === 1 ? '1 sync file' : `${resumed.peerFilesRead} sync files`;
      setSyncFeedback(
        `Resumed and synced folder "${resumed.folderName}"${encNote}: read ${readNote} and saved this device's own sync file.${skipNote}`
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
    if (encryptOutgoingSync && syncPassphrase.length < SYNC_PASSPHRASE_MIN_LENGTH) {
      setSyncError(
        `Enter a sync passphrase of at least ${SYNC_PASSPHRASE_MIN_LENGTH} characters or turn off encrypted folder sync.`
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
          masterBackupJson: exportWorkspaceBackupJson(
            exportSnapshot,
            activeDeviceTier === 1 ? { photosOmitted: true } : undefined
          ),
          passphrase: encryptOutgoingSync ? syncPassphrase : undefined,
        });
        if (res.incomingOps.length > 0) {
          await onImportDeltaOperations(res.incomingOps);
        }
        clearPausedBackgroundJob('directory_sync');
        const encNote = res.wroteEncrypted ? ' (password-locked)' : '';
        const skipNote = skippedEncryptedFilesNote(res.encryptedPeersSkipped);
        const readNote = res.peerFilesRead === 1 ? '1 sync file' : `${res.peerFilesRead} sync files`;
        setSyncFeedback(
          `Synced folder "${res.folderName}"${encNote}: read ${readNote} and saved this device's own sync file.${skipNote}`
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

  return { syncContextRef, executeResumeDirectorySync, handleDirectorySync };
}
