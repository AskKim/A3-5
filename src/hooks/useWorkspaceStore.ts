/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The main hook: connects the screens to the stored data and keeps everything in step.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Portable React State & Offline Database Controller Hook (`useWorkspaceStore`).
 *
 * Connects React components to the `StorageAdapter` while enforcing:
 * 1. Strict per-species filtering across Herd, Breeding, Pedigree, Tasks, Cages, and Shows.
 * 2. Startup Landing Pinning (`pinnedLandingSpecies` opens directly inside a pinned species hub
 *    when configured, or on the All-Species Home page when empty).
 * 3. Automatic Master Task List chore cascading whenever a breeding record is logged.
 * 4. Persistent browser storage lock (`navigator.storage.persist()`), rolling backups,
 *    and append-only field-level multi-worker delta sync (`sync_outbox` + `sync_conflicts`).
 *
 * Wiring: docs/WIRING_GUIDE.md § 1 — receives the adapter and bridge, hands each slice its ports.
 */

import { requireAdapter } from '../domain/models/helpers';

import {
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { PedigreeGenerationDepth } from '../domain/models';

import { PEDIGREE_APP_CONFIG } from '../app/ModuleHider';
import {
  allocateNextLogicalCounter,
  appendSyncConflictsToIdb,
  saveSyncConflictInIdb,
} from '../storage/localSyncChannels';
import { StorageAdapter } from '../storage/storageAdapter';
import { getAdjustedNowIsoUtc } from '../storage/storageProtection';
import {
  createPedigreeDomainStorageAdapter,
  getDefaultPedigreeBridge,
} from '../app/pedigreeAppWiring';
import { setActiveWorkspaceAdapter } from '../storage/activeWorkspaceAdapter';
import type { IPlatformBridge } from '@engine/bridge/index';
import {
  clearPhotoCache,
  forgetPhoto,
} from './workspaceStore/usePhotoCache';
import { useCareLogActions } from './workspaceStore/useCareLogActions';
import { useSpeciesOrdering } from './workspaceStore/useSpeciesOrdering';
import { useSettingsActions } from './workspaceStore/useSettingsActions';
import { useSpeciesDataActions } from './workspaceStore/useSpeciesDataActions';
import { useShowAndFeedActions } from './workspaceStore/useShowAndFeedActions';
import { useDiagnosticsMaintenance } from './workspaceStore/useDiagnosticsMaintenance';
import { useIdleMaintenance } from './workspaceStore/useIdleMaintenance';
import { useCloudOAuthCallbackEffect } from './workspaceStore/useCloudOAuthCallbackEffect';
import { useCollectionActions } from './workspaceStore/useCollectionActions';
import { useBackupRestoreSlice } from './workspaceStore/useBackupRestoreSlice';
import { useSpeciesProfileWrites } from './workspaceStore/useSpeciesProfileWrites';
import { useSpeciesBackupAndMigration } from './workspaceStore/useSpeciesBackupAndMigration';
import { useAlertDismissals } from './workspaceStore/useAlertDismissals';
import {
  useWorkspaceStoreNotices,
} from './workspaceStore/workspaceStoreConcerns';
import type {
  UseWorkspaceStoreOptions,
} from './workspaceStore/workspaceStoreTypes';
import { useCloudSyncActions } from './workspaceStore/useCloudSyncActions';
import { useOpfsVaultActions } from './workspaceStore/useOpfsVaultActions';
import { useSyncConflictDismissal } from './workspaceStore/useSyncConflictDismissal';
import { useSyncConflictResolution } from './workspaceStore/useSyncConflictResolution';
import { useRollingBackupActions } from './workspaceStore/useRollingBackupActions';
import { useOpfsColdOffload } from './workspaceStore/useOpfsColdOffload';
import { useAnimalAndBreedingActions } from './workspaceStore/useAnimalAndBreedingActions';
import { useMemoAndTaskActions } from './workspaceStore/useMemoAndTaskActions';
import { useSpeciesProfileActions } from './workspaceStore/useSpeciesProfileActions';
import { useBackupReminderActions } from './workspaceStore/useBackupReminderActions';
import {
  createSliceCorePorts,
  type SliceCorePorts,
} from './workspaceStore/slicePorts';
import { useWorkspaceStoreState } from './workspaceStore/useWorkspaceStoreState';
import { useWorkspaceStorePersistence } from './workspaceStore/useWorkspaceStorePersistence';
import { useWorkspaceStoreStartup } from './workspaceStore/useWorkspaceStoreStartup';
import { useWorkspaceStoreSpeciesView } from './workspaceStore/useWorkspaceStoreSpeciesView';
import { useWorkspaceStoreDataAccess } from './workspaceStore/useWorkspaceStoreDataAccess';

export type { WorkspaceRoute } from './workspaceStore/workspaceRoutes';

export type { BreedingTaskCheckoffAction } from './workspaceStore/useBreeding';
export type { SpeciesProfileAdapter } from './workspaceStore/useSpeciesProfileActions';
export type { ActiveSpeciesData } from './workspaceStore/workspaceStoreTypes';

export function useWorkspaceStore(options?: UseWorkspaceStoreOptions) {
  // =============================================================================================
  // Store shell: refs, routing history and notice state
  // =============================================================================================

  const activeBridge = useMemo<IPlatformBridge>(
    () => options?.bridge ?? getDefaultPedigreeBridge(),
    [options?.bridge]
  );

  const adapterRef = useRef<StorageAdapter | null>(options?.storageAdapter ?? null);
  if (!adapterRef.current) {
    adapterRef.current = createPedigreeDomainStorageAdapter({ bridge: activeBridge });
    // Publish the handle the Admin Storage Stress port reads (`src/storage/activeWorkspaceAdapter.ts`),
    // so that page reaches the open adapter without a new key in the store every cold start pays
    // for. Nothing else may import that module (`npm run verify:active-adapter`).
    setActiveWorkspaceAdapter(adapterRef.current);
  }
  const state = useWorkspaceStoreState(adapterRef);
  const {
    offloadAnimalsRef,
    backgroundMaintenanceInFlightRef,
    snapshotRef,
    writeQueueRef,
    deviceId,
    isLoading,
    snapshot,
    setSnapshot,
    photoCacheRef,
    loadAnimalPhotoDataUrl,
    loadAnimalPhotoDataUrlsBatch,
    loadFeedBatchTagPhotoDataUrl,
    loadLedgerEntryReceiptPhotoDataUrl,
    route,
    setRoute,
    memoScope,
    setMemoScope,
    activeSpeciesName,
    setActiveSpeciesName,
    activeSpeciesNameRef,
    selectedAnimalId,
    setSelectedAnimalId,
    pedigreeAnimalId,
    setPedigreeAnimalId,
    pedigreeGenerations,
    setPedigreeGenerations,
    preselectedGrowthAnimalIds,
    setPreselectedGrowthAnimalIds,
    highlightedTaskId,
    setHighlightedTaskId,
    highlightedCageId,
    setHighlightedCageId,
    googleUserEmail,
    setGoogleUserEmail,
    googleAuthConnected,
    setGoogleAuthConnected,
    googleCalendars,
    setGoogleCalendars,
    googleSyncBusy,
    setGoogleSyncBusy,
    pendingCalendarSync,
    setPendingCalendarSync,
    statusMessage,
    setStatusMessage,
    errorMessage,
    setErrorMessage,
    startupSchemaNotice,
    schemaNoticeDismissed,
    setSchemaNoticeDismissed,
    importConflictAlert,
    setImportConflictAlert,
    requestedHerdConflictNonce,
    setRequestedHerdConflictNonce,
    storageStatus,
    syncOperations,
    setSyncOperations,
    syncOperationsRef,
    syncConflicts,
    setSyncConflicts,
    openAddSpeciesInSettings,
    setOpenAddSpeciesInSettings,
    setLocalLastBackupMeta,
    setLocalSnoozedUntilMs,
    opfsSupported,
    opfsVaultBackups,
    rollingBackups,
    coldStoreBundles,
    wipedRecoveryContext,
    setWipedRecoveryContext,
    exportCanaryWarning,
    setExportCanaryWarning,
    backupSyncStatus,
    setBackupSyncStatus,
    pruneSyncWarning,
    setPruneSyncWarning,
    cloudSyncState,
    setCloudSyncState,
    cloudSyncBusy,
    setCloudSyncBusy,
    cloudBackgroundTimerRef,
    scheduleBackgroundCloudSyncRef,
  } = state;

  const {
    replaceSyncOperationsWithRetention,
    rebuildMaxRevIndex,
    loadSyncOperationsFromIdbAndIndex,
    ensureMaxRevIndexInitialized,
    nextEntityRev,
    syncOperationsHydratedRef,
    enqueueStoreMutation,
    reportPersistenceFailure,
    recordOutboxOps,
    clearLocalSyncAndBackupReminderState,
    notify,
    refreshStorageStatus,
    purgeOpfsTempWorkspace,
    refreshVaultAndColdStore,
    triggerPersistentStorageRequest,
  } = useWorkspaceStorePersistence({ adapterRef, ...state });

  const { stepBack, retryStartup } = useWorkspaceStoreStartup({
    ...state,
    adapterRef,
    activeBridge,
    syncOperationsHydratedRef,
    loadSyncOperationsFromIdbAndIndex,
    refreshVaultAndColdStore,
    ensureMaxRevIndexInitialized,
    enqueueStoreMutation,
  });

  const { selectSpeciesWorkspace, activeSpeciesData } = useWorkspaceStoreSpeciesView(state);

  const {
    backupStatus,
    hydrateSnapshotForExport,
    mirrorSnapshotToNativeVaultIfWrapped,
    saveSafetyRollingBackup,
    restorePorts,
    loadPedigreeNeighborhood,
    checkPedigreeBranchesHaveAncestors,
    reloadFromAdapter,
    reloadFromAdapterSilently,
  } = useWorkspaceStoreDataAccess({
    ...state,
    adapterRef,
    activeBridge,
    refreshVaultAndColdStore,
    clearLocalSyncAndBackupReminderState,
    syncOperationsHydratedRef,
    rebuildMaxRevIndex,
    refreshStorageStatus,
    enqueueStoreMutation,
    notify,
  });

  /**
   * Shared slice wiring: every `use*` slice takes these ten capabilities from one bundle, so a
   * capability cannot be wired into one call site and silently missed at another.
   */
  const sliceCorePorts = useMemo<SliceCorePorts>(
    () =>
      createSliceCorePorts({
        enqueueStoreMutation,
        snapshotRef,
        deviceId,
        nextEntityRev,
        allocateNextLogicalCounter,
        nowIsoUtc: getAdjustedNowIsoUtc,
        recordOutboxOps,
        reloadFromAdapter,
        notify,
        reportPersistenceFailure,
      }),
    [
      deviceId,
      nextEntityRev,
      enqueueStoreMutation,
      recordOutboxOps,
      reloadFromAdapter,
      notify,
      reportPersistenceFailure,
    ]
  );

  // Cross-tab reloads, the prior-use sentinel and the freeze/visible trim live in
  // `useSnapshotReload`.

  const hasSnapshotReady = Boolean(snapshot);
  const wipedRecoveryDetected = Boolean(wipedRecoveryContext?.detected);

  useIdleMaintenance({
    isLoading,
    hasSnapshot: hasSnapshotReady,
    wipedRecoveryDetected,
    snapshotRef,
    backgroundMaintenanceInFlightRef,
    hydrateSnapshotForExport,
    mirrorSnapshotToNativeVaultIfWrapped,
    refreshVaultAndColdStore,
    setExportCanaryWarning,
  });

  // =============================================================================================
  // Settings, landing pins and species toggles
  // =============================================================================================

  const { updateSettingsInternal, updateSettings, togglePinSpeciesLanding } =
    useSettingsActions({
      ...sliceCorePorts,
      setSnapshot,
      adapterRef,
      setPedigreeGenerations,
    });

  const { ignoreTaskAlertsPermanently, clearTaskAlertGroup, dismissSpeciesMemoAlert } =
    useAlertDismissals({
      ...sliceCorePorts,
      updateSettingsInternal,
    });

  const { recordBackupExport, snoozeBackupReminder } = useBackupReminderActions({
    ...sliceCorePorts,
    updateSettingsInternal,
    setLocalLastBackupMeta,
    setLocalSnoozedUntilMs,
  });


  const { saveSpeciesProfile } = useSpeciesProfileActions({
    ...sliceCorePorts,
    getAdapter: () => requireAdapter(adapterRef),
    activeSpeciesName,
    setActiveSpeciesName,
  });



  const {
    updateSpeciesTargetWeightCurve,
    saveSpeciesMemo,
    deleteSpeciesProfile,
  } =
    useSpeciesProfileWrites({
      ...sliceCorePorts,
      adapterRef,
      saveSafetyRollingBackup,
      updateSettingsInternal,
      activeSpeciesName,
      setActiveSpeciesName,
      goHome: () => setRoute('home'),
    });

  const { reorderSpeciesCards, moveSpeciesCard, reorderSpeciesHubBlocks, moveSpeciesHubBlock } =
    useSpeciesOrdering({
      ...sliceCorePorts,
      adapterRef,
      updateSettingsInternal,
    });


  // =============================================================================================
  // Species backups and species migration
  // =============================================================================================

  const { exportTimestampedSpeciesBackup, migrateAnimalsSpecies } =
    useSpeciesBackupAndMigration({
      ...sliceCorePorts,
      adapterRef,
      snapshot,
      hydrateSnapshotForExport,
      recordBackupExport,
      saveSafetyRollingBackup,
      selectedAnimalId,
      pedigreeAnimalId,
      setSelectedAnimalId,
      setPedigreeAnimalId,
    });

  const {
    seedSpeciesSampleData,
    seedAllPredefinedSpecies,
    addSampleData,
    removeAllSampleData,
    completeGettingStarted,
    deleteSpeciesTestingData,
    deleteSpeciesNonTestingData,
    deleteAllSpeciesRecords,
    clearAllRecordsKeepSpecies,
    restoreFactoryDefaults,
  } = useSpeciesDataActions({
    ...sliceCorePorts,
    adapterRef,
    snapshot,
    hydrateSnapshotForExport,
    recordBackupExport,
    saveSafetyRollingBackup,
    photoCacheRef,
    selectedAnimalId,
    pedigreeAnimalId,
    setSelectedAnimalId,
    setPedigreeAnimalId,
    clearLocalSyncAndBackupReminderState,
    setPedigreeGenerations,
    setActiveSpeciesName,
    setRoute,
  });

  const [entity, breeding] = useAnimalAndBreedingActions(
    sliceCorePorts, adapterRef, snapshot, activeSpeciesName, reloadFromAdapterSilently,
    photoCacheRef, saveSafetyRollingBackup, selectedAnimalId, pedigreeAnimalId,
    setSelectedAnimalId, setPedigreeAnimalId, offloadAnimalsRef, setPendingCalendarSync
  );
  const entityCrudPorts = entity.entityCrudPorts;

  const [openAllSpeciesMemo, setRouteWithMemoReset, task] = useMemoAndTaskActions(
    sliceCorePorts, entityCrudPorts, adapterRef, snapshot, pendingCalendarSync,
    setPendingCalendarSync, setGoogleSyncBusy, setGoogleAuthConnected, setGoogleUserEmail,
    setGoogleCalendars, setErrorMessage, setMemoScope, setRoute
  );

  // =============================================================================================
  // Care logs
  // =============================================================================================

  const { addCareLog, updateCareLog, commitBenchEntry, revertBenchEntry, deleteCareLog } = useCareLogActions({
    ...sliceCorePorts,
    adapterRef,
    snapshot,
  });

  /** Show results drive each entered animal's leg counter; save and delete share this cascade. */
  // =============================================================================================
  // Shows and feed inventory
  // =============================================================================================

  const {
    saveShow,
    deleteShow,
    saveFeedBatch,
    deleteFeedBatch,
    logFeedAllocation,
    deleteFeedAllocation,
    runFeedTagBiosecurityAutoPurge,
  } = useShowAndFeedActions({
    ...sliceCorePorts,
    entityCrudPorts,
    adapterRef,
    loading: isLoading,
    ready: hasSnapshotReady,
    wiped: wipedRecoveryDetected,
  });

  // =============================================================================================
  // Ledger, clients, reservations and money
  // =============================================================================================

  const {
    saveLedgerEntry,
    deleteLedgerEntry,
    saveProcessingLog,
    deleteProcessingLog,
    saveYouthProjectBook,
    deleteYouthProjectBook,
    saveClientContact,
    deleteClientContact,
    saveWaitlistEntry,
    deleteWaitlistEntry,
    saveAnimalReservation,
    deleteAnimalReservation,
    saveWoolHarvest,
    deleteWoolHarvest,
    saveMileageLog,
    deleteMileageLog,
    saveJournalEntry,
    deleteJournalEntry,
    saveJudgeClub,
    deleteJudgeClub,
    saveJudgeAssignment,
    deleteJudgeAssignment,
    saveJudgeExpense,
    deleteJudgeExpense,
    createCrmReminderTask,
    importJsonBackup,
    importBackupArchiveBytes,
    completeReservationSale,
  } = useCollectionActions({
    ...sliceCorePorts,
    entityCrudPorts,
    adapterRef,
    snapshot,
    photoCacheRef,
    saveSafetyRollingBackup,
    refreshVaultAndColdStore,
    activeSpeciesNameRef,
    clearLocalSyncAndBackupReminderState,
    setWipedRecoveryContext,
    setImportConflictAlert,
  });


  // =============================================================================================
  // Sync: P2P reconcile, cloud folder sync and manual sync
  // =============================================================================================


  const { resolveSyncConflict } = useSyncConflictResolution({
    ...sliceCorePorts,
    syncConflicts,
    setSyncConflicts,
    syncOperationsRef,
    syncOperationsHydratedRef,
    setSyncOperations,
    nextEntityRev: (entityUuid) => nextEntityRev(entityUuid),
    loadSyncOperations: loadSyncOperationsFromIdbAndIndex,
    replaceSnapshot: (snap) => requireAdapter(adapterRef).replaceSnapshot(snap),
    replaceSyncOperations: replaceSyncOperationsWithRetention,
    rebuildMaxRevIndex,
    saveConflict: saveSyncConflictInIdb,
    saveConflicts: appendSyncConflictsToIdb,
  });

  const { dismissSyncConflict } = useSyncConflictDismissal({
    syncConflicts,
    setSyncConflicts,
    saveConflict: saveSyncConflictInIdb,
    reportPersistenceFailure,
    nowIsoUtc: getAdjustedNowIsoUtc,
  });





  useCloudOAuthCallbackEffect({
    notify,
    setCloudSyncState,
    setErrorMessage,
    cloudBackgroundTimerRef,
  });

  const {
    updateCloudSyncSettings,
    connectCloudSyncAccessToken,
    disconnectCloudSync,
    startCloudSyncPkce,
  } = useCloudSyncActions({ setCloudSyncState, notify });




  const { restoreRollingBackupByKey, deleteRollingIdbBackupByKey   } = useRollingBackupActions({
    ...sliceCorePorts,
    ...restorePorts,
    readCommittedSnapshot: () =>
      requireAdapter(adapterRef).loadSnapshot({ lightweightPhotos: true }),
  });

  const {
    saveManualOpfsVaultBackup,
    downloadOpfsVaultBackupByKey,
    deleteOpfsVaultBackupByKey,
    restoreOpfsVaultBackup,
    restoreOpfsVaultBackupUnqueued,
  } = useOpfsVaultActions({
    ...sliceCorePorts,
    ...restorePorts,
    snapshot,
    opfsVaultBackups,
    hydrateSnapshotForExport,
    mirrorToNativeVault: (snap) => mirrorSnapshotToNativeVaultIfWrapped(snap, 'manual'),
    refreshStorageStatus,
    recordBackupExport,
    readCommittedSnapshot: () =>
      requireAdapter(adapterRef).loadSnapshot({ lightweightPhotos: true }),
  });

  // =============================================================================================
  // Backups, restores and wipe recovery
  // =============================================================================================


  const {
    offloadAnimalsToColdStore,
    offloadAnimalsToColdStoreInternal,
  } = useOpfsColdOffload({
    ...sliceCorePorts,
    loadFreshSnapshot: () =>
      adapterRef.current
        ? adapterRef.current.loadSnapshot({ lightweightPhotos: true })
        : Promise.resolve(snapshotRef.current),
    hydrateSnapshotForExport,
    replaceSnapshot: (snap) => requireAdapter(adapterRef).replaceSnapshot(snap),
    clearPhotoCache: () => clearPhotoCache(photoCacheRef),
    selectedAnimalId,
    pedigreeAnimalId,
    clearSelectedAnimal: () => setSelectedAnimalId(null),
    clearPedigreeAnimal: () => setPedigreeAnimalId(null),
  });
  offloadAnimalsRef.current = offloadAnimalsToColdStoreInternal;












  const {
    importDeltaOperations,
    reconcileP2pOutboxOps,
    buildLocalDeltaJsonPayload,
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
    applyPlatformImportPreview,
    rollbackImportBatch,
    exportSqliteBytes,
    inspectSqliteRestoreBytes,
    importSqliteBytes,
  } = useBackupRestoreSlice({
    ...sliceCorePorts,
    adapterRef,
    snapshot,
    snapshotRef,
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
    restoreOpfsVaultBackupUnqueued,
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
    setHighlightedTaskId,
    setActiveSpeciesName,
    setSnapshot,
    setSyncConflicts,
    setSyncOperations,
    setWipedRecoveryContext,
    scheduleBackgroundCloudSyncRef,
    writeQueueRef,
    saveSafetyRollingBackup,
    setImportConflictAlert,
    getSelection: restorePorts.getSelection,
  });


  // =============================================================================================
  // Photo footprint, health diagnostics and database reset
  // =============================================================================================

  const {
    analyzePhotoStorageFootprint,
    pruneOrphanAnimalPhotos,
    reoptimizeOversizedAnimalPhotos,
    pruneFullResPhotoPayloadsKeepingThumbnails,
    scanDatabaseHealth,
    runHealthCheckAndRepair,
    resetDatabaseConnection,
    purgeCorruptedCachesAndRecover,
  } = useDiagnosticsMaintenance({
    ...sliceCorePorts,
    snapshot,
    adapterRef,
    photoCacheRef,
    hydrateSnapshotForExport,
    saveSafetyRollingBackup,
    refreshStorageStatus,
    setSnapshot,
    resetSelections: () => {
      setSelectedAnimalId(null);
      setPedigreeAnimalId(null);
    },
  });

  // =============================================================================================
  // Pedigree generation controls
  // =============================================================================================

  const handleSetPedigreeGenerations = useCallback(
    (gen: PedigreeGenerationDepth) => {
      setPedigreeGenerations(gen);
      if (snapshot && snapshot.settings.pedigreePreviewGenerations !== gen) {
        void updateSettings({ pedigreePreviewGenerations: gen }, { silent: true });
      }
    },
    [snapshot, updateSettings]
  );

  // The one error/notice banner, its clear actions and the conflict jump live in
  // `useWorkspaceStoreNotices`.
  const { bannerMessage, storeNoticeActions, clearErrorMessage, locateConflictsInHerd } =
    useWorkspaceStoreNotices({
      errorMessage,
      startupSchemaNotice,
      schemaNoticeDismissed,
      setStatusMessage,
      setErrorMessage,
      setImportConflictAlert,
      setActiveSpeciesName,
      setSelectedAnimalId,
      setRequestedHerdConflictNonce,
      setRoute,
      selectSpeciesWorkspace,
      setSchemaNoticeDismissed,
    });

  // =============================================================================================
  // Public surface: the 200-key contract consumed through the store context
  // =============================================================================================

  return {
    appConfig: PEDIGREE_APP_CONFIG,
    deviceId,
    isLoading,
    retryStartup,
    engineName: adapterRef.current?.engineName ?? 'SQLite WASM + IndexedDB',
    snapshot,
    activeSpeciesName,
    activeSpeciesData,
    backupStatus,
    recordBackupExport,
    snoozeBackupReminder,
    route,
    memoScope,
    openAllSpeciesMemo,
    setRoute: setRouteWithMemoReset,
    goBack: stepBack,
    selectSpeciesWorkspace,
    selectedAnimalId,
    setSelectedAnimalId,
    pedigreeAnimalId,
    setPedigreeAnimalId,
    pedigreeGenerations,
    setPedigreeGenerations: handleSetPedigreeGenerations,
    statusMessage,
    clearStatusMessage: storeNoticeActions.clearStatusMessage,
    errorMessage: bannerMessage,
    clearErrorMessage,
    importConflictAlert,
    dismissImportConflictAlert: storeNoticeActions.dismissImportConflictAlert,
    requestedHerdConflictNonce,
    locateConflictsInHerd,
    storageStatus,
    refreshStorageStatus,
    triggerPersistentStorageRequest,
    opfsSupported,
    opfsVaultBackups,
    rollingBackups,
    coldStoreBundles,
    refreshVaultAndColdStore,
    saveManualOpfsVaultBackup,
    createAndVerifyPreUpgradeBackup,
    restoreOpfsVaultBackup,
    downloadOpfsVaultBackupByKey,
    deleteOpfsVaultBackupByKey,
    deleteRollingIdbBackupByKey,
    offloadAnimalsToColdStore,
    restoreColdStoreBundle,
    downloadColdStoreBundle,
    deleteColdStoreBundle,
    wipedRecoveryContext,
    restoreLatestOpfsOnWipedRecovery,
    startFreshAfterWipedRecovery,
    startOverEmptyAfterWipedRecovery,
    exportCanaryWarning,
    dismissExportCanaryWarning: () => setExportCanaryWarning(null),
    backupSyncStatus,
    pruneSyncWarning,
    connectBackupSyncFolder,
    reauthorizeBackupSyncFolder: reauthorizeBackupSyncFolderAction,
    disconnectBackupSyncFolder: disconnectBackupSyncFolderAction,
    syncVaultBackupsToSyncNow,
    dismissPruneSyncWarning,
    syncOperations,
    syncConflicts,
    buildLocalDeltaJsonPayload,
    importDeltaOperations,
    reconcileP2pOutboxOps,
    resolveSyncConflict,
    dismissSyncConflict,
    cloudSyncState,
    cloudSyncBusy,
    updateCloudSyncSettings,
    connectCloudSyncAccessToken,
    disconnectCloudSync,
    startCloudSyncPkce,
    runManualCloudSyncNow,
    resetAndRetryCloudSync,
    dismissCloudCircuitBreakerWarning,
    restoreRollingBackupByKey,
    openAddSpeciesInSettings,
    setOpenAddSpeciesInSettings,
    updateSettings,
    ignoreTaskAlertsPermanently,
    clearTaskAlertGroup,
    dismissSpeciesMemoAlert,
    togglePinSpeciesLanding,
    saveSpeciesProfile,
    updateSpeciesTargetWeightCurve,
    saveSpeciesMemo,
    preselectedGrowthAnimalIds,
    setPreselectedGrowthAnimalIds,
    openGrowthCompareForAnimals: (animalIds: string[]) => {
      setPreselectedGrowthAnimalIds(animalIds.length > 0 ? animalIds : null);
      setRoute('growth');
    },
    reorderSpeciesCards,
    moveSpeciesCard,
    reorderSpeciesHubBlocks,
    moveSpeciesHubBlock,
    deleteSpeciesProfile,
    exportTimestampedSpeciesBackup,
    saveAnimal: entity.saveAnimal,
    ignoreAnimalConflicts: entity.ignoreAnimalConflicts,
    restoreAnimalConflictAlert: entity.restoreAnimalConflictAlert,
    archiveAnimals: entity.archiveAnimals,
    restoreAnimalsForUndo: entity.restoreAnimalsForUndo,
    deleteAnimalsBatch: entity.deleteAnimalsBatch,
    migrateAnimalsSpecies,
    addOptimizedAnimalPhotos: entity.addOptimizedAnimalPhotos,
    loadAnimalPhotoDataUrl,
    loadAnimalPhotoDataUrlsBatch,
    // Drops one photo's payload from the cache. The herd screen calls it when a profile is left, so a
    // photo is read from storage again on re-entry instead of being held for the session.
    forgetPhoto: (photoId: string) => forgetPhoto(photoCacheRef, photoId),
    loadFeedBatchTagPhotoDataUrl,
    loadLedgerEntryReceiptPhotoDataUrl,
    hydrateSnapshotForExport,
    loadPedigreeNeighborhood,
    checkPedigreeBranchesHaveAncestors,
    setPrimaryAnimalPhoto: entity.setPrimaryAnimalPhoto,
    updateAnimalPhotoCaption: entity.updateAnimalPhotoCaption,
    deleteAnimalPhoto: entity.deleteAnimalPhoto,
    deleteAnimal: entity.deleteAnimal,
    saveCage: entity.saveCage,
    deleteCage: entity.deleteCage,
    assignAnimalToCage: entity.assignAnimalToCage,
    logBreedingWithCascade: breeding.logBreedingWithCascade,
    updateBreedingOutcome: breeding.updateBreedingOutcome,
    saveImportedBreedings: breeding.saveImportedBreedings,
    saveImportedAnimals: breeding.saveImportedAnimals,
    recalculateBreedingPostBirthTasks: breeding.recalculateBreedingPostBirthTasks,
    completeBreedingTaskWithOutcome: breeding.completeBreedingTaskWithOutcome,
    deleteBreeding: breeding.deleteBreeding,
    saveTask: breeding.saveTask,
    exportTasksToCalendar: task.exportTasksToCalendar,
    copyTaskAppLink: task.copyTaskAppLink,
    highlightedTaskId,
    setHighlightedTaskId,
    highlightedCageId,
    setHighlightedCageId,
    googleUserEmail,
    googleAuthConnected,
    googleCalendars,
    googleSyncBusy,
    pendingCalendarSync,
    setPendingCalendarSync,
    connectGoogleCalendar: task.connectGoogleCalendar,
    disconnectGoogleCalendar: task.disconnectGoogleCalendar,
    refreshGoogleCalendars: task.refreshGoogleCalendars,
    confirmGoogleCalendarSync: task.confirmGoogleCalendarSync,
    fallbackPendingCalendarSyncToIcs: task.fallbackPendingCalendarSyncToIcs,
    cancelPendingCalendarSync: task.cancelPendingCalendarSync,
    toggleTaskCompleted: task.toggleTaskCompleted,
    rescheduleTask: task.rescheduleTask,
    applySmartTaskEscalations: task.applySmartTaskEscalations,
    deleteTask: task.deleteTask,
    deleteTasks: task.deleteTasks,
    addCareLog,
    updateCareLog,
    commitBenchEntry,
    revertBenchEntry,
    deleteCareLog,
    saveShow,
    deleteShow,
    saveFeedBatch,
    deleteFeedBatch,
    logFeedAllocation,
    deleteFeedAllocation,
    runFeedTagBiosecurityAutoPurge,
    saveLedgerEntry,
    deleteLedgerEntry,
    saveProcessingLog,
    deleteProcessingLog,
    saveYouthProjectBook,
    deleteYouthProjectBook,
    saveClientContact,
    deleteClientContact,
    saveWaitlistEntry,
    deleteWaitlistEntry,
    saveAnimalReservation,
    deleteAnimalReservation,
    completeReservationSale,
    createCrmReminderTask,
    saveWoolHarvest,
    deleteWoolHarvest,
    saveMileageLog,
    deleteMileageLog,
    saveJournalEntry,
    deleteJournalEntry,
    saveJudgeClub,
    deleteJudgeClub,
    saveJudgeAssignment,
    deleteJudgeAssignment,
    saveJudgeExpense,
    deleteJudgeExpense,
    seedSpeciesSampleData,
    seedAllPredefinedSpecies,
    addSampleData,
    removeAllSampleData,
    completeGettingStarted,
    deleteSpeciesTestingData,
    deleteSpeciesNonTestingData,
    deleteAllSpeciesRecords,
    clearAllRecordsKeepSpecies,
    restoreFactoryDefaults,
    importJsonBackup,
    importBackupArchiveBytes,
    applyPlatformImportPreview,
    rollbackImportBatch,
    exportSqliteBytes,
    inspectSqliteRestoreBytes,
    importSqliteBytes,
    analyzePhotoStorageFootprint,
    pruneOrphanAnimalPhotos,
    reoptimizeOversizedAnimalPhotos,
    pruneFullResPhotoPayloadsKeepingThumbnails,
    scanDatabaseHealth,
    runHealthCheckAndRepair,
    resetDatabaseConnection,
    purgeCorruptedCachesAndRecover,
    purgeOpfsTempWorkspace,
    clearLocalSyncAndBackupReminderState,
  };
}

/** Public shape of the store context value; keeps the decomposition honest at the type level. */
export type WorkspaceStore = ReturnType<typeof useWorkspaceStore>;

