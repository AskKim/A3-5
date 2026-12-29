// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The barn screen follows the database. This file covers the quiet reload that
 * runs when another tab saves, the tidy-up that runs when the tab is hidden or shown, and the
 * sentinel that tells the app the barn has been used before. A mistake here shows the breeder a
 * stale herd, or clears the animal they had open.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual arms of `useSnapshotReload` (src/hooks/workspaceStore/useSnapshotReload.ts) that
 * `snapshotReload.test.ts` leaves dark: the two reload callbacks end to end, the no-adapter guard,
 * the IndexedDB read fallbacks, the cross-tab subscription, the prior-use sentinel and the freeze
 * listener's hidden/visible arms.
 *
 * The three storage boundaries (cross-tab channels, freeze coordinator, OPFS sentinel) are stubbed;
 * the selection reconciliation and the photo-cache clear run as shipped.
 */

import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import type { BoundedPhotoDataCache } from '../../storage/photoHydration';
import type { StorageAdapter } from '../../storage/storageAdapter';
import { useSnapshotReload, type SnapshotReloadDeps } from '../workspaceStore/useSnapshotReload';

const channels = vi.hoisted(() => ({
  handlers: [] as Array<(event: import('../../storage/localSyncChannels').CrossTabDbCommitEvent) => void>,
  loadOps: vi.fn(),
  loadConflicts: vi.fn(),
  wipeReload: vi.fn(),
}));

const freeze = vi.hoisted(() => ({
  listeners: [] as Array<{
    id?: string;
    onHidden?: () => void;
    onVisible?: () => void;
  }>,
  unregister: vi.fn(),
}));

const sentinel = vi.hoisted(() => ({ mark: vi.fn() }));

vi.mock('../../storage/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/localSyncChannels')>();
  return {
    ...actual,
    reloadAfterFactoryWipe: () => channels.wipeReload(),
    loadAllSyncOperationsFromIdb: () => channels.loadOps(),
    loadAllSyncConflictsFromIdb: () => channels.loadConflicts(),
    subscribeCrossTabDbCommits: (handler: (event: import('../../storage/localSyncChannels').CrossTabDbCommitEvent) => void) => {
      channels.handlers.push(handler);
      return () => {
        const index = channels.handlers.indexOf(handler);
        if (index >= 0) channels.handlers.splice(index, 1);
      };
    },
  };
});

vi.mock('../../storage/backgroundFreezeCoordinator', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/backgroundFreezeCoordinator')>();
  return {
    ...actual,
    registerFreezeLifecycleListener: (listener: {
      id?: string;
      onHidden?: () => void;
      onVisible?: () => void;
    }) => {
      freeze.listeners.push(listener);
      return freeze.unregister;
    },
  };
});

vi.mock('../../storage/opfsStorage', () => ({
  markPriorUseSentinelFromSnapshot: (...args: unknown[]) => sentinel.mark(...args),
}));

function snapshotWith(overrides: Partial<WorkspaceSnapshot> = {}): WorkspaceSnapshot {
  return makeEmptySnapshot(overrides);
}

function makePhotoCache() {
  return { clear: vi.fn() } as unknown as BoundedPhotoDataCache;
}

interface Harness {
  deps: SnapshotReloadDeps;
  spies: {
    setSnapshot: ReturnType<typeof vi.fn>;
    setSelectedAnimalId: ReturnType<typeof vi.fn>;
    setPedigreeAnimalId: ReturnType<typeof vi.fn>;
    setHighlightedTaskId: ReturnType<typeof vi.fn>;
    setActiveSpeciesName: ReturnType<typeof vi.fn>;
    setPedigreeGenerations: ReturnType<typeof vi.fn>;
    setSyncOperations: ReturnType<typeof vi.fn>;
    setSyncConflicts: ReturnType<typeof vi.fn>;
    rebuildMaxRevIndex: ReturnType<typeof vi.fn>;
    refreshStorageStatus: ReturnType<typeof vi.fn>;
    refreshVaultAndColdStore: ReturnType<typeof vi.fn>;
    enqueueStoreMutation: ReturnType<typeof vi.fn>;
    notify: ReturnType<typeof vi.fn>;
    loadSnapshot: ReturnType<typeof vi.fn>;
  };
  photoCache: BoundedPhotoDataCache;
  ancestorCache: Map<string, unknown>;
  coldKeys: Set<string>;
}

