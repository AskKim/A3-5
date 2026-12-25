/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Sync, backup folders, archived herd bundles and the wiped-storage recovery —
 * everything that moves a workspace between devices or brings one back.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Sync, archive and recovery actions, extracted from `useWorkspaceStore` as a sub-hook (Q7 slice:
 * sync). The outbox helpers stay in the store because the write queue needs them before any slice
 * exists; these actions consume them through explicit ports so the retry policy has one home.
 */

import { requireAdapter } from '../../domain/models/helpers';
import {
  P2pReconciliationSummary,
} from '../../domain/p2pSyncProtocol';
import {
  SyncOperation,
  mergeDeltaOperations,
} from '../../domain/syncOutbox';
import {
  CURRENT_APP_VERSION,
} from '../../domain/upgradeGate';
import {
  RunCloudAppFolderSyncResult,
  acknowledgeCloudCircuitBreakerWarning,
  getCloudSyncClientState,
  resetPersistedCloudCircuitBreaker,
  runCloudAppFolderSync,
} from '../../storage/cloudAppFolderSync';
import {
  appendSyncConflictsToIdb,
  buildDeltaFilePayload,
  recordExportedSyncOperations,
  safeDeltaDeviceSegment,
  configureBackupSyncFolder,
  disconnectBackupSyncFolder,
  reauthorizeBackupSyncFolder,
} from '../../storage/localSyncChannels';
import {
  clearOpfsPruneSyncWarning,
  clearPriorUseSentinel,
  deleteOpfsColdBundle,
  flushOpfsBackupsToSyncFolder,
  isOpfsSupported,
  listOpfsVaultBackups,
  loadOpfsColdBundle,
  readOpfsColdBundleBlob,
  saveOpfsVaultBackup,
} from '../../storage/opfsStorage';
import {
  markPreUpgradeBackupVerified,
} from '../../storage/pwaUpdateManager';
import {
  getAdjustedNowIsoUtc,
  getEffectiveOnlineStatus,
  useConnectivityStatus,
} from '../../storage/storageProtection';
import {
  downloadBlobDirect,
  downloadTextFile,
} from '@utils/webFileActions';
import { BACKGROUND_CLOUD_SYNC_DELAY_MS } from '@utils/timingConstants';
import {
  invalidateSpeciesSelectorCache,
} from './speciesSelectors';

import {
  clearPhotoCache,
} from './usePhotoCache';

import { useCallback, useEffect, useRef } from 'react';
import type {
  OpfsPruneSyncWarning,
  WipedStorageRecoveryContext,
} from '../../storage/opfsStorage';

import type { BackupSyncStatus } from '../../storage/localSyncChannels';
import type { CloudSyncClientState } from '../../storage/cloudAppFolderSync';
import type { BackupExportFormat } from './useBackupReminderActions';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { SyncConflictEntry } from '../../domain/syncOutbox';
import type { StorageAdapter } from '../../storage/storageAdapter';
import { loadBackupVault, loadSyncAndExports, type SliceCorePorts } from './slicePorts';

