// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { SyncOperation } from '../../domain/syncOutbox';
import type { CloudSyncClientState, RunCloudAppFolderSyncResult } from '../../storage/cloudAppFolderSync';
import type { SyncActionsDeps } from '../workspaceStore/syncActionTypes';
import { useSyncCloudActions } from '../workspaceStore/syncCloudActions';
import { BACKGROUND_CLOUD_SYNC_DELAY_MS } from '@utils/timingConstants';

vi.mock('../../app/ModuleHider', () => ({
  isAppRouteEnabled: () => true,
}));

const mocks = vi.hoisted(() => ({
  runSync: vi.fn(),
  getClientState: vi.fn(),
  resetBreaker: vi.fn(),
  ackWarning: vi.fn(),
}));

vi.mock('../../storage/cloudAppFolderSync', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/cloudAppFolderSync')>();
  return { ...actual, runCloudAppFolderSync: mocks.runSync };
});

vi.mock('../../storage/cloudAppFolderSyncClientState', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../storage/cloudAppFolderSyncClientState')>();
  return {
    ...actual,
    getCloudSyncClientState: mocks.getClientState,
    resetPersistedCloudCircuitBreaker: mocks.resetBreaker,
    acknowledgeCloudCircuitBreakerWarning: mocks.ackWarning,
  };
});

const stateWith = (overrides: Partial<CloudSyncClientState> = {}): CloudSyncClientState =>
  ({
    settings: {
      enabled: true,
      autoBackgroundSync: true,
      provider: 'google_drive',
      ...(overrides.settings ?? {}),
    },
    circuitBreaker: {
      tripped: false,
      pausedAutomatedSync: false,
      ...(overrides.circuitBreaker ?? {}),
    },
    hasMemoryTokenByProvider: {
      google_drive: true,
      onedrive: false,
      ...(overrides.hasMemoryTokenByProvider ?? {}),
    },
    ...overrides,
  }) as unknown as CloudSyncClientState;

const resultWith = (
  overrides: Partial<RunCloudAppFolderSyncResult> = {}
): RunCloudAppFolderSyncResult => ({
  ok: true,
  skipped: false,
  circuitBreakerTripped: false,
  prunedRollingCount: 0,
  pulledOpsCount: 0,
  uploadedOpsCount: 2,
  uploadedChunksCount: 1,
  uploadedRollingBackupName: null,
  chunkStrategy: 'tight_storage_incremental',
  state: stateWith(),
  ...overrides,
});

function makeHarness() {
  const snapshot = { animals: [] } as unknown as WorkspaceSnapshot;
  const snapshotRef = { current: snapshot };
  const cloudBackgroundTimerRef: { current: ReturnType<typeof setTimeout> | null } = {
    current: null,
  };
  const notify = vi.fn();
  const setCloudSyncBusy = vi.fn();
  const setCloudSyncState = vi.fn();
  const setErrorMessage = vi.fn();
  const importDeltaOperations = vi.fn(async () => {});
  const deps = {
    deviceId: 'dev-1',
    loadSyncOperationsFromIdbAndIndex: vi.fn(async () => []),
    snapshotRef,
    cloudBackgroundTimerRef,
    notify,
    setCloudSyncBusy,
    setCloudSyncState,
    setErrorMessage,
  } as unknown as SyncActionsDeps;
  return {
    deps,
    snapshot,
    snapshotRef,
    cloudBackgroundTimerRef,
    notify,
    setCloudSyncBusy,
    setCloudSyncState,
    setErrorMessage,
    importDeltaOperations,
  };
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  mocks.runSync.mockReset();
  mocks.getClientState.mockReset();
  mocks.getClientState.mockReturnValue(stateWith());
  mocks.resetBreaker.mockReturnValue(stateWith());
  mocks.ackWarning.mockReturnValue(stateWith());
});

describe('useSyncCloudActions path edges', () => {
  it('passes snapshot and remote operation callbacks into manual cloud sync', async () => {
    const h = makeHarness();
    const op = { op_id: 'remote-op' } as unknown as SyncOperation;
    mocks.runSync.mockImplementationOnce(async (params) => {
      const snapshot = await params.getSnapshotForRollingBackup();
      expect(snapshot).toBe(h.snapshot);
      await params.onMergeRemoteOperations([op]);
      await params.onMergeRemoteOperations([]);
      return resultWith();
    });
    const { result } = renderHook(() =>
      useSyncCloudActions(h.deps, h.importDeltaOperations)
    );

    await act(async () => {
      await result.current.runManualCloudSyncNow();
    });

    expect(h.importDeltaOperations).toHaveBeenCalledTimes(1);
    expect(h.importDeltaOperations).toHaveBeenCalledWith([op]);
    expect(h.setCloudSyncBusy).toHaveBeenCalledWith(true);
    expect(h.setCloudSyncBusy).toHaveBeenCalledWith(false);
    expect(h.setCloudSyncState).toHaveBeenCalledTimes(1);
    expect(h.notify).toHaveBeenCalledWith(
      expect.stringContaining('2 ops uploaded across 1 tight-storage incremental chunk(s)')
    );
  });

  it('clears an existing timer, runs the background sync, and swallows its rejection', async () => {
    vi.useFakeTimers();
    const h = makeHarness();
    mocks.getClientState.mockReturnValue(stateWith());
    mocks.runSync.mockRejectedValueOnce(new Error('cloud offline'));
    const existing = setTimeout(() => {}, 60_000);
    h.cloudBackgroundTimerRef.current = existing;
    const { result } = renderHook(() =>
      useSyncCloudActions(h.deps, h.importDeltaOperations)
    );

    act(() => {
      result.current.scheduleBackgroundCloudSync();
    });
    expect(h.cloudBackgroundTimerRef.current).not.toBe(existing);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(BACKGROUND_CLOUD_SYNC_DELAY_MS);
    });

    expect(mocks.runSync).toHaveBeenCalledWith(
      expect.objectContaining({ trigger: 'auto_background', uploadRollingBackup: false })
    );
    expect(h.cloudBackgroundTimerRef.current).toBeNull();
    vi.useRealTimers();
  });

  it('resets the circuit breaker and dismisses its warning through the hook', async () => {
    const h = makeHarness();
    mocks.runSync.mockResolvedValueOnce(resultWith({ ok: false, skipped: true, skipReason: 'offline' }));
    const { result } = renderHook(() =>
      useSyncCloudActions(h.deps, h.importDeltaOperations)
    );

    await act(async () => {
      await result.current.resetAndRetryCloudSync();
      result.current.dismissCloudCircuitBreakerWarning();
    });

    expect(mocks.resetBreaker).toHaveBeenCalledTimes(1);
    expect(mocks.ackWarning).toHaveBeenCalledTimes(1);
    expect(h.setErrorMessage).toHaveBeenCalledWith(
      'Cloud sync did not run. Check your sign-in and connection, then try sync again.'
    );
  });
});