function makeHarness(over: { adapter?: StorageAdapter | null; fresh?: WorkspaceSnapshot } = {}): Harness {
  const fresh = over.fresh ?? snapshotWith();
  const loadSnapshot = vi.fn(async () => fresh);
  const adapter = { loadSnapshot } as unknown as StorageAdapter;
  const photoCache = makePhotoCache();
  const ancestorCache = new Map<string, unknown>([['anc-1', {}]]);
  const coldKeys = new Set<string>(['archive-1']);

  const spies = {
    setSnapshot: vi.fn(),
    setSelectedAnimalId: vi.fn(),
    setPedigreeAnimalId: vi.fn(),
    setHighlightedTaskId: vi.fn(),
    setActiveSpeciesName: vi.fn(),
    setPedigreeGenerations: vi.fn(),
    setSyncOperations: vi.fn(),
    setSyncConflicts: vi.fn(),
    rebuildMaxRevIndex: vi.fn(),
    refreshStorageStatus: vi.fn(() => 'ok'),
    refreshVaultAndColdStore: vi.fn(async () => undefined),
    enqueueStoreMutation: vi.fn(async (task: () => Promise<unknown>) => task()),
    notify: vi.fn(),
    loadSnapshot,
  };

  const deps: SnapshotReloadDeps = {
    isLoading: false,
    adapterRef: { current: over.adapter === undefined ? adapter : over.adapter },
    snapshotRef: { current: null },
    photoCacheRef: { current: photoCache },
    pedigreeAncestorCacheRef: { current: ancestorCache as Map<string, never> },
    loadedPedigreeArchiveKeysRef: { current: coldKeys },
    syncOperationsRef: { current: [] },
    syncConflictsRef: { current: [] },
    syncOperationsHydratedRef: { current: true },
    snapshot: null,
    wipedRecoveryContext: null,
    setSnapshot: spies.setSnapshot,
    setPedigreeGenerations: spies.setPedigreeGenerations,
    setSyncOperations: spies.setSyncOperations,
    setSyncConflicts: spies.setSyncConflicts,
    setSelectedAnimalId: spies.setSelectedAnimalId,
    setPedigreeAnimalId: spies.setPedigreeAnimalId,
    setHighlightedTaskId: spies.setHighlightedTaskId,
    setActiveSpeciesName: spies.setActiveSpeciesName,
    rebuildMaxRevIndex: spies.rebuildMaxRevIndex,
    refreshStorageStatus: spies.refreshStorageStatus,
    refreshVaultAndColdStore: spies.refreshVaultAndColdStore,
    enqueueStoreMutation: spies.enqueueStoreMutation as unknown as SnapshotReloadDeps['enqueueStoreMutation'],
    notify: spies.notify,
  };

  return { deps, spies, photoCache, ancestorCache, coldKeys };
}

afterEach(() => {
  cleanup();
  channels.handlers.length = 0;
  freeze.listeners.length = 0;
  vi.clearAllMocks();
});

describe('reloadFromAdapter', () => {
  it('loads a light snapshot, drops the ancestor caches and refreshes the vault', async () => {
    const fresh = snapshotWith({ animals: [makeAnimal('a1')] });
    const h = makeHarness({ fresh });
    const { result } = renderHook(() => useSnapshotReload(h.deps));

    await act(async () => {
      await result.current.reloadFromAdapter();
    });

    expect(h.spies.loadSnapshot).toHaveBeenCalledWith({ lightweightPhotos: true });
    expect(h.ancestorCache.size).toBe(0);
    expect(h.coldKeys.size).toBe(0);
    expect(h.deps.snapshotRef.current).toBe(fresh);
    expect(h.spies.setSnapshot).toHaveBeenCalledWith(fresh);
    expect(h.spies.refreshStorageStatus).toHaveBeenCalled();
    expect(h.spies.refreshVaultAndColdStore).toHaveBeenCalled();
  });

  it('keeps the same callback identity while its inputs stay stable', () => {
    const h = makeHarness();
    const { result, rerender } = renderHook(() => useSnapshotReload(h.deps));
    const first = result.current.reloadFromAdapter;

    rerender();

    expect(result.current.reloadFromAdapter).toBe(first);
  });
});

