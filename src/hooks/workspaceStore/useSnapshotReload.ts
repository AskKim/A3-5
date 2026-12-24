/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the open barn in step with the database. There is a full reload, a
 * quiet reload when another tab saves, and the tidy-up that runs when the tab is hidden or shown:
 * full-size photos and ancestor lookups are dropped while hidden, and any write another tab made
 * meanwhile is picked up on the way back.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Snapshot reload slice (Q7), extracted from `useWorkspaceStore`.
 *
 * Three rules live here:
 * 1. The full reload (`reloadFromAdapter`) is the slice-core `reloadFromAdapter` port: every slice
 *    that mutates through the adapter reloads through this one function, so the store must build
 *    this hook before `sliceCorePorts` and pass the returned callback into it.
 * 2. The silent reload is the cross-tab and freeze-resume path. It re-reads the snapshot, outbox and
 *    conflicts in one `Promise.all`, drops photo and ancestor caches, rebuilds the revision index and
 *    then drops selections whose animal, chore or species no longer exists — never before, so a
 *    transient read cannot clear the user's place.
 * 3. Both reload paths are serialized through `enqueueStoreMutation` by their callers; nothing here
 *    writes to the adapter, so a reload can never race a save.
 */

import { ADAPTER_NOT_READY_MESSAGE } from '../../domain/models/helpers';
import {
  useCallback,
  useEffect,
  useRef,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from 'react';
import {
  isSameSpecies,
  type Animal,
  type PedigreeGenerationDepth,
  type WorkspaceSnapshot,
} from '../../domain/models';
import { resolveOpeningPreviewGenerations } from '../../domain/pedigreeDepthRules';
import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import { registerFreezeLifecycleListener } from '../../storage/backgroundFreezeCoordinator';
import {
  loadAllSyncConflictsFromIdb,
  loadAllSyncOperationsFromIdb,
  reloadAfterFactoryWipe,
  subscribeCrossTabDbCommits,
} from '../../storage/localSyncChannels';
import {
  markPriorUseSentinelFromSnapshot,
  type WipedStorageRecoveryContext,
} from '../../storage/opfsStorage';
import type { BoundedPhotoDataCache } from '../../storage/photoHydration';
import type { StorageAdapter } from '../../storage/storageAdapter';
import { clearPhotoCache } from './usePhotoCache';
import { subscribeDatabaseChange } from '../../storage/databaseChange';
import { applySnapshotWritePatch, type SnapshotWritePatch } from './snapshotWritePatch';

/** The four pieces of selection a reload has to re-validate against the fresh snapshot. */
interface ReloadSelections {
  selectedAnimalId: string | null;
  pedigreeAnimalId: string | null;
  highlightedTaskId: string | null;
  activeSpeciesName: string;
}

export interface SnapshotReloadDeps {
  isLoading: boolean;
  adapterRef: MutableRefObject<StorageAdapter | null>;
  snapshotRef: MutableRefObject<WorkspaceSnapshot | null>;
  photoCacheRef: MutableRefObject<BoundedPhotoDataCache>;
  pedigreeAncestorCacheRef: MutableRefObject<Map<string, Animal>>;
  loadedPedigreeArchiveKeysRef: MutableRefObject<Set<string>>;
  syncOperationsRef: MutableRefObject<SyncOperation[]>;
  syncConflictsRef: MutableRefObject<SyncConflictEntry[]>;
  syncOperationsHydratedRef: MutableRefObject<boolean>;
  snapshot: WorkspaceSnapshot | null;
  wipedRecoveryContext: WipedStorageRecoveryContext | null;
  setSnapshot: Dispatch<SetStateAction<WorkspaceSnapshot | null>>;
  setPedigreeGenerations: Dispatch<SetStateAction<PedigreeGenerationDepth>>;
  setSyncOperations: Dispatch<SetStateAction<SyncOperation[]>>;
  setSyncConflicts: Dispatch<SetStateAction<SyncConflictEntry[]>>;
  setSelectedAnimalId: Dispatch<SetStateAction<string | null>>;
  setPedigreeAnimalId: Dispatch<SetStateAction<string | null>>;
  setHighlightedTaskId: Dispatch<SetStateAction<string | null>>;
  setActiveSpeciesName: Dispatch<SetStateAction<string>>;
  rebuildMaxRevIndex: (ops: SyncOperation[]) => void;
  refreshStorageStatus: () => unknown;
  refreshVaultAndColdStore: () => Promise<void>;
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  notify: (message: string) => void;
}

interface SnapshotReload {
  reloadFromAdapter: (patch?: SnapshotWritePatch) => Promise<void>;
  reloadFromAdapterSilently: () => Promise<void>;
}

/** A selection survives only while its record still exists; a deleted record must not stay open. */
export function retainIfPresent(id: string | null, ids: ReadonlySet<string>): string | null {
  return id && !ids.has(id) ? null : id;
}

/**
 * Keep the current species when the fresh snapshot still has it (matching ignores case and padding),
 * otherwise open the first profile, then the default species. A species deleted on another device
 * must not leave the herd screens filtered to nothing.
 */
export function reconcileActiveSpecies(fresh: WorkspaceSnapshot, prev: string): string {
  if (fresh.speciesProfiles.some((sp) => isSameSpecies(sp.name, prev))) {
    return prev;
  }
  return fresh.speciesProfiles[0]?.name || fresh.settings.defaultSpecies || prev;
}

/** All four re-validations in one pure step, for the tests and for readers of the rule. */
export function reconcileReloadSelections(
  fresh: WorkspaceSnapshot,
  current: ReloadSelections
): ReloadSelections {
  const animalIds = new Set(fresh.animals.map((a) => a.id));
  const taskIds = new Set(fresh.tasks.map((t) => t.id));
  return {
    selectedAnimalId: retainIfPresent(current.selectedAnimalId, animalIds),
    pedigreeAnimalId: retainIfPresent(current.pedigreeAnimalId, animalIds),
    highlightedTaskId: retainIfPresent(current.highlightedTaskId, taskIds),
    activeSpeciesName: reconcileActiveSpecies(fresh, current.activeSpeciesName),
  };
}

export async function syncStaleAndReload(
  adapter: { syncFromPersistedStorageIfStale?: () => Promise<boolean> },
  reload: () => Promise<void>
): Promise<void> {
  const sync = adapter.syncFromPersistedStorageIfStale;
  if (sync && (await sync.call(adapter).catch(() => false))) await reload();
}

export function useSnapshotReload(deps: SnapshotReloadDeps): SnapshotReload {
  const {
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
  } = deps;

  // The highest change epoch this workspace has heard about, and the highest one already reflected
  // in the open snapshot. A save that patches the snapshot itself clears its own change event so
  // the listener does not re-read the whole database a second and third time.
  // Read by the cross-tab subscription below, which must not re-subscribe when loading flips:
  // it subscribes once at mount so a factory wipe is heard even during the first load, and
  // ordinary commits are ignored until loading finishes.
  const isLoadingRef = useRef(isLoading);
  isLoadingRef.current = isLoading;
  const latestDatabaseEpochRef = useRef(0);
  const lastAppliedDatabaseEpochRef = useRef(0);

  const reloadFromAdapter = useCallback(async (patch?: SnapshotWritePatch) => {
    const current = snapshotRef.current;
    const fresh =
      patch && current
        ? applySnapshotWritePatch(current, patch)
        : await requireAdapter(adapterRef).loadSnapshot({ lightweightPhotos: true });
    pedigreeAncestorCacheRef.current.clear();
    loadedPedigreeArchiveKeysRef.current.clear();
    snapshotRef.current = fresh;
    setSnapshot(fresh);
    lastAppliedDatabaseEpochRef.current = latestDatabaseEpochRef.current;
    void refreshStorageStatus();
    void refreshVaultAndColdStore();
  }, [
    adapterRef,
    loadedPedigreeArchiveKeysRef,
    pedigreeAncestorCacheRef,
    refreshStorageStatus,
    refreshVaultAndColdStore,
    setSnapshot,
    snapshotRef,
  ]);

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
    lastAppliedDatabaseEpochRef.current = latestDatabaseEpochRef.current;
    setPedigreeGenerations(
      resolveOpeningPreviewGenerations(fresh.settings.pedigreePreviewGenerations)
    );
    rebuildMaxRevIndex(freshOps);
    if (syncOperationsHydratedRef.current) {
      syncOperationsRef.current = freshOps;
      setSyncOperations(freshOps);
    }
    syncConflictsRef.current = freshConflicts;
    setSyncConflicts(freshConflicts);

    const animalIds = new Set(fresh.animals.map((a) => a.id));
    setSelectedAnimalId((prev) => retainIfPresent(prev, animalIds));
    setPedigreeAnimalId((prev) => retainIfPresent(prev, animalIds));

    const taskIds = new Set(fresh.tasks.map((t) => t.id));
    setHighlightedTaskId((prev) => retainIfPresent(prev, taskIds));

    setActiveSpeciesName((prev) => reconcileActiveSpecies(fresh, prev));

    void refreshStorageStatus();
    void refreshVaultAndColdStore();
  }, [
    adapterRef,
    loadedPedigreeArchiveKeysRef,
    pedigreeAncestorCacheRef,
    photoCacheRef,
    rebuildMaxRevIndex,
    refreshStorageStatus,
    refreshVaultAndColdStore,
    setActiveSpeciesName,
    setHighlightedTaskId,
    setPedigreeAnimalId,
    setPedigreeGenerations,
    setSelectedAnimalId,
    setSnapshot,
    setSyncConflicts,
    setSyncOperations,
    snapshotRef,
    syncConflictsRef,
    syncOperationsHydratedRef,
    syncOperationsRef,
  ]);

  // Silently reload Tab B whenever another tab commits a new IndexedDB epoch. A factory wipe
  // in another tab is not a silent reload: drop this tab's copy and start over at first-run
  // instead of saving the erased herd back (audit #1 finding 6).
  useEffect(() => {
    return subscribeCrossTabDbCommits((event) => {
      if (event.reason === 'factory-wipe') {
        reloadAfterFactoryWipe();
        return;
      }
      if (isLoadingRef.current) return;
      notify('Another tab changed the data.');
      void enqueueStoreMutation(() => reloadFromAdapterSilently());
    });
  }, [enqueueStoreMutation, notify, reloadFromAdapterSilently]);

  // One database owner, one change event. After every committed save or clear, whoever wrote it,
  // the open workspace re-reads the same copy, so Clear, Detonate, the Herd screen and the stress
  // page cannot show different rows and no reload is needed.
  useEffect(() => {
    if (isLoading) return;
    return subscribeDatabaseChange((event) => {
      if (event.epoch > latestDatabaseEpochRef.current) {
        latestDatabaseEpochRef.current = event.epoch;
      }
      void enqueueStoreMutation(async () => {
        if (event.epoch <= lastAppliedDatabaseEpochRef.current) return;
        await reloadFromAdapterSilently();
      });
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
        void enqueueStoreMutation(() => syncStaleAndReload(adapter, reloadFromAdapterSilently));
      },
    });
  }, [
    adapterRef,
    enqueueStoreMutation,
    isLoading,
    loadedPedigreeArchiveKeysRef,
    pedigreeAncestorCacheRef,
    photoCacheRef,
    reloadFromAdapterSilently,
  ]);

  return { reloadFromAdapter, reloadFromAdapterSilently };
}

function requireAdapter<T>(ref: { current: T | null }): T {
  const adapter = ref.current;
  if (!adapter) throw new Error(ADAPTER_NOT_READY_MESSAGE);
  return adapter;
}