export interface SyncActionsDeps extends SliceCorePorts {
  adapterRef: MutableRefObject<StorageAdapter | null>;
  snapshot: WorkspaceSnapshot | null;
  hydrateSnapshotForExport: (
    snapshot?: WorkspaceSnapshot,
    filterSpecies?: string
  ) => Promise<WorkspaceSnapshot>;
  mirrorSnapshotToNativeVaultIfWrapped: (
    snapshot: WorkspaceSnapshot,
    kind: 'manual' | 'monthly' | 'pre_reset' | 'pre_upgrade'
  ) => Promise<boolean>;
  clearLocalSyncAndBackupReminderState: () => Promise<void>;
  loadSyncOperationsFromIdbAndIndex: () => Promise<SyncOperation[]>;
  replaceSyncOperationsWithRetention: (operations: SyncOperation[]) => Promise<SyncOperation[] | void>;
  rebuildMaxRevIndex: (operations: SyncOperation[]) => void;
  refreshStorageStatus: () => Promise<unknown>;
  refreshVaultAndColdStore: () => Promise<void>;
  syncOperationsRef: MutableRefObject<SyncOperation[]>;
  syncOperationsHydratedRef: MutableRefObject<boolean>;
  cloudBackgroundTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  snapshotRef: MutableRefObject<WorkspaceSnapshot | null>;
  restoreOpfsVaultBackupUnqueued: (key: string) => Promise<void>;
  photoCacheRef: Parameters<typeof clearPhotoCache>[0];
  recordBackupExport: (format: BackupExportFormat, fileName?: string) => Promise<void>;
  syncOperations: SyncOperation[];
  wipedRecoveryContext: WipedStorageRecoveryContext | null;
  setBackupSyncStatus: Dispatch<SetStateAction<BackupSyncStatus | null>>;
  setCloudSyncBusy: Dispatch<SetStateAction<boolean>>;
  setCloudSyncState: Dispatch<SetStateAction<CloudSyncClientState>>;
  setErrorMessage: Dispatch<SetStateAction<string | null>>;
  setPruneSyncWarning: Dispatch<SetStateAction<OpfsPruneSyncWarning | null>>;
  setRoute: (route: 'home') => void;
  setSelectedAnimalId: Dispatch<SetStateAction<string | null>>;
  setPedigreeAnimalId: Dispatch<SetStateAction<string | null>>;
  setActiveSpeciesName: Dispatch<SetStateAction<string>>;
  setSnapshot: Dispatch<SetStateAction<WorkspaceSnapshot | null>>;
  setSyncConflicts: Dispatch<SetStateAction<SyncConflictEntry[]>>;
  setSyncOperations: Dispatch<SetStateAction<SyncOperation[]>>;
  setWipedRecoveryContext: Dispatch<SetStateAction<WipedStorageRecoveryContext | null>>;
}

