/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The store's read side: export helpers, restore order, pedigree lookup and snapshot reloads.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Backup export, restore ports, pedigree lookup and snapshot reload wiring, split by job out of
 * `useWorkspaceStore`. Hook order is unchanged: `useBackupExports`, the restore-port memo,
 * `usePedigreeLookup`, `useSnapshotReload`, then the silent-reload ref update.
 */
import {
  useMemo,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from 'react';
import type { IPlatformBridge } from '@engine/bridge/index';
import { requireAdapter } from '../../domain/models/helpers';
import type { Animal, PedigreeGenerationDepth, WorkspaceSnapshot } from '../../domain/models';
import type { LastBackupMeta } from '../../domain/backupStatus';
import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import type { BoundedPhotoDataCache } from '../../storage/photoHydration';
import type { StorageAdapter } from '../../storage/storageAdapter';
import type { WipedStorageRecoveryContext } from '../../storage/opfsStorage';
import type { WorkspaceRoute } from './workspaceRoutes';
import { clearPhotoCache } from './usePhotoCache';
import { useBackupExports } from './useBackupExports';
import { usePedigreeLookup } from './usePedigreeLookup';
import { useSnapshotReload } from './useSnapshotReload';
import { createSliceRestorePorts, type SliceRestorePorts } from './slicePorts';

export interface UseWorkspaceStoreDataAccessDeps {
  snapshot: WorkspaceSnapshot | null;
  localLastBackupMeta: LastBackupMeta | null;
  localSnoozedUntilMs: number;
  route: WorkspaceRoute;
  clockSkewMs: number | null;
  writeQueueRef: MutableRefObject<Promise<unknown>>;
  snapshotRef: MutableRefObject<WorkspaceSnapshot | null>;
  adapterRef: MutableRefObject<StorageAdapter | null>;
  photoCacheRef: MutableRefObject<BoundedPhotoDataCache>;
  activeBridge: IPlatformBridge;
  refreshVaultAndColdStore: () => Promise<void>;
  wipedRecoveryContext: WipedStorageRecoveryContext | null;
  setWipedRecoveryContext: Dispatch<SetStateAction<WipedStorageRecoveryContext | null>>;
  activeSpeciesNameRef: MutableRefObject<string>;
  setActiveSpeciesName: Dispatch<SetStateAction<string>>;
  selectedAnimalId: string | null;
  pedigreeAnimalId: string | null;
  highlightedTaskId: string | null;
  activeSpeciesName: string;
  clearLocalSyncAndBackupReminderState: () => Promise<void>;
  reloadFromAdapterSilentlyRef: MutableRefObject<() => Promise<void>>;
  pedigreeAncestorCacheRef: MutableRefObject<Map<string, Animal>>;
  loadedPedigreeArchiveKeysRef: MutableRefObject<Set<string>>;
  isLoading: boolean;
  syncOperationsRef: MutableRefObject<SyncOperation[]>;
  syncConflictsRef: MutableRefObject<SyncConflictEntry[]>;
  syncOperationsHydratedRef: MutableRefObject<boolean>;
  setSnapshot: Dispatch<SetStateAction<WorkspaceSnapshot | null>>;
  setPedigreeGenerations: Dispatch<SetStateAction<PedigreeGenerationDepth>>;
  setSyncOperations: Dispatch<SetStateAction<SyncOperation[]>>;
  setSyncConflicts: Dispatch<SetStateAction<SyncConflictEntry[]>>;
  setSelectedAnimalId: Dispatch<SetStateAction<string | null>>;
  setPedigreeAnimalId: Dispatch<SetStateAction<string | null>>;
  setHighlightedTaskId: Dispatch<SetStateAction<string | null>>;
  rebuildMaxRevIndex: (ops: SyncOperation[]) => void;
  refreshStorageStatus: () => unknown;
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  notify: (message: string) => void;
}

export function useWorkspaceStoreDataAccess(deps: UseWorkspaceStoreDataAccessDeps) {
  const {
    snapshot,
    localLastBackupMeta,
    localSnoozedUntilMs,
    route,
    clockSkewMs,
    writeQueueRef,
    snapshotRef,
    adapterRef,
    photoCacheRef,
    activeBridge,
    refreshVaultAndColdStore,
    wipedRecoveryContext,
    setWipedRecoveryContext,
    activeSpeciesNameRef,
    setActiveSpeciesName,
    selectedAnimalId,
    pedigreeAnimalId,
    highlightedTaskId,
    activeSpeciesName,
    clearLocalSyncAndBackupReminderState,
    reloadFromAdapterSilentlyRef,
    pedigreeAncestorCacheRef,
    loadedPedigreeArchiveKeysRef,
    isLoading,
    syncOperationsRef,
    syncConflictsRef,
    syncOperationsHydratedRef,
    setSnapshot,
    setPedigreeGenerations,
    setSyncOperations,
    setSyncConflicts,
    setSelectedAnimalId,
    setPedigreeAnimalId,
    setHighlightedTaskId,
    rebuildMaxRevIndex,
    refreshStorageStatus,
    enqueueStoreMutation,
    notify,
  } = deps;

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

  return {
    backupStatus,
    hydrateSnapshotForExport,
    mirrorSnapshotToNativeVaultIfWrapped,
    saveSafetyRollingBackup,
    restorePorts,
    loadPedigreeNeighborhood,
    checkPedigreeBranchesHaveAncestors,
    reloadFromAdapter,
    reloadFromAdapterSilently,
  };
}
