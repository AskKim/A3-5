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
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  analyzeWorkspaceAnimalConflicts,
  AnimalConflictSummary,
  AnimalSaveDraft,
  applyImportConflictAttentionFlags,
  ConcurrentEditConflictError,
  LitterOffspringDraft,
  mergeConcurrentAnimalEdit,
} from '../domain/animalConflicts';
import type { PreRestoreArchiveInspection } from '../domain/archiveInspector';
import type { P2pReconciliationSummary } from '../domain/p2pSyncProtocol';
import type { PhotoStorageFootprintReport } from '../domain/photoMaintenance';
import {
  calculateSavingsPercent,
  formatByteSizePure,
  ImageOptimizationPresetId,
  OptimizedImagePayload,
} from '../domain/imageOptimizationSpec';
import {
  addDaysIso,
  Animal,
  AnimalConflictKind,
  AnimalPhoto,
  AnimalReservation,
  applyAnimalNamePrefix,
  WorkspaceSnapshot,
  JournalEntry,
  WorkspaceSettings,
  WorkspaceTask,
  BreedingRecord,
  CageLocation,
  CareLog,
  ClientContact,
  countAllSpeciesRecords,
  countSpeciesNonTestingRecords,
  countSpeciesTestingRecords,
  FeedAllocation,
  FeedBatch,
  FeedPurgeWindowDays,
  generateUuid,
  isAnimalArchived,
  isSameSpecies,
  isSampleTestingId,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
  LedgerEntry,
  LitterWeightMilestone,
  MileageLog,
  normalizeBreedScheduleOverrides,
  normalizeCalendarSyncSettings,
  normalizeDefaultPedigreeGenerations,
  normalizeFeedPurgeWindowDays,
  normalizeLedgerCategory,
  normalizeClientKind,
  normalizeLedgerEntryType,
  normalizeLitterWeightMilestones,
  normalizePeltGrade,
  normalizePreferredContactMethod,
  normalizeProcessingStatus,
  normalizeReservationStatus,
  normalizeRufusLevel,
  normalizeServiceFeeDirection,
  normalizeSpeciesHubBlockOrder,
  normalizeTargetWeightCurve,
  normalizeUltrasoundResult,
  normalizeWaitlistIntent,
  normalizeWaitlistStatus,
  normalizeYouthOrgType,
  normalizeYouthProjectFeedLogs,
  PedigreeGenerationDepth,
  PREDEFINED_SPECIES_PRESETS,
  ProcessingLog,
  reconcileCarrierTraitLists,
  resolveSpeciesProfile,
  ServiceFeeDirection,
  ShowEvent,
  SpeciesHubBlockId,
  SpeciesProfile,
  TargetWeightPoint,
  todayDateIso,
  UltrasoundResult,
  WaitlistEntry,
  WoolHarvest,
  YouthProjectBook,
} from '../domain/models';
import {
  invalidateSpeciesSelectorCache,
  selectSpeciesAnimalReservations,
  selectSpeciesAnimals,
  selectSpeciesBreedings,
  selectSpeciesCages,
  selectSpeciesCareLogs,
  selectSpeciesClientContacts,
  selectSpeciesFeedAllocations,
  selectSpeciesFeedBatches,
  selectSpeciesJudgeAssignments,
  selectSpeciesJudgeClubs,
  selectSpeciesJudgeExpenses,
  selectSpeciesJournalEntries,
  selectSpeciesLedgerEntries,
  selectSpeciesMileageLogs,
  selectSpeciesPhotoIndex,
  selectSpeciesProcessingLogs,
  selectSpeciesShows,
  selectSpeciesTasks,
  selectSpeciesWaitlistEntries,
  selectSpeciesWoolHarvests,
  selectSpeciesYouthProjectBooks,
} from './workspaceStore/speciesSelectors';

import { normalizeJournalEntry } from '../domain/journal';
import { isAppRouteEnabled, PEDIGREE_APP_CONFIG } from '../app/pedigreeAppConfig';
import {
  normalizeJudgeAssignment,
  normalizeJudgeClubContact,
  normalizeJudgeExpense,
} from '../domain/judgeNotebook';
import { normalizeMileageLog } from '../domain/mileageTaxLog';
import { normalizeWoolHarvest } from '../domain/woolFiber';
import type { CrmFollowUpReminder } from '../domain/clientCrm';
import { buildTaskAppDeepLink } from '../domain/calendarExport';
import {
  BackupStatusEvaluation,
  evaluateBackupStatus,
  hasNonTestingWorkspaceData,
  LastBackupMeta,
} from '../domain/backupStatus';
import type {
  ArchivedHerdIndexEntry,
  VaultBackupMetadata,
} from '../domain/backupVault';
import { CURRENT_APP_VERSION } from '../domain/upgradeGate';
import {
  buildSpeciesHerdMap,
  calculatePairingCoi,
  CoiAnalysis,
  createSpeciesCoiEvaluator,
} from '../domain/pedigreeCalculator';
import { parseAppDeepLinkParams } from '../domain/qrCode';
import { resolveDeepLinkableRouteName } from '../domain/deepLinkRoutes';
import {
  computeShowLegDeltas,
  mergeEnteredAnimalIdsWithResults,
  normalizeShowResults,
} from '../domain/showResults';
import type { ConflictSelectionMap } from '../domain/importers/conflictResolver';
import { PlatformImportPreview } from '../domain/importers/importerTypes';
import {
  bumpRecordRevision,
  createOutboxOperation,
  diffEntityFieldsToOperations,
  mergeDeltaOperations,
  stripPhotoBlobsForSync,
  SyncConflictEntry,
  SyncEntityType,
  SyncOperation,
} from '../domain/syncOutbox';
import {
  generateCascadedTasksForBreeding,
  getPendingBreedingCleanupTasks,
  recalculatePostBirthTasksForBreeding,
  resolveEffectiveSpeciesProfileForBreeding,
} from '../domain/taskMaster';
import { sanitizeSpeciesMemo } from '../domain/speciesMemo';
import { resolveThemeCssVariables } from '../domain/themePalette';
import {
  allocateNextLogicalCounter,
  appendSyncConflictsToIdb,
  appendSyncOperationsToIdb,
  BackupSyncStatus,
  buildDeltaFilePayload,
  clearAllSyncStateInIdb,
  configureBackupSyncFolder,
  disconnectBackupSyncFolder,
  getOrCreateLocalDeviceId,
  getPersistedBackupSyncStatus,
  deleteSyncConflictsFromIdb,
  loadAllSyncConflictsFromIdb,
  loadAllSyncOperationsFromIdb,
  reauthorizeBackupSyncFolder,
  replaceSyncOperationsInIdb,
  saveSyncConflictInIdb,
  subscribeCrossTabDbCommits,
} from '../storage/localSyncChannels';
import {
  acknowledgeCloudCircuitBreakerWarning,
  clearAllCloudSyncState,
  CloudSyncClientState,
  consumeCloudOAuthPkceCallback,
  getCloudSyncClientState,
  resetPersistedCloudCircuitBreaker,
  runCloudAppFolderSync,
  RunCloudAppFolderSyncResult,
} from '../storage/cloudAppFolderSync';
import {
  assertForegroundOrPause,
  BackgroundPausedError,
  clearPausedBackgroundJob,
  registerFreezeLifecycleListener,
} from '../storage/backgroundFreezeCoordinator';
import {
  emitAsyncErrorToast,
  isMemoryLikeError,
  logDiagnosticEvent,
  setCurrentDiagnosticRoute,
} from '../storage/crashLogger';
import {
  hydrateSnapshotWithPhotoDataUrls,
  stripPhotoDataUrlsFromSnapshot,
} from '../storage/photoHydration';
import { StorageAdapter } from '../storage/storageAdapter';
import {
  analyzeWorkspaceDataHealth,
  HealthRepairResult,
  HealthReport,
  repairWorkspaceDataHealth,
} from '../domain/dataHealthCheck';
import {
  checkStorageStatus,
  deleteRollingSnapshotBackup,
  getAdjustedNowIsoUtc,
  getAdjustedNowMs,
  getEffectiveOnlineStatus,
  isQuotaExceededError,
  listRollingSnapshotBackups,
  loadRollingSnapshotBackup,
  requestPersistentStorage,
  RollingBackupMeta,
  saveRollingSnapshotBackup,
  StorageProtectionStatus,
  useConnectivityStatus,
} from '../storage/storageProtection';
import { markPreUpgradeBackupVerified } from '../storage/pwaUpdateManager';
import {
  clearOpfsPruneSyncWarning,
  clearPriorUseSentinel,
  deleteOpfsHerdArchive,
  deleteOpfsVaultBackup,
  flushOpfsBackupsToSyncFolder,
  isOpfsSupported,
  listOpfsHerdArchives,
  listOpfsVaultBackups,
  loadOpfsHerdArchive,
  loadOpfsVaultBackup,
  markPriorUseSentinelFromSnapshot,
  OpfsPruneSyncWarning,
  readOpfsHerdArchiveBlob,
  readOpfsPruneSyncWarning,
  readOpfsVaultBackupBlob,
  runOpfsExportCanary,
  saveOpfsHerdArchive,
  saveOpfsVaultBackup,
  shouldCreateMonthlyOpfsBackup,
  shouldRunExportCanary,
  sweepOrphanedOpfsTmpOnBoot,
  WipedStorageRecoveryContext,
} from '../storage/opfsStorage';
import { purgeOpfsTmp } from '../storage/opfsTempStream';
import { purgeStaleBrowserCaches } from '../storage/webSqliteAdapter';
import type { GoogleCalendarOption } from '../app/pedigreeCalendarClient';
import {
  copyTextWithFallback,
  downloadBlobDirect,
  downloadTempOpfsExport,
  downloadTextFile,
} from '../utils/webFileActions';
import {
  createPedigreeDomainStorageAdapter,
  getDefaultPedigreeBridge,
} from '../app/pedigreeAppWiring';
import type { IPlatformBridge } from '@engine/bridge';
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
  resolveEffectiveSnoozedUntilMs,
} from './workspaceStore/backupReminder';
import { useCareLogActions } from './workspaceStore/useCareLogActions';
import { useSpeciesOrdering } from './workspaceStore/useSpeciesOrdering';
import { useSettingsActions } from './workspaceStore/useSettingsActions';
import { useSpeciesDataActions } from './workspaceStore/useSpeciesDataActions';
import { useTaskCalendarActions } from './workspaceStore/useTaskCalendarActions';
import { useShowAndFeedActions } from './workspaceStore/useShowAndFeedActions';
import { useCollectionActions } from './workspaceStore/useCollectionActions';
import { useSyncActions } from './workspaceStore/useSyncActions';
import { useSpeciesProfileWrites } from './workspaceStore/useSpeciesProfileWrites';
import { useSpeciesBackupAndMigration } from './workspaceStore/useSpeciesBackupAndMigration';
import { useAlertDismissals } from './workspaceStore/useAlertDismissals';
import { useReservationSale } from './workspaceStore/useReservationSale';
import {
  createLocateConflictsInHerd,
  createStoreNoticeActions,
} from './workspaceStore/storeNoticeActions';
import { useCloudSyncActions } from './workspaceStore/useCloudSyncActions';
import { useOpfsVaultActions } from './workspaceStore/useOpfsVaultActions';
import { useSyncConflictDismissal } from './workspaceStore/useSyncConflictDismissal';
import { useSyncConflictResolution } from './workspaceStore/useSyncConflictResolution';
import { useRollingBackupActions } from './workspaceStore/useRollingBackupActions';
import { useOpfsArchiveOffload } from './workspaceStore/useOpfsArchiveOffload';
import { useEntityAdapters } from './workspaceStore/useEntityAdapters';
import { useBreedingAndTasks } from './workspaceStore/useBreedingAndTasks';
import {
  useSpeciesProfileActions,
  type SpeciesProfileAdapter,
} from './workspaceStore/useSpeciesProfileActions';
import { planSyncConflictRetention } from '../domain/syncConflictExpiry';
import { planSyncOperationRetention } from '../domain/syncRetention';
import { useBackupReminderActions } from './workspaceStore/useBackupReminderActions';
import {
  deleteEntityRecord,
  saveEntityRecord,
  type EntityCrudPorts,
} from './workspaceStore/entityCrudController';
import {
  installImportedSnapshot,
  type BackupImportPorts,
} from './workspaceStore/backupImportController';
import { createSliceCorePorts, type SliceCorePorts } from './workspaceStore/slicePorts';

