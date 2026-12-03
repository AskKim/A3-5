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
  consumeCloudOAuthPkceCallback,
  getCloudSyncClientState,
  resetPersistedCloudCircuitBreaker,
  runCloudAppFolderSync,
} from '../../storage/cloudAppFolderSync';
import {
  appendSyncConflictsToIdb,
  buildDeltaFilePayload,
  configureBackupSyncFolder,
  disconnectBackupSyncFolder,
  reauthorizeBackupSyncFolder,
  saveSyncConflictInIdb,
} from '../../storage/localSyncChannels';
import {
  clearOpfsPruneSyncWarning,
  clearPriorUseSentinel,
  deleteOpfsHerdArchive,
  flushOpfsBackupsToSyncFolder,
  isOpfsSupported,
  listOpfsVaultBackups,
  loadOpfsHerdArchive,
  readOpfsHerdArchiveBlob,
  saveOpfsVaultBackup,
} from '../../storage/opfsStorage';
import {
  markPreUpgradeBackupVerified,
} from '../../storage/pwaUpdateManager';
import {
  getAdjustedNowIsoUtc,
} from '../../storage/storageProtection';
import {
  downloadBlobDirect,
  downloadTextFile,
} from '../../utils/webFileActions';
import {
  invalidateSpeciesSelectorCache,
} from './speciesSelectors';
import {
  useCloudSyncActions,
} from './useCloudSyncActions';
import {
  useOpfsArchiveOffload,
} from './useOpfsArchiveOffload';
import {
  useOpfsVaultActions,
} from './useOpfsVaultActions';
import {
  clearPhotoCache,
} from './usePhotoCache';
import {
  useRollingBackupActions,
} from './useRollingBackupActions';
import {
  useSyncConflictDismissal,
} from './useSyncConflictDismissal';
import {
  useSyncConflictResolution,
} from './useSyncConflictResolution';
import { useCallback, useEffect, useMemo } from 'react';
import type {
  OpfsPruneSyncWarning,
  WipedStorageRecoveryContext,
} from '../../storage/opfsStorage';
import type { VaultBackupMetadata } from '../../domain/backupVault';
import type { BackupSyncStatus } from '../../storage/localSyncChannels';
import type { CloudSyncClientState } from '../../storage/cloudAppFolderSync';
import type { BackupExportFormat } from './useBackupReminderActions';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { SyncConflictEntry } from '../../domain/syncOutbox';
import type { StorageAdapter } from '../../storage/storageAdapter';
import type { SliceCorePorts } from './slicePorts';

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
  replaceSyncOperationsWithRetention: (operations: SyncOperation[]) => Promise<void>;
  rebuildMaxRevIndex: (operations: SyncOperation[]) => void;
  refreshStorageStatus: () => Promise<unknown>;
  refreshVaultAndArchives: () => Promise<void>;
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
    refreshVaultAndArchives,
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
    allocateNextLogicalCounter,
    recordOutboxOps,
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
          if (result.appliedOpCount === 0) {
            notify('Delta sync checked — no new remote operations needed applying.');
            return;
          }
          await adapterRef.current!.replaceSnapshot(result.nextSnapshot);
          await replaceSyncOperationsWithRetention(result.mergedOperations);
          rebuildMaxRevIndex(result.mergedOperations);
          if (syncOperationsHydratedRef.current) {
            syncOperationsRef.current = result.mergedOperations;
            setSyncOperations(result.mergedOperations);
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
          if (result.appliedOpCount > 0 || result.newConflicts.length > 0) {
            if (result.appliedOpCount > 0) {
              await adapterRef.current!.replaceSnapshot(result.nextSnapshot);
            }
            await replaceSyncOperationsWithRetention(result.mergedOperations);
            rebuildMaxRevIndex(result.mergedOperations);
            if (syncOperationsHydratedRef.current) {
              syncOperationsRef.current = result.mergedOperations;
              setSyncOperations(result.mergedOperations);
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
  const buildLocalDeltaJsonPayload = useCallback(() => {
    return {
      filename: `delta_${deviceId}.json`,
      content: JSON.stringify(buildDeltaFilePayload(deviceId, syncOperations), null, 2),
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
            setErrorMessage(result.skipReason || result.error || 'Cloud sync paused.');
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
    }, 1800);
  }, [executeCloudAppFolderSync]);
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
        await Promise.all([
          import('../../domain/backupVault'),
          import('../../domain/syncAndExports'),
        ]);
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
          reportPersistenceFailure('mirror the pre-upgrade backup into the OPFS vault', error);
          return null;
        });
        await refreshVaultAndArchives();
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
    refreshVaultAndArchives,
    refreshStorageStatus,
    recordBackupExport,
    notify,
    reportPersistenceFailure,
  ]);
  const connectBackupSyncFolder = useCallback(async () => {
    try {
      const nextStatus = await configureBackupSyncFolder();
      const flushRes = await flushOpfsBackupsToSyncFolder();
      await refreshVaultAndArchives();
      const syncNote =
        flushRes.pushed > 0
          ? ` Synced ${flushRes.pushed} current vault backup(s) into "${nextStatus.folderName}/pedigree-vault-archive".`
          : '';
      notify(
        `Connected Backup Sync folder "${nextStatus.folderName}". Expiring local backups will copy there automatically before pruning.${syncNote}`
      );
      return nextStatus;
    } catch (err) {
      reportPersistenceFailure('connect Backup Sync folder', err);
      return null;
    }
  }, [refreshVaultAndArchives, notify, reportPersistenceFailure]);
  const reauthorizeBackupSyncFolderAction = useCallback(async () => {
    try {
      const nextStatus = await reauthorizeBackupSyncFolder();
      if (nextStatus.permissionState === 'granted') {
        const flushRes = await flushOpfsBackupsToSyncFolder();
        await refreshVaultAndArchives();
        notify(
          flushRes.pushed > 0
            ? `Re-authorized "${nextStatus.folderName}" and synced ${flushRes.pushed} vault backup(s).`
            : `Re-authorized "${nextStatus.folderName}" for pre-prune vault offload.`
        );
      } else {
        await refreshVaultAndArchives();
        notify('Folder permission was not granted.');
      }
      return nextStatus;
    } catch (err) {
      reportPersistenceFailure('re-authorize Backup Sync folder', err);
      return null;
    }
  }, [refreshVaultAndArchives, notify, reportPersistenceFailure]);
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
      await refreshVaultAndArchives();
      if (res.pushed > 0) {
        notify(`Synced ${res.pushed} vault backup(s) to connected Backup Sync folder.`);
      } else if (res.skippedReason === 'permission_required') {
        notify('Backup Sync folder needs re-authorization before syncing.');
      } else if (res.skippedReason === 'not_configured') {
        notify('Connect a Backup Sync folder first.');
      } else {
        notify('Vault backups are already empty or up to date.');
      }
      return res;
    } catch (err) {
      reportPersistenceFailure('sync vault backups to folder', err);
      return { pushed: 0, failed: 0 };
    }
  }, [refreshVaultAndArchives, notify, reportPersistenceFailure]);
  const dismissPruneSyncWarning = useCallback(() => {
    clearOpfsPruneSyncWarning();
    setPruneSyncWarning(null);
  }, []);
  const restoreArchivedHerdBundle = useCallback(
    async (
      archiveKey: string,
      options?: { restoreToActiveStatus?: boolean; deleteArchiveAfterRestore?: boolean }
    ) => {
      return enqueueStoreMutation(async () => {
        const freshBase = adapterRef.current
          ? await adapterRef.current.loadSnapshot({ lightweightPhotos: true })
          : snapshotRef.current;
        if (!freshBase) return;
        try {
          invalidateSpeciesSelectorCache();
          const [loaded, { mergeRestoredArchiveIntoSnapshot }] = await Promise.all([
            loadOpfsHerdArchive(archiveKey, freshBase.settings),
            import('../../domain/backupVault'),
          ]);
          if (!loaded) {
            notify('Archived herd bundle could not be loaded or verified.');
            return;
          }
          const merged = mergeRestoredArchiveIntoSnapshot(freshBase, loaded.unpacked, options);
          await adapterRef.current!.replaceSnapshot(merged.nextSnapshot);
          // A conflicting record was left as it is, so this was not a clean merge: keep the
          // archive instead of deleting the only copy of what the user might still want.
          const keepArchiveForConflicts =
            options?.deleteArchiveAfterRestore !== false && merged.skippedConflictCount > 0;
          if (options?.deleteArchiveAfterRestore !== false && !keepArchiveForConflicts) {
            await deleteOpfsHerdArchive(archiveKey);
          }
          clearPhotoCache(photoCacheRef);
          setWipedRecoveryContext(null);
          await reloadFromAdapter();
          const conflictNote = keepArchiveForConflicts
            ? ` ${merged.skippedConflictCount} existing record(s) were kept as they are (${merged.skippedAnimalCount} animal(s), ${merged.skippedPhotoCount} photo(s), ${merged.skippedCareLogCount} care log(s)); the archive was left in /archives.`
            : '';
          notify(
            `Restored ${merged.restoredAnimalCount} animal(s), ${merged.restoredPhotoCount} photo(s), and ${merged.restoredCareLogCount} care log(s) from OPFS /archives.${conflictNote}`
          );
        } catch (err) {
          reportPersistenceFailure('restore archived herd bundle', err);
          throw err;
        }
      });
    },
    [enqueueStoreMutation, reloadFromAdapter, notify, reportPersistenceFailure]
  );
  const downloadArchivedHerdBundle = useCallback(
    async (archiveKey: string) => {
      const res = await readOpfsHerdArchiveBlob(archiveKey);
      if (!res) {
        notify('Archived bundle file not found in OPFS /archives.');
        return;
      }
      await downloadBlobDirect(res.fileName, res.blob);
      notify(`Downloaded ${res.fileName}.`);
    },
    [notify]
  );
  const deleteArchivedHerdBundle = useCallback(
    async (archiveKey: string) => {
      return enqueueStoreMutation(async () => {
        try {
          await deleteOpfsHerdArchive(archiveKey);
          const currentSnap = snapshotRef.current;
          if (currentSnap) {
            const ts = getAdjustedNowIsoUtc();
            const staleStubs = currentSnap.animals
              .filter((a) => a.offloadedArchiveKey === archiveKey)
              .map((a) => ({
                ...a,
                offloadedArchiveKey: '',
                offloadedAtIso: '',
                _rev: nextEntityRev(a.id, a._rev),
                updatedAt: ts,
              }));
            if (staleStubs.length > 0) {
              await adapterRef.current!.saveAnimalsBatch(staleStubs);
            }
          }
          await reloadFromAdapter();
          notify('Deleted archive bundle from OPFS /archives.');
        } catch (err) {
          reportPersistenceFailure('delete archived herd bundle', err);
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
        notify('No OPFS vault backup found to restore.');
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
          const adapter = adapterRef.current!;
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
          await refreshVaultAndArchives();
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
      refreshVaultAndArchives,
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
    restoreArchivedHerdBundle,
    downloadArchivedHerdBundle,
    deleteArchivedHerdBundle,
    restoreLatestOpfsOnWipedRecovery,
    startFreshAfterWipedRecovery,
    startOverEmptyAfterWipedRecovery,
  };
}
