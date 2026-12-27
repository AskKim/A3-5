// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';
import { createBudgetedPhotoCache } from '../workspaceStore/usePhotoCache';
import type { BoundedPhotoDataCache } from '../../storage/photoHydration';
import {
  useSnapshotReloadWatchers,
  type SnapshotReloadWatcherDeps,
} from '../workspaceStore/useSnapshotReloadWatchers';
import type { SnapshotReloadEpochRefs } from '../workspaceStore/snapshotReloadActions';

const state = vi.hoisted(() => ({
  crossTabHandlers: [] as Array<(event: { epoch: number; reason?: string }) => void>,
  databaseHandlers: [] as Array<(event: { epoch: number }) => void>,
  lifecycleListeners: [] as Array<{
    id: string;
    onHidden?: () => void | Promise<void>;
    onVisible?: () => void | Promise<void>;
  }>,
  factoryWipes: 0,
  sentinelCalls: [] as WorkspaceSnapshot[],
  clearedPhotoCaches: [] as BoundedPhotoDataCache[],
  staleCalls: [] as Array<unknown[]>,
  crossTabUnsubscribes: 0,
  databaseUnsubscribes: 0,
  lifecycleUnsubscribes: 0,
}));

vi.mock('../../storage/localSyncChannels', () => ({
  reloadAfterFactoryWipe: () => {
    state.factoryWipes += 1;
  },
  subscribeCrossTabDbCommits: (handler: (event: { epoch: number; reason?: string }) => void) => {
    state.crossTabHandlers.push(handler);
    return () => {
      state.crossTabUnsubscribes += 1;
    };
  },
}));

vi.mock('../../storage/databaseChange', () => ({
  subscribeDatabaseChange: (handler: (event: { epoch: number }) => void) => {
    state.databaseHandlers.push(handler);
    return () => {
      state.databaseUnsubscribes += 1;
    };
  },
}));

vi.mock('../../storage/opfsStorage', () => ({
  markPriorUseSentinelFromSnapshot: (snapshot: WorkspaceSnapshot) => {
    state.sentinelCalls.push(snapshot);
  },
}));

vi.mock('../../storage/backgroundFreezeCoordinator', () => ({
  registerFreezeLifecycleListener: (listener: {
    id: string;
    onHidden?: () => void | Promise<void>;
    onVisible?: () => void | Promise<void>;
  }) => {
    state.lifecycleListeners.push(listener);
    return () => {
      state.lifecycleUnsubscribes += 1;
    };
  },
}));

vi.mock('../workspaceStore/usePhotoCache', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../workspaceStore/usePhotoCache')>();
  return {
    ...actual,
    clearPhotoCache: (ref: { current: BoundedPhotoDataCache }) => {
      state.clearedPhotoCaches.push(ref.current);
    },
  };
});

vi.mock('../workspaceStore/snapshotReloadActions', () => ({
  syncStaleAndReload: (adapter: unknown, reload: () => Promise<void>) => {
    state.staleCalls.push([adapter, reload]);
    return Promise.resolve();
  },
}));

function makeDeps(overrides: Partial<SnapshotReloadWatcherDeps> = {}) {
  const snapshot = makeEmptySnapshot();
  return {
    isLoading: false,
    adapterRef: { current: null },
    photoCacheRef: { current: createBudgetedPhotoCache() },
    pedigreeAncestorCacheRef: { current: new Map<string, never>() },
    loadedPedigreeArchiveKeysRef: { current: new Set<string>() },
    snapshot,
    wipedRecoveryContext: null,
    enqueueStoreMutation: async <T,>(task: () => Promise<T>) => task(),
    notify: () => undefined,
    ...overrides,
  } as SnapshotReloadWatcherDeps;
}

function epochRefs(
  latest = 0,
  lastApplied = 0
): SnapshotReloadEpochRefs {
  return {
    latestDatabaseEpochRef: { current: latest },
    lastAppliedDatabaseEpochRef: { current: lastApplied },
  };
}

