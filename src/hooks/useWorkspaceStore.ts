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

import { requireAdapter, todayDateIso } from '../domain/models/helpers';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import {
  Animal,
  WorkspaceSnapshot,
  isSameSpecies,
  PedigreeGenerationDepth,
} from '../domain/models';
import { PEDIGREE_PREVIEW_DEFAULT_GENERATIONS } from '../domain/pedigreeDepthRules';

import { PEDIGREE_APP_CONFIG } from '../app/ModuleHider';
import { clearSaveFailureNotice, recordSaveFailure } from '../app/saveFailureNoticeStore';
import { LastBackupMeta } from '../domain/backupStatus';
import type {
  ColdStoreIndexEntry,
  VaultBackupMetadata,
} from '../domain/backupVault';
import { SyncConflictEntry, SyncOperation } from '../domain/syncOutbox';
import {
  allocateNextLogicalCounter,
  runWithLogicalCounterLock,
  queueSyncOperations,
  BackupSyncStatus,
  clearAllSyncStateInIdb,
  getOrCreateLocalDeviceId,
  appendSyncConflictsToIdb,
  saveSyncConflictInIdb,
} from '../storage/localSyncChannels';
import {
  clearAllCloudSyncState,
  CloudSyncClientState,
  getCloudSyncClientState,
} from '../storage/cloudAppFolderSyncClientState';
import { BackgroundPausedError, clearPausedBackgroundJob } from '../storage/backgroundFreezeCoordinator';
import {
  emitAsyncErrorToast,
  isMemoryLikeError,
  logDiagnosticEvent,
} from '../storage/crashLogger';
import { StorageAdapter } from '../storage/storageAdapter';
import {
  getAdjustedNowIsoUtc,
  isQuotaExceededError,
  IOS_STORAGE_BRIDGE_MISSING_MESSAGE,
  isStorageFullBannerDismissed,
  readIosStorageBridgeMissingKnown,
  readStorageFullKnown,
  RollingBackupMeta,
  SafetyBackupFailedError,
  setStorageWriteHandlers,
  STORAGE_FULL_BANNER_MESSAGE,
  StorageProtectionStatus,
  useConnectivityStatus,
  writeStorageFullKnown,
} from '../storage/storageProtection';
import {
  isOpfsSupported,
  OpfsPruneSyncWarning,
  readOpfsPruneSyncWarning,
  WipedStorageRecoveryContext,
} from '../storage/opfsStorage';
import type { GoogleCalendarOption } from '../app/pedigreeCalendarClient';
import {
  createPedigreeDomainStorageAdapter,
  getDefaultPedigreeBridge,
} from '../app/pedigreeAppWiring';
import { setActiveWorkspaceAdapter } from '../storage/activeWorkspaceAdapter';
import type { IPlatformBridge } from '@engine/bridge/index';
import type { PendingGoogleCalendarSync } from '../domain/calendarExport';
import {
  clearPhotoCache,
  forgetPhoto,
  usePhotoCache,
} from './workspaceStore/usePhotoCache';
import {
  clearStoredBackupReminderState,
  readStoredLastBackupMeta,
  readStoredSnoozedUntilMs,
} from './workspaceStore/backupReminder';
import { useCareLogActions } from './workspaceStore/useCareLogActions';
import { useSpeciesOrdering } from './workspaceStore/useSpeciesOrdering';
import { useSettingsActions } from './workspaceStore/useSettingsActions';
import { useSpeciesDataActions } from './workspaceStore/useSpeciesDataActions';
import { useShowAndFeedActions } from './workspaceStore/useShowAndFeedActions';
import { useDiagnosticsMaintenance } from './workspaceStore/useDiagnosticsMaintenance';
import { useSpeciesSelection } from './workspaceStore/useSpeciesSelection';
import { useBackupExports } from './workspaceStore/useBackupExports';
import { useStorageStatus } from './workspaceStore/useStorageStatus';
import { syncStaleAndReload, useSnapshotReload } from './workspaceStore/useSnapshotReload';
import { useIdleMaintenance } from './workspaceStore/useIdleMaintenance';
import { useWorkspaceShellEffects } from './workspaceStore/useWorkspaceShellEffects';
import { useCloudOAuthCallbackEffect } from './workspaceStore/useCloudOAuthCallbackEffect';
import { useStartupHydration } from './workspaceStore/useStartupHydration';
import { usePedigreeLookup } from './workspaceStore/usePedigreeLookup';
import type { WorkspaceRoute } from './workspaceStore/workspaceRoutes';
import { useCollectionActions } from './workspaceStore/useCollectionActions';
import { useBackupRestoreSlice } from './workspaceStore/useBackupRestoreSlice';
import { useSpeciesProfileWrites } from './workspaceStore/useSpeciesProfileWrites';
import { useSpeciesBackupAndMigration } from './workspaceStore/useSpeciesBackupAndMigration';
import { useAlertDismissals } from './workspaceStore/useAlertDismissals';
import {
  useWorkspaceRouteHistory,
} from './workspaceStore/workspaceStoreConcerns';
import {
  useWorkspaceStoreNotices,
} from './workspaceStore/workspaceStoreConcerns';
import type {
  ActiveSpeciesData,
  UseWorkspaceStoreOptions,
} from './workspaceStore/workspaceStoreTypes';
import { useCloudSyncActions } from './workspaceStore/useCloudSyncActions';
import { useOpfsVaultActions } from './workspaceStore/useOpfsVaultActions';
import { useSyncConflictDismissal } from './workspaceStore/useSyncConflictDismissal';
import { useSyncConflictResolution } from './workspaceStore/useSyncConflictResolution';
import { useRollingBackupActions } from './workspaceStore/useRollingBackupActions';
import { useOpfsColdOffload } from './workspaceStore/useOpfsColdOffload';
import { useSyncOutbox } from './workspaceStore/useSyncOutbox';
import { useAnimalAndBreedingActions } from './workspaceStore/useAnimalAndBreedingActions';
import { useMemoAndTaskActions } from './workspaceStore/useMemoAndTaskActions';
import { useStorePersistence } from './workspaceStore/useStorePersistence';
import { useSpeciesProfileActions } from './workspaceStore/useSpeciesProfileActions';
import { useBackupReminderActions } from './workspaceStore/useBackupReminderActions';
import {
  createSliceCorePorts,
  createSliceRestorePorts,
  type SliceCorePorts,
  type SliceRestorePorts,
} from './workspaceStore/slicePorts';

