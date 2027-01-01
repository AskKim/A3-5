/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The cloud app-folder sync: its schedule, manual run, retry and warning
 * dismissal.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Cloud sync actions, split out of `useSyncActions` by concern. The background timer and the
 * connectivity retrigger keep their exact effect order and cleanup.
 */
import { useCallback, useEffect, useRef } from 'react';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import {
  acknowledgeCloudCircuitBreakerWarning,
  getCloudSyncClientState,
  resetPersistedCloudCircuitBreaker,
} from '../../storage/cloudAppFolderSyncClientState';
import type { RunCloudAppFolderSyncResult } from '../../storage/cloudAppFolderSync';
import {
  getEffectiveOnlineStatus,
  useConnectivityStatus,
} from '../../storage/storageProtection';
import { BACKGROUND_CLOUD_SYNC_DELAY_MS } from '@utils/timingConstants';
import type { SyncOperation } from '../../domain/syncOutbox';
import type { SyncActionsDeps } from './syncActionTypes';

export function useSyncCloudActions(
  deps: SyncActionsDeps,
  importDeltaOperations: (incomingOps: SyncOperation[]) => Promise<void>
) {
  const {
    deviceId,
    loadSyncOperationsFromIdbAndIndex,
    snapshotRef,
    cloudBackgroundTimerRef,
    notify,
    setCloudSyncBusy,
    setCloudSyncState,
    setErrorMessage,
  } = deps;

  const executeCloudAppFolderSync = useCallback(
    async (trigger: 'auto_background' | 'manual'): Promise<RunCloudAppFolderSyncResult> => {
      if (trigger === 'manual') {
        setCloudSyncBusy(true);
      }
      try {
        const { runCloudAppFolderSync } = await import('../../storage/cloudAppFolderSync');
        const result = await runCloudAppFolderSync({
          trigger,
          deviceId,
          loadLocalSyncOperations: loadSyncOperationsFromIdbAndIndex,
          getSnapshotForRollingBackup: async () => snapshotRef.current,
          onMergeRemoteOperations: async (ops) => {
            if (ops.length > 0) {
              await importDeltaOperations(ops);
            }
          },
          uploadRollingBackup: trigger === 'manual',
        });
        setCloudSyncState(result.state);
        if (trigger === 'manual') {
          if (result.ok) {
            notify(
              `Cloud App-Folder Sync complete (${result.uploadedOpsCount} ops uploaded across ${result.uploadedChunksCount} ${
                result.chunkStrategy === 'tight_storage_incremental'
                  ? 'tight-storage incremental '
                  : ''
              }chunk(s), ${result.pulledOpsCount} pulled).`
            );
          } else if (result.circuitBreakerTripped) {
            setErrorMessage(
              result.error ||
                'Cloud storage/quota limit hit (HTTP 403/507). Automated cloud sync paused; local IndexedDB saves are unaffected.'
            );
          } else if (result.skipReason || result.error) {
            setErrorMessage(
              'Cloud sync did not run. Check your sign-in and connection, then try sync again.'
            );
          }
        }
        return result;
      } finally {
        if (trigger === 'manual') {
          setCloudSyncBusy(false);
        }
      }
    },
    [deviceId, loadSyncOperationsFromIdbAndIndex, importDeltaOperations, notify]
  );
  const scheduleBackgroundCloudSync = useCallback(() => {
    // Cloud app-folder sync is a hidden module in keeper builds: do not schedule its
    // background work when the route is disabled, matching the import/export hub.
    if (!isAppRouteEnabled('cloud-sync')) return;
    const latest = getCloudSyncClientState();
    if (
      !latest.settings.enabled ||
      !latest.settings.autoBackgroundSync ||
      latest.circuitBreaker.tripped ||
      latest.circuitBreaker.pausedAutomatedSync ||
      !latest.hasMemoryTokenByProvider[latest.settings.provider]
    ) {
      return;
    }
    if (cloudBackgroundTimerRef.current !== null) {
      clearTimeout(cloudBackgroundTimerRef.current);
    }
    cloudBackgroundTimerRef.current = setTimeout(() => {
      cloudBackgroundTimerRef.current = null;
      void executeCloudAppFolderSync('auto_background').catch(() => {
        // Cloud failures must never surface unhandled rejections or affect local IndexedDB writes
      });
    }, BACKGROUND_CLOUD_SYNC_DELAY_MS);
  }, [executeCloudAppFolderSync]);
  // Retrigger the background scheduler when effective connectivity returns: the browser online
  // event or Manual Offline Mode turning off. The existing offline check gates it, so a save made
  // while offline or manual-offline waits until the device is actually online.
  const { isEffectivelyOnline } = useConnectivityStatus();
  const wasEffectivelyOnlineRef = useRef(isEffectivelyOnline);
  useEffect(() => {
    const effectivelyOnline = getEffectiveOnlineStatus();
    if (effectivelyOnline && !wasEffectivelyOnlineRef.current) {
      scheduleBackgroundCloudSync();
    }
    wasEffectivelyOnlineRef.current = effectivelyOnline;
  }, [isEffectivelyOnline, scheduleBackgroundCloudSync]);
  const runManualCloudSyncNow = useCallback(async () => {
    return executeCloudAppFolderSync('manual');
  }, [executeCloudAppFolderSync]);
  const resetAndRetryCloudSync = useCallback(async () => {
    const next = resetPersistedCloudCircuitBreaker();
    setCloudSyncState(next);
    return executeCloudAppFolderSync('manual');
  }, [executeCloudAppFolderSync]);
  const dismissCloudCircuitBreakerWarning = useCallback(() => {
    const next = acknowledgeCloudCircuitBreakerWarning();
    setCloudSyncState(next);
  }, []);

  return {
    executeCloudAppFolderSync,
    scheduleBackgroundCloudSync,
    runManualCloudSyncNow,
    resetAndRetryCloudSync,
    dismissCloudCircuitBreakerWarning,
  };
}