function makeEnqueueCounter(): {
  enqueue: SnapshotReloadWatcherDeps['enqueueStoreMutation'];
  calls: { count: number };
} {
  const calls = { count: 0 };
  const enqueue: SnapshotReloadWatcherDeps['enqueueStoreMutation'] = async (task) => {
    calls.count += 1;
    return task();
  };
  return { enqueue, calls };
}

beforeEach(() => {
  state.crossTabHandlers.length = 0;
  state.databaseHandlers.length = 0;
  state.lifecycleListeners.length = 0;
  state.factoryWipes = 0;
  state.sentinelCalls.length = 0;
  state.clearedPhotoCaches.length = 0;
  state.staleCalls.length = 0;
  state.crossTabUnsubscribes = 0;
  state.databaseUnsubscribes = 0;
  state.lifecycleUnsubscribes = 0;
});

afterEach(() => {
  cleanup();
});

describe('cross-tab commits and database change effects', () => {
  it('treats a factory wipe from another tab as a full landing reload', async () => {
    const deps = makeDeps();
    const notify = vi.fn();
    const reload = vi.fn(async () => undefined);
    const { enqueue, calls: enqueueCalls } = makeEnqueueCounter();
    const view = renderHook(() =>
      useSnapshotReloadWatchers(
        { ...deps, notify, enqueueStoreMutation: enqueue },
        epochRefs(),
        reload
      )
    );
    expect(state.crossTabHandlers).toHaveLength(1);

    act(() => {
      state.crossTabHandlers[0]({ epoch: 3, reason: 'factory-wipe' });
    });

    expect(state.factoryWipes).toBe(1);
    expect(notify).not.toHaveBeenCalled();
    expect(enqueueCalls.count).toBe(0);
    view.unmount();
    expect(state.crossTabUnsubscribes).toBe(1);
  });

  it('ignores ordinary cross-tab commits while loading and reloads quietly otherwise', async () => {
    const loadingReload = vi.fn(async () => undefined);
    const loadingNotify = vi.fn();
    const loading = renderHook(() =>
      useSnapshotReloadWatchers(
        makeDeps({ isLoading: true, notify: loadingNotify }),
        epochRefs(),
        loadingReload
      )
    );
    expect(state.crossTabHandlers).toHaveLength(1);
    act(() => {
      state.crossTabHandlers[0]({ epoch: 1 });
    });
    expect(loadingNotify).not.toHaveBeenCalled();
    expect(loadingReload).not.toHaveBeenCalled();
    loading.unmount();

    state.crossTabHandlers.length = 0;
    const reload = vi.fn(async () => undefined);
    const notify = vi.fn();
    const { enqueue, calls: enqueueCalls } = makeEnqueueCounter();
    const ready = renderHook(() =>
      useSnapshotReloadWatchers(
        makeDeps({ notify, enqueueStoreMutation: enqueue }),
        epochRefs(),
        reload
      )
    );
    act(() => {
      state.crossTabHandlers[0]({ epoch: 2 });
    });
    expect(notify).toHaveBeenCalledWith('Another tab changed the data.');
    expect(enqueueCalls.count).toBe(1);
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    ready.unmount();
  });

  it('subscribes to database changes only when not loading and applies newer epochs once', async () => {
    const loading = renderHook(() =>
      useSnapshotReloadWatchers(makeDeps({ isLoading: true }), epochRefs(), async () => undefined)
    );
    expect(state.databaseHandlers).toHaveLength(0);
    loading.unmount();

    const refs = epochRefs();
    const reload = vi.fn(async () => undefined);
    const ready = renderHook(() =>
      useSnapshotReloadWatchers(makeDeps(), refs, reload)
    );
    expect(state.databaseHandlers).toHaveLength(1);

    act(() => {
      state.databaseHandlers[0]({ epoch: 5 });
    });
    expect(refs.latestDatabaseEpochRef.current).toBe(5);
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    refs.lastAppliedDatabaseEpochRef.current = 5;

    act(() => {
      state.databaseHandlers[0]({ epoch: 2 });
    });
    expect(refs.latestDatabaseEpochRef.current).toBe(5);
    expect(reload).toHaveBeenCalledTimes(1);

    refs.lastAppliedDatabaseEpochRef.current = 3;
    act(() => {
      state.databaseHandlers[0]({ epoch: 4 });
    });
    expect(refs.latestDatabaseEpochRef.current).toBe(5);
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(2));
    ready.unmount();
    expect(state.databaseUnsubscribes).toBe(1);
  });

  it('syncs the prior-use sentinel only for active non-wiped snapshots', () => {
    const snapshot = makeEmptySnapshot();
    const first = renderHook(() =>
      useSnapshotReloadWatchers(
        makeDeps({ snapshot, wipedRecoveryContext: null }),
        epochRefs(),
        async () => undefined
      )
    );
    expect(state.sentinelCalls).toEqual([snapshot]);
    first.unmount();

    state.sentinelCalls.length = 0;
    const wiped = renderHook(() =>
      useSnapshotReloadWatchers(
        makeDeps({
          snapshot,
          wipedRecoveryContext: { detected: true } as SnapshotReloadWatcherDeps['wipedRecoveryContext'],
        }),
        epochRefs(),
        async () => undefined
      )
    );
    expect(state.sentinelCalls).toHaveLength(0);
    wiped.unmount();
  });
});