export type { WorkspaceRoute } from './workspaceStore/workspaceRoutes';

export type { BreedingTaskCheckoffAction } from './workspaceStore/useBreeding';
export type { SpeciesProfileAdapter } from './workspaceStore/useSpeciesProfileActions';
export type { ActiveSpeciesData } from './workspaceStore/workspaceStoreTypes';

/** Non-standard Chromium heap metrics exposed at runtime by `performance.memory`. */
interface PerformanceMemory {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
}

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
  // Ancestor cache for pedigree lookup (originally removed)
  const pedigreeAncestorCacheRef = useRef<Map<string, Animal>>(new Map());

  const loadedPedigreeArchiveKeysRef = useRef<Set<string>>(new Set());
  const snapshotRef = useRef<WorkspaceSnapshot | null>(null);
  const writeQueueRef = useRef<Promise<unknown>>(Promise.resolve());
  const reloadFromAdapterSilentlyRef = useRef<() => Promise<void>>(async () => {});
  const backgroundMaintenanceInFlightRef = useRef<boolean>(false);
  const offloadAnimalsRef = useRef<
    ((animalIds: string[]) => Promise<{
      archivedCount: number;
      stubCount: number;
      removedCount: number;
      fileName: string;
    } | null>) | null
  >(null);

  const { clockSkewMs } = useConnectivityStatus();
  const [deviceId] = useState<string>(() => getOrCreateLocalDeviceId());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot | null>(null);
  snapshotRef.current = snapshot;
  const {
    photoCacheRef,
    loadAnimalPhotoDataUrl,
    loadAnimalPhotoDataUrlsBatch,
    loadFeedBatchTagPhotoDataUrl,
    loadLedgerEntryReceiptPhotoDataUrl,
  } = usePhotoCache({ adapterRef, snapshotRef, snapshot });
  // Monitor memory pressure and clear cache if needed
  useEffect(() => {
    // Only run in browsers exposing the non-standard Chromium `performance.memory` API
    if (typeof performance === 'undefined') return;
    const memoryPerformance = performance as Performance & { memory?: PerformanceMemory };
    if (memoryPerformance.memory) {
      const interval = setInterval(() => {
        const used = memoryPerformance.memory?.usedJSHeapSize ?? 0;
        const limit = memoryPerformance.memory?.jsHeapSizeLimit ?? Number.MAX_SAFE_INTEGER;
        // If usage exceeds 80% of limit, clear photo cache to free memory
        if (limit > 0 && used / limit > 0.8) {
          console.warn('High memory usage detected, clearing photo cache');
          clearPhotoCache(photoCacheRef);
        }
      }, 5000);
      return () => clearInterval(interval);
    }
    return undefined;
  }, []);
  const [route, setRoute] = useState<WorkspaceRoute>('home');
  const [memoScope, setMemoScope] = useState<'species' | 'all'>('species');
  const [activeSpeciesName, setActiveSpeciesName] = useState<string>('Rabbit');
  const activeSpeciesNameRef = useRef<string>(activeSpeciesName);
  activeSpeciesNameRef.current = activeSpeciesName;
  const [selectedAnimalId, setSelectedAnimalId] = useState<string | null>(null);
  const [pedigreeAnimalId, setPedigreeAnimalId] = useState<string | null>(null);
  const [pedigreeGenerations, setPedigreeGenerations] = useState<PedigreeGenerationDepth>(
    PEDIGREE_PREVIEW_DEFAULT_GENERATIONS
  );
  const [preselectedGrowthAnimalIds, setPreselectedGrowthAnimalIds] = useState<string[] | null>(null);
  const [highlightedTaskId, setHighlightedTaskId] = useState<string | null>(null);
  const [highlightedCageId, setHighlightedCageId] = useState<string | null>(null);
  const [googleUserEmail, setGoogleUserEmail] = useState<string | null>(null);
  const [googleAuthConnected, setGoogleAuthConnected] = useState<boolean>(false);
  const [googleCalendars, setGoogleCalendars] = useState<GoogleCalendarOption[]>([]);
  const [googleSyncBusy, setGoogleSyncBusy] = useState<boolean>(false);
  const [pendingCalendarSync, setPendingCalendarSync] =
    useState<PendingGoogleCalendarSync | null>(null);
  const [statusMessage, setStatusMessageState] = useState<string | null>(null);
  // Every notice gets a fresh id, even when the text is identical to the last one, so the shell
  // effect restarts its five-second timer and a second save still shows its own confirmation.
  const [statusMessageId, setStatusMessageId] = useState(0);
  const setStatusMessage = useCallback<Dispatch<SetStateAction<string | null>>>((value) => {
    setStatusMessageState(value);
    setStatusMessageId((id) => id + 1);
  }, []);
  const [errorMessage, setErrorMessage] = useState<string | null>(() =>
    readIosStorageBridgeMissingKnown()
      ? IOS_STORAGE_BRIDGE_MISSING_MESSAGE
      : readStorageFullKnown() && !isStorageFullBannerDismissed()
        ? STORAGE_FULL_BANNER_MESSAGE
        : null
  );
  // The newer-database warning sits beside the error rather than inside it: an unrelated error must not
  // overwrite it out of existence, and dismissing the warning must not clear a real error.
  const [startupSchemaNotice, setStartupSchemaNotice] = useState<string | null>(null);
  const [schemaNoticeDismissed, setSchemaNoticeDismissed] = useState(false);
  const [importConflictAlert, setImportConflictAlert] = useState<{
    message: string;
    speciesNames: string[];
    conflictedCount: number;
  } | null>(null);
  const [requestedHerdConflictNonce, setRequestedHerdConflictNonce] = useState<number>(0);
  const [storageStatus, setStorageStatus] = useState<StorageProtectionStatus | null>(null);
  const [syncOperations, setSyncOperations] = useState<SyncOperation[]>([]);
  const syncOperationsRef = useRef<SyncOperation[]>([]);
  syncOperationsRef.current = syncOperations;
  const [syncConflicts, setSyncConflicts] = useState<SyncConflictEntry[]>([]);
  const syncConflictsRef = useRef<SyncConflictEntry[]>([]);
  syncConflictsRef.current = syncConflicts;
  const [openAddSpeciesInSettings, setOpenAddSpeciesInSettings] = useState<boolean>(false);
  const [localLastBackupMeta, setLocalLastBackupMeta] = useState<LastBackupMeta | null>(
    readStoredLastBackupMeta
  );
  const [localSnoozedUntilMs, setLocalSnoozedUntilMs] = useState<number>(readStoredSnoozedUntilMs);
  const [opfsSupported] = useState<boolean>(() => isOpfsSupported());
  const [opfsVaultBackups, setOpfsVaultBackups] = useState<VaultBackupMetadata[]>([]);
  const [rollingBackups, setRollingBackups] = useState<RollingBackupMeta[]>([]);
  const [coldStoreBundles, setColdStoreBundles] = useState<ColdStoreIndexEntry[]>([]);
  const [wipedRecoveryContext, setWipedRecoveryContext] =
    useState<WipedStorageRecoveryContext | null>(null);
  const [exportCanaryWarning, setExportCanaryWarning] = useState<string | null>(null);
  const [backupSyncStatus, setBackupSyncStatus] = useState<BackupSyncStatus | null>(null);
  const [pruneSyncWarning, setPruneSyncWarning] = useState<OpfsPruneSyncWarning | null>(() =>
    readOpfsPruneSyncWarning()
  );
  const [cloudSyncState, setCloudSyncState] = useState<CloudSyncClientState>(() =>
    getCloudSyncClientState()
  );
  const [cloudSyncBusy, setCloudSyncBusy] = useState<boolean>(false);
  const cloudBackgroundTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleBackgroundCloudSyncRef = useRef<() => void>(() => {});

  const {
    replaceSyncOperationsWithRetention,
    rebuildMaxRevIndex,
    mergeMaxRevIndex,
    loadSyncOperationsFromIdbAndIndex,
    ensureMaxRevIndexInitialized,
    nextEntityRev,
    clearMaxRevIndex,
    syncOperationsHydratedRef,
  } = useSyncOutbox({ syncOperationsRef, setSyncOperations, deviceId });

  const [
    enqueueStoreMutation,
    reportPersistenceFailure,
    recordOutboxOps,
    clearLocalSyncAndBackupReminderState,
  ] = useStorePersistence(
    adapterRef,
    writeQueueRef,
    reloadFromAdapterSilentlyRef,
    syncOperationsRef,
    setSyncOperations,
    syncConflictsRef,
    setSyncConflicts,
    cloudBackgroundTimerRef,
    scheduleBackgroundCloudSyncRef,
    setErrorMessage,
    setStatusMessage,
    setCloudSyncState,
    setLocalLastBackupMeta,
    setLocalSnoozedUntilMs,
    mergeMaxRevIndex,
    syncOperationsHydratedRef,
    clearMaxRevIndex
  );

  const notify = useCallback((msg: string) => {
    setErrorMessage(null);
    setStatusMessage(msg);
    // The save went through: the short line at the control has nothing left to warn about.
    clearSaveFailureNotice();
  }, []);

  // =============================================================================================
  // Persistence primitives: revision index, mutation queue, toasts and failure reporting
  // =============================================================================================

  useEffect(() => {
    setStorageWriteHandlers(reportPersistenceFailure, () => {
      setErrorMessage((prev) => (prev === STORAGE_FULL_BANNER_MESSAGE ? null : prev));
    });
    return () => setStorageWriteHandlers(null, null);
  }, [reportPersistenceFailure]);



  const {
    refreshStorageStatus,
    purgeOpfsTempWorkspace,
    refreshVaultAndColdStore,
    triggerPersistentStorageRequest,
  } = useStorageStatus({
    setStorageStatus,
    setOpfsVaultBackups,
    setRollingBackups,
    setColdStoreBundles,
    setBackupSyncStatus,
    setPruneSyncWarning,
    notify,
  });


  // Sync active route into diagnostic logger
  // =============================================================================================
  // Startup: snapshot load, hydration and wiped-recovery detection
  // =============================================================================================

  useWorkspaceShellEffects({
    route,
    isLoading,
    snapshot,
    statusMessage,
    statusMessageId,
    setStatusMessage,
    setGoogleAuthConnected,
    setGoogleUserEmail,
    syncOperationsRef,
    syncOperationsHydratedRef,
    setSyncOperations,
    loadSyncOperationsFromIdbAndIndex,
  });

  // Route history, the address-bar sync and the phone's Back stack live in
  // `useWorkspaceRouteHistory`.
  const { stepBack } = useWorkspaceRouteHistory({
    activeBridge,
    route,
    isLoading,
    selectedAnimalId,
    setSelectedAnimalId,
    setRoute,
  });


  // Initialize local SQLite / IndexedDB store for fast first paint; defer non-critical probes & auto-repair
  const { retryStartup } = useStartupHydration({
    adapterRef,
    snapshotRef,
    setSnapshot,
    setIsLoading,
    setWipedRecoveryContext,
    setErrorMessage,
    setStartupSchemaNotice,
    setStatusMessage,
    setPedigreeGenerations,
    setActiveSpeciesName,
    setSelectedAnimalId,
    setHighlightedCageId,
    setHighlightedTaskId,
    setRoute,
    setStorageStatus,
    setSyncConflicts,
    syncConflictsRef,
    refreshVaultAndColdStore,
    ensureMaxRevIndexInitialized,
    enqueueStoreMutation,
  });

  // Hydrate full syncOperations array only on routes that render sync/outbox UI; release on other routes
  // =============================================================================================
  // Route guard and workspace navigation
  // =============================================================================================




  /**
   * Switches the active livestock species and clears any cross-species animal selection
   * so records from another species can NEVER bleed into the new species workspace.
   */
  // =============================================================================================
  // Species selection and active species data
  // =============================================================================================

  const selectSpeciesWorkspace = useCallback(
    (speciesName: string, targetRoute: WorkspaceRoute = 'dashboard') => {
      if (!isSameSpecies(activeSpeciesNameRef.current, speciesName)) {
        pedigreeAncestorCacheRef.current.clear();
        loadedPedigreeArchiveKeysRef.current.clear();
      }
      setActiveSpeciesName(speciesName);
      setSelectedAnimalId(null);
      setPedigreeAnimalId(null);
      setHighlightedTaskId(null);
      setHighlightedCageId(null);
      setPreselectedGrowthAnimalIds(null);
      setMemoScope('species');
      setRoute(targetRoute);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      }
    },
    []
  );

  const { baseSpeciesData, conflictsBySpeciesAnimalId, coiByAnimalId } = useSpeciesSelection({
    snapshot,
    activeSpeciesName,
    route,
    pedigreeAnimalId,
    selectedAnimalId,
  });

  useEffect(() => {
    const tasks = snapshot?.tasks;
    const todayIso = todayDateIso();
    let cancelled = false;
    void (async () => {
      const [{ computeDueCountsBySpecies }, { publishSpeciesDueCounts }] = await Promise.all([
        import('../domain/speciesDueCounts'),
        import('../app/speciesDueCountsStore'),
      ]);
      if (!cancelled) publishSpeciesDueCounts(tasks ? computeDueCountsBySpecies(tasks, todayIso) : {});
    })();
    return () => {
      cancelled = true;
    };
  }, [snapshot?.tasks]);

  const activeSpeciesData: ActiveSpeciesData | null = useMemo(() => {
    if (!baseSpeciesData) return null;
    return {
      ...baseSpeciesData,
      conflictsByAnimalId: conflictsBySpeciesAnimalId.map,
      conflictedAnimalCount: conflictsBySpeciesAnimalId.conflictedAnimalCount,
      activeConflictAnimalCount: conflictsBySpeciesAnimalId.activeConflictAnimalCount,
      coiByAnimalId,
    };
  }, [baseSpeciesData, conflictsBySpeciesAnimalId, coiByAnimalId]);

  // =============================================================================================
  // Backup meta, export hydration and native vault mirroring
  // =============================================================================================

  const {
    backupStatus,
    hydrateSnapshotForExport,
    mirrorSnapshotToNativeVaultIfWrapped,
    saveSafetyRollingBackup,
  } = useBackupExports({
    snapshot,
    localLastBackupMeta,
    localSnoozedUntilMs: route === 'home' ? Infinity : localSnoozedUntilMs,
    clockSkewMs,
    writeQueueRef,
    snapshotRef,
    adapterRef,
    photoCacheRef,
    activeBridge,
    refreshVaultAndColdStore,
  });

  /**
   * The one restore order both vaults run: safety backup, cache clear, snapshot replace, sync-state
   * clear, vault refresh. Built once so the rolling and OPFS paths cannot drift apart.
   */
  const restorePorts = useMemo<SliceRestorePorts>(
    () =>
      createSliceRestorePorts({
        wipedRecoveryDetected: Boolean(wipedRecoveryContext?.detected),
        saveSafetyRollingBackup,
        replaceSnapshot: (snap) => requireAdapter(adapterRef).replaceSnapshot(snap),
        clearPhotoCache: () => clearPhotoCache(photoCacheRef),
        clearLocalSyncAndBackupReminderState,
        clearWipedRecoveryContext: () => setWipedRecoveryContext(null),
        getActiveSpeciesName: () => activeSpeciesNameRef.current,
        setActiveSpeciesName,
        getSelection: () => ({
          selectedAnimalId,
          pedigreeAnimalId,
          highlightedTaskId,
          activeSpeciesName,
        }),
        refreshVaultAndColdStore,
      }),
    [
      saveSafetyRollingBackup,
      clearLocalSyncAndBackupReminderState,
      refreshVaultAndColdStore,
      wipedRecoveryContext,
      selectedAnimalId,
      pedigreeAnimalId,
      highlightedTaskId,
      activeSpeciesName,
      setActiveSpeciesName,
    ]
  );

  // =============================================================================================
  // Pedigree neighbourhood lookup
  // =============================================================================================

  const { loadPedigreeNeighborhood, checkPedigreeBranchesHaveAncestors } = usePedigreeLookup({
    snapshotRef,
    adapterRef,
    ancestorCacheRef: pedigreeAncestorCacheRef,
    loadedColdKeysRef: loadedPedigreeArchiveKeysRef,
  });

  // =============================================================================================
  // Snapshot reload
  // =============================================================================================

  const { reloadFromAdapter, reloadFromAdapterSilently } = useSnapshotReload({
    isLoading,
    adapterRef,
    snapshotRef,
    photoCacheRef,
    pedigreeAncestorCacheRef,
    loadedPedigreeArchiveKeysRef,
    syncOperationsRef,
    syncConflictsRef,
    syncOperationsHydratedRef,
    snapshot,
    wipedRecoveryContext,
    setSnapshot,
    setPedigreeGenerations,
    setSyncOperations,
    setSyncConflicts,
    setSelectedAnimalId,
    setPedigreeAnimalId,
    setHighlightedTaskId,
    setActiveSpeciesName,
    rebuildMaxRevIndex,
    refreshStorageStatus,
    refreshVaultAndColdStore,
    enqueueStoreMutation,
    notify,
  });
  reloadFromAdapterSilentlyRef.current = reloadFromAdapterSilently;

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

