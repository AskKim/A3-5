// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { StorageAdapter } from '../../storage/storageAdapter';
import { useStartupHydration } from '../workspaceStore/useStartupHydration';

const pending = vi.hoisted(() => ({
  gate: null as Promise<void> | null,
  entered: 0,
  clear: vi.fn(async () => {}),
  read: vi.fn(async () => null as string | null),
}));

vi.mock('../workspaceStore/pendingKeeperActionLazy', () => ({
  loadPendingKeeperAction: async () => {
    pending.entered += 1;
    if (pending.gate) await pending.gate;
    return { c: pending.clear, r: pending.read };
  },
}));

vi.mock('../../storage/storageProtection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/storageProtection')>();
  return {
    ...actual,
    listRollingSnapshotBackups: vi.fn(async () => []),
    loadRollingSnapshotBackup: vi.fn(async () => null),
    checkStorageStatus: vi.fn(async () => ({ persisted: true })),
  };
});

vi.mock('../../storage/localSyncChannels', () => ({
  loadAllSyncConflictsFromIdb: vi.fn(async () => []),
  deleteSyncConflictsFromIdb: vi.fn(async () => {}),
}));

function makeAdapter(
  initialize: StorageAdapter['initialize'],
  extra: Partial<StorageAdapter> = {}
): StorageAdapter {
  return {
    engineName: 'stub',
    initialize,
    replaceSnapshot: vi.fn(async () => {}),
    ...extra,
  } as unknown as StorageAdapter;
}

function makeDeps(adapter: StorageAdapter | null) {
  const setters = {
    setSnapshot: vi.fn(),
    setIsLoading: vi.fn(),
    setWipedRecoveryContext: vi.fn(),
    setErrorMessage: vi.fn(),
    setStartupSchemaNotice: vi.fn(),
    setStatusMessage: vi.fn(),
    setPedigreeGenerations: vi.fn(),
    setActiveSpeciesName: vi.fn(),
    setSelectedAnimalId: vi.fn(),
    setHighlightedCageId: vi.fn(),
    setHighlightedTaskId: vi.fn(),
    setRoute: vi.fn(),
    setStorageStatus: vi.fn(),
    setSyncConflicts: vi.fn(),
  };
  const enqueueStoreMutation = vi.fn(async <T,>(task: () => Promise<T>) => task());
  return {
    setters,
    enqueueStoreMutation,
    deps: {
      adapterRef: { current: adapter },
      snapshotRef: { current: null },
      syncConflictsRef: { current: [] },
      refreshVaultAndColdStore: async () => {},
      ensureMaxRevIndexInitialized: async () => {},
      enqueueStoreMutation,
      ...setters,
    } as unknown as Parameters<typeof useStartupHydration>[0],
  };
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  pending.gate = null;
  pending.entered = 0;
  pending.clear.mockClear();
  pending.read.mockReset();
  pending.read.mockResolvedValue(null);
  window.history.replaceState({}, '', '/');
});

describe('startup hydration path edges', () => {
  it('returns quietly when no storage adapter is available yet', async () => {
    const { deps, enqueueStoreMutation } = makeDeps(null);
    renderHook(() => useStartupHydration(deps));

    await act(async () => {
      await Promise.resolve();
    });

    expect(deps.setIsLoading).not.toHaveBeenCalled();
    expect(enqueueStoreMutation).not.toHaveBeenCalled();
  });

  it('stops a recovered boot without writing the screen after unmount', async () => {
    let release!: () => void;
    pending.gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const adapter = makeAdapter(async () => {
      throw new Error('database unavailable');
    });
    const { deps, setters } = makeDeps(adapter);
    const view = renderHook(() => useStartupHydration(deps));

    await waitFor(() => expect(pending.entered).toBe(1));
    view.unmount();
    release();
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(pending.clear).toHaveBeenCalledTimes(1);
    expect(setters.setSnapshot).not.toHaveBeenCalled();
    expect(setters.setIsLoading).not.toHaveBeenCalled();
  });

  it('persists an automatically promoted kit during boot', async () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('k1', {
          name: 'Old Kit',
          species: 'Rabbit',
          status: 'Kit',
          birthDateIso: '2020-01-01',
        }),
      ],
    });
    const replaceSnapshot = vi.fn<(snapshot: WorkspaceSnapshot) => Promise<void>>(async () => {});
    const adapter = makeAdapter(async () => snapshot, { replaceSnapshot });
    const { deps, enqueueStoreMutation } = makeDeps(adapter);

    renderHook(() => useStartupHydration(deps));

    await waitFor(() => expect(replaceSnapshot).toHaveBeenCalledTimes(1));
    const saved = replaceSnapshot.mock.calls[0][0];
    expect(saved.animals[0].status).toBe('Junior');
    expect(enqueueStoreMutation).toHaveBeenCalledTimes(1);
  });

  it('shows a slow-boot notice when opening takes longer than the threshold', async () => {
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(1_000);
    const adapter = makeAdapter(async () => {
      nowSpy.mockReturnValue(5_500);
      return makeEmptySnapshot();
    });
    const { deps, setters } = makeDeps(adapter);

    renderHook(() => useStartupHydration(deps));

    await waitFor(() =>
      expect(setters.setErrorMessage).toHaveBeenCalledWith(
        expect.stringContaining('This workspace holds 0 rows.')
      )
    );
    expect(setters.setErrorMessage).toHaveBeenCalledWith(
      expect.stringContaining('Opening it took 5 seconds')
    );
    expect(setters.setIsLoading).toHaveBeenCalledWith(false);
  });

  it('shows an interrupted-action notice when the pending keeper action reports one', async () => {
    pending.read.mockResolvedValueOnce('A save was interrupted.');
    const adapter = makeAdapter(async () => makeEmptySnapshot());
    const { deps, setters } = makeDeps(adapter);

    renderHook(() => useStartupHydration(deps));

    await waitFor(() =>
      expect(setters.setStatusMessage).toHaveBeenCalledWith('A save was interrupted.')
    );
  });

  it('does not overwrite a corruption notice with the slow-boot notice', async () => {
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(1_000);
    const adapter = makeAdapter(
      async () => {
        nowSpy.mockReturnValue(5_000);
        return makeEmptySnapshot();
      },
      { getCorruptionRecoveryNotice: () => 'database was repaired' }
    );
    const { deps, setters } = makeDeps(adapter);

    renderHook(() => useStartupHydration(deps));

    await waitFor(() => expect(setters.setErrorMessage).toHaveBeenCalledWith('database was repaired'));
    expect(setters.setErrorMessage).toHaveBeenCalledTimes(1);
  });

  it('skips deferred startup probes when the view unmounts before the timer fires', async () => {
    vi.useFakeTimers();
    const adapter = makeAdapter(async () => makeEmptySnapshot());
    const { deps, setters } = makeDeps(adapter);

    const view = renderHook(() => useStartupHydration(deps));
    for (let tick = 0; tick < 100 && setters.setIsLoading.mock.calls.length === 0; tick += 1) {
      await Promise.resolve();
    }
    expect(setters.setIsLoading).toHaveBeenCalledWith(false);

    view.unmount();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(setters.setSyncConflicts).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