export type WorkspaceRoute =
  | 'home'
  | 'dashboard'
  | 'herd'
  | 'bench'
  | 'breeding'
  | 'pedigree'
  | 'feed'
  | 'economics'
  | 'crm'
  | 'reports'
  | 'memo'
  | 'journal'
  | 'judge'
  | 'importExport'
  | 'settings'
  | 'development'
  | 'prompts'
  | 'suggestions'
  | 'admin';

export type { BreedingTaskCheckoffAction } from './workspaceStore/useBreeding';
export type { SpeciesProfileAdapter } from './workspaceStore/useSpeciesProfileActions';

export interface ActiveSpeciesData {
  speciesProfile: SpeciesProfile;
  animals: Animal[];
  activeAnimals: Animal[];
  archivedAnimals: Animal[];
  animalPhotos: AnimalPhoto[];
  photosByAnimalId: Map<string, AnimalPhoto[]>;
  primaryPhotoByAnimalId: Map<string, AnimalPhoto>;
  herdById: Map<string, Animal>;
  conflictsByAnimalId: Map<string, AnimalConflictSummary>;
  conflictedAnimalCount: number;
  activeConflictAnimalCount: number;
  coiByAnimalId: Map<string, CoiAnalysis>;
  cages: CageLocation[];
  breedings: BreedingRecord[];
  tasks: WorkspaceTask[];
  careLogs: CareLog[];
  shows: ShowEvent[];
  feedBatches: FeedBatch[];
  feedAllocations: FeedAllocation[];
  ledgerEntries: LedgerEntry[];
  processingLogs: ProcessingLog[];
  youthProjectBooks: YouthProjectBook[];
  clientContacts: ClientContact[];
  waitlistEntries: WaitlistEntry[];
  animalReservations: AnimalReservation[];
  woolHarvests: WoolHarvest[];
  mileageLogs: MileageLog[];
  journalEntries: JournalEntry[];
  judgeClubs: JudgeClubContact[];
  judgeAssignments: JudgeAssignment[];
  judgeExpenses: JudgeExpense[];
  testingRecordCount: number;
  nonTestingRecordCount: number;
  totalRecordCount: number;
}

const NON_SPECIES_ROUTES = new Set<WorkspaceRoute>([
  'home',
  'settings',
  'importExport',
  'development',
  'prompts',
  'suggestions',
  'admin',
]);

