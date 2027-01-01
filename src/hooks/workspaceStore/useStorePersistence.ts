/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The store's saving and recovery helpers: queue a write behind earlier writes,
 * report when a save did not hold, record edits waiting for other devices, and clear local sync
 * state after a reset.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Persistence hooks for `useWorkspaceStore`: `enqueueStoreMutation` serializes writes through the
 * write queue, `reportPersistenceFailure` raises the save-failure notice, `recordOutboxOps` commits
 * queued sync operations to the outbox and schedules cloud sync, and
 * `clearLocalSyncAndBackupReminderState` wipes local sync and reminder state.
 */
import {
  useCallback,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from 'react';
import { requireAdapter } from '../../domain/models/helpers';
import type { LastBackupMeta } from '../../domain/backupStatus';
import type { ColdStoreIndexEntry, VaultBackupMetadata } from '../../domain/backupVault';
import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import { clearSaveFailureNotice, recordSaveFailure } from '../../app/saveFailureNoticeStore';
import {
  clearAllSyncStateInIdb,
  queueSyncOperations,
  runWithLogicalCounterLock,
  type BackupSyncStatus,
} from '../../storage/localSyncChannels';
import {
  clearAllCloudSyncState,
  getCloudSyncClientState,
  type CloudSyncClientState,
} from '../../storage/cloudAppFolderSyncClientState';
import { BackgroundPausedError, clearPausedBackgroundJob } from '../../storage/backgroundFreezeCoordinator';
import { emitAsyncErrorToast, isMemoryLikeError, logDiagnosticEvent } from '../../storage/crashLogger';
import type { StorageAdapter } from '../../storage/storageAdapter';
import {
  isQuotaExceededError,
  SafetyBackupFailedError,
  setStorageWriteHandlers,
  STORAGE_FULL_BANNER_MESSAGE,
  writeStorageFullKnown,
  type RollingBackupMeta,
  type StorageProtectionStatus,
} from '../../storage/storageProtection';
import type { OpfsPruneSyncWarning } from '../../storage/opfsStorage';
import { clearStoredBackupReminderState } from './backupReminder';
import { syncStaleAndReload } from './useSnapshotReload';


export function useStorePersistence(
  adapterRef: MutableRefObject<StorageAdapter | null>,
  writeQueueRef: MutableRefObject<Promise<unknown>>,
  reloadFromAdapterSilentlyRef: MutableRefObject<() => Promise<void>>,
  syncOperationsRef: MutableRefObject<SyncOperation[]>,
  setSyncOperations: Dispatch<SetStateAction<SyncOperation[]>>,
  syncConflictsRef: MutableRefObject<SyncConflictEntry[]>,
  setSyncConflicts: Dispatch<SetStateAction<SyncConflictEntry[]>>,
  cloudBackgroundTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>,
  scheduleBackgroundCloudSyncRef: MutableRefObject<() => void>,
  setErrorMessage: Dispatch<SetStateAction<string | null>>,
  setStatusMessage: Dispatch<SetStateAction<string | null>>,
  setCloudSyncState: Dispatch<SetStateAction<CloudSyncClientState>>,
  setLocalLastBackupMeta: Dispatch<SetStateAction<LastBackupMeta | null>>,
  setLocalSnoozedUntilMs: Dispatch<SetStateAction<number>>,
  mergeMaxRevIndex: (ops: SyncOperation[]) => void,
  syncOperationsHydratedRef: MutableRefObject<boolean>,
  clearMaxRevIndex: () => void
) {
  const enqueueStoreMutation = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const runQueuedWrite = async () =>
      runWithLogicalCounterLock(async () => {
        await syncStaleAndReload(requireAdapter(adapterRef), reloadFromAdapterSilentlyRef.current);
        return task();
      });
    const next = writeQueueRef.current.then(runQueuedWrite, runQueuedWrite);
    // Keep queue chain alive even if an individual write rejects
    writeQueueRef.current = next.then(
      () => {},
      () => {}
    );
    return next;
  }, []);

  const reportPersistenceFailure = useCallback((actionLabel: string, err: unknown, options?: { partial?: boolean }) => {
    if (err instanceof BackgroundPausedError || (err as { name?: string })?.name === 'BackgroundPausedError') {
      const paused = err as BackgroundPausedError;
      const isSeverity = !!paused.severityIssue;
      logDiagnosticEvent({
        level: isSeverity ? 'warn' : 'info',
        category: 'lifecycle',
        message: paused.message,
      });
      emitAsyncErrorToast({
        title: isSeverity ? `${paused.taskName} Needs Attention` : `${paused.taskName} Paused`,
        detail: isSeverity
          ? `${paused.severityIssue} Tap Resume when ready.`
          : 'Progress was safely saved before switching apps and will auto-resume.',
        severity: isSeverity ? 'error' : 'warning',
        sticky: isSeverity,
        category: 'lifecycle',
        canOpenDiagnostics: isSeverity,
      });
      return;
    }
    const primaryCommitted =
      (err as { primaryCommitted?: unknown } | null)?.primaryCommitted === true;
    if (primaryCommitted) {
      // The main record is on disk; refresh the screen from it while the banner explains the
      // finishing step that failed.
      void reloadFromAdapterSilentlyRef.current().catch(() => {});
    }
    const cause = (err as { cause?: unknown } | null)?.cause;
    const quotaHit = isQuotaExceededError(err) || isQuotaExceededError(cause);
    const memoryHit = isMemoryLikeError(err);
    logDiagnosticEvent({
      level: 'error',
      category: memoryHit ? 'memory' : 'storage',
      message: `${actionLabel} failed`,
      error: err,
    });
    // A restore verification line set just before this failure stays on screen beside the banner.
    if (!(err instanceof Error && /^Restore.*verification failed/.test(err.message))) {
      setStatusMessage(null);
    }

    // Also put a short line where the save was made: on a long screen the banner above it is off
    // screen, and the keeper walks away thinking the save worked.
    recordSaveFailure(actionLabel);
    if (err instanceof SafetyBackupFailedError) {
      // The typed safety-backup refusal carries its own keeper sentence: nothing changed, and
      // the two ways out (free space, or download a backup file first).
      setErrorMessage(err.message);
    } else if (options?.partial || primaryCommitted) {
      // The main record is on disk; only a finishing step failed. Never claim nothing was saved.
      if (quotaHit) writeStorageFullKnown();
      setErrorMessage(
        `Partly saved: the main record for ${actionLabel} is saved here, but a finishing step failed. ` +
          'Check the record before trying again so nothing is entered twice.'
      );
    } else if ((err as { keeperMessage?: unknown } | null)?.keeperMessage === true && err instanceof Error) {
      // A cross-tab refusal carries its own existing reload sentence.
      setErrorMessage(err.message);
    } else if (quotaHit) {
      // The settled sentence for a full browser store: what happened, then the way out.
      writeStorageFullKnown();
      setErrorMessage(STORAGE_FULL_BANNER_MESSAGE);
    } else if (memoryHit) {
      setErrorMessage(`Low memory while trying to ${actionLabel}. Close tabs, or use Settings -> Device Storage, Photos & Memory -> Compact View · 960px.`);
    } else if (err instanceof Error && err.name === 'DatabaseSaveError' && err.message) {
      // The database store's refusal already says whether the records landed and what to do next.
      setErrorMessage(err.message);
    } else {
      setErrorMessage(`Could not ${actionLabel}. Nothing was saved; try again.`);
    }
  }, []);

  const recordOutboxOps = useCallback(async (ops: SyncOperation[]) => {
    if (!ops.length) return;
    // The in-memory queue is a mirror of the durable outbox, so it may only grow when the
    // transaction committed; otherwise the UI would list peer work that a reload cannot find.
    const queued = await queueSyncOperations(ops);
    if (!queued.ok) {
      reportPersistenceFailure('queue sync operations', queued.error);
      // The save's own success notice clears `errorMessage`, so the outbox failure needs a
      // notice of its own: the edit is durable locally, but nothing queued it for a peer.
      emitAsyncErrorToast({
        title: 'Could not queue this edit for other devices',
        detail:
          'This edit was saved here. Export a backup to move it.',
        severity: 'error',
        category: 'storage',
        sticky: true,
      });
      return;
    }
    const writtenOps = queued.writtenOps;
    mergeMaxRevIndex(writtenOps);
    if (syncOperationsHydratedRef.current) {
      const nextOps = [...syncOperationsRef.current, ...writtenOps];
      syncOperationsRef.current = nextOps;
      setSyncOperations(nextOps);
    }
    // Schedule non-blocking background cloud delta sync after local IDB outbox commit succeeds.
    // Cloud sync errors (including 403/507 quota) never block or roll back IndexedDB writes.
    try {
      scheduleBackgroundCloudSyncRef.current();
    } catch {
      // Non-blocking safeguard
    }
  }, [reportPersistenceFailure]);

  const clearLocalSyncAndBackupReminderState = useCallback(async () => {
    if (cloudBackgroundTimerRef.current != null) {
      clearTimeout(cloudBackgroundTimerRef.current);
      cloudBackgroundTimerRef.current = null;
    }
    await clearAllSyncStateInIdb();
    await (await import('../../storage/vetDocsFolder')).clearAllVetDocsFolderState();
    clearPausedBackgroundJob('directory_sync');
    clearAllCloudSyncState();
    setCloudSyncState(getCloudSyncClientState());
    clearMaxRevIndex();
    syncOperationsRef.current = [];
    setSyncOperations([]);
    syncConflictsRef.current = [];
    setSyncConflicts([]);
    setLocalLastBackupMeta(null);
    setLocalSnoozedUntilMs(0);
    clearStoredBackupReminderState();
    (await import('../../storage/weatherForecast')).clearWeatherForecastCache();
  }, []);
  return [
    enqueueStoreMutation,
    reportPersistenceFailure,
    recordOutboxOps,
    clearLocalSyncAndBackupReminderState,
  ] as const;
}
