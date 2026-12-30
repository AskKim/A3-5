/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The memory of the main store: the values every screen reads and the setters that change them.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Store shell state, refs and the memory-pressure effect, split by job out of `useWorkspaceStore`.
 *
 * The adapter creation stays in `useWorkspaceStore` because the active-adapter registry has exactly
 * one writer there; this hook receives the adapter ref and owns every state slot and ref the
 * wiring and the contract literal read.
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from 'react';
import {
  Animal,
  WorkspaceSnapshot,
  PedigreeGenerationDepth,
} from '../../domain/models';
import { PEDIGREE_PREVIEW_DEFAULT_GENERATIONS } from '../../domain/pedigreeDepthRules';
import { LastBackupMeta } from '../../domain/backupStatus';
import type {
  ColdStoreIndexEntry,
  VaultBackupMetadata,
} from '../../domain/backupVault';
import { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import type { GoogleCalendarOption } from '../../app/pedigreeCalendarClient';
import type { PendingGoogleCalendarSync } from '@askkim/pedigree-calendar/calendarExport';
import {
  BackupSyncStatus,
  getOrCreateLocalDeviceId,
} from '../../storage/localSyncChannels';
import {
  CloudSyncClientState,
  getCloudSyncClientState,
} from '../../storage/cloudAppFolderSyncClientState';
import { StorageAdapter } from '../../storage/storageAdapter';
import {
  IOS_STORAGE_BRIDGE_MISSING_MESSAGE,
  isStorageFullBannerDismissed,
  readIosStorageBridgeMissingKnown,
  readStorageFullKnown,
  RollingBackupMeta,
  STORAGE_FULL_BANNER_MESSAGE,
  StorageProtectionStatus,
  useConnectivityStatus,
} from '../../storage/storageProtection';
import {
  isOpfsSupported,
  OpfsPruneSyncWarning,
  readOpfsPruneSyncWarning,
  WipedStorageRecoveryContext,
} from '../../storage/opfsStorage';
import {
  clearPhotoCache,
  usePhotoCache,
} from './usePhotoCache';
import {
  readStoredLastBackupMeta,
  readStoredSnoozedUntilMs,
} from './backupReminder';
import type { WorkspaceRoute } from './workspaceRoutes';

/** Non-standard Chromium heap metrics exposed at runtime by `performance.memory`. */
interface PerformanceMemory {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
}

export function useWorkspaceStoreState(
  adapterRef: MutableRefObject<StorageAdapter | null>
) {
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

  return {
    pedigreeAncestorCacheRef,
    loadedPedigreeArchiveKeysRef,
    snapshotRef,
    writeQueueRef,
    reloadFromAdapterSilentlyRef,
    backgroundMaintenanceInFlightRef,
    offloadAnimalsRef,
    clockSkewMs,
    deviceId,
    isLoading,
    setIsLoading,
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
    statusMessageId,
    setStatusMessage,
    errorMessage,
    setErrorMessage,
    startupSchemaNotice,
    setStartupSchemaNotice,
    schemaNoticeDismissed,
    setSchemaNoticeDismissed,
    importConflictAlert,
    setImportConflictAlert,
    requestedHerdConflictNonce,
    setRequestedHerdConflictNonce,
    storageStatus,
    setStorageStatus,
    syncOperations,
    setSyncOperations,
    syncOperationsRef,
    syncConflicts,
    setSyncConflicts,
    syncConflictsRef,
    openAddSpeciesInSettings,
    setOpenAddSpeciesInSettings,
    localLastBackupMeta,
    setLocalLastBackupMeta,
    localSnoozedUntilMs,
    setLocalSnoozedUntilMs,
    opfsSupported,
    opfsVaultBackups,
    setOpfsVaultBackups,
    rollingBackups,
    setRollingBackups,
    coldStoreBundles,
    setColdStoreBundles,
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
  };
}