describe('reloadFromAdapterSilently', () => {
  it('returns without reading anything when no adapter is mounted', async () => {
    const h = makeHarness({ adapter: null });
    const { result } = renderHook(() => useSnapshotReload(h.deps));

    await act(async () => {
      await result.current.reloadFromAdapterSilently();
    });

    expect(h.spies.loadSnapshot).not.toHaveBeenCalled();
    expect(h.ancestorCache.size).toBe(1);
    expect(h.photoCache.clear).not.toHaveBeenCalled();
  });

  it('applies the fresh snapshot, generations, operations, conflicts and selections', async () => {
    const fresh = snapshotWith({
      animals: [makeAnimal('a1')],
      tasks: [{ id: 't1' } as never],
    });
    const h = makeHarness({ fresh });
    const op = { id: 'op-1' } as unknown as SyncOperation;
    const conflict = { conflict_id: 'c1' } as unknown as SyncConflictEntry;
    channels.loadOps.mockResolvedValue([op]);
    channels.loadConflicts.mockResolvedValue([conflict]);
    const { result } = renderHook(() => useSnapshotReload(h.deps));

    await act(async () => {
      await result.current.reloadFromAdapterSilently();
    });

    expect(h.photoCache.clear).toHaveBeenCalledTimes(1);
    expect(h.spies.setSnapshot).toHaveBeenCalledWith(fresh);
    expect(h.spies.setPedigreeGenerations).toHaveBeenCalledWith(4);
    expect(h.spies.rebuildMaxRevIndex).toHaveBeenCalledWith([op]);
    expect(h.deps.syncOperationsRef.current).toEqual([op]);
    expect(h.spies.setSyncOperations).toHaveBeenCalledWith([op]);
    expect(h.deps.syncConflictsRef.current).toEqual([conflict]);
    expect(h.spies.setSyncConflicts).toHaveBeenCalledWith([conflict]);

    const keepAnimal = h.spies.setSelectedAnimalId.mock.calls[0][0] as (v: string | null) => string | null;
    expect(keepAnimal('a1')).toBe('a1');
    expect(keepAnimal('gone')).toBeNull();
    const keepPedigree = h.spies.setPedigreeAnimalId.mock.calls[0][0] as (v: string | null) => string | null;
    expect(keepPedigree('a1')).toBe('a1');
    const keepTask = h.spies.setHighlightedTaskId.mock.calls[0][0] as (v: string | null) => string | null;
    expect(keepTask('t1')).toBe('t1');
    expect(keepTask('gone')).toBeNull();
    const keepSpecies = h.spies.setActiveSpeciesName.mock.calls[0][0] as (v: string) => string;
    expect(keepSpecies('Rabbit')).toBe('Rabbit');
    expect(keepSpecies('Alpaca')).toBe('Rabbit');
  });

  it('keeps the in-memory operations when the outbox read fails before hydration', async () => {
    const h = makeHarness();
    const keptOp = { id: 'kept' } as unknown as SyncOperation;
    const keptConflict = { conflict_id: 'kept-c' } as unknown as SyncConflictEntry;
    h.deps.syncOperationsRef.current = [keptOp];
    h.deps.syncConflictsRef.current = [keptConflict];
    h.deps.syncOperationsHydratedRef.current = false;
    channels.loadOps.mockRejectedValue(new Error('idb closed'));
    channels.loadConflicts.mockRejectedValue(new Error('idb closed'));
    const { result } = renderHook(() => useSnapshotReload(h.deps));

    await act(async () => {
      await result.current.reloadFromAdapterSilently();
    });

    expect(h.deps.syncOperationsRef.current).toEqual([keptOp]);
    expect(h.spies.setSyncOperations).not.toHaveBeenCalled();
    expect(h.deps.syncConflictsRef.current).toEqual([keptConflict]);
    expect(h.spies.setSyncConflicts).toHaveBeenCalledWith([keptConflict]);
  });

  it('serializes a cross-tab commit through the mutation queue', async () => {
    const h = makeHarness();
    renderHook(() => useSnapshotReload(h.deps));
    expect(channels.handlers).toHaveLength(1);

    await act(async () => {
      channels.handlers[0]({ epoch: 1, writerTabId: 'other-tab', committedAtIso: '2026-01-01T00:00:00.000Z' });
      for (let tick = 0; tick < 6; tick += 1) await Promise.resolve();
    });

    expect(h.spies.enqueueStoreMutation).toHaveBeenCalledTimes(1);
    expect(h.spies.notify).toHaveBeenCalledWith('Another tab changed the data.');
    expect(h.spies.loadSnapshot).toHaveBeenCalledTimes(1);
  });

  it('subscribes during the first load only to hear a factory wipe', () => {
    const h = makeHarness();
    h.deps.isLoading = true;
    renderHook(() => useSnapshotReload(h.deps));

    // Subscribed from mount so a wipe in another tab is not missed while loading, but an
    // ordinary commit during the first load must not trigger a silent reload.
    expect(channels.handlers).toHaveLength(1);
    channels.handlers[0]({
      epoch: 1,
      writerTabId: 'other-tab',
      committedAtIso: '2026-01-01T00:00:00.000Z',
    });
    expect(h.spies.enqueueStoreMutation).not.toHaveBeenCalled();
    expect(h.spies.notify).not.toHaveBeenCalled();
    expect(channels.wipeReload).not.toHaveBeenCalled();

    channels.handlers[0]({
      epoch: 2,
      writerTabId: 'other-tab',
      committedAtIso: '2026-01-01T00:00:00.000Z',
      reason: 'factory-wipe',
    });
    expect(channels.wipeReload).toHaveBeenCalledTimes(1);
    expect(h.spies.enqueueStoreMutation).not.toHaveBeenCalled();
  });
});

