/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps saves in order, queues edits for other devices, and reports a failed save in one place.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Persistence primitives moved from `useWorkspaceStore.ts` unchanged: the sync-outbox hook, the serial
 * write queue, `notify`, failure reporting, outbox recording and the local sync-state reset.
 */
import { useCallback } from 'react';
import type { SyncOperation } from '../../domain/syncOutbox';
import { clearSaveFailureNotice, recordSaveFailure } from '../../app/saveFailureNoticeStore';
import { requireAdapter } from '../../domain/models/helpers';
import { BackgroundPausedError, clearPausedBackgroundJob } from '../../storage/backgroundFreezeCoordinator';
import { clearAllCloudSyncState, getCloudSyncClientState } from '../../storage/cloudAppFolderSync';
import { emitAsyncErrorToast, isMemoryLikeError, logDiagnosticEvent } from '../../storage/crashLogger';
import {
  clearAllSyncStateInIdb,
  queueSyncOperations,
  runWithLogicalCounterLock,
} from '../../storage/localSyncChannels';
import {
  isQuotaExceededError,
  SafetyBackupFailedError,
  STORAGE_FULL_BANNER_MESSAGE,
  writeStorageFullKnown,
} from '../../storage/storageProtection';
import { clearStoredBackupReminderState } from './backupReminder';
import { syncStaleAndReload } from './useSnapshotReload';
import { useSyncOutbox } from './useSyncOutbox';
import type { StoreState } from './storeTypes';

export function useStorePersistence(state: StoreState) {
  const {
    adapterRef,
    writeQueueRef,
    reloadFromAdapterSilentlyRef,
    syncOperationsRef,
    setSyncOperations,
    setStatusMessage,
    setErrorMessage,
    syncConflictsRef,
    setSyncConflicts,
    setLocalLastBackupMeta,
    setLocalSnoozedUntilMs,
    cloudBackgroundTimerRef,
    setCloudSyncState,
    scheduleBackgroundCloudSyncRef,
  } = state;

  const {
    replaceSyncOperationsWithRetention,
    rebuildMaxRevIndex,
    mergeMaxRevIndex,
    loadSyncOperationsFromIdbAndIndex,
    ensureMaxRevIndexInitialized,
    nextEntityRev,
    clearMaxRevIndex,
    syncOperationsHydratedRef,
  } = useSyncOutbox({ syncOperationsRef, setSyncOperations });

  const enqueueStoreMutation = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const run = async () =>
      runWithLogicalCounterLock(async () => {
        await syncStaleAndReload(requireAdapter(adapterRef), reloadFromAdapterSilentlyRef.current);
        return task();
      });
    const next = writeQueueRef.current.then(run, run);
    // Keep queue chain alive even if an individual write rejects
    writeQueueRef.current = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }, []);

  const notify = useCallback((msg: string) => {
    setErrorMessage(null);
    setStatusMessage(msg);
    // The save went through: the short line at the control has nothing left to warn about.
    clearSaveFailureNotice();
  }, []);

  const reportPersistenceFailure = useCallback((actionLabel: string, err: unknown) => {
    if (err instanceof BackgroundPausedError || (err as { name?: string })?.name === 'BackgroundPausedError') {
      const paused = err as BackgroundPausedError;
      const isSeverity = Boolean(paused.severityIssue);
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
    const quotaHit = isQuotaExceededError(err);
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
    } else if (quotaHit) {
      // The settled sentence for a full browser store: what happened, then the way out.
      writeStorageFullKnown();
      setErrorMessage(STORAGE_FULL_BANNER_MESSAGE);
    } else if (memoryHit) {
      const msg = `Low memory while trying to ${actionLabel}. Close tabs, or use Settings -> Device Storage, Photos & Memory -> Compact View · 960px.`;
      setErrorMessage(msg);
    } else {
      const msg = `Could not ${actionLabel}. Nothing was saved; try again.`;
      setErrorMessage(msg);
    }
  }, []);

  const recordOutboxOps = useCallback(async (ops: SyncOperation[]) => {
    if (ops.length === 0) return;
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
    if (cloudBackgroundTimerRef.current !== null) {
      clearTimeout(cloudBackgroundTimerRef.current);
      cloudBackgroundTimerRef.current = null;
    }
    await clearAllSyncStateInIdb();
    const { clearAllVetDocsFolderState } = await import('../../storage/vetDocsFolder');
    await clearAllVetDocsFolderState();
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
    const { clearWeatherForecastCache } = await import('../../storage/weatherForecast');
    clearWeatherForecastCache();
  }, []);

  return {
    replaceSyncOperationsWithRetention,
    rebuildMaxRevIndex,
    mergeMaxRevIndex,
    loadSyncOperationsFromIdbAndIndex,
    ensureMaxRevIndexInitialized,
    nextEntityRev,
    clearMaxRevIndex,
    syncOperationsHydratedRef,
    enqueueStoreMutation,
    notify,
    reportPersistenceFailure,
    recordOutboxOps,
    clearLocalSyncAndBackupReminderState,
  };
}