describe('freeze lifecycle listener', () => {
  it('trims photo and pedigree caches on hide and catches stale storage on visible', async () => {
    const visual = makeDeps();
    const ancestors = visual.pedigreeAncestorCacheRef.current;
    ancestors.set('a1', { id: 'a1' } as never);
    visual.loadedPedigreeArchiveKeysRef.current.add('archive-1');
    const view = renderHook(() =>
      useSnapshotReloadWatchers(visual, epochRefs(), async () => undefined)
    );
    expect(state.lifecycleListeners).toHaveLength(1);
    const listener = state.lifecycleListeners[0];

    listener.onHidden?.();
    expect(state.clearedPhotoCaches).toEqual([visual.photoCacheRef.current]);
    expect(ancestors.size).toBe(0);
    expect(visual.loadedPedigreeArchiveKeysRef.current.size).toBe(0);

    listener.onVisible?.();
    expect(state.staleCalls).toHaveLength(0);

    view.unmount();
    expect(state.lifecycleUnsubscribes).toBe(1);
  });

  it('skips stale-storage sync when loading or when the adapter has no stale check', () => {
    const loading = renderHook(() =>
      useSnapshotReloadWatchers(makeDeps({ isLoading: true }), epochRefs(), async () => undefined)
    );
    state.lifecycleListeners[0].onVisible?.();
    expect(state.staleCalls).toHaveLength(0);
    loading.unmount();

    state.lifecycleListeners.length = 0;
    const noAdapter = renderHook(() =>
      useSnapshotReloadWatchers(makeDeps(), epochRefs(), async () => undefined)
    );
    state.lifecycleListeners[0].onVisible?.();
    expect(state.staleCalls).toHaveLength(0);
    noAdapter.unmount();
  });

  it('queues a stale reload on visible when the adapter supports it', async () => {
    const reload = vi.fn(async () => undefined);
    const adapter = {
      syncFromPersistedStorageIfStale: vi.fn(async () => false),
    };
    const deps = makeDeps({
      adapterRef: { current: adapter as never },
    });
    const view = renderHook(() =>
      useSnapshotReloadWatchers(deps, epochRefs(), reload)
    );

    state.lifecycleListeners[0].onVisible?.();
    await vi.waitFor(() => expect(state.staleCalls).toHaveLength(1));
    expect(state.staleCalls[0][0]).toBe(adapter);
    expect(state.staleCalls[0][1]).toBe(reload);
    expect(reload).not.toHaveBeenCalled();
    view.unmount();
  });
});