describe('prior-use sentinel', () => {
  it('marks use from the loaded snapshot', () => {
    const h = makeHarness();
    const snapshot = snapshotWith();
    h.deps.snapshot = snapshot;
    renderHook(() => useSnapshotReload(h.deps));

    expect(sentinel.mark).toHaveBeenCalledWith(snapshot);
  });

  it('stays silent for an empty snapshot, a running load or a wiped-storage recovery', () => {
    const empty = makeHarness();
    renderHook(() => useSnapshotReload(empty.deps));

    const loading = makeHarness();
    loading.deps.snapshot = snapshotWith();
    loading.deps.isLoading = true;
    renderHook(() => useSnapshotReload(loading.deps));

    const wiped = makeHarness();
    wiped.deps.snapshot = snapshotWith();
    wiped.deps.wipedRecoveryContext = { detected: true } as never;
    renderHook(() => useSnapshotReload(wiped.deps));

    expect(sentinel.mark).not.toHaveBeenCalled();
  });
});

describe('freeze lifecycle listener', () => {
  it('trims the photo and ancestor caches when the tab is hidden', () => {
    const h = makeHarness();
    renderHook(() => useSnapshotReload(h.deps));

    expect(freeze.listeners).toHaveLength(1);
    expect(freeze.listeners[0].id).toBe('workspace-store-photo-cache-trim');
    freeze.listeners[0].onHidden?.();

    expect(h.photoCache.clear).toHaveBeenCalledTimes(1);
    expect(h.ancestorCache.size).toBe(0);
    expect(h.coldKeys.size).toBe(0);
  });

  it('reloads quietly on visible only when the adapter reports a newer stored copy', async () => {
    const h = makeHarness();
    const sync = vi.fn(async () => true);
    (h.deps.adapterRef.current as unknown as { syncFromPersistedStorageIfStale?: () => Promise<boolean> })
      .syncFromPersistedStorageIfStale = sync;
    renderHook(() => useSnapshotReload(h.deps));

    await act(async () => {
      freeze.listeners[0].onVisible?.();
      for (let tick = 0; tick < 6; tick += 1) await Promise.resolve();
    });

    expect(sync).toHaveBeenCalledTimes(1);
    expect(h.spies.loadSnapshot).toHaveBeenCalledTimes(1);
  });

  it('catches up a tab that was asleep when tab A saved while it was hidden', async () => {
    const before = snapshotWith({ animals: [makeAnimal('a1')] });
    const after = snapshotWith({ animals: [makeAnimal('a1'), makeAnimal('a2')] });
    const h = makeHarness({ fresh: before });
    let stored = before;
    h.spies.loadSnapshot.mockImplementation(async () => stored);
    channels.loadOps.mockResolvedValue([]);
    channels.loadConflicts.mockResolvedValue([]);
    const sync = vi.fn(async () => {
      // Tab A saved while tab B was hidden: the persisted image moved.
      stored = after;
      return true;
    });
    (h.deps.adapterRef.current as unknown as { syncFromPersistedStorageIfStale?: () => Promise<boolean> })
      .syncFromPersistedStorageIfStale = sync;
    renderHook(() => useSnapshotReload(h.deps));

    // Tab B goes to sleep (hidden): the photo and ancestor caches are trimmed.
    freeze.listeners[0].onHidden?.();
    expect(h.ancestorCache.size).toBe(0);

    // Tab B wakes (visible): it syncs once and reloads the moved image once.
    await act(async () => {
      freeze.listeners[0].onVisible?.();
      for (let tick = 0; tick < 6; tick += 1) await Promise.resolve();
    });

    expect(sync).toHaveBeenCalledTimes(1);
    expect(h.spies.loadSnapshot).toHaveBeenCalledTimes(1);
    expect(h.spies.loadSnapshot).toHaveBeenCalledWith({ lightweightPhotos: true });
    expect(h.deps.snapshotRef.current).toBe(after);
    expect(h.spies.setSnapshot).toHaveBeenCalledTimes(1);
    expect(h.spies.setSnapshot).toHaveBeenCalledWith(after);
    expect(h.spies.setSnapshot).not.toHaveBeenCalledWith(before);

    // A second wake with no new save does not reload the image again.
    sync.mockImplementation(async () => false);
    await act(async () => {
      freeze.listeners[0].onVisible?.();
      for (let tick = 0; tick < 6; tick += 1) await Promise.resolve();
    });

    expect(sync).toHaveBeenCalledTimes(2);
    expect(h.spies.loadSnapshot).toHaveBeenCalledTimes(1);
    expect(h.spies.setSnapshot).toHaveBeenCalledTimes(1);
  });

  it('skips the visible reload when the stored copy is already current', async () => {
    const h = makeHarness();
    (h.deps.adapterRef.current as unknown as { syncFromPersistedStorageIfStale?: () => Promise<boolean> })
      .syncFromPersistedStorageIfStale = vi.fn(async () => false);
    renderHook(() => useSnapshotReload(h.deps));

    await act(async () => {
      freeze.listeners[0].onVisible?.();
      for (let tick = 0; tick < 6; tick += 1) await Promise.resolve();
    });

    expect(h.spies.loadSnapshot).not.toHaveBeenCalled();
  });

  it('skips the visible reload while loading, without an adapter or without the stale check', () => {
    const loading = makeHarness();
    loading.deps.isLoading = true;
    renderHook(() => useSnapshotReload(loading.deps));
    freeze.listeners[0].onVisible?.();

    const noAdapter = makeHarness({ adapter: null });
    renderHook(() => useSnapshotReload(noAdapter.deps));
    freeze.listeners[1].onVisible?.();

    const plainAdapter = makeHarness();
    renderHook(() => useSnapshotReload(plainAdapter.deps));
    freeze.listeners[2].onVisible?.();

    expect(loading.spies.enqueueStoreMutation).not.toHaveBeenCalled();
    expect(noAdapter.spies.enqueueStoreMutation).not.toHaveBeenCalled();
    expect(plainAdapter.spies.enqueueStoreMutation).not.toHaveBeenCalled();
  });

  it('unregisters the listener on unmount', () => {
    const h = makeHarness();
    const { unmount } = renderHook(() => useSnapshotReload(h.deps));

    unmount();

    expect(freeze.unregister).toHaveBeenCalledTimes(1);
  });
});