export interface UseWorkspaceStoreOptions {
  storageAdapter?: StorageAdapter;
  bridge?: IPlatformBridge;
}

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
  }
  // Ancestor cache for pedigree lookup (originally removed)
  const pedigreeAncestorCacheRef = useRef<Map<string, Animal>>(new Map());

  const loadedPedigreeArchiveKeysRef = useRef<Set<string>>(new Set());
  const snapshotRef = useRef<WorkspaceSnapshot | null>(null);
  const writeQueueRef = useRef<Promise<unknown>>(Promise.resolve());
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
  }, []);
  const [route, setRoute] = useState<WorkspaceRoute>('home');
  const routeHistoryRef = useRef<WorkspaceRoute[]>([]);
  const isApplyingHistoryStepRef = useRef<boolean>(false);
  const [activeSpeciesName, setActiveSpeciesName] = useState<string>('Rabbit');
  const activeSpeciesNameRef = useRef<string>(activeSpeciesName);
  activeSpeciesNameRef.current = activeSpeciesName;
  const [selectedAnimalId, setSelectedAnimalId] = useState<string | null>(null);
  const [pedigreeAnimalId, setPedigreeAnimalId] = useState<string | null>(null);
  const [pedigreeGenerations, setPedigreeGenerations] = useState<PedigreeGenerationDepth>(3);
  const [preselectedGrowthAnimalIds, setPreselectedGrowthAnimalIds] = useState<string[] | null>(null);
  const [highlightedTaskId, setHighlightedTaskId] = useState<string | null>(null);
  const [highlightedCageId, setHighlightedCageId] = useState<string | null>(null);
  const [googleUserEmail, setGoogleUserEmail] = useState<string | null>(null);
  const [googleAuthConnected, setGoogleAuthConnected] = useState<boolean>(false);
  const [googleCalendars, setGoogleCalendars] = useState<GoogleCalendarOption[]>([]);
  const [googleSyncBusy, setGoogleSyncBusy] = useState<boolean>(false);
  const [pendingCalendarSync, setPendingCalendarSync] =
    useState<PendingGoogleCalendarSync | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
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
  const [archivedHerdBundles, setArchivedHerdBundles] = useState<ArchivedHerdIndexEntry[]>([]);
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

  const maxRevByEntityRef = useRef<Map<string, number>>(new Map());
  const maxRevIndexReadyRef = useRef<boolean>(false);
  const maxRevIndexPromiseRef = useRef<Promise<void> | null>(null);
  const syncOperationsHydratedRef = useRef<boolean>(false);

  // Bound the sync outbox on every full rewrite; the storage layer stays policy-free.
  const replaceSyncOperationsWithRetention = useCallback(async (operations: SyncOperation[]) => {
    const { retained, dropped } = planSyncOperationRetention(operations);
    if (dropped.length > 0) {
      logDiagnosticEvent({
        level: 'info',
        category: 'storage',
        message: `Sync outbox retention pruned ${dropped.length} expired operation(s), ${retained.length} retained.`,
      });
    }
    await replaceSyncOperationsInIdb(retained);
  }, []);

  const rebuildMaxRevIndex = useCallback((ops: SyncOperation[]) => {
    const map = new Map<string, number>();
    for (const op of ops) {
      if (typeof op.record_rev === 'number' && Number.isFinite(op.record_rev)) {
        const prev = map.get(op.entity_uuid) ?? 0;
        if (op.record_rev > prev) {
          map.set(op.entity_uuid, op.record_rev);
        }
      }
    }
    maxRevByEntityRef.current = map;
    maxRevIndexReadyRef.current = true;
  }, []);

  const mergeMaxRevIndex = useCallback((ops: SyncOperation[]) => {
    const map = maxRevByEntityRef.current;
    for (const op of ops) {
      if (typeof op.record_rev === 'number' && Number.isFinite(op.record_rev)) {
        const prev = map.get(op.entity_uuid) ?? 0;
        if (op.record_rev > prev) {
          map.set(op.entity_uuid, op.record_rev);
        }
      }
    }
    maxRevIndexReadyRef.current = true;
  }, []);

  const loadSyncOperationsFromIdbAndIndex = useCallback(async (): Promise<SyncOperation[]> => {
    const ops = await loadAllSyncOperationsFromIdb();
    mergeMaxRevIndex(ops);
    return ops;
  }, [mergeMaxRevIndex]);

  const ensureMaxRevIndexInitialized = useCallback((): Promise<void> => {
    if (maxRevIndexReadyRef.current) return Promise.resolve();
    if (!maxRevIndexPromiseRef.current) {
      maxRevIndexPromiseRef.current = loadAllSyncOperationsFromIdb()
        .then((ops) => {
          mergeMaxRevIndex(ops);
          if (syncOperationsHydratedRef.current) {
            syncOperationsRef.current = ops;
            setSyncOperations(ops);
          }
        })
        .catch((err) => {
          logDiagnosticEvent({
            level: 'warn',
            category: 'storage',
            message:
              'Corrective action: Failed loading local sync outbox on startup — initialized empty outbox queue',
            error: err,
          });
          maxRevIndexReadyRef.current = true;
        })
        .finally(() => {
          maxRevIndexPromiseRef.current = null;
        });
    }
    return maxRevIndexPromiseRef.current;
  }, [mergeMaxRevIndex]);

  const nextEntityRev = useCallback((entityUuid: string, currentRev?: number): number => {
    const revArg = typeof currentRev === 'number' && Number.isFinite(currentRev) ? currentRev : 0;
    const revIndexed = maxRevByEntityRef.current.get(entityUuid) ?? 0;
    const maxSeen = revArg > revIndexed ? revArg : revIndexed;
    return bumpRecordRevision({ _rev: maxSeen });
  }, []);

  const enqueueStoreMutation = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const next = writeQueueRef.current.then(task, task);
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
  }, []);

  // =============================================================================================
  // Persistence primitives: revision index, mutation queue, toasts and failure reporting
  // =============================================================================================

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
    setStatusMessage(null);
    if (quotaHit) {
      const msg = `Device storage is full while trying to ${actionLabel}. Open Recovery & Backups to download a backup, switch photos to Compact (960px), or free device space.`;
      setErrorMessage(msg);
    } else if (memoryHit) {
      const msg = `Low device memory while trying to ${actionLabel}. Close other browser tabs or use Compact photos in Import & Settings.`;
      setErrorMessage(msg);
    } else {
      const detail = err instanceof Error ? err.message : 'Local storage write failed.';
      const msg = `Could not ${actionLabel}: ${detail}`;
      setErrorMessage(msg);
    }
  }, []);

  const recordOutboxOps = useCallback(async (ops: SyncOperation[]) => {
    if (ops.length === 0) return;
    const writtenOps = await appendSyncOperationsToIdb(ops);
    const revMap = maxRevByEntityRef.current;
    for (const op of writtenOps) {
      if (typeof op.record_rev === 'number' && Number.isFinite(op.record_rev)) {
        const prev = revMap.get(op.entity_uuid) ?? 0;
        if (op.record_rev > prev) {
          revMap.set(op.entity_uuid, op.record_rev);
        }
      }
    }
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
  }, []);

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
    maxRevByEntityRef.current.clear();
    maxRevIndexReadyRef.current = true;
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

  const refreshStorageStatus = useCallback(async () => {
    const status = await checkStorageStatus();
    setStorageStatus(status);
    return status;
  }, []);

  const purgeOpfsTempWorkspace = useCallback(async (): Promise<{
    filesRemoved: number;
    bytesFreed: number;
  }> => {
    const result = await purgeOpfsTmp();
    await refreshStorageStatus();
    return result;
  }, [refreshStorageStatus]);

  const refreshVaultAndArchives = useCallback(async () => {
    const [opfsRes, rollingRes, archivesRes, syncRes] = await Promise.allSettled([
      listOpfsVaultBackups(),
      listRollingSnapshotBackups(),
      listOpfsHerdArchives(),
      getPersistedBackupSyncStatus(),
    ]);
    if (opfsRes.status === 'fulfilled') setOpfsVaultBackups(opfsRes.value);
    if (rollingRes.status === 'fulfilled') setRollingBackups(rollingRes.value);
    if (archivesRes.status === 'fulfilled') setArchivedHerdBundles(archivesRes.value);
    if (syncRes.status === 'fulfilled') setBackupSyncStatus(syncRes.value);
    setPruneSyncWarning(readOpfsPruneSyncWarning());
  }, []);

  const triggerPersistentStorageRequest = useCallback(async () => {
    const status = await requestPersistentStorage();
    setStorageStatus(status);
    notify(
      status.persisted
        ? 'Persistent local storage lock granted by browser.'
        : 'Browser kept standard storage mode. Install to Home Screen to elevate storage protection.'
    );
    return status;
  }, [notify]);

  // Sync active route into diagnostic logger
  // =============================================================================================
  // Startup: snapshot load, hydration and wiped-recovery detection
  // =============================================================================================

  useEffect(() => {
    setCurrentDiagnosticRoute(route);
  }, [route]);

  // Sync WorkspaceRoute steps with browser history (without interfering with ?emergency_reset=true)
  useEffect(() => {
    if (isLoading || typeof window === 'undefined') return;
    const stack = routeHistoryRef.current;
    const isWrapped = activeBridge.getCapabilities().hasNativeBridge;

    if (isApplyingHistoryStepRef.current) {
      isApplyingHistoryStepRef.current = false;
      return;
    }

    if (stack.length === 0) {
      stack.push(route);
      if (!isWrapped) {
        try {
          const currentState =
            window.history.state && typeof window.history.state === 'object'
              ? window.history.state
              : {};
          window.history.replaceState(
            { ...currentState, pedigreeRoute: route },
            '',
            window.location.href
          );
        } catch {
          // Ignore history restriction
        }
      }
      return;
    }

    if (route === 'home') {
      const alreadyAtHome = stack[stack.length - 1] === 'home';
      routeHistoryRef.current = ['home'];
      if (!alreadyAtHome && !isWrapped) {
        try {
          window.history.pushState({ pedigreeRoute: 'home' }, '', window.location.href);
        } catch {
          // Ignore history restriction
        }
      }
      return;
    }

    if (stack[stack.length - 1] !== route) {
      stack.push(route);
      if (stack.length > 50) {
        stack.splice(1, stack.length - 50);
      }
      if (!isWrapped) {
        try {
          window.history.pushState({ pedigreeRoute: route }, '', window.location.href);
        } catch {
          // Ignore history restriction
        }
      }
    }
  }, [activeBridge, route, isLoading]);

  useEffect(() => {
    if (typeof window === 'undefined' || activeBridge.getCapabilities().hasNativeBridge) return;
    const onPopState = (event: PopStateEvent) => {
      if (isLoading) return;
      const state = event.state as { pedigreeRoute?: WorkspaceRoute; pedigreeModal?: boolean } | null;
      if (state && state.pedigreeModal) {
        return;
      }
      const stack = routeHistoryRef.current;
      // If a modal history entry popped back to the already-active route, keep route stack intact
      if (state && state.pedigreeRoute && state.pedigreeRoute === stack[stack.length - 1]) {
        return;
      }
      if (stack.length > 1) {
        stack.pop();
      }
      const nextRoute =
        (state && state.pedigreeRoute) ||
        stack[stack.length - 1] ||
        'home';
      isApplyingHistoryStepRef.current = true;
      setRoute(nextRoute);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [activeBridge, isLoading]);

  // Priority 0 LIFO route step-back handler (modals register at priority >= 5 so they unwind first)
  useEffect(() => {
    return activeBridge.registerBackHandler(() => {
      if (route === 'home') {
        routeHistoryRef.current = ['home'];
        return false;
      }
      const stack = routeHistoryRef.current;
      if (stack.length > 1) {
        stack.pop();
        const prevRoute = stack[stack.length - 1] || 'home';
        isApplyingHistoryStepRef.current = true;
        setRoute(prevRoute);
        try {
          window.history.replaceState({ pedigreeRoute: prevRoute }, '', window.location.href);
        } catch {
          // Ignore history restriction
        }
        return true;
      }
      routeHistoryRef.current = ['home'];
      isApplyingHistoryStepRef.current = true;
      setRoute('home');
      try {
        window.history.replaceState({ pedigreeRoute: 'home' }, '', window.location.href);
      } catch {
        // Ignore history restriction
      }
      return true;
    }, 0);
  }, [activeBridge, route]);

  // Monitor Google Calendar auth state only when direct Google Calendar mode is enabled
  // =============================================================================================
  // Calendar delivery mode
  // =============================================================================================

  const calendarDeliveryMode = snapshot?.settings.calendarSync?.deliveryMode;
  useEffect(() => {
    if (calendarDeliveryMode !== 'google_calendar') {
      setGoogleAuthConnected(false);
      setGoogleUserEmail(null);
      return;
    }
    let cancelled = false;
    let teardown: (() => void) | undefined;
    void import('../app/pedigreeCalendarClient').then(({ initGoogleCalendarAuth }) => {
      if (cancelled) return;
      teardown = initGoogleCalendarAuth(
        (user) => {
          setGoogleAuthConnected(true);
          setGoogleUserEmail(user.email || user.displayName || 'Google Account');
        },
        (user) => {
          setGoogleAuthConnected(false);
          setGoogleUserEmail(user?.email || null);
        }
      );
    });
    return () => {
      cancelled = true;
      teardown?.();
    };
  }, [calendarDeliveryMode]);

  // Initialize local SQLite / IndexedDB store for fast first paint; defer non-critical probes & auto-repair
  useEffect(() => {
    let mounted = true;
    let deferredTimerId: ReturnType<typeof setTimeout> | null = null;
    (async () => {
      try {
        const adapter = adapterRef.current!;
        const initial = await adapter.initialize({ lightweightPhotos: true });
        const detectedWiped = adapter.getWipedRecoveryContext?.() ?? null;
        const corruptionNotice = adapter.getCorruptionRecoveryNotice?.() ?? null;
        if (!detectedWiped?.detected) {
          void sweepOrphanedOpfsTmpOnBoot();
          markPriorUseSentinelFromSnapshot(initial);
        } else {
          void refreshVaultAndArchives();
        }

        if (!mounted) return;
        snapshotRef.current = initial;
        setSnapshot(initial);
        setWipedRecoveryContext(detectedWiped && detectedWiped.detected ? detectedWiped : null);
        if (corruptionNotice) {
          setErrorMessage(corruptionNotice);
        }
        setPedigreeGenerations(initial.settings.defaultGenerations);

        const deepTarget = parseAppDeepLinkParams(
          typeof window !== 'undefined' ? window.location.search : ''
        );
        // `?route=` is only a hint: honour it when it names a workspace this build still ships
        // (app shortcuts, share targets, QR links), otherwise fall through to the pinned landing
        // species. Unknown, unsafe or module-hidden names are ignored rather than guessed at.
        const requestedRoute: WorkspaceRoute | null = resolveDeepLinkableRouteName(
          deepTarget.route,
          isAppRouteEnabled
        );
        const deepTask = deepTarget.taskId
          ? initial.tasks.find((t) => t.id === deepTarget.taskId)
          : undefined;
        const deepAnimal = deepTarget.animalId
          ? initial.animals.find((a) => a.id === deepTarget.animalId)
          : undefined;
        const deepCage = deepTarget.cageId
          ? initial.cages.find((c) => c.id === deepTarget.cageId)
          : undefined;

        if (deepAnimal) {
          setActiveSpeciesName(deepAnimal.species);
          setSelectedAnimalId(deepAnimal.id);
          setRoute('herd');
        } else if (deepCage) {
          setActiveSpeciesName(deepCage.species);
          setHighlightedCageId(deepCage.id);
          setRoute('dashboard');
        } else if (deepTask) {
          setActiveSpeciesName(deepTask.species);
          setRoute('dashboard');
          setHighlightedTaskId(deepTask.id);
        } else if (deepTarget.species) {
          const matchedDeepSpecies = initial.speciesProfiles.find((sp) =>
            isSameSpecies(sp.name, deepTarget.species)
          );
          if (matchedDeepSpecies) {
            setActiveSpeciesName(matchedDeepSpecies.name);
            setRoute(deepTarget.route === 'herd' ? 'herd' : 'dashboard');
          } else {
            setActiveSpeciesName(initial.settings.defaultSpecies || 'Rabbit');
            setRoute('home');
          }
          if (deepTarget.animalId) {
            setStatusMessage(
              'Scanned animal profile was not found in local records on this device (it may have been deleted or live on another device).'
            );
          } else if (deepTarget.cageId) {
            setStatusMessage(
              'Linked cage or pen was not found in local records (it may have been deleted).'
            );
          } else if (deepTarget.taskId) {
            setStatusMessage(
              'Linked calendar chore was not found in local records (it may have been deleted).'
            );
          }
        } else if (deepTarget.animalId || deepTarget.cageId || deepTarget.taskId) {
          setActiveSpeciesName(initial.settings.defaultSpecies || 'Rabbit');
          setRoute('home');
          setStatusMessage(
            deepTarget.animalId
              ? 'Scanned animal profile was not found in local records on this device.'
              : deepTarget.cageId
                ? 'Linked cage or pen was not found in local records on this device.'
                : 'Linked calendar chore was not found in local records on this device.'
          );
        } else if (requestedRoute) {
          setActiveSpeciesName(initial.settings.defaultSpecies || 'Rabbit');
          setRoute(requestedRoute);
        } else {
          const pinned = (initial.settings.pinnedLandingSpecies || '').trim();
          const matchedPinned = pinned
            ? initial.speciesProfiles.find((sp) => isSameSpecies(sp.name, pinned))
            : undefined;

          if (matchedPinned) {
            setActiveSpeciesName(matchedPinned.name);
            setRoute('dashboard');
          } else {
            setActiveSpeciesName(initial.settings.defaultSpecies || 'Rabbit');
            setRoute('home');
          }
        }

        if (
          typeof window !== 'undefined' &&
          !deepTarget.emergencyReset &&
          deepTarget.hasDeepLink
        ) {
          try {
            window.history.replaceState({}, '', window.location.pathname);
          } catch (historyErr) {
            logDiagnosticEvent({
              level: 'warn',
              category: 'runtime',
              message:
                'Corrective action: Could not clean deep-link URL query parameters via history.replaceState — continuing normally',
              error: historyErr,
            });
          }
        }
        logDiagnosticEvent({
          level: 'info',
          category: 'storage',
          message: `Database initialized (${adapter.engineName}: ${initial.animals.length} animals, ${(initial.animalPhotos ?? []).length} photos)`,
        });
        setIsLoading(false);

        // Defer non-critical startup probes, outbox revision index warming, and health auto-repair off first paint
        deferredTimerId = setTimeout(() => {
          if (!mounted) return;
          void refreshVaultAndArchives();

          void requestPersistentStorage()
            .then((persistedStatus) => {
              if (mounted) setStorageStatus(persistedStatus);
            })
            .catch((err) => {
              logDiagnosticEvent({
                level: 'warn',
                category: 'storage',
                message:
                  'Corrective action: Persistent storage status check failed on startup — continuing with standard storage probe',
                error: err,
              });
            });

          void loadAllSyncConflictsFromIdb()
            .then((conflicts) => {
              if (!mounted) return;
              // Only already-resolved rows expire; an open conflict is a decision nobody has made.
              const { kept, expired } = planSyncConflictRetention(conflicts);
              if (expired.length > 0) {
                void deleteSyncConflictsFromIdb(expired.map((c) => c.conflict_id));
                logDiagnosticEvent({
                  level: 'info',
                  category: 'storage',
                  message: `Pruned ${expired.length} resolved sync conflict(s) past the retention window; ${kept.length} kept.`,
                });
              }
              syncConflictsRef.current = kept;
              setSyncConflicts(kept);
            })
            .catch((err) => {
              logDiagnosticEvent({
                level: 'warn',
                category: 'storage',
                message:
                  'Corrective action: Failed loading sync conflicts on startup — initialized empty conflict list',
                error: err,
              });
            });

          void ensureMaxRevIndexInitialized();

          // Non-destructive deferred startup health check & auto-repair serialized through write queue
          try {
            const healthCandidate = snapshotRef.current ?? initial;
            const healthReport = analyzeWorkspaceDataHealth(healthCandidate);
            if (healthReport.autoRepairableCount > 0) {
              void enqueueStoreMutation(async () => {
                const latestSnap = snapshotRef.current;
                if (!mounted || !latestSnap) return;
                const repaired = repairWorkspaceDataHealth(latestSnap);
                if (repaired.repairsApplied.length === 0) return;
                try {
                  await adapter.replaceSnapshot(repaired.nextSnapshot);
                } catch (persistRepairErr) {
                  logDiagnosticEvent({
                    level: 'warn',
                    category: 'storage',
                    message:
                      'Corrective action: Startup auto-repair applied in memory (disk re-save deferred)',
                    error: persistRepairErr,
                    details: repaired.repairsApplied,
                  });
                }
                if (mounted) {
                  snapshotRef.current = repaired.nextSnapshot;
                  setSnapshot(repaired.nextSnapshot);
                }
                logDiagnosticEvent({
                  level: 'warn',
                  category: 'storage',
                  message: `Corrective action: Startup health auto-repair fixed ${repaired.repairsApplied.length} database issue(s): ${repaired.repairsApplied.join(' | ')}`,
                  details: repaired.repairsApplied,
                });
              });
            }
          } catch (healthErr) {
            logDiagnosticEvent({
              level: 'warn',
              category: 'storage',
              message:
                'Corrective action: Startup health scan skipped due to unexpected error — kept loaded snapshot intact',
              error: healthErr,
            });
          }
        }, 0);
      } catch (err) {
        logDiagnosticEvent({
          level: 'fatal',
          category: isMemoryLikeError(err) ? 'memory' : 'storage',
          message: 'Database initialization failed during app startup — attempting emergency recovery',
          error: err,
        });

        let emergencySnapshot: WorkspaceSnapshot | null = null;
        let recoverySource = 'starter snapshot';
        try {
          const rollingList = await listRollingSnapshotBackups();
          for (const item of rollingList) {
            const recovered = await loadRollingSnapshotBackup(item.key);
            if (recovered) {
              emergencySnapshot = recovered;
              recoverySource = `rolling backup (${item.savedAtIso})`;
              break;
            }
          }
        } catch (rollingErr) {
          logDiagnosticEvent({
            level: 'warn',
            category: 'storage',
            message: 'Emergency startup rolling backup scan failed — using clean starter snapshot',
            error: rollingErr,
          });
        }

        if (!emergencySnapshot) {
          const { buildFullPredefinedSampleSnapshot } = await import('../domain/sampleData');
          emergencySnapshot = buildFullPredefinedSampleSnapshot();
        }

        logDiagnosticEvent({
          level: 'warn',
          category: 'storage',
          message: `Corrective action: Startup crash auto-recovered using ${recoverySource} (${emergencySnapshot.animals.length} animals)`,
          error: err,
        });

        if (mounted) {
          setSnapshot(stripPhotoDataUrlsFromSnapshot(emergencySnapshot));
          setPedigreeGenerations(emergencySnapshot.settings.defaultGenerations || 3);
          setActiveSpeciesName(emergencySnapshot.settings.defaultSpecies || 'Rabbit');
          setRoute('home');
          setErrorMessage(
            `Local database hit a startup error and automatically recovered using ${recoverySource}. Open Import & Settings -> Diagnostics & Support to inspect logs.`
          );
          setIsLoading(false);
        }
      }
    })();
    return () => {
      mounted = false;
      if (deferredTimerId !== null) {
        clearTimeout(deferredTimerId);
      }
    };
  }, []);

  // Hydrate full syncOperations array only on routes that render sync/outbox UI; release on other routes
  // =============================================================================================
  // Route guard and workspace navigation
  // =============================================================================================

  const isSyncOperationsRoute = route === 'importExport' || route === 'dashboard';
  useEffect(() => {
    if (isLoading) return;
    if (!isSyncOperationsRoute) {
      syncOperationsHydratedRef.current = false;
      syncOperationsRef.current = [];
      setSyncOperations((prev) => (prev.length === 0 ? prev : []));
      return;
    }
    let active = true;
    syncOperationsHydratedRef.current = true;
    void loadSyncOperationsFromIdbAndIndex()
      .then((ops) => {
        if (!active || !syncOperationsHydratedRef.current) return;
        syncOperationsRef.current = ops;
        setSyncOperations(ops);
      })
      .catch(() => {
        // Non-fatal; outbox remains safely in IndexedDB
      });
    return () => {
      active = false;
    };
  }, [isLoading, isSyncOperationsRoute, loadSyncOperationsFromIdbAndIndex]);

  // Sync light/dark class and resolved warm/custom CSS variables on <html>
  useEffect(() => {
    if (!snapshot) return;
    const root = document.documentElement;
    if (snapshot.settings.themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const vars = resolveThemeCssVariables(
      snapshot.settings.themeMode,
      snapshot.settings.customColors
    );
    for (const [prop, val] of Object.entries(vars)) {
      root.style.setProperty(prop, val);
    }
  }, [snapshot]);

  // Auto-clear transient status banner after 5s
  useEffect(() => {
    if (!statusMessage) return;
    const timer = setTimeout(() => setStatusMessage(null), 5000);
    return () => clearTimeout(timer);
  }, [statusMessage]);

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
      setRoute(targetRoute);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      }
    },
    []
  );

  const isNonSpeciesRoute = NON_SPECIES_ROUTES.has(route);

  /**
   * Strictly species-isolated slice of all records for `activeSpeciesName`.
   * Skips heavy filtering/sorting when viewing global non-species routes (`home`, `settings`, etc.).
   */
  const baseSpeciesData = useMemo(() => {
    if (!snapshot) return null;
    const speciesProfile = resolveSpeciesProfile(activeSpeciesName, snapshot.speciesProfiles);
    if (isNonSpeciesRoute) {
      return {
        speciesProfile,
        animals: [],
        activeAnimals: [],
        archivedAnimals: [],
        animalPhotos: [],
        photosByAnimalId: new Map<string, AnimalPhoto[]>(),
        primaryPhotoByAnimalId: new Map<string, AnimalPhoto>(),
        herdById: new Map<string, Animal>(),
        cages: [],
        breedings: [],
        tasks: [],
        careLogs: [],
        shows: [],
        feedBatches: [],
        feedAllocations: [],
        ledgerEntries: [],
        processingLogs: [],
        youthProjectBooks: [],
        clientContacts: [],
        waitlistEntries: [],
        animalReservations: [],
        woolHarvests: [],
        mileageLogs: [],
        journalEntries: [],
        judgeClubs: [],
        judgeAssignments: [],
        judgeExpenses: [],
        testingRecordCount: 0,
        nonTestingRecordCount: 0,
        totalRecordCount: 0,
      };
    }
    const animals = selectSpeciesAnimals(snapshot.animals, speciesProfile.name);

    const activeAnimals = animals.filter((a) => !isAnimalArchived(a));
    const archivedAnimals = animals.filter((a) => isAnimalArchived(a));
    const archivedIds = new Set(archivedAnimals.map((a) => a.id));

    const herdById = buildSpeciesHerdMap(animals, speciesProfile.name);
    const cages = selectSpeciesCages(snapshot.cages, speciesProfile.name);
    const breedings = selectSpeciesBreedings(snapshot.breedings, speciesProfile.name);
    // Archived animals stay in storage for pedigrees but do not generate active incomplete tasks
    const tasks = selectSpeciesTasks(snapshot.tasks, speciesProfile.name, archivedAnimals);
    const careLogs = selectSpeciesCareLogs(snapshot.careLogs, speciesProfile.name);
    const { animalPhotos, photosByAnimalId, primaryPhotoByAnimalId } = selectSpeciesPhotoIndex(
      snapshot.animalPhotos ?? [],
      speciesProfile.name
    );
    const shows = selectSpeciesShows(snapshot.shows, speciesProfile.name);
    const feedBatches = selectSpeciesFeedBatches(snapshot.feedBatches, speciesProfile.name);
    const feedAllocations = selectSpeciesFeedAllocations(
      snapshot.feedAllocations,
      speciesProfile.name
    );
    const ledgerEntries = selectSpeciesLedgerEntries(snapshot.ledgerEntries, speciesProfile.name);
    const processingLogs = selectSpeciesProcessingLogs(
      snapshot.processingLogs,
      speciesProfile.name
    );
    const youthProjectBooks = selectSpeciesYouthProjectBooks(
      snapshot.youthProjectBooks,
      speciesProfile.name
    );
    const clientContacts = selectSpeciesClientContacts(
      snapshot.clientContacts,
      speciesProfile.name
    );
    const waitlistEntries = selectSpeciesWaitlistEntries(
      snapshot.waitlistEntries,
      speciesProfile.name
    );
    const animalReservations = selectSpeciesAnimalReservations(
      snapshot.animalReservations,
      speciesProfile.name
    );
    const woolHarvests = selectSpeciesWoolHarvests(snapshot.woolHarvests, speciesProfile.name);
    const mileageLogs = selectSpeciesMileageLogs(snapshot.mileageLogs, speciesProfile.name);
    const journalEntries = selectSpeciesJournalEntries(
      snapshot.journalEntries,
      speciesProfile.name
    );
    const judgeClubs = selectSpeciesJudgeClubs(snapshot.judgeClubs, speciesProfile.name);
    const judgeAssignments = selectSpeciesJudgeAssignments(
      snapshot.judgeAssignments,
      speciesProfile.name
    );
    const judgeExpenses = selectSpeciesJudgeExpenses(snapshot.judgeExpenses, speciesProfile.name);

    const testingRecordCount = countSpeciesTestingRecords(snapshot, speciesProfile.name);
    const nonTestingRecordCount = countSpeciesNonTestingRecords(snapshot, speciesProfile.name);
    const totalRecordCount = countAllSpeciesRecords(snapshot, speciesProfile.name);

    return {
      speciesProfile,
      animals,
      activeAnimals,
      archivedAnimals,
      animalPhotos,
      photosByAnimalId,
      primaryPhotoByAnimalId,
      herdById,
      cages,
      breedings,
      tasks,
      careLogs,
      shows,
      feedBatches,
      feedAllocations,
      ledgerEntries,
      processingLogs,
      youthProjectBooks,
      clientContacts,
      waitlistEntries,
      animalReservations,
      woolHarvests,
      mileageLogs,
      journalEntries,
      judgeClubs,
      judgeAssignments,
      judgeExpenses,
      testingRecordCount,
      nonTestingRecordCount,
      totalRecordCount,
    };
  }, [snapshot, activeSpeciesName, isNonSpeciesRoute]);

  const conflictsBySpeciesAnimalId = useMemo(() => {
    if (!baseSpeciesData || isNonSpeciesRoute || baseSpeciesData.animals.length === 0) {
      return {
        map: new Map<string, AnimalConflictSummary>(),
        conflictedAnimalCount: 0,
        activeConflictAnimalCount: 0,
      };
    }
    const map = analyzeWorkspaceAnimalConflicts(baseSpeciesData.animals);
    let conflictedAnimalCount = 0;
    let activeConflictAnimalCount = 0;
    for (const summary of map.values()) {
      if (summary.hasAnyConflict) conflictedAnimalCount++;
      if (summary.hasActiveConflict) activeConflictAnimalCount++;
    }
    return { map, conflictedAnimalCount, activeConflictAnimalCount };
  }, [baseSpeciesData, isNonSpeciesRoute]);

  // =============================================================================================
  // Animal selection, pedigree neighbourhood and COI
  // =============================================================================================

  const coiByAnimalId = useMemo(() => {
    const map = new Map<string, CoiAnalysis>();
    if (!baseSpeciesData || isNonSpeciesRoute || baseSpeciesData.animals.length === 0) return map;
    if (route === 'pedigree') {
      const targetSubject =
        (pedigreeAnimalId && baseSpeciesData.herdById.get(pedigreeAnimalId)) ||
        baseSpeciesData.animals[0] ||
        null;
      if (targetSubject) {
        const evaluator = createSpeciesCoiEvaluator(baseSpeciesData.herdById);
        map.set(targetSubject.id, evaluator.calculateAnimalCoi(targetSubject));
      }
    } else if (route === 'herd' && selectedAnimalId) {
      const selected = baseSpeciesData.herdById.get(selectedAnimalId);
      if (selected) {
        const evaluator = createSpeciesCoiEvaluator(baseSpeciesData.herdById);
        map.set(selected.id, evaluator.calculateAnimalCoi(selected));
      }
    }
    return map;
  }, [baseSpeciesData, isNonSpeciesRoute, route, pedigreeAnimalId, selectedAnimalId]);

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

  const effectiveLastBackupMeta: LastBackupMeta | null =
    snapshot?.settings.lastBackupMeta ?? localLastBackupMeta;

  const effectiveBackupSnoozedUntilMs: number = resolveEffectiveSnoozedUntilMs(
    snapshot?.settings.backupReminderSnoozedUntilMs,
    localSnoozedUntilMs
  );

  const backupStatus: BackupStatusEvaluation | null = useMemo(() => {
    if (!snapshot) return null;
    void clockSkewMs;
    return evaluateBackupStatus(
      snapshot,
      effectiveLastBackupMeta,
      getAdjustedNowMs(),
      effectiveBackupSnoozedUntilMs
    );
  }, [snapshot, effectiveLastBackupMeta, effectiveBackupSnoozedUntilMs, clockSkewMs]);

  const hydrateSnapshotForExport = useCallback(
    async (
      targetSnapshot?: WorkspaceSnapshot,
      filterSpecies?: string
    ): Promise<WorkspaceSnapshot> => {
      if (!targetSnapshot) {
        await writeQueueRef.current.catch(() => undefined);
      }
      const liveSnap = snapshotRef.current;
      const base =
        targetSnapshot &&
        !(targetSnapshot.animals.length === 0 && liveSnap && liveSnap.animals.length > 0)
          ? targetSnapshot
          : liveSnap;
      if (!base) {
        throw new Error('Local database is not loaded yet.');
      }
      return hydrateSnapshotWithPhotoDataUrls(
        base,
        async (ids) =>
          (await adapterRef.current?.loadAnimalPhotoDataUrlsBatch?.(ids)) ?? {},
        filterSpecies,
        photoCacheRef.current ?? undefined,
        {
          fetchFeedTagBatch: async (ids) =>
            (await adapterRef.current?.loadFeedBatchTagPhotoDataUrlsBatch?.(ids)) ?? {},
          fetchLedgerReceiptBatch: async (ids) =>
            (await adapterRef.current?.loadLedgerEntryReceiptPhotoDataUrlsBatch?.(ids)) ?? {},
        }
      );
    },
    []
  );

  const mirrorSnapshotToNativeVaultIfWrapped = useCallback(
    async (
      hydratedSnapshot: WorkspaceSnapshot,
      kind: 'manual' | 'monthly' | 'pre_reset' | 'pre_upgrade'
    ): Promise<boolean> => {
      if (
        !activeBridge.getCapabilities().hasNativeBridge ||
        !activeBridge.invokeStorageBridge ||
        typeof TextEncoder === 'undefined'
      ) {
        return false;
      }
      try {
        const encoder = new TextEncoder();
        const MAX_NATIVE_MIRROR_BYTES = 14 * 1024 * 1024;
        const estimatedPhotoPayloadBytes = (hydratedSnapshot.animalPhotos ?? []).reduce(
          (sum, photo) => sum + (photo.dataUrl?.length ?? 0),
          0
        );
        let photosDehydrated = estimatedPhotoPayloadBytes > 10 * 1024 * 1024;
        let payloadSnapshot = photosDehydrated
          ? stripPhotoDataUrlsFromSnapshot(hydratedSnapshot)
          : hydratedSnapshot;
        let encoded = encoder.encode(JSON.stringify(payloadSnapshot));
        if (!photosDehydrated && encoded.byteLength > MAX_NATIVE_MIRROR_BYTES) {
          payloadSnapshot = stripPhotoDataUrlsFromSnapshot(hydratedSnapshot);
          encoded = encoder.encode(JSON.stringify(payloadSnapshot));
          photosDehydrated = true;
        }
        if (encoded.byteLength > 15.5 * 1024 * 1024) {
          return false;
        }
        const snapshotId = `${kind}_${Date.now()}`;
        const result = await activeBridge.invokeStorageBridge({
          action: 'vaultSnapshot',
          key: snapshotId,
          data: encoded,
          options: {
            snapshotId,
            createdAt: getAdjustedNowIsoUtc(),
            format: 'json',
            metadata: {
              kind,
              animalCount: payloadSnapshot.animals.length,
              photosDehydrated,
            },
          },
        });
        return result.ok;
      } catch {
        return false;
      }
    },
    [activeBridge]
  );

  const saveSafetyRollingBackup = useCallback(
    async (targetSnapshot: WorkspaceSnapshot, note?: string): Promise<void> => {
      const hydrated = await hydrateSnapshotForExport(targetSnapshot);
      await Promise.allSettled([
        saveRollingSnapshotBackup(hydrated),
        isOpfsSupported()
          ? saveOpfsVaultBackup(hydrated, {
              kind: 'pre_reset',
              note: note || 'Automatic pre-destructive safety snapshot',
            })
          : Promise.resolve(null),
        mirrorSnapshotToNativeVaultIfWrapped(hydrated, 'pre_reset'),
      ]);
      void refreshVaultAndArchives();
    },
    [hydrateSnapshotForExport, mirrorSnapshotToNativeVaultIfWrapped, refreshVaultAndArchives]
  );

  const loadPedigreeNeighborhood = useCallback(
    async (rootIds: string[], maxDepth: number): Promise<Animal[]> => {
      const cleanRoots = Array.from(
        new Set(rootIds.filter((id) => typeof id === 'string' && id.trim().length > 0))
      );
      if (cleanRoots.length === 0) return [];
      const boundedDepth = Math.min(8, Math.max(0, Math.floor(maxDepth)));
      const adapter = adapterRef.current;

      const resolvedMap = new Map<string, Animal>();
      if (adapter?.queryPedigreeNeighborhood) {
        const rows = await adapter.queryPedigreeNeighborhood(cleanRoots, boundedDepth);
        for (const a of rows) {
          resolvedMap.set(a.id, a);
        }
      } else {
        const all = snapshotRef.current?.animals ?? [];
        const byId = new Map<string, Animal>(all.map((a) => [a.id, a]));
        const visited = new Set<string>();
        let frontier = cleanRoots;
        for (let depth = 0; depth <= boundedDepth && frontier.length > 0; depth++) {
          const nextFrontier: string[] = [];
          for (const id of frontier) {
            if (visited.has(id)) continue;
            visited.add(id);
            const found = byId.get(id);
            if (!found) continue;
            resolvedMap.set(found.id, found);
            if (depth < boundedDepth) {
              if (found.sireId && !visited.has(found.sireId)) nextFrontier.push(found.sireId);
              if (found.damId && !visited.has(found.damId)) nextFrontier.push(found.damId);
            }
          }
          frontier = nextFrontier;
        }
      }

      // Hydrate any offloaded OPFS /archives ancestor stubs lazily from cache or OPFS
      const cache = pedigreeAncestorCacheRef.current;
      const walkCacheParents = () => {
        let extraFrontier: string[] = [];
        for (const a of resolvedMap.values()) {
          if (a.sireId && !resolvedMap.has(a.sireId)) extraFrontier.push(a.sireId);
          if (a.damId && !resolvedMap.has(a.damId)) extraFrontier.push(a.damId);
        }
        for (let step = 0; step < boundedDepth && extraFrontier.length > 0; step++) {
          const nextExtra: string[] = [];
          for (const pid of extraFrontier) {
            if (resolvedMap.has(pid)) continue;
            const cachedParent = cache.get(pid);
            if (cachedParent) {
              // Refresh LRU position
              cache.delete(pid);
              cache.set(pid, cachedParent);
              resolvedMap.set(cachedParent.id, cachedParent);
              if (cachedParent.sireId && !resolvedMap.has(cachedParent.sireId)) {
                nextExtra.push(cachedParent.sireId);
              }
              if (cachedParent.damId && !resolvedMap.has(cachedParent.damId)) {
                nextExtra.push(cachedParent.damId);
              }
            }
          }
          extraFrontier = nextExtra;
        }
      };

      walkCacheParents();

      const candidateArchiveKeys = new Set<string>();
      for (const a of resolvedMap.values()) {
        if (!a.offloadedArchiveKey) continue;
        const missingParent =
          (a.sireId && !resolvedMap.has(a.sireId)) ||
          (a.damId && !resolvedMap.has(a.damId));
        if (
          missingParent ||
          !loadedPedigreeArchiveKeysRef.current.has(a.offloadedArchiveKey)
        ) {
          candidateArchiveKeys.add(a.offloadedArchiveKey);
        }
      }
      if (candidateArchiveKeys.size > 0 && isOpfsSupported()) {
        for (const archiveKey of candidateArchiveKeys) {
          loadedPedigreeArchiveKeysRef.current.add(archiveKey);
          try {
            const loaded = await loadOpfsHerdArchive(
              archiveKey,
              snapshotRef.current?.settings
            );
            if (loaded?.unpacked?.animals) {
              for (const archAnimal of loaded.unpacked.animals) {
                if (cache.has(archAnimal.id)) cache.delete(archAnimal.id);
                cache.set(archAnimal.id, archAnimal);
                while (cache.size > 256) {
                  const oldest = cache.keys().next().value;
                  if (oldest !== undefined) cache.delete(oldest);
                  else break;
                }
              }
            }
          } catch {
            // Best-effort archive hydration; stub remains safely usable
          }
        }
        walkCacheParents();
      }

      // Keep bounded LRU cache synced with fresh records
      for (const a of resolvedMap.values()) {
        if (cache.has(a.id)) cache.delete(a.id);
        cache.set(a.id, a);
        while (cache.size > 256) {
          const oldest = cache.keys().next().value;
          if (oldest !== undefined) cache.delete(oldest);
          else break;
        }
      }

      return Array.from(resolvedMap.values());
    },
    []
  );

  const checkPedigreeBranchesHaveAncestors = useCallback(
    async (animalIds: string[]): Promise<Record<string, boolean>> => {
      const cleanIds = Array.from(
        new Set(animalIds.filter((id) => typeof id === 'string' && id.trim().length > 0))
      );
      if (cleanIds.length === 0) return {};
      const adapter = adapterRef.current;
      if (adapter?.queryPedigreeBranchAncestorsExist) {
        return adapter.queryPedigreeBranchAncestorsExist(cleanIds);
      }
      const byId = new Map<string, Animal>(
        (snapshotRef.current?.animals ?? []).map((a) => [a.id, a])
      );
      const out: Record<string, boolean> = {};
      for (const id of cleanIds) {
        const a = byId.get(id);
        out[id] = Boolean(
          a &&
            ((a.sireId && byId.has(a.sireId)) ||
              (a.damId && byId.has(a.damId)) ||
              a.offloadedArchiveKey)
        );
      }
      return out;
    },
    []
  );

  // =============================================================================================
  // Snapshot reload
  // =============================================================================================

  const reloadFromAdapter = useCallback(async () => {
    const fresh = await adapterRef.current!.loadSnapshot({ lightweightPhotos: true });
    pedigreeAncestorCacheRef.current.clear();
    loadedPedigreeArchiveKeysRef.current.clear();
    snapshotRef.current = fresh;
    setSnapshot(fresh);
    void refreshStorageStatus();
    void refreshVaultAndArchives();
  }, [refreshStorageStatus, refreshVaultAndArchives]);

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

  const reloadFromAdapterSilently = useCallback(async () => {
    const adapter = adapterRef.current;
    if (!adapter) return;
    const [fresh, freshOps, freshConflicts] = await Promise.all([
      adapter.loadSnapshot({ lightweightPhotos: true }),
      loadAllSyncOperationsFromIdb().catch(() => syncOperationsRef.current),
      loadAllSyncConflictsFromIdb().catch(() => syncConflictsRef.current),
    ]);
    clearPhotoCache(photoCacheRef);
    pedigreeAncestorCacheRef.current.clear();
    loadedPedigreeArchiveKeysRef.current.clear();
    snapshotRef.current = fresh;
    setSnapshot(fresh);
    setPedigreeGenerations(fresh.settings.defaultGenerations);
    rebuildMaxRevIndex(freshOps);
    if (syncOperationsHydratedRef.current) {
      syncOperationsRef.current = freshOps;
      setSyncOperations(freshOps);
    }
    syncConflictsRef.current = freshConflicts;
    setSyncConflicts(freshConflicts);

    const animalIds = new Set(fresh.animals.map((a) => a.id));
    setSelectedAnimalId((prev) => (prev && !animalIds.has(prev) ? null : prev));
    setPedigreeAnimalId((prev) => (prev && !animalIds.has(prev) ? null : prev));

    const taskIds = new Set(fresh.tasks.map((t) => t.id));
    setHighlightedTaskId((prev) => (prev && !taskIds.has(prev) ? null : prev));

    setActiveSpeciesName((prev) => {
      if (fresh.speciesProfiles.some((sp) => isSameSpecies(sp.name, prev))) {
        return prev;
      }
      return fresh.speciesProfiles[0]?.name || fresh.settings.defaultSpecies || prev;
    });

    void refreshStorageStatus();
    void refreshVaultAndArchives();
  }, [rebuildMaxRevIndex, refreshStorageStatus, refreshVaultAndArchives]);

  // Silently reload Tab B whenever another tab commits a new IndexedDB epoch
  useEffect(() => {
    if (isLoading) return;
    return subscribeCrossTabDbCommits(() => {
      void enqueueStoreMutation(() => reloadFromAdapterSilently());
    });
  }, [isLoading, enqueueStoreMutation, reloadFromAdapterSilently]);

  // Keep prior-use sentinel synced with active non-wiped workspace data
  useEffect(() => {
    if (!snapshot || isLoading || wipedRecoveryContext?.detected) return;
    markPriorUseSentinelFromSnapshot(snapshot);
  }, [snapshot, isLoading, wipedRecoveryContext]);

  // Trim cached full-res photos & ancestor caches on hide, and catch remote-tab writes when returning visible
  useEffect(() => {
    return registerFreezeLifecycleListener({
      id: 'workspace-store-photo-cache-trim',
      onHidden: () => {
        clearPhotoCache(photoCacheRef);
        pedigreeAncestorCacheRef.current.clear();
        loadedPedigreeArchiveKeysRef.current.clear();
      },
      onVisible: () => {
        if (isLoading) return;
        const adapter = adapterRef.current;
        if (!adapter?.syncFromPersistedStorageIfStale) return;
        void enqueueStoreMutation(async () => {
          const updated = await adapter.syncFromPersistedStorageIfStale!();
          if (updated) {
            await reloadFromAdapterSilently();
          }
        });
      },
    });
  }, [isLoading, enqueueStoreMutation, reloadFromAdapterSilently]);

  const hasSnapshotReady = Boolean(snapshot);
  const wipedRecoveryDetected = Boolean(wipedRecoveryContext?.detected);

  // Idle Monthly OPFS Auto-Backup & Export Canary (visibilityState-guarded, zero foreground contention)
  useEffect(() => {
    if (isLoading || !hasSnapshotReady || wipedRecoveryDetected || !isOpfsSupported()) {
      return;
    }

    let cancelled = false;
    let idleHandle: number | null = null;
    let timeoutHandle: ReturnType<typeof setTimeout> | null = null;

    const runBackgroundMaintenance = async () => {
      if (cancelled || backgroundMaintenanceInFlightRef.current) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const currentSnapshot = snapshotRef.current;
      if (!currentSnapshot) return;

      backgroundMaintenanceInFlightRef.current = true;
      try {
        try {
          if (currentSnapshot.animals.length > 0 && hasNonTestingWorkspaceData(currentSnapshot)) {
            if (await shouldCreateMonthlyOpfsBackup()) {
              assertForegroundOrPause('Monthly OPFS Backup');
              const hydrated = await hydrateSnapshotForExport(currentSnapshot);
              assertForegroundOrPause('Monthly OPFS Backup');
              const saved = await saveOpfsVaultBackup(hydrated, {
                kind: 'monthly',
                note: 'Scheduled 30-day automatic backup',
              });
              void mirrorSnapshotToNativeVaultIfWrapped(hydrated, 'monthly');
              if (saved && !cancelled) {
                void refreshVaultAndArchives();
              }
            }
          }
        } catch (bgErr) {
          if (bgErr instanceof BackgroundPausedError) {
            return;
          }
          // Non-fatal background monthly backup check
        }

        if (cancelled) return;
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

        try {
          if (shouldRunExportCanary()) {
            assertForegroundOrPause('Export Canary');
            const latestSnap = snapshotRef.current ?? currentSnapshot;
            const res = await runOpfsExportCanary(latestSnap);
            if (!res.ok && !cancelled) {
              setExportCanaryWarning(
                res.reason || 'Background export canary verification could not read back probe.'
              );
            }
          }
        } catch (canaryErr) {
          if (canaryErr instanceof BackgroundPausedError) {
            return;
          }
          // Non-fatal canary probe check
        }
      } finally {
        backgroundMaintenanceInFlightRef.current = false;
      }
    };

    const scheduleIdleRun = () => {
      if (cancelled) return;
      const win = typeof window !== 'undefined' ? (window as unknown as {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      }) : null;
      if (win && typeof win.requestIdleCallback === 'function') {
        if (idleHandle !== null && typeof win.cancelIdleCallback === 'function') {
          win.cancelIdleCallback(idleHandle);
        }
        idleHandle = win.requestIdleCallback(
          () => {
            idleHandle = null;
            void runBackgroundMaintenance();
          },
          { timeout: 6000 }
        );
      } else {
        if (timeoutHandle !== null) clearTimeout(timeoutHandle);
        timeoutHandle = setTimeout(() => {
          timeoutHandle = null;
          void runBackgroundMaintenance();
        }, 3500);
      }
    };

    scheduleIdleRun();

    const unregisterFreeze = registerFreezeLifecycleListener({
      id: 'workspace-store-idle-maintenance',
      onVisible: () => {
        scheduleIdleRun();
      },
    });

    return () => {
      cancelled = true;
      unregisterFreeze();
      const win = typeof window !== 'undefined' ? (window as unknown as {
        cancelIdleCallback?: (id: number) => void;
      }) : null;
      if (idleHandle !== null && win && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleHandle);
      }
      if (timeoutHandle !== null) clearTimeout(timeoutHandle);
    };
  }, [
    isLoading,
    hasSnapshotReady,
    wipedRecoveryDetected,
    hydrateSnapshotForExport,
    refreshVaultAndArchives,
  ]);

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
    enqueueStoreMutation,
    snapshotRef,
    getAdapter: () => adapterRef.current!,
    deviceId,
    nextEntityRev,
    allocateNextLogicalCounter,
    nowIsoUtc: getAdjustedNowIsoUtc,
    recordOutboxOps,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
    activeSpeciesName,
    setActiveSpeciesName,
  });



  const { updateSpeciesTargetWeightCurve, saveSpeciesMemo, deleteSpeciesProfile } =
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
    recalculateBreedingPostBirthTasks,
    completeBreedingTaskWithOutcome,
    deleteBreeding,
    saveTask,
    downloadOfflineIcsForTasks,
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

  const { addCareLog, commitBenchEntry, deleteCareLog } = useCareLogActions({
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
  });

  const feedAutoPurgeRanRef = useRef<boolean>(false);
  useEffect(() => {
    if (isLoading || !hasSnapshotReady || wipedRecoveryDetected || feedAutoPurgeRanRef.current) {
      return;
    }
    const currentSnapshot = snapshotRef.current;
    if (!currentSnapshot) return;
    const windowDays = normalizeFeedPurgeWindowDays(currentSnapshot.settings.feedTagPurgeWindowDays);
    if (windowDays <= 0) {
      feedAutoPurgeRanRef.current = true;
      return;
    }
    const hasUnpurgedTagPhoto = (currentSnapshot.feedBatches ?? []).some(
      (b) => !b.tagPhotoPurgedAtIso && Boolean(b.tagPhotoThumbnailDataUrl || b.tagPhotoDataUrl)
    );
    if (!hasUnpurgedTagPhoto) {
      feedAutoPurgeRanRef.current = true;
      return;
    }
    const timer = setTimeout(() => {
      if (feedAutoPurgeRanRef.current) return;
      feedAutoPurgeRanRef.current = true;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      void runFeedTagBiosecurityAutoPurge({ silent: true, windowDays });
    }, 2500);
    return () => clearTimeout(timer);
  }, [isLoading, hasSnapshotReady, wipedRecoveryDetected, runFeedTagBiosecurityAutoPurge]);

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
    replaceSnapshot: (snap) => adapterRef.current!.replaceSnapshot(snap),
    replaceSyncOperations: replaceSyncOperationsWithRetention,
    rebuildMaxRevIndex,
    saveConflict: saveSyncConflictInIdb,
  });

  const { dismissSyncConflict } = useSyncConflictDismissal({
    syncConflicts,
    setSyncConflicts,
    saveConflict: saveSyncConflictInIdb,
    nowIsoUtc: getAdjustedNowIsoUtc,
  });





  useEffect(() => {
    void consumeCloudOAuthPkceCallback()
      .then((res) => {
        if (!res.handled) return;
        setCloudSyncState(getCloudSyncClientState());
        if (res.error) {
          setErrorMessage(res.error);
        } else if (res.provider) {
          notify(
            `Connected ${
              res.provider === 'onedrive' ? 'OneDrive AppRoot' : 'Google Drive AppFolder'
            } (memory-only OAuth token).`
          );
        }
      })
      .catch(() => {
        // Non-fatal
      });
    return () => {
      if (cloudBackgroundTimerRef.current !== null) {
        clearTimeout(cloudBackgroundTimerRef.current);
        cloudBackgroundTimerRef.current = null;
      }
    };
  }, [notify]);

  const {
    updateCloudSyncSettings,
    connectCloudSyncAccessToken,
    disconnectCloudSync,
    startCloudSyncPkce,
  } = useCloudSyncActions({ setCloudSyncState, notify });




  const { restoreRollingBackupByKey, deleteRollingIdbBackupByKey } = useRollingBackupActions({
    ...sliceCorePorts,
    wipedRecoveryDetected: Boolean(wipedRecoveryContext?.detected),
    saveSafetyRollingBackup,
    clearPhotoCache: () => clearPhotoCache(photoCacheRef),
    replaceSnapshot: (snap) => adapterRef.current!.replaceSnapshot(snap),
    clearLocalSyncAndBackupReminderState,
    clearWipedRecoveryContext: () => setWipedRecoveryContext(null),
    refreshVaultAndArchives,
    readCommittedSnapshot: () =>
      adapterRef.current!.loadSnapshot({ lightweightPhotos: true }),
  });

  const {
    saveManualOpfsVaultBackup,
    downloadOpfsVaultBackupByKey,
    deleteOpfsVaultBackupByKey,
    restoreOpfsVaultBackup,
    restoreOpfsVaultBackupUnqueued,
  } = useOpfsVaultActions({
    ...sliceCorePorts,
    snapshot,
    wipedRecoveryDetected: Boolean(wipedRecoveryContext?.detected),
    opfsVaultBackups,
    hydrateSnapshotForExport,
    saveSafetyRollingBackup,
    mirrorToNativeVault: (snap) => mirrorSnapshotToNativeVaultIfWrapped(snap, 'manual'),
    replaceSnapshot: (snap) => adapterRef.current!.replaceSnapshot(snap),
    clearPhotoCache: () => clearPhotoCache(photoCacheRef),
    clearLocalSyncAndBackupReminderState,
    clearWipedRecoveryContext: () => setWipedRecoveryContext(null),
    setActiveSpeciesName,
    refreshVaultAndArchives,
    refreshStorageStatus,
    recordBackupExport,
    readCommittedSnapshot: () =>
      adapterRef.current!.loadSnapshot({ lightweightPhotos: true }),
  });

  // =============================================================================================
  // Backups, restores and wipe recovery
  // =============================================================================================


  const {
    offloadAnimalsToOpfsArchive,
    offloadAnimalsToOpfsArchiveInternal,
  } = useOpfsArchiveOffload({
    ...sliceCorePorts,
    loadFreshSnapshot: () =>
      adapterRef.current
        ? adapterRef.current.loadSnapshot({ lightweightPhotos: true })
        : Promise.resolve(snapshotRef.current),
    hydrateSnapshotForExport,
    replaceSnapshot: (snap) => adapterRef.current!.replaceSnapshot(snap),
    clearPhotoCache: () => clearPhotoCache(photoCacheRef),
    selectedAnimalId,
    pedigreeAnimalId,
    clearSelectedAnimal: () => setSelectedAnimalId(null),
    clearPedigreeAnimal: () => setPedigreeAnimalId(null),
  });
  offloadAnimalsRef.current = offloadAnimalsToOpfsArchiveInternal;












  const {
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
  } = useSyncActions({
    ...sliceCorePorts,
    adapterRef,
    snapshot,
    snapshotRef,
    restoreOpfsVaultBackupUnqueued,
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
  });

  useEffect(() => {
    scheduleBackgroundCloudSyncRef.current = scheduleBackgroundCloudSync;
  }, [scheduleBackgroundCloudSync]);

  const applyPlatformImportPreview = useCallback(
    async (
      preview: PlatformImportPreview,
      optimizedPhotos: AnimalPhoto[] = [],
      conflictSelections: ConflictSelectionMap = {}
    ) => {
      return enqueueStoreMutation(async () => {
        const currentSnapshot = snapshotRef.current;
        if (!currentSnapshot) return;

        try {
          invalidateSpeciesSelectorCache();
          const { resolveAnimalsWithConflictChoices } =
            await import('../domain/importers/conflictResolver');
          const resolvedAnimals = resolveAnimalsWithConflictChoices(
            preview.animals,
            currentSnapshot,
            conflictSelections
          );

          let localAdjustedSnapshot = currentSnapshot;
          let incomingSpeciesProfiles = preview.newSpeciesProfiles;
          if (preview.newSpeciesProfiles.length > 0) {
            const ts = getAdjustedNowIsoUtc();
            const offset = preview.newSpeciesProfiles.length;
            incomingSpeciesProfiles = preview.newSpeciesProfiles.map((sp, idx) => ({
              ...sp,
              sortOrder: idx,
              updatedAt: ts,
            }));
            localAdjustedSnapshot = {
              ...currentSnapshot,
              speciesProfiles: currentSnapshot.speciesProfiles.map((sp, idx) => ({
                ...sp,
                sortOrder: idx + offset,
              })),
            };
          }

          const incoming: WorkspaceSnapshot = {
            settings: localAdjustedSnapshot.settings,
            speciesProfiles: incomingSpeciesProfiles,
            animals: resolvedAnimals,
            animalPhotos: optimizedPhotos,
            cages: preview.cages,
            breedings: preview.breedings,
            tasks: preview.tasks,
            careLogs: preview.careLogs,
            shows: preview.shows,
            feedBatches: [],
            feedAllocations: [],
            ledgerEntries: [],
            processingLogs: [],
            youthProjectBooks: [],
            clientContacts: [],
            waitlistEntries: [],
            animalReservations: [],
            woolHarvests: [],
            mileageLogs: [],
            journalEntries: [],
            judgeClubs: [],
            judgeAssignments: [],
            judgeExpenses: [],
          };
          const { mergeWorkspaceSnapshots } = await import('../domain/syncAndExports');
          const merged = mergeWorkspaceSnapshots(localAdjustedSnapshot, incoming);
          const importedIds = new Set(resolvedAnimals.map((a) => a.id));
          const flagRes = applyImportConflictAttentionFlags(merged.snapshot.animals, importedIds);
          const finalSnapshot: WorkspaceSnapshot = {
            ...merged.snapshot,
            animals: flagRes.animals,
          };
          await adapterRef.current!.replaceSnapshot(finalSnapshot);
          await reloadFromAdapter();
          if (flagRes.alertMessage) {
            const spNames = Array.from(
              new Set(
                flagRes.animals
                  .filter((a) => flagRes.conflictedAnimalIds.includes(a.id))
                  .map((a) => a.species)
              )
            );
            setImportConflictAlert({
              message: flagRes.alertMessage,
              speciesNames: spNames,
              conflictedCount: flagRes.conflictedAnimalIds.length,
            });
            logDiagnosticEvent({
              level: 'warn',
              category: 'storage',
              message: `${preview.platformName} import conflict alert: ${flagRes.alertMessage}`,
            });
          }
          if (preview.speciesDetected.length === 1) {
            setActiveSpeciesName(preview.speciesDetected[0]);
          } else if (preview.newSpeciesProfiles.length > 0) {
            setActiveSpeciesName(preview.newSpeciesProfiles[0].name);
          }
          const origPhotoBytes = optimizedPhotos.reduce((acc, p) => acc + p.originalBytes, 0);
          const storedPhotoBytes = optimizedPhotos.reduce((acc, p) => acc + p.storedBytes, 0);
          const photoSummary =
            optimizedPhotos.length > 0
              ? `, ${optimizedPhotos.length} optimized photos (${formatByteSizePure(
                  origPhotoBytes
                )} → ${formatByteSizePure(storedPhotoBytes)})`
              : '';
          const newSpSummary =
            preview.newSpeciesProfiles.length > 0
              ? `, +${preview.newSpeciesProfiles.length} custom species (${preview.newSpeciesProfiles
                  .map((s) => s.name)
                  .join(', ')})`
              : '';
          notify(
            `${preview.platformName} import complete: ${resolvedAnimals.length} animals (${preview.parentLinksResolved} parent links), ${preview.breedings.length} breedings, ${preview.careLogs.length} logs${photoSummary}${newSpSummary}.${
              flagRes.alertMessage ? ` ${flagRes.alertMessage}` : ''
            }`
          );
        } catch (err) {
          reportPersistenceFailure(`import ${preview.platformName} data`, err);
          throw err;
        }
      });
    },
    [enqueueStoreMutation, reloadFromAdapter, notify, reportPersistenceFailure]
  );

  const exportSqliteBytes = useCallback(async () => {
    await writeQueueRef.current.catch(() => undefined);
    const adapter = adapterRef.current!;
    const bytes = await adapter.exportRawSqliteBytes();
    const liveAnimalCount = snapshotRef.current?.animals.length ?? 0;
    if (bytes && liveAnimalCount > 0 && adapter.inspectRawSqliteBytes) {
      const inspected = await adapter.inspectRawSqliteBytes(bytes, { lightweightPhotos: true });
      if (inspected.animals.length === 0) {
        throw new Error(
          `Blocked empty SQLite export: serialized database has 0 animals while ${liveAnimalCount} animal(s) are loaded in memory. Please wait for pending saves or export a JSON backup.`
        );
      }
    }
    return bytes;
  }, []);

  const inspectSqliteRestoreBytes = useCallback(
    async (bytes: Uint8Array, fileName = 'backup.sqlite'): Promise<PreRestoreArchiveInspection> => {
      const adapter = adapterRef.current!;
      if (!adapter.inspectRawSqliteBytes) {
        throw new Error('SQLite inspection is unavailable in this browser.');
      }
      const incomingSnap = await adapter.inspectRawSqliteBytes(bytes, { lightweightPhotos: true });
      const baseSnap = snapshotRef.current ?? snapshot ?? incomingSnap;
      const { inspectSnapshotBeforeRestorePure } = await import('../domain/archiveInspector');
      return inspectSnapshotBeforeRestorePure(incomingSnap, baseSnap, {
        fileName,
        sourceFormat: 'sqlite',
      });
    },
    [snapshot]
  );

  const importSqliteBytes = useCallback(
    async (bytes: Uint8Array) => {
      return enqueueStoreMutation(async () => {
        const currentSnapshot = snapshotRef.current;
        try {
          invalidateSpeciesSelectorCache();
          if (currentSnapshot && currentSnapshot.animals.length > 0) {
            await saveSafetyRollingBackup(currentSnapshot, 'Pre-SQLite-import safety snapshot');
          }
          clearPhotoCache(photoCacheRef);
          const snap = await adapterRef.current!.importRawSqliteBytes(bytes, {
            lightweightPhotos: true,
          });
          if (snap.settings.lastBackupMeta || snap.settings.backupReminderSnoozedUntilMs) {
            const cleanedSettings = {
              ...snap.settings,
              lastBackupMeta: undefined,
              backupReminderSnoozedUntilMs: undefined,
            };
            await adapterRef.current!.saveSettings(cleanedSettings);
            snap.settings = cleanedSettings;
          }
          await clearLocalSyncAndBackupReminderState();
          snapshotRef.current = snap;
          setSnapshot(snap);
          setWipedRecoveryContext(null);
          void refreshStorageStatus();
          void refreshVaultAndArchives();
          notify(
            `Loaded SQLite database (${snap.animals.length} animals, ${(snap.animalPhotos ?? []).length} photos).`
          );
        } catch (err) {
          reportPersistenceFailure('load SQLite database file', err);
          throw err;
        }
      });
    },
    [
      enqueueStoreMutation,
      saveSafetyRollingBackup,
      clearLocalSyncAndBackupReminderState,
      refreshStorageStatus,
      refreshVaultAndArchives,
      notify,
      reportPersistenceFailure,
    ]
  );

  // =============================================================================================
  // Photo footprint, health diagnostics and database reset
  // =============================================================================================

  const analyzePhotoStorageFootprint = useCallback(
    async (presetId?: ImageOptimizationPresetId): Promise<PhotoStorageFootprintReport | null> => {
      const base = snapshotRef.current ?? snapshot;
      if (!base) return null;
      const missingIds = (base.animalPhotos ?? [])
        .filter((p) => !p.dataUrl && (!p.storedBytes || p.storedBytes <= 0))
        .map((p) => p.id);
      let scanSnapshot = base;
      if (missingIds.length > 0 && adapterRef.current?.loadAnimalPhotoDataUrlsBatch) {
        const fetched = await adapterRef.current.loadAnimalPhotoDataUrlsBatch(missingIds);
        scanSnapshot = {
          ...base,
          animalPhotos: (base.animalPhotos ?? []).map((p) =>
            !p.dataUrl && fetched[p.id] ? { ...p, dataUrl: fetched[p.id] } : p
          ),
        };
      }
      const { analyzePhotoStorageFootprintPure } = await import('../domain/photoMaintenance');
      return analyzePhotoStorageFootprintPure(
        scanSnapshot,
        presetId ?? scanSnapshot.settings.imageOptimizationPreset
      );
    },
    [snapshot]
  );

  const pruneOrphanAnimalPhotos = useCallback(async (): Promise<{
    removedCount: number;
    reclaimedBytes: number;
  }> => {
    return enqueueStoreMutation(async () => {
      const base = snapshotRef.current ?? snapshot;
      if (!base) return { removedCount: 0, reclaimedBytes: 0 };
      const { removeOrphanPhotosFromSnapshotPure } = await import('../domain/photoMaintenance');
      const preCheck = removeOrphanPhotosFromSnapshotPure(base);
      if (preCheck.removedCount === 0) {
        notify('Photo check finished — zero orphan attachments found.');
        return { removedCount: 0, reclaimedBytes: 0 };
      }
      const hydrated = await hydrateSnapshotForExport(base);
      const res = removeOrphanPhotosFromSnapshotPure(hydrated);
      if (res.removedCount === 0) {
        notify('Photo check finished — zero orphan attachments found.');
        return { removedCount: 0, reclaimedBytes: 0 };
      }
      await saveSafetyRollingBackup(hydrated, 'Pre-orphan-photo-prune safety snapshot');
      await adapterRef.current!.replaceSnapshot(res.nextSnapshot);
      for (const id of res.removedPhotoIds) {
        forgetPhoto(photoCacheRef, id);
      }
      await reloadFromAdapter();
      void refreshStorageStatus();
      notify(
        `Removed ${res.removedCount} orphan photo(s), reclaiming ${formatByteSizePure(res.reclaimedBytes)}.`
      );
      return { removedCount: res.removedCount, reclaimedBytes: res.reclaimedBytes };
    });
  }, [snapshot, enqueueStoreMutation, hydrateSnapshotForExport, saveSafetyRollingBackup, reloadFromAdapter, refreshStorageStatus, notify]);

  const reoptimizeOversizedAnimalPhotos = useCallback(
    async (
      presetId?: ImageOptimizationPresetId
    ): Promise<{ updatedCount: number; oversizedFound: number; reclaimedBytes: number }> => {
      return enqueueStoreMutation(async () => {
        const base = snapshotRef.current ?? snapshot;
        if (!base) return { updatedCount: 0, oversizedFound: 0, reclaimedBytes: 0 };
        const targetPreset = presetId ?? base.settings.imageOptimizationPreset ?? 'balanced';
        const [{ analyzePhotoStorageFootprintPure }, { reoptimizeAnimalPhotoRecord }] =
          await Promise.all([
            import('../domain/photoMaintenance'),
            import('../storage/webImageOptimizer'),
          ]);
        const preReport = analyzePhotoStorageFootprintPure(base, targetPreset);
        if (preReport.oversizedPhotoIds.length === 0) {
          notify('All animal photos already fit cleanly inside the active optimization preset.');
          return { updatedCount: 0, oversizedFound: 0, reclaimedBytes: 0 };
        }
        const hydrated = await hydrateSnapshotForExport(base);
        const report = analyzePhotoStorageFootprintPure(hydrated, targetPreset);
        if (report.oversizedPhotoIds.length === 0) {
          notify('All animal photos already fit cleanly inside the active optimization preset.');
          return { updatedCount: 0, oversizedFound: 0, reclaimedBytes: 0 };
        }
        const oversizedSet = new Set(report.oversizedPhotoIds);
        const updatedPhotos: AnimalPhoto[] = [];
        let reclaimedBytes = 0;

        for (const photo of hydrated.animalPhotos ?? []) {
          if (!oversizedSet.has(photo.id)) continue;
          const res = await reoptimizeAnimalPhotoRecord(photo, targetPreset);
          if (res.updated && res.reclaimedBytes > 0) {
            const rev = nextEntityRev(photo.id, photo._rev);
            const nextRec: AnimalPhoto = {
              ...res.photo,
              _rev: rev,
              updatedAt: getAdjustedNowIsoUtc(),
            };
            updatedPhotos.push(nextRec);
            reclaimedBytes += res.reclaimedBytes;
          }
        }

        if (updatedPhotos.length === 0) {
          notify('Checked oversized photos — existing encodings are already smaller than re-encoding.');
          return {
            updatedCount: 0,
            oversizedFound: report.oversizedPhotoIds.length,
            reclaimedBytes: 0,
          };
        }

        await saveSafetyRollingBackup(hydrated, 'Pre-photo-reoptimization safety snapshot');
        await adapterRef.current!.saveAnimalPhotosBatch(updatedPhotos);
        for (const p of updatedPhotos) {
          rememberPhoto(photoCacheRef, p.id, p.dataUrl);
        }
        await reloadFromAdapter();
        void refreshStorageStatus();
        notify(
          `Re-optimized ${updatedPhotos.length} oversized photo(s), reclaiming ${formatByteSizePure(reclaimedBytes)}.`
        );
        return {
          updatedCount: updatedPhotos.length,
          oversizedFound: report.oversizedPhotoIds.length,
          reclaimedBytes,
        };
      });
    },
    [snapshot, enqueueStoreMutation, hydrateSnapshotForExport, nextEntityRev, saveSafetyRollingBackup, reloadFromAdapter, refreshStorageStatus, notify]
  );

  const pruneFullResPhotoPayloadsKeepingThumbnails = useCallback(async (): Promise<{
    prunedCount: number;
    reclaimedBytes: number;
  }> => {
    return enqueueStoreMutation(async () => {
      const base = snapshotRef.current ?? snapshot;
      if (!base) return { prunedCount: 0, reclaimedBytes: 0 };
      const {
        analyzePhotoStorageFootprintPure,
        pruneFullResPayloadsFromSnapshotPure,
      } = await import('../domain/photoMaintenance');
      const preReport = analyzePhotoStorageFootprintPure(base);
      if (preReport.fullResPrunableIds.length === 0) {
        notify('No full-resolution photo payloads needed compacting.');
        return { prunedCount: 0, reclaimedBytes: 0 };
      }
      const hydrated = await hydrateSnapshotForExport(base);
      const res = pruneFullResPayloadsFromSnapshotPure(
        hydrated,
        undefined,
        getAdjustedNowIsoUtc()
      );
      if (res.prunedCount === 0) {
        notify('No full-resolution photo payloads needed compacting.');
        return { prunedCount: 0, reclaimedBytes: 0 };
      }
      await saveSafetyRollingBackup(hydrated, 'Pre-fullres-photo-prune safety snapshot');
      await adapterRef.current!.saveAnimalPhotosBatch(res.updatedPhotos);
      for (const p of res.updatedPhotos) {
        forgetPhoto(photoCacheRef, p.id);
      }
      await reloadFromAdapter();
      void refreshStorageStatus();
      notify(
        `Compacted ${res.prunedCount} photo(s) to lightweight thumbnails, reclaiming ${formatByteSizePure(res.reclaimedBytes)}.`
      );
      return { prunedCount: res.prunedCount, reclaimedBytes: res.reclaimedBytes };
    });
  }, [snapshot, enqueueStoreMutation, hydrateSnapshotForExport, saveSafetyRollingBackup, reloadFromAdapter, refreshStorageStatus, notify]);

  const scanDatabaseHealth = useCallback((): HealthReport | null => {
    if (!snapshot) return null;
    return analyzeWorkspaceDataHealth(snapshot);
  }, [snapshot]);

  const runHealthCheckAndRepair = useCallback(async (): Promise<HealthRepairResult | null> => {
    return enqueueStoreMutation(async () => {
      const currentSnapshot = snapshotRef.current;
      if (!currentSnapshot) return null;
      try {
        await saveSafetyRollingBackup(currentSnapshot);
        const result = repairWorkspaceDataHealth(currentSnapshot);
        if (result.repairsApplied.length > 0) {
          await adapterRef.current!.replaceSnapshot(result.nextSnapshot);
          await reloadFromAdapter();
          logDiagnosticEvent({
            level: 'info',
            category: 'storage',
            message: `Database self-repair completed (${result.repairsApplied.length} repair(s) applied, 0 records deleted)`,
            details: result.repairsApplied,
          });
          notify(
            `Database health repair complete (${result.repairsApplied.length} fix(es) applied safely with zero data loss).`
          );
        } else {
          notify('Database health scan finished — no structural issues needed repair.');
        }
        return result;
      } catch (err) {
        reportPersistenceFailure('repair database health', err);
        throw err;
      }
    });
  }, [enqueueStoreMutation, saveSafetyRollingBackup, reloadFromAdapter, notify, reportPersistenceFailure]);

  const resetDatabaseConnection = useCallback(async () => {
    return enqueueStoreMutation(async () => {
      try {
        const adapter = adapterRef.current!;
        clearPhotoCache(photoCacheRef);
        const fresh = adapter.resetConnection
          ? await adapter.resetConnection({ lightweightPhotos: true })
          : await adapter.initialize({ lightweightPhotos: true });
        snapshotRef.current = fresh;
        setSnapshot(fresh);
        void refreshStorageStatus();
        logDiagnosticEvent({
          level: 'info',
          category: 'storage',
          message: `Reset local database connection (${adapter.engineName}: ${fresh.animals.length} animals intact)`,
        });
        notify(
          `Local database connection reset (${fresh.animals.length} animals & ${
            (fresh.animalPhotos ?? []).length
          } photos intact).`
        );
      } catch (err) {
        reportPersistenceFailure('reset database connection', err);
      }
    });
  }, [enqueueStoreMutation, refreshStorageStatus, notify, reportPersistenceFailure]);

  const purgeCorruptedCachesAndRecover = useCallback(
    async (options: { downloadBackupFirst: boolean; rebuildLocalDb: boolean }) => {
      return enqueueStoreMutation(async () => {
        const currentSnapshot = snapshotRef.current;
        const adapter = adapterRef.current!;
        let backupFilename: string | null = null;

        if (options.downloadBackupFirst && currentSnapshot) {
          try {
            const hydrated = await hydrateSnapshotForExport(currentSnapshot);
            const [{ buildCompleteBackupZipToOpfsTmpOffThread }, { formatTimestampedBackupSlug }] =
              await Promise.all([
                import('../storage/offThreadWorkerClient'),
                import('../domain/syncAndExports'),
              ]);
            const zip = await buildCompleteBackupZipToOpfsTmpOffThread(hydrated);
            backupFilename = `pedigree-recovery-backup-${formatTimestampedBackupSlug()}.zip`;
            await downloadTempOpfsExport(backupFilename, zip, 'application/zip');
          } catch (err) {
            logDiagnosticEvent({
              level: 'error',
              category: isMemoryLikeError(err) ? 'memory' : 'storage',
              message: 'Pre-recovery backup download failed before cache purge',
              error: err,
            });
          }
        }

        const { cachesCleared, serviceWorkersUnregistered } = await purgeStaleBrowserCaches();

        clearPhotoCache(photoCacheRef);
        const fresh =
          options.rebuildLocalDb && adapter.rebuildCleanDatabase
            ? await adapter.rebuildCleanDatabase({ lightweightPhotos: true })
            : adapter.resetConnection
            ? await adapter.resetConnection({ lightweightPhotos: true })
            : await adapter.initialize({ lightweightPhotos: true });

        snapshotRef.current = fresh;
        setSnapshot(fresh);
        if (options.rebuildLocalDb) {
          setSelectedAnimalId(null);
          setPedigreeAnimalId(null);
        }
        void refreshStorageStatus();

        logDiagnosticEvent({
          level: 'info',
          category: 'storage',
          message: `Cache recovery executed (cachesCleared=${cachesCleared}, swUnregistered=${serviceWorkersUnregistered}, rebuildDb=${options.rebuildLocalDb}, backup="${
            backupFilename || 'none'
          }")`,
        });

        const backupNote = backupFilename ? ` Retained backup: ${backupFilename}.` : '';
        notify(
          options.rebuildLocalDb
            ? `Purged caches (${cachesCleared}) and rebuilt local DB cleanly.${backupNote} You can re-import your backup anytime via Restore (.ZIP).`
            : `Purged ${cachesCleared} browser cache(s) & ${serviceWorkersUnregistered} service worker(s) and reset DB connection (${fresh.animals.length} animals intact).${backupNote}`
        );
        return { cachesCleared, serviceWorkersUnregistered, backupFilename };
      });
    },
    [enqueueStoreMutation, hydrateSnapshotForExport, refreshStorageStatus, notify]
  );

  // =============================================================================================
  // Pedigree generation controls
  // =============================================================================================

  const handleSetPedigreeGenerations = useCallback(
    (gen: PedigreeGenerationDepth) => {
      setPedigreeGenerations(gen);
      if (snapshot && gen <= 6) {
        const persistedDepth = normalizeDefaultPedigreeGenerations(gen);
        if (snapshot.settings.defaultGenerations !== persistedDepth) {
          void updateSettings({ defaultGenerations: persistedDepth }, { silent: true });
        }
      }
    },
    [snapshot, updateSettings]
  );

  // =============================================================================================
  // Public surface: the 200-key contract consumed through the store context
  // =============================================================================================

  const storeNoticeActions = useMemo(
    () => createStoreNoticeActions({ setStatusMessage, setErrorMessage, setImportConflictAlert }),
    [setStatusMessage, setErrorMessage, setImportConflictAlert]
  );
  const locateConflictsInHerd = useMemo(
    () =>
      createLocateConflictsInHerd({
        setActiveSpeciesName,
        clearSelectedAnimal: () => setSelectedAnimalId(null),
        requestHerdConflictView: () => setRequestedHerdConflictNonce((n) => n + 1),
        navigateToHerd: () => setRoute('herd'),
      }),
    [setActiveSpeciesName, setRequestedHerdConflictNonce, setRoute]
  );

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
    setRoute,
    selectSpeciesWorkspace,
    selectedAnimalId,
    setSelectedAnimalId,
    pedigreeAnimalId,
    setPedigreeAnimalId,
    pedigreeGenerations,
    setPedigreeGenerations: handleSetPedigreeGenerations,
    statusMessage,
    clearStatusMessage: storeNoticeActions.clearStatusMessage,
    errorMessage,
    clearErrorMessage: storeNoticeActions.clearErrorMessage,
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
    archivedHerdBundles,
    refreshVaultAndArchives,
    saveManualOpfsVaultBackup,
    createAndVerifyPreUpgradeBackup,
    restoreOpfsVaultBackup,
    downloadOpfsVaultBackupByKey,
    deleteOpfsVaultBackupByKey,
    deleteRollingIdbBackupByKey,
    offloadAnimalsToOpfsArchive,
    restoreArchivedHerdBundle,
    downloadArchivedHerdBundle,
    deleteArchivedHerdBundle,
    wipedRecoveryContext,
    restoreLatestOpfsOnWipedRecovery,
    startFreshAfterWipedRecovery,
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
      setRoute('breeding');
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
    addCareLog,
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