export function useSyncActions(deps: SyncActionsDeps) {
  const {
    adapterRef,
    snapshot,
    hydrateSnapshotForExport,
    mirrorSnapshotToNativeVaultIfWrapped,
    clearLocalSyncAndBackupReminderState,
    loadSyncOperationsFromIdbAndIndex,
    replaceSyncOperationsWithRetention,
    rebuildMaxRevIndex,
    refreshStorageStatus,
    refreshVaultAndColdStore,
    syncOperationsRef,
    syncOperationsHydratedRef,
    cloudBackgroundTimerRef,
    photoCacheRef,
    recordBackupExport,
    syncOperations,
    wipedRecoveryContext,
    setBackupSyncStatus,
    setCloudSyncBusy,
    setCloudSyncState,
    setErrorMessage,
    setPruneSyncWarning,
    setRoute,
    setSelectedAnimalId,
    setPedigreeAnimalId,
    setActiveSpeciesName,
    setSnapshot,
    setSyncConflicts,
    setSyncOperations,
    setWipedRecoveryContext,
    snapshotRef,
    restoreOpfsVaultBackupUnqueued,
    deviceId,
    notify,
    reloadFromAdapter,
    reportPersistenceFailure,
    enqueueStoreMutation,
    nextEntityRev,
  } = deps;

  const deltaSyncDeps = [
    snapshot,
    deviceId,
    enqueueStoreMutation,
    loadSyncOperationsFromIdbAndIndex,
    rebuildMaxRevIndex,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
  ];
  const importDeltaOperations = useCallback(
    async (incomingOps: SyncOperation[]) => {
      return enqueueStoreMutation(async () => {
        const currentSnapshot = snapshotRef.current ?? snapshot;
        if (!currentSnapshot) return;
        try {
          invalidateSpeciesSelectorCache();
          const baseOps = syncOperationsHydratedRef.current
            ? syncOperationsRef.current
            : await loadSyncOperationsFromIdbAndIndex();
          const result = mergeDeltaOperations(
            currentSnapshot,
            baseOps,
            incomingOps,
            deviceId
          );
          if (
            result.appliedOpCount === 0 &&
            result.newConflicts.length === 0 &&
            result.mergedOperations.length <= baseOps.length
          ) {
            notify('Delta sync checked — no new remote operations needed applying.');
            return;
          }
          await requireAdapter(adapterRef).replaceSnapshot(result.nextSnapshot);
          const retainedRaw = await replaceSyncOperationsWithRetention(result.mergedOperations);
          const retainedOps = Array.isArray(retainedRaw) ? retainedRaw : result.mergedOperations;
          rebuildMaxRevIndex(retainedOps);
          if (syncOperationsHydratedRef.current) {
            syncOperationsRef.current = retainedOps;
            setSyncOperations(retainedOps);
          }
          if (result.newConflicts.length > 0) {
            await appendSyncConflictsToIdb(result.newConflicts);
            setSyncConflicts((prev) => [...result.newConflicts, ...prev]);
          }
          await reloadFromAdapter();
          notify(
            result.newConflicts.length > 0
              ? `Merged ${result.appliedOpCount} field operation(s); ${result.newConflicts.length} field collision(s) logged for review.`
              : `Merged ${result.appliedOpCount} field operation(s) cleanly with zero collisions.`
          );
        } catch (err) {
          reportPersistenceFailure('apply delta sync operations', err);
          throw err;
        }
      });
    },
    deltaSyncDeps
  );
  const reconcileP2pOutboxOps = useCallback(
    async (
      incomingOps: SyncOperation[],
      peerDeviceId?: string
    ): Promise<P2pReconciliationSummary> => {
      return enqueueStoreMutation(async () => {
        const currentSnapshot = snapshotRef.current ?? snapshot;
        const { summarizeTaskReconciliation } = await import('../../domain/p2pSyncProtocol');
        if (!currentSnapshot) {
          return summarizeTaskReconciliation({
            peerDeviceId: peerDeviceId || 'peer',
            receivedOps: incomingOps,
            appliedOpCount: 0,
            newConflicts: [],
            reconciledAtIso: getAdjustedNowIsoUtc(),
          });
        }
        try {
          const baseOps = syncOperationsHydratedRef.current
            ? syncOperationsRef.current
            : await loadSyncOperationsFromIdbAndIndex();
          const result = mergeDeltaOperations(
            currentSnapshot,
            baseOps,
            incomingOps,
            deviceId
          );
          if (result.appliedOpCount > 0 || result.newConflicts.length > 0 || result.mergedOperations.length > baseOps.length) {
            if (result.appliedOpCount > 0) {
              await requireAdapter(adapterRef).replaceSnapshot(result.nextSnapshot);
            }
            const retainedRaw = await replaceSyncOperationsWithRetention(result.mergedOperations);
            const retainedOps = Array.isArray(retainedRaw) ? retainedRaw : result.mergedOperations;
            rebuildMaxRevIndex(retainedOps);
            if (syncOperationsHydratedRef.current) {
              syncOperationsRef.current = retainedOps;
              setSyncOperations(retainedOps);
            }
            if (result.newConflicts.length > 0) {
              await appendSyncConflictsToIdb(result.newConflicts);
              setSyncConflicts((prev) => [...result.newConflicts, ...prev]);
            }
            if (result.appliedOpCount > 0) {
              await reloadFromAdapter();
            }
            notify(
              result.newConflicts.length > 0
                ? `LAN P2P merged ${result.appliedOpCount} op(s); ${result.newConflicts.length} conflict(s) logged.`
                : `LAN P2P merged ${result.appliedOpCount} op(s) cleanly.`
            );
          }
          return summarizeTaskReconciliation({
            peerDeviceId: peerDeviceId || 'peer',
            receivedOps: incomingOps,
            appliedOpCount: result.appliedOpCount,
            newConflicts: result.newConflicts,
            reconciledAtIso: getAdjustedNowIsoUtc(),
          });
        } catch (err) {
          reportPersistenceFailure('reconcile LAN P2P outbox', err);
          throw err;
        }
      });
    },
    deltaSyncDeps
  );
  const buildLocalDeltaJsonPayload = useCallback((): { filename: string; content: string; markExported?: () => void } => {
    const payload = buildDeltaFilePayload(deviceId, syncOperations);
    return {
      filename: `delta_${safeDeltaDeviceSegment(deviceId)}.json`,
      content: JSON.stringify(payload, null, 2),
      // Call only after the share/download actually succeeds (Helium 6.7).
      markExported: () => recordExportedSyncOperations(payload.operations),
    };
  }, [deviceId, syncOperations]);
  const executeCloudAppFolderSync = useCallback(
    async (trigger: 'auto_background' | 'manual'): Promise<RunCloudAppFolderSyncResult> => {
      if (trigger === 'manual') {
        setCloudSyncBusy(true);
      }
      try {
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
  const createAndVerifyPreUpgradeBackup = useCallback(async (): Promise<{
    verified: boolean;
    checksumSha256: string;
    fileName: string;
  } | null> => {
    if (!snapshot) return null;
    try {
      const hydrated = await hydrateSnapshotForExport(snapshot);
      const [{ buildVerifiedPreUpgradeJsonBackup }, { formatTimestampedBackupSlug }] =
        await Promise.all([loadBackupVault(), loadSyncAndExports()]);
      const { jsonText, verification } = buildVerifiedPreUpgradeJsonBackup(
        hydrated,
        CURRENT_APP_VERSION
      );
      const stampSlug = formatTimestampedBackupSlug();
      const fileName = `pedigree-pre-upgrade-backup-${stampSlug}.json`;
      await downloadTextFile(fileName, jsonText, 'application/json');
      const mirroredNative = await mirrorSnapshotToNativeVaultIfWrapped(hydrated, 'pre_upgrade');
      if (isOpfsSupported()) {
        await saveOpfsVaultBackup(hydrated, {
          kind: 'pre_upgrade',
          appVersion: CURRENT_APP_VERSION,
          note: `Pre-upgrade verified (${verification.checksumSha256.slice(0, 12)})`,
        }).catch((error: unknown) => {
          // The downloaded JSON above is the keeper's copy; this is the in-app OPFS mirror, so a
          // failure narrows recovery instead of losing the backup. Report it and carry on.
          reportPersistenceFailure('mirror the pre-upgrade backup', error);
          return null;
        });
        await refreshVaultAndColdStore();
      }
      if (mirroredNative) {
        void refreshStorageStatus();
      }
      await recordBackupExport('json', fileName);
      markPreUpgradeBackupVerified(verification.ok);
      notify(
        `Verified Pre-Upgrade Safety Backup saved (${verification.animalCount} animals · SHA-256 ${verification.checksumSha256.slice(0, 12)}…).`
      );
      return {
        verified: verification.ok,
        checksumSha256: verification.checksumSha256,
        fileName,
      };
    } catch (err) {
      reportPersistenceFailure('create verified pre-upgrade safety backup', err);
      return null;
    }
  }, [
    snapshot,
    hydrateSnapshotForExport,
    mirrorSnapshotToNativeVaultIfWrapped,
    refreshVaultAndColdStore,
    refreshStorageStatus,
    recordBackupExport,
    notify,
    reportPersistenceFailure,
  ]);
  const connectBackupSyncFolder = useCallback(async () => {
    try {
      const nextStatus = await configureBackupSyncFolder();
      const flushRes = await flushOpfsBackupsToSyncFolder();
      await refreshVaultAndColdStore();
      const syncNote =
        flushRes.pushed > 0
          ? ` Synced ${flushRes.pushed} current backup(s) into "${nextStatus.folderName}".`
          : '';
      notify(
        `Connected Backup Sync folder "${nextStatus.folderName}". Expiring local backups will copy there automatically before pruning.${syncNote}`
      );
      return nextStatus;
    } catch (err) {
      reportPersistenceFailure('connect Backup Sync folder', err);
      return null;
    }
  }, [refreshVaultAndColdStore, notify, reportPersistenceFailure]);
  const reauthorizeBackupSyncFolderAction = useCallback(async () => {
    try {
      const nextStatus = await reauthorizeBackupSyncFolder();
      if (nextStatus.permissionState === 'granted') {
        const flushRes = await flushOpfsBackupsToSyncFolder();
        await refreshVaultAndColdStore();
        notify(
          flushRes.pushed > 0
            ? `Re-authorized "${nextStatus.folderName}" and synced ${flushRes.pushed} backup(s).`
            : `Re-authorized "${nextStatus.folderName}" for pre-prune backup copy.`
        );
      } else {
        await refreshVaultAndColdStore();
        notify('Folder permission was not granted.');
      }
      return nextStatus;
    } catch (err) {
      reportPersistenceFailure('re-authorize Backup Sync folder', err);
      return null;
    }
  }, [refreshVaultAndColdStore, notify, reportPersistenceFailure]);
  const disconnectBackupSyncFolderAction = useCallback(async () => {
    try {
      const nextStatus = await disconnectBackupSyncFolder();
      setBackupSyncStatus(nextStatus);
      notify('Disconnected Backup Sync folder.');
    } catch (err) {
      reportPersistenceFailure('disconnect Backup Sync folder', err);
    }
  }, [notify, reportPersistenceFailure]);
  const syncVaultBackupsToSyncNow = useCallback(async () => {
    try {
      const res = await flushOpfsBackupsToSyncFolder();
      await refreshVaultAndColdStore();
      if (res.pushed > 0) {
        notify(`Synced ${res.pushed} backup(s) to connected Backup Sync folder.`);
      } else if (res.skippedReason === 'permission_required') {
        notify('Backup Sync folder needs re-authorization before syncing.');
      } else if (res.skippedReason === 'not_configured') {
        notify('Connect a Backup Sync folder first.');
      } else {
        notify('Local backups are already empty or up to date.');
      }
      return res;
    } catch (err) {
      reportPersistenceFailure('sync backups to folder', err);
      return { pushed: 0, failed: 0 };
    }
  }, [refreshVaultAndColdStore, notify, reportPersistenceFailure]);
  const dismissPruneSyncWarning = useCallback(() => {
    clearOpfsPruneSyncWarning();
    setPruneSyncWarning(null);
  }, []);
  const restoreColdStoreBundle = useCallback(
    async (
      coldKey: string,
      options?: { restoreToActiveStatus?: boolean; deleteColdBundleAfterRestore?: boolean }
    ) => {
      return enqueueStoreMutation(async () => {
        const freshBase = adapterRef.current
          ? await adapterRef.current.loadSnapshot({ lightweightPhotos: true })
          : snapshotRef.current;
        if (!freshBase) return;
        try {
          invalidateSpeciesSelectorCache();
          const [loaded, { mergeRestoredBundleIntoSnapshot }] = await Promise.all([
            loadOpfsColdBundle(coldKey, freshBase.settings),
            loadBackupVault(),
          ]);
          if (!loaded) {
            notify('The offloaded animals could not be loaded or verified.');
            return;
          }
          const merged = mergeRestoredBundleIntoSnapshot(freshBase, loaded.unpacked, options);
          await requireAdapter(adapterRef).replaceSnapshot(merged.nextSnapshot);
          // A conflicting record was left as it is, so this was not a clean merge: keep the
          // archive instead of deleting the only copy of what the user might still want.
          const keepColdBundleForConflicts =
            options?.deleteColdBundleAfterRestore !== false && merged.skippedConflictCount > 0;
          if (options?.deleteColdBundleAfterRestore !== false && !keepColdBundleForConflicts) {
            await deleteOpfsColdBundle(coldKey);
          }
          clearPhotoCache(photoCacheRef);
          setWipedRecoveryContext(null);
          await reloadFromAdapter();
          const conflictNote = keepColdBundleForConflicts
            ? ` ${merged.skippedConflictCount} existing record(s) were kept as they are (${merged.skippedAnimalCount} animal(s), ${merged.skippedPhotoCount} photo(s), ${merged.skippedCareLogCount} care log(s)); the offloaded animals were left in this browser.`
            : '';
          notify(
            `Restored ${merged.restoredAnimalCount} animal(s), ${merged.restoredPhotoCount} photo(s), and ${merged.restoredCareLogCount} care log(s).${conflictNote}${merged.refusedPhotoNote}`
          );
        } catch (err) {
          reportPersistenceFailure('restore offloaded animals', err);
          throw err;
        }
      });
    },
    [enqueueStoreMutation, reloadFromAdapter, notify, reportPersistenceFailure]
  );
  const downloadColdStoreBundle = useCallback(
    async (coldKey: string) => {
      const res = await readOpfsColdBundleBlob(coldKey);
      if (!res) {
        notify('Could not find the saved offload file. Reload and try again.');
        return;
      }
      await downloadBlobDirect(res.fileName, res.blob);
      notify(`Downloaded ${res.fileName}.`);
    },
    [notify]
  );
  const deleteColdStoreBundle = useCallback(
    async (coldKey: string) => {
      return enqueueStoreMutation(async () => {
        try {
          await deleteOpfsColdBundle(coldKey);
          const currentSnap = snapshotRef.current;
          if (currentSnap) {
            const ts = getAdjustedNowIsoUtc();
            const staleStubs = currentSnap.animals
              .filter((a) => a.offloadedColdKey === coldKey)
              .map((a) => ({
                ...a,
                offloadedColdKey: '',
                offloadedAtIso: '',
                _rev: nextEntityRev(a.id, a._rev),
                updatedAt: ts,
              }));
            if (staleStubs.length > 0) {
              await requireAdapter(adapterRef).saveAnimalsBatch(staleStubs);
            }
          }
          await reloadFromAdapter();
          notify('Deleted the offloaded animals from this browser.');
        } catch (err) {
          reportPersistenceFailure('delete offloaded animals', err);
        }
      });
    },
    [enqueueStoreMutation, nextEntityRev, reloadFromAdapter, notify, reportPersistenceFailure]
  );
  const restoreLatestOpfsOnWipedRecovery = useCallback(async () => {
    return enqueueStoreMutation(async () => {
      let targetKey = wipedRecoveryContext?.latestOpfsBackup?.key;
      if (!targetKey) {
        const list = await listOpfsVaultBackups();
        targetKey = list[0]?.key;
      }
      if (!targetKey) {
        notify('No local backup found to restore.');
        return;
      }
      await restoreOpfsVaultBackupUnqueued(targetKey);
    });
  }, [enqueueStoreMutation, wipedRecoveryContext, restoreOpfsVaultBackupUnqueued, notify]);
  /** Rebuilds the local database after wiped storage: either with the sample herds or empty. */
  const runWipedRecoveryReset = useCallback(
    async (initialSeed: 'sample' | 'empty') => {
      return enqueueStoreMutation(async () => {
        try {
          clearPriorUseSentinel();
          clearPhotoCache(photoCacheRef);
          const adapter = requireAdapter(adapterRef);
          const options = { lightweightPhotos: true, initialSeed } as const;
          const fresh = adapter.rebuildCleanDatabase
            ? await adapter.rebuildCleanDatabase(options)
            : await adapter.initialize(options);
          await clearLocalSyncAndBackupReminderState();
          snapshotRef.current = fresh;
          setSnapshot(fresh);
          setWipedRecoveryContext(null);
          setSelectedAnimalId(null);
          setPedigreeAnimalId(null);
          setActiveSpeciesName(fresh.settings.defaultSpecies || 'Rabbit');
          setRoute('home');
          await refreshVaultAndColdStore();
          notify(
            initialSeed === 'sample'
              ? `Reloaded the sample herds (${fresh.animals.length} sample animals).`
              : 'Started over with an empty workspace — your preset species are ready.'
          );
        } catch (err) {
          reportPersistenceFailure(
            initialSeed === 'sample' ? 'reload sample starter herds' : 'start over empty',
            err
          );
        }
      });
    },
    [
      enqueueStoreMutation,
      clearLocalSyncAndBackupReminderState,
      refreshVaultAndColdStore,
      notify,
      reportPersistenceFailure,
    ]
  );
  const startFreshAfterWipedRecovery = useCallback(
    () => runWipedRecoveryReset('sample'),
    [runWipedRecoveryReset]
  );
  const startOverEmptyAfterWipedRecovery = useCallback(
    () => runWipedRecoveryReset('empty'),
    [runWipedRecoveryReset]
  );

  return {
    importDeltaOperations,
    reconcileP2pOutboxOps,
    buildLocalDeltaJsonPayload,
    executeCloudAppFolderSync,
    scheduleBackgroundCloudSync,
    runManualCloudSyncNow,
    resetAndRetryCloudSync,
    dismissCloudCircuitBreakerWarning,
    createAndVerifyPreUpgradeBackup,
    connectBackupSyncFolder,
    reauthorizeBackupSyncFolderAction,
    disconnectBackupSyncFolderAction,
    syncVaultBackupsToSyncNow,
    dismissPruneSyncWarning,
    restoreColdStoreBundle,
    downloadColdStoreBundle,
    deleteColdStoreBundle,
    restoreLatestOpfsOnWipedRecovery,
    startFreshAfterWipedRecovery,
    startOverEmptyAfterWipedRecovery,
  };
}

