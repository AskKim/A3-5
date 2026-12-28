import { describe, expect, it, vi } from 'vitest';
import type { Animal, WorkspaceSnapshot } from '../../domain/models';
import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { BoundedPhotoDataCache } from '../../storage/photoHydration';
import type { StorageAdapter } from '../../storage/storageAdapter';
import {
  reconcileReloadSelections,
  reloadFromAdapterSilentlyAction,
  syncStaleAndReload,
  type ReloadSilentlyDeps,
} from '../workspaceStore/snapshotReloadActions';

const loadOps = vi.hoisted(() => vi.fn<() => Promise<SyncOperation[]>>());
const loadConflicts = vi.hoisted(() => vi.fn<() => Promise<SyncConflictEntry[]>>());

vi.mock('../../storage/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/localSyncChannels')>();
  return {
    ...actual,
    loadAllSyncOperationsFromIdb: loadOps,
    loadAllSyncConflictsFromIdb: loadConflicts,
  };
});

function makeDeps(adapter: StorageAdapter | null) {
  const fresh = makeEmptySnapshot({
    animals: [makeAnimal('a1')],
    tasks: [{ id: 't1', title: 'Chore', species: 'Rabbit' } as never],
  });
  const oldOps = [{ op_id: 'old-op' } as unknown as SyncOperation];
  const oldConflicts = [{ conflict_id: 'old-conflict' } as unknown as SyncConflictEntry];
  const photoCache = { clear: vi.fn() } as unknown as BoundedPhotoDataCache;
  const setters = {
    setSnapshot: vi.fn(),
    setPedigreeGenerations: vi.fn(),
    setSyncOperations: vi.fn(),
    setSyncConflicts: vi.fn(),
    setSelectedAnimalId: vi.fn(),
    setPedigreeAnimalId: vi.fn(),
    setHighlightedTaskId: vi.fn(),
    setActiveSpeciesName: vi.fn(),
  };
  const deps: ReloadSilentlyDeps = {
    adapterRef: { current: adapter },
    snapshotRef: { current: null },
    photoCacheRef: { current: photoCache },
    pedigreeAncestorCacheRef: { current: new Map<string, Animal>() },
    loadedPedigreeArchiveKeysRef: { current: new Set<string>() },
    syncOperationsRef: { current: oldOps },
    syncConflictsRef: { current: oldConflicts },
    syncOperationsHydratedRef: { current: true },
    rebuildMaxRevIndex: vi.fn(),
    refreshStorageStatus: vi.fn(),
    refreshVaultAndColdStore: vi.fn(async () => {}),
    ...setters,
  };
  return { deps, fresh, oldOps, oldConflicts, photoCache, setters };
}

describe('silent snapshot reload paths', () => {
  it('does nothing when the adapter is not ready', async () => {
    const { deps, setters } = makeDeps(null);

    await reloadFromAdapterSilentlyAction(deps, {
      latestDatabaseEpochRef: { current: 9 },
      lastAppliedDatabaseEpochRef: { current: 0 },
    });

    expect(setters.setSnapshot).not.toHaveBeenCalled();
  });

  it('keeps operation and conflict refs when the IDB reads reject and updates live sync state', async () => {
    const fresh = makeEmptySnapshot({
      animals: [makeAnimal('a1')],
      tasks: [{ id: 't1', title: 'Chore', species: 'Rabbit' } as never],
    });
    const adapter = {
      loadSnapshot: vi.fn(async () => fresh),
    } as unknown as StorageAdapter;
    const { deps, oldOps, oldConflicts, setters, photoCache } = makeDeps(adapter);
    loadOps.mockRejectedValueOnce(new Error('idb ops failed'));
    loadConflicts.mockRejectedValueOnce(new Error('idb conflicts failed'));

    await reloadFromAdapterSilentlyAction(deps, {
      latestDatabaseEpochRef: { current: 4 },
      lastAppliedDatabaseEpochRef: { current: 0 },
    });

    expect(photoCache.clear).toHaveBeenCalledTimes(1);
    expect(deps.snapshotRef.current).toBe(fresh);
    expect(setters.setSnapshot).toHaveBeenCalledWith(fresh);
    expect(deps.rebuildMaxRevIndex).toHaveBeenCalledWith(oldOps);
    expect(deps.syncOperationsRef.current).toBe(oldOps);
    expect(setters.setSyncOperations).toHaveBeenCalledWith(oldOps);
    expect(deps.syncConflictsRef.current).toBe(oldConflicts);
    expect(setters.setSyncConflicts).toHaveBeenCalledWith(oldConflicts);
    expect(deps.refreshStorageStatus).toHaveBeenCalledTimes(1);
    expect(deps.refreshVaultAndColdStore).toHaveBeenCalledTimes(1);
  });

  it('reloads only when the stale-store check reports newer data', async () => {
    const reload = vi.fn(async () => {});
    const syncTrue = { syncFromPersistedStorageIfStale: vi.fn(async () => true) };
    const syncFalse = { syncFromPersistedStorageIfStale: vi.fn(async () => false) };

    await syncStaleAndReload(syncTrue, reload);
    await syncStaleAndReload(syncFalse, reload);
    await syncStaleAndReload({}, reload);

    expect(reload).toHaveBeenCalledTimes(1);
    expect(syncTrue.syncFromPersistedStorageIfStale).toHaveBeenCalledTimes(1);
    expect(syncFalse.syncFromPersistedStorageIfStale).toHaveBeenCalledTimes(1);
  });

  it('validates a highlighted task against the fresh task list', () => {
    const fresh: WorkspaceSnapshot = makeEmptySnapshot({
      tasks: [{ id: 't1', title: 'Chore', species: 'Rabbit' } as never],
    });

    const kept = reconcileReloadSelections(fresh, {
      selectedAnimalId: null,
      pedigreeAnimalId: null,
      highlightedTaskId: 't1',
      activeSpeciesName: 'Rabbit',
    });
    const dropped = reconcileReloadSelections(fresh, {
      selectedAnimalId: null,
      pedigreeAnimalId: null,
      highlightedTaskId: 't-gone',
      activeSpeciesName: 'Rabbit',
    });

    expect(kept.highlightedTaskId).toBe('t1');
    expect(dropped.highlightedTaskId).toBeNull();
  });
});
