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
} from '../storage/cloudAppFolderSync';
import { BackgroundPausedError, clearPausedBackgroundJob } from '../storage/backgroundFreezeCoordinator';
import {
  emitAsyncErrorToast,
  isMemoryLikeError,
  logDiagnosticEvent,
} from '../storage/crashLogger';
import { StorageAdapter } from '../storage/storageAdapter';
import {
  getAdjustedNowIsoUtc,
  getEffectiveOnlineStatus,
  isQuotaExceededError,
  isStorageFullBannerDismissed,
  readStorageFullKnown,
  RollingBackupMeta,
  SafetyBackupFailedError,
  setPersistenceFailureReporter,
  setStorageFullClearedHandler,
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
  rememberPhoto,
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
import { useTaskCalendarActions } from './workspaceStore/useTaskCalendarActions';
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
import { useEntityAdapters } from './workspaceStore/useEntityAdapters';
import { useSyncOutbox } from './workspaceStore/useSyncOutbox';
import { useBreedingAndTasks } from './workspaceStore/useBreedingAndTasks';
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
    readStorageFullKnown() && !isStorageFullBannerDismissed() ? STORAGE_FULL_BANNER_MESSAGE : null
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

    const enqueueStoreMutation = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const runQueuedWrite = async () =>
      runWithLogicalCounterLock(async () => {
        await syncStaleAndReload(requireAdapter(adapterRef), reloadFromAdapterSilentlyRef.current);
        return task();
      });
    const next = writeQueueRef.current.then(runQueuedWrite, runQueuedWrite);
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

  // =============================================================================================
  // Persistence primitives: revision index, mutation queue, toasts and failure reporting
  // =============================================================================================

  const reportPersistenceFailure = useCallback((actionLabel: string, err: unknown, options?: { partial?: boolean }) => {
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
    const primaryCommitted =
      (err as { primaryCommitted?: unknown } | null)?.primaryCommitted === true;
    if (primaryCommitted) {
      // The main record is on disk; refresh the screen from it while the banner explains the
      // finishing step that failed.
      void reloadFromAdapterSilentlyRef.current().catch(() => undefined);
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
      const msg = `Low memory while trying to ${actionLabel}. Close tabs, or use Settings -> Device Storage, Photos & Memory -> Compact View · 960px.`;
      setErrorMessage(msg);
    } else {
      const msg = `Could not ${actionLabel}. Nothing was saved; try again.`;
      setErrorMessage(msg);
    }
  }, []);

  useEffect(() => {
    setPersistenceFailureReporter(reportPersistenceFailure);
    setStorageFullClearedHandler(() => {
      setErrorMessage((prev) => (prev === STORAGE_FULL_BANNER_MESSAGE ? null : prev));
    });
    return () => {
      setPersistenceFailureReporter(null);
      setStorageFullClearedHandler(null);
    };
  }, [reportPersistenceFailure]);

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
    const { clearAllVetDocsFolderState } = await import('../storage/vetDocsFolder');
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
    const { clearWeatherForecastCache } = await import('../storage/weatherForecast');
    clearWeatherForecastCache();
  }, []);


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
  useStartupHydration({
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

  /** Opens the shared All species memo pad directly, from Home or the memo scope dropdown. */
  const openAllSpeciesMemo = useCallback(() => {
    setMemoScope('all');
    setRoute('memo');
  }, []);

  /** Shell navigation always returns the memo pad to the active species pad. */
  const setRouteWithMemoReset = useCallback((next: WorkspaceRoute) => {
    setMemoScope('species');
    setRoute(next);
  }, []);

  const { baseSpeciesData, conflictsBySpeciesAnimalId, coiByAnimalId } = useSpeciesSelection({
    snapshot,
    activeSpeciesName,
    route,
    pedigreeAnimalId,
    selectedAnimalId,
  });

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
        refreshVaultAndColdStore,
      }),
    [
      saveSafetyRollingBackup,
      clearLocalSyncAndBackupReminderState,
      refreshVaultAndColdStore,
      wipedRecoveryContext,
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

  // =============================================================================================
  // Entity adapters: animals, photos, cages and shared CRUD
  // =============================================================================================

  const {
    saveAnimal,
    archiveAnimals,
    deleteAnimalsBatch,
    deleteAnimal,
    addOptimizedAnimalPhotos,
    setPrimaryAnimalPhoto,
    updateAnimalPhotoCaption,
    deleteAnimalPhoto,
    entityCrudPorts,
    saveCage,
    deleteCage,
    assignAnimalToCage,
    ignoreAnimalConflicts,
    restoreAnimalConflictAlert,
  } = useEntityAdapters({
    ...sliceCorePorts,
    adapterRef,
    snapshot,
    reloadFromAdapterSilently,
    rememberPhoto: (photoId, dataUrl) => rememberPhoto(photoCacheRef, photoId, dataUrl),
    forgetPhoto: (photoId) => forgetPhoto(photoCacheRef, photoId),
    saveSafetyRollingBackup,
    selectedAnimalId,
    pedigreeAnimalId,
    setSelectedAnimalId,
    setPedigreeAnimalId,
    isOpfsSupported: () => isOpfsSupported(),
    getOffloadAnimals: () => offloadAnimalsRef.current,
  });

  // =============================================================================================
  // Breeding and tasks
  // =============================================================================================

  const {
    logBreedingWithCascade,
    updateBreedingOutcome,
    saveImportedBreedings,
    recalculateBreedingPostBirthTasks,
    completeBreedingTaskWithOutcome,
    deleteBreeding,
    saveTask,
  } = useBreedingAndTasks({
    ...sliceCorePorts,
    snapshot,
    activeSpeciesName,
    adapterRef,
    entityCrudPorts,
    isOnline: getEffectiveOnlineStatus,
    setPendingCalendarSync: (payload) => setPendingCalendarSync(payload),
  });

  const {
    exportTasksToCalendar,
    connectGoogleCalendar,
    disconnectGoogleCalendar,
    refreshGoogleCalendars,
    confirmGoogleCalendarSync,
    fallbackPendingCalendarSyncToIcs,
    cancelPendingCalendarSync,
    copyTaskAppLink,
    toggleTaskCompleted,
    rescheduleTask,
    applySmartTaskEscalations,
    deleteTask,
    deleteTasks,
  } = useTaskCalendarActions({
    ...sliceCorePorts,
    entityCrudPorts,
    adapterRef,
    snapshot,
    pendingCalendarSync,
    setPendingCalendarSync,
    setGoogleSyncBusy,
    setGoogleAuthConnected,
    setGoogleUserEmail,
    setGoogleCalendars,
    setErrorMessage,
  });

  // =============================================================================================
  // Care logs
  // =============================================================================================

  const { addCareLog, updateCareLog, commitBenchEntry, deleteCareLog } = useCareLogActions({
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
    setActiveSpeciesName,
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
    setActiveSpeciesName,
    setSnapshot,
    setSyncConflicts,
    setSyncOperations,
    setWipedRecoveryContext,
    scheduleBackgroundCloudSyncRef,
    writeQueueRef,
    saveSafetyRollingBackup,
    setImportConflictAlert,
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
    saveAnimal,
    ignoreAnimalConflicts,
    restoreAnimalConflictAlert,
    archiveAnimals,
    deleteAnimalsBatch,
    migrateAnimalsSpecies,
    addOptimizedAnimalPhotos,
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
    setPrimaryAnimalPhoto,
    updateAnimalPhotoCaption,
    deleteAnimalPhoto,
    deleteAnimal,
    saveCage,
    deleteCage,
    assignAnimalToCage,
    logBreedingWithCascade,
    updateBreedingOutcome,
    saveImportedBreedings,
    recalculateBreedingPostBirthTasks,
    completeBreedingTaskWithOutcome,
    deleteBreeding,
    saveTask,
    exportTasksToCalendar,
    copyTaskAppLink,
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
    connectGoogleCalendar,
    disconnectGoogleCalendar,
    refreshGoogleCalendars,
    confirmGoogleCalendarSync,
    fallbackPendingCalendarSyncToIcs,
    cancelPendingCalendarSync,
    toggleTaskCompleted,
    rescheduleTask,
    applySmartTaskEscalations,
    deleteTask,
    deleteTasks,
    addCareLog,
    updateCareLog,
    commitBenchEntry,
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

