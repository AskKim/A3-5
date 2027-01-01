// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Residual coverage for the sync slice of the workspace store: the delta/P2P imports, the cloud
 * app-folder run, the cold-store bundle and wiped-recovery actions, the outbox bookkeeping, the
 * conflict resolve/dismiss wrappers, the four cloud-sync controls, the four storage-status controls
 * and the "outside the provider" refusal of the three context slices.
 */

import { act, renderHook } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import type { SyncActionsDeps } from '../workspaceStore/useSyncActions';
import type { SyncConflictResolutionDeps } from '../workspaceStore/useSyncConflictResolution';
import type { CloudSyncClientPort } from '../workspaceStore/useCloudSyncActions';
import type { CloudSyncClientState } from '../../storage/cloudAppFolderSync';
import type { StorageProtectionStatus } from '../../storage/storageProtection';

const hoisted = vi.hoisted(() => ({
  runCloudAppFolderSync: vi.fn(),
  getCloudSyncClientState: vi.fn(),
  resetPersistedCloudCircuitBreaker: vi.fn(),
  acknowledgeCloudCircuitBreakerWarning: vi.fn(),
  appendSyncConflictsToIdb: vi.fn(async () => undefined),
  saveSyncConflictInIdb: vi.fn(async () => undefined),
  replaceSyncOperationsInIdb: vi.fn(async () => undefined),
  loadAllSyncOperationsFromIdb: vi.fn(async () => [] as SyncOperation[]),
  logDiagnosticEvent: vi.fn(),
  mergeDeltaOperations: vi.fn(),
  loadOpfsColdBundle: vi.fn(),
  deleteOpfsColdBundle: vi.fn(async () => undefined),
  listOpfsVaultBackups: vi.fn(async () => [] as { key: string }[]),
  saveOpfsVaultBackup: vi.fn(async () => null),
  flushOpfsBackupsToSyncFolder: vi.fn(async () => ({ pushed: 0 })),
  configureBackupSyncFolder: vi.fn(),
  reauthorizeBackupSyncFolder: vi.fn(),
  disconnectBackupSyncFolder: vi.fn(),
  isOpfsSupported: vi.fn(() => false),
  clearPriorUseSentinel: vi.fn(),
  clearOpfsPruneSyncWarning: vi.fn(),
  downloadTextFile: vi.fn(async () => undefined),
  markPreUpgradeBackupVerified: vi.fn(),
  purgeOpfsTmp: vi.fn(async () => ({ filesRemoved: 2, bytesFreed: 64 })),
  requestPersistentStorage: vi.fn(),
  checkStorageStatus: vi.fn(),
}));

vi.mock('../../storage/cloudAppFolderSyncClientState', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/cloudAppFolderSyncClientState')>();
  return {
    ...actual,
    getCloudSyncClientState: hoisted.getCloudSyncClientState,
    resetPersistedCloudCircuitBreaker: hoisted.resetPersistedCloudCircuitBreaker,
    acknowledgeCloudCircuitBreakerWarning: hoisted.acknowledgeCloudCircuitBreakerWarning,
  };
});

vi.mock('../../storage/cloudAppFolderSync', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/cloudAppFolderSync')>();
  return {
    ...actual,
    runCloudAppFolderSync: hoisted.runCloudAppFolderSync,
    getCloudSyncClientState: hoisted.getCloudSyncClientState,
    resetPersistedCloudCircuitBreaker: hoisted.resetPersistedCloudCircuitBreaker,
    acknowledgeCloudCircuitBreakerWarning: hoisted.acknowledgeCloudCircuitBreakerWarning,
  };
});

vi.mock('../../storage/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/localSyncChannels')>();
  return {
    ...actual,
    appendSyncConflictsToIdb: hoisted.appendSyncConflictsToIdb,
    saveSyncConflictInIdb: hoisted.saveSyncConflictInIdb,
    replaceSyncOperationsInIdb: hoisted.replaceSyncOperationsInIdb,
    loadAllSyncOperationsFromIdb: hoisted.loadAllSyncOperationsFromIdb,
    configureBackupSyncFolder: hoisted.configureBackupSyncFolder,
    reauthorizeBackupSyncFolder: hoisted.reauthorizeBackupSyncFolder,
    disconnectBackupSyncFolder: hoisted.disconnectBackupSyncFolder,
  };
});

vi.mock('../../storage/opfsStorage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/opfsStorage')>();
  return {
    ...actual,
    loadOpfsColdBundle: hoisted.loadOpfsColdBundle,
    deleteOpfsColdBundle: hoisted.deleteOpfsColdBundle,
    listOpfsVaultBackups: hoisted.listOpfsVaultBackups,
    saveOpfsVaultBackup: hoisted.saveOpfsVaultBackup,
    flushOpfsBackupsToSyncFolder: hoisted.flushOpfsBackupsToSyncFolder,
    isOpfsSupported: hoisted.isOpfsSupported,
    clearPriorUseSentinel: hoisted.clearPriorUseSentinel,
    clearOpfsPruneSyncWarning: hoisted.clearOpfsPruneSyncWarning,
  };
});

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return { ...actual, logDiagnosticEvent: hoisted.logDiagnosticEvent };
});

vi.mock('../../domain/syncOutbox/merge', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../domain/syncOutbox/merge')>();
  return { ...actual, mergeDeltaOperations: hoisted.mergeDeltaOperations };
});

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return { ...actual, downloadTextFile: hoisted.downloadTextFile };
});

vi.mock('../../storage/pwaUpdateManager', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/pwaUpdateManager')>();
  return { ...actual, markPreUpgradeBackupVerified: hoisted.markPreUpgradeBackupVerified };
});

vi.mock('../../storage/opfsTempStream', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/opfsTempStream')>();
  return { ...actual, purgeOpfsTmp: hoisted.purgeOpfsTmp };
});

vi.mock('../../storage/storageProtection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/storageProtection')>();
  return {
    ...actual,
    checkStorageStatus: hoisted.checkStorageStatus,
    requestPersistentStorage: hoisted.requestPersistentStorage,
  };
});

vi.mock('../../app/ModuleHider', () => ({
  isAppRouteEnabled: () => true,
}));

const { useSyncActions } = await import('../workspaceStore/useSyncActions');
const { useSyncOutbox } = await import('../workspaceStore/useSyncOutbox');
const {
  resolveAllSyncConflictsAction,
  useSyncConflictResolution,
} = await import('../workspaceStore/useSyncConflictResolution');
const { useSyncConflictDismissal } = await import('../workspaceStore/useSyncConflictDismissal');
const { useCloudSyncActions } = await import('../workspaceStore/useCloudSyncActions');
const { useStorageStatus } = await import('../workspaceStore/useStorageStatus');
const { SyncConflictSliceProvider, useSyncConflictSlice, selectOpenConflicts } = await import(
  '../workspaceStore/syncConflictSlice'
);
const { SyncStateSliceProvider, useSyncStateSlice, selectPendingOperationCount } = await import(
  '../workspaceStore/syncStateSlice'
);
const { VaultSliceProvider, useVaultSlice } = await import('../workspaceStore/vaultSlice');

const snapshot = {
  settings: { defaultSpecies: 'Rabbit' },
  animals: [],
  breedings: [],
  careLogs: [],
  photos: [],
} as unknown as WorkspaceSnapshot;

const op = (id: string, over: Partial<SyncOperation> = {}): SyncOperation =>
  ({ op_id: id, entity_uuid: 'u1', record_rev: 1, ...over }) as unknown as SyncOperation;

const conflict = (over: Partial<SyncConflictEntry> = {}): SyncConflictEntry =>
  ({
    conflict_id: 'c1',
    entity_type: 'animal',
    entity_uuid: 'u1',
    entity_label: 'Doe #12',
    field_name: 'weight',
    winning_value: '4.2',
    losing_value: '3.9',
    resolved: false,
    ...over,
  }) as unknown as SyncConflictEntry;

afterEach(() => {
  vi.clearAllMocks();
  hoisted.mergeDeltaOperations.mockReset();
  hoisted.loadAllSyncOperationsFromIdb.mockResolvedValue([]);
  hoisted.isOpfsSupported.mockReturnValue(false);
  hoisted.flushOpfsBackupsToSyncFolder.mockResolvedValue({ pushed: 0 });
});

function syncDeps(over: Partial<SyncConflictResolutionDeps> = {}): SyncConflictResolutionDeps {
  const engine = {
    createOperation: vi.fn(() => op('new')),
    mergeOperations: vi.fn(() => ({
      nextSnapshot: { animals: [{ id: 'merged' }] } as unknown as WorkspaceSnapshot,
      mergedOperations: [op('m1')],
    })),
  };
  return {
    enqueueStoreMutation: (async (task: () => Promise<unknown>) => task()) as never,
    snapshotRef: { current: snapshot },
    syncConflicts: [conflict()],
    setSyncConflicts: vi.fn() as never,
    syncOperationsRef: { current: [op('ref1')] },
    syncOperationsHydratedRef: { current: true },
    setSyncOperations: vi.fn() as never,
    deviceId: 'dev-1',
    allocateNextLogicalCounter: vi.fn(() => 9),
    nextEntityRev: vi.fn(() => 3),
    nowIsoUtc: vi.fn(() => '2026-01-01T00:00:00.000Z'),
    loadSyncOperations: vi.fn(async () => [op('loaded')]),
    replaceSnapshot: vi.fn(async () => undefined),
    replaceSyncOperations: vi.fn(async () => undefined),
    rebuildMaxRevIndex: vi.fn(),
    saveConflict: vi.fn(async () => undefined),
    reloadFromAdapter: vi.fn(async () => undefined),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    engine: engine as never,
    ...over,
  };
}

describe('resolveAllSyncConflictsAction and the resolution wrapper', () => {
  it('applies every open conflict in one merge and shrinks the review list', async () => {
    const setSyncConflicts = vi.fn((update: unknown) => {
      if (typeof update === 'function') {
        return (update as (prev: SyncConflictEntry[]) => SyncConflictEntry[])([
          conflict(),
          conflict({ conflict_id: 'c2', entity_uuid: 'u2' }),
          conflict({ conflict_id: 'c3', resolved: true }),
        ]);
      }
      return update;
    });
    const deps = syncDeps({
      setSyncConflicts: setSyncConflicts as never,
      syncConflicts: [conflict(), conflict({ conflict_id: 'c2', entity_uuid: 'u2' })],
    });

    const resolved = await act(() =>
      resolveAllSyncConflictsAction(deps, 'losing', ['c1', 'c2'])
    );

    expect(resolved).toBe(2);
    expect(deps.engine!.mergeOperations).toHaveBeenCalledTimes(1);
    expect((deps.engine!.mergeOperations as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][2]).toHaveLength(2);
    expect(deps.replaceSnapshot).toHaveBeenCalledTimes(1);
    expect(deps.saveConflict).toHaveBeenCalledTimes(2);
    expect(deps.notify).toHaveBeenCalledWith('Applied losing values for 2 sync conflicts.');
    const next = setSyncConflicts.mock.results[0].value as SyncConflictEntry[];
    expect(next).toHaveLength(3);
    expect(next.filter((entry) => !entry.resolved)).toHaveLength(0);
  });

  it('routes an array id from the hook through the bulk action', async () => {
    const deps = syncDeps();
    const { result } = renderHook(() => useSyncConflictResolution(deps));

    await act(() => result.current.resolveSyncConflict(['c1'], 'winning'));

    expect(deps.saveConflict).toHaveBeenCalledWith(
      expect.objectContaining({ conflict_id: 'c1', resolved: true })
    );
    expect(deps.notify).toHaveBeenCalledWith('Applied winning values for 1 sync conflict.');
  });

  it('dismisses through the hook wrapper without touching the snapshot', async () => {
    const saveConflict = vi.fn(async () => undefined);
    const setSyncConflicts = vi.fn() as never;
    const { result } = renderHook(() =>
      useSyncConflictDismissal({
        syncConflicts: [conflict()],
        setSyncConflicts,
        saveConflict,
        nowIsoUtc: () => '2026-02-02T00:00:00.000Z',
      })
    );

    await act(() => result.current.dismissSyncConflict('c1'));
    await act(() => result.current.dismissSyncConflict('missing'));

    expect(saveConflict).toHaveBeenCalledTimes(1);
    const saved = (saveConflict.mock.calls as unknown[][])[0][0] as SyncConflictEntry;
    expect(saved.resolved).toBe(true);
    expect(typeof saved.resolved_at).toBe('string');
  });
});

describe('useCloudSyncActions hook wrappers', () => {
  function makeClient(): CloudSyncClientPort {
    const state = { settings: { provider: 'google_drive', enabled: false } } as unknown as CloudSyncClientState;
    return {
      updatePersistedSettings: vi.fn(() => state),
      setMemoryToken: vi.fn(() => true),
      clearMemoryToken: vi.fn(),
      readClientState: vi.fn(() => state),
      startPkceRedirect: vi.fn(async () => undefined),
    };
  }

  it('forwards every control to the injected client port and mirrors its state', async () => {
    const client = makeClient();
    const setCloudSyncState = vi.fn() as never;
    const notify = vi.fn();
    const { result } = renderHook(() =>
      useCloudSyncActions({ setCloudSyncState, notify, client })
    );

    act(() => {
      result.current.updateCloudSyncSettings({ enabled: true });
      expect(result.current.connectCloudSyncAccessToken('onedrive', 'tok')).toBe(true);
      result.current.disconnectCloudSync('google_drive');
    });
    await act(async () => {
      await result.current.startCloudSyncPkce('google_drive', 'client-id');
    });

    expect(client.updatePersistedSettings).toHaveBeenCalledWith({ enabled: true });
    expect(client.setMemoryToken).toHaveBeenCalledWith('onedrive', 'tok');
    expect(notify).toHaveBeenCalledWith(
      'Connected OneDrive AppRoot (access token held in memory only).'
    );
    expect(client.clearMemoryToken).toHaveBeenCalledWith('google_drive');
    expect(notify).toHaveBeenCalledWith('Disconnected cloud app-folder access token from memory.');
    expect(client.startPkceRedirect).toHaveBeenCalledWith('google_drive', 'client-id');
    expect(setCloudSyncState).toHaveBeenCalledTimes(4);
  });
});

describe('useSyncOutbox bookkeeping', () => {
  it('prunes expired operations and logs the drop count', async () => {
    const expired = op('old', { timestamp: '2000-01-01T00:00:00.000Z' } as never);
    const fresh = op('fresh', { timestamp: new Date().toISOString() } as never);
    const { result } = renderHook(() =>
      useSyncOutbox({ syncOperationsRef: { current: [] }, setSyncOperations: vi.fn() as never })
    );

    await act(() => result.current.replaceSyncOperationsWithRetention([expired, fresh]));

    expect(hoisted.replaceSyncOperationsInIdb).toHaveBeenCalled();
    expect(hoisted.logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({ level: 'info', category: 'storage' })
    );
  });

  it('resolves immediately once the revision index is ready and again for the cached promise', async () => {
    const { result } = renderHook(() =>
      useSyncOutbox({ syncOperationsRef: { current: [] }, setSyncOperations: vi.fn() as never })
    );

    await act(async () => {
      await result.current.ensureMaxRevIndexInitialized();
    });
    await act(async () => {
      await result.current.ensureMaxRevIndexInitialized();
    });

    expect(hoisted.loadAllSyncOperationsFromIdb).toHaveBeenCalledTimes(1);
  });

  it('marks the index ready and logs a warning when the outbox read fails', async () => {
    hoisted.loadAllSyncOperationsFromIdb.mockRejectedValueOnce(new Error('outbox gone'));
    const { result } = renderHook(() =>
      useSyncOutbox({ syncOperationsRef: { current: [] }, setSyncOperations: vi.fn() as never })
    );

    await act(async () => {
      await result.current.ensureMaxRevIndexInitialized();
    });

    expect(hoisted.logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({ level: 'warn', category: 'storage' })
    );
    await act(async () => {
      await result.current.ensureMaxRevIndexInitialized();
    });
    expect(hoisted.loadAllSyncOperationsFromIdb).toHaveBeenCalledTimes(1);
  });
});

describe('useStorageStatus controls', () => {
  it('purges the OPFS temp workspace and asks for a persistent lock', async () => {
    hoisted.requestPersistentStorage.mockResolvedValue({
      supported: true,
      persisted: true,
      usageBytes: 1,
      quotaBytes: 2,
    } as unknown as StorageProtectionStatus);
    const setStorageStatus = vi.fn() as never;
    const { result } = renderHook(() =>
      useStorageStatus({
        setStorageStatus,
        setOpfsVaultBackups: vi.fn() as never,
        setRollingBackups: vi.fn() as never,
        setColdStoreBundles: vi.fn() as never,
        setBackupSyncStatus: vi.fn() as never,
        setPruneSyncWarning: vi.fn() as never,
        notify: vi.fn(),
      })
    );

    await act(async () => {
      const purged = await result.current.purgeOpfsTempWorkspace();
      expect(purged).toEqual({ filesRemoved: 2, bytesFreed: 64 });
    });
    await act(async () => {
      const status = await result.current.triggerPersistentStorageRequest();
      expect(status).toMatchObject({ persisted: true });
    });

    expect(hoisted.purgeOpfsTmp).toHaveBeenCalledTimes(1);
    expect(hoisted.requestPersistentStorage).toHaveBeenCalledTimes(1);
    expect(setStorageStatus).toHaveBeenCalled();
  });

  it('drops a storage-status refresh that settles after unmount', async () => {
    let releaseStatus!: (value: StorageProtectionStatus) => void;
    hoisted.checkStorageStatus.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          releaseStatus = resolve;
        })
    );
    const setStorageStatus = vi.fn();
    const { result, unmount } = renderHook(() =>
      useStorageStatus({
        setStorageStatus,
        setOpfsVaultBackups: vi.fn(),
        setRollingBackups: vi.fn(),
        setColdStoreBundles: vi.fn(),
        setBackupSyncStatus: vi.fn(),
        setPruneSyncWarning: vi.fn(),
        notify: vi.fn(),
      })
    );

    const pending = result.current.refreshStorageStatus();
    unmount();
    releaseStatus({
      supported: true,
      persisted: false,
      usageBytes: 0,
      quotaBytes: 1,
      percentUsed: 0,
      checkedAtIso: '2026-01-01T00:00:00.000Z',
      isNativeWrapper: false,
      nativeContainerInfo: null,
    });
    await pending;

    expect(setStorageStatus).not.toHaveBeenCalled();
  });

  it('drops a vault and cold-store refresh that settles after unmount', async () => {
    // A store unmounted while the vault listing is in flight used to apply the late result into
    // state; in jsdom the environment can be gone by then, so React threw `window is not defined`.
    let releaseVaults!: (value: { key: string }[]) => void;
    hoisted.listOpfsVaultBackups.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          releaseVaults = resolve;
        })
    );
    const setOpfsVaultBackups = vi.fn();
    const setRollingBackups = vi.fn();
    const setColdStoreBundles = vi.fn();
    const setBackupSyncStatus = vi.fn();
    const setPruneSyncWarning = vi.fn();
    const { result, unmount } = renderHook(() =>
      useStorageStatus({
        setStorageStatus: vi.fn(),
        setOpfsVaultBackups,
        setRollingBackups,
        setColdStoreBundles,
        setBackupSyncStatus,
        setPruneSyncWarning,
        notify: vi.fn(),
      })
    );

    const pending = result.current.refreshVaultAndColdStore();
    unmount();
    releaseVaults([{ key: 'vault.zip' }]);
    await pending;

    expect(setOpfsVaultBackups).not.toHaveBeenCalled();
    expect(setRollingBackups).not.toHaveBeenCalled();
    expect(setColdStoreBundles).not.toHaveBeenCalled();
    expect(setBackupSyncStatus).not.toHaveBeenCalled();
    expect(setPruneSyncWarning).not.toHaveBeenCalled();
  });
});

describe('the context slices refuse to be read outside their provider', () => {
  it('throws a named error for each slice hook', () => {
    expect(() => renderHook(() => useSyncConflictSlice())).toThrow(
      'useSyncConflictSlice must be used inside <SyncConflictSliceProvider>.'
    );
    expect(() => renderHook(() => useSyncStateSlice())).toThrow(
      'useSyncStateSlice must be used inside <SyncStateSliceProvider>.'
    );
    expect(selectPendingOperationCount([op('a'), op('b'), op('c')])).toBe(3);
    expect(() => renderHook(() => useVaultSlice())).toThrow(
      'useVaultSlice must be used inside <VaultSliceProvider>.'
    );
  });

  it('serves the open-conflict list through the provider', () => {
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(
        SyncConflictSliceProvider as never,
        {
          syncConflicts: [conflict(), conflict({ conflict_id: 'c2', resolved: true })],
          resolveSyncConflict: vi.fn(async () => undefined),
          dismissSyncConflict: vi.fn(async () => undefined),
        } as never,
        children
      );
    const { result } = renderHook(() => useSyncConflictSlice(), { wrapper });

    expect(result.current.openConflicts.map((entry) => entry.conflict_id)).toEqual(['c1']);
    expect(selectOpenConflicts([conflict({ resolved: true })])).toEqual([]);
  });
});

function syncActionDeps(over: Partial<SyncActionsDeps> = {}): SyncActionsDeps {
  const runState = { settings: { provider: 'google_drive', enabled: false } } as unknown as CloudSyncClientState;
  hoisted.getCloudSyncClientState.mockReturnValue({
    settings: { provider: 'google_drive', enabled: true, autoBackgroundSync: true },
    circuitBreaker: { tripped: false, pausedAutomatedSync: false },
    hasMemoryTokenByProvider: { google_drive: true },
    state: runState,
  });
  return {
    adapterRef: { current: null },
    snapshot,
    hydrateSnapshotForExport: vi.fn(async (next) => next ?? snapshot),
    mirrorSnapshotToNativeVaultIfWrapped: vi.fn(async () => false),
    clearLocalSyncAndBackupReminderState: vi.fn(async () => undefined),
    loadSyncOperationsFromIdbAndIndex: vi.fn(async () => []),
    replaceSyncOperationsWithRetention: vi.fn(async () => undefined),
    rebuildMaxRevIndex: vi.fn(),
    refreshStorageStatus: vi.fn(async () => undefined),
    refreshVaultAndColdStore: vi.fn(async () => undefined),
    syncOperationsRef: { current: [] },
    syncOperationsHydratedRef: { current: true },
    cloudBackgroundTimerRef: { current: null },
    snapshotRef: { current: snapshot },
    restoreOpfsVaultBackupUnqueued: vi.fn(async () => undefined),
    photoCacheRef: { current: new Map() } as never,
    recordBackupExport: vi.fn(async () => undefined),
    syncOperations: [],
    wipedRecoveryContext: null,
    setBackupSyncStatus: vi.fn() as never,
    setCloudSyncBusy: vi.fn() as never,
    setCloudSyncState: vi.fn() as never,
    setErrorMessage: vi.fn() as never,
    setPruneSyncWarning: vi.fn() as never,
    setRoute: vi.fn(),
    setSelectedAnimalId: vi.fn() as never,
    setPedigreeAnimalId: vi.fn() as never,
    setActiveSpeciesName: vi.fn() as never,
    setSnapshot: vi.fn() as never,
    setSyncConflicts: vi.fn() as never,
    setSyncOperations: vi.fn() as never,
    setWipedRecoveryContext: vi.fn() as never,
    deviceId: 'dev-1',
    notify: vi.fn(),
    reloadFromAdapter: vi.fn(async () => undefined),
    reportPersistenceFailure: vi.fn(),
    enqueueStoreMutation: (async (task: () => Promise<unknown>) => task()) as never,
    nextEntityRev: vi.fn(() => 2) as never,
    allocateNextLogicalCounter: vi.fn(() => 4) as never,
    recordOutboxOps: vi.fn(async () => undefined) as never,
    ...over,
  } as SyncActionsDeps;
}

describe('useSyncActions residual arms', () => {
  it('does nothing when a delta import arrives before any snapshot exists', async () => {
    const deps = syncActionDeps({ snapshot: null, snapshotRef: { current: null } });
    const { result } = renderHook(() => useSyncActions(deps));

    await act(() => result.current.importDeltaOperations([op('in')]));

    expect(hoisted.mergeDeltaOperations).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('reports an empty delta merge and does not touch the adapter', async () => {
    hoisted.mergeDeltaOperations.mockReturnValue({
      appliedOpCount: 0,
      newConflicts: [],
      nextSnapshot: snapshot,
      mergedOperations: [],
    });
    const replaceSnapshot = vi.fn(async () => undefined);
    const deps = syncActionDeps({
      adapterRef: { current: { replaceSnapshot } as never },
    });
    const { result } = renderHook(() => useSyncActions(deps));

    await act(() => result.current.importDeltaOperations([op('in')]));

    expect(deps.notify).toHaveBeenCalledWith(
      'Delta sync checked — no changes from other devices.'
    );
    expect(replaceSnapshot).not.toHaveBeenCalled();
  });

  it('returns a P2P summary without a snapshot and skips the merge block for a no-op result', async () => {
    const withoutSnapshot = syncActionDeps({ snapshot: null, snapshotRef: { current: null } });
    const first = renderHook(() => useSyncActions(withoutSnapshot));
    const summary = await act(() => first.result.current.reconcileP2pOutboxOps([op('in')], 'peer-2'));
    expect(summary).toMatchObject({ appliedOpCount: 0 });

    hoisted.mergeDeltaOperations.mockReturnValue({
      appliedOpCount: 0,
      newConflicts: [],
      nextSnapshot: snapshot,
      mergedOperations: [],
    });
    const noop = syncActionDeps();
    const second = renderHook(() => useSyncActions(noop));
    const quiet = await act(() => second.result.current.reconcileP2pOutboxOps([op('in')]));
    expect(quiet).toMatchObject({ appliedOpCount: 0 });
    expect(noop.notify).not.toHaveBeenCalled();
    expect(noop.replaceSyncOperationsWithRetention).not.toHaveBeenCalled();
  });

  it('merges a peer reconciliation that applies operations and notifies once', async () => {
    hoisted.mergeDeltaOperations.mockReturnValue({
      appliedOpCount: 2,
      newConflicts: [conflict()],
      nextSnapshot: snapshot,
      mergedOperations: [op('m1'), op('m2')],
    });
    const replaceSnapshot = vi.fn(async () => undefined);
    const deps = syncActionDeps({ adapterRef: { current: { replaceSnapshot } as never } });
    const { result } = renderHook(() => useSyncActions(deps));

    const summary = await act(() => result.current.reconcileP2pOutboxOps([op('in')], 'peer-2'));

    expect(summary.appliedOpCount).toBe(2);
    expect(replaceSnapshot).toHaveBeenCalledWith(snapshot);
    expect(hoisted.appendSyncConflictsToIdb).toHaveBeenCalled();
    expect(deps.reloadFromAdapter).toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith('LAN P2P merged 2 op(s); 1 conflict(s) logged.');
  });

  it('merges remote operations the cloud run hands back, and reports each manual outcome', async () => {
    hoisted.mergeDeltaOperations.mockReturnValue({
      appliedOpCount: 1,
      newConflicts: [],
      nextSnapshot: snapshot,
      mergedOperations: [op('m')],
    });
    const replaceSnapshot = vi.fn(async () => undefined);
    const deps = syncActionDeps({ adapterRef: { current: { replaceSnapshot } as never } });
    const { result } = renderHook(() => useSyncActions(deps));

    hoisted.runCloudAppFolderSync.mockImplementation(async (args: {
      onMergeRemoteOperations: (ops: SyncOperation[]) => Promise<void>;
      getSnapshotForRollingBackup: () => Promise<WorkspaceSnapshot | null>;
    }) => {
      expect(await args.getSnapshotForRollingBackup()).toBe(snapshot);
      await args.onMergeRemoteOperations([]);
      await args.onMergeRemoteOperations([op('remote')]);
      return {
        ok: true,
        state: { settings: {} },
        uploadedOpsCount: 2,
        uploadedChunksCount: 1,
        chunkStrategy: 'tight_storage_incremental',
        pulledOpsCount: 3,
      };
    });
    await act(() => result.current.runManualCloudSyncNow());
    expect(deps.notify).toHaveBeenCalledWith(
      'Cloud App-Folder Sync complete (2 ops uploaded across 1 tight-storage incremental chunk(s), 3 pulled).'
    );

    hoisted.runCloudAppFolderSync.mockResolvedValue({
      ok: false,
      circuitBreakerTripped: true,
      error: '',
      state: {},
    });
    await act(() => result.current.runManualCloudSyncNow());
    expect(deps.setErrorMessage).toHaveBeenCalledWith(
      'Cloud storage/quota limit hit (HTTP 403/507). Automated cloud sync paused; local IndexedDB saves are unaffected.'
    );

    hoisted.runCloudAppFolderSync.mockResolvedValue({
      ok: false,
      circuitBreakerTripped: false,
      skipReason: 'No access token',
      state: {},
    });
    await act(() => result.current.runManualCloudSyncNow());
    expect(deps.setErrorMessage).toHaveBeenCalledWith(
      'Cloud sync did not run. Check your sign-in and connection, then try sync again.'
    );
    expect(deps.setCloudSyncBusy).toHaveBeenCalledWith(false);
  });

  it('clears a pending background timer before scheduling the next cloud run', async () => {
    vi.useFakeTimers();
    try {
      hoisted.runCloudAppFolderSync.mockResolvedValue({ ok: true, state: {} });
      const deps = syncActionDeps();
      const { result } = renderHook(() => useSyncActions(deps));

      await act(async () => {
        result.current.scheduleBackgroundCloudSync();
      });
      const firstTimer = deps.cloudBackgroundTimerRef.current;
      expect(firstTimer).not.toBeNull();

      await act(async () => {
        result.current.scheduleBackgroundCloudSync();
      });
      expect(deps.cloudBackgroundTimerRef.current).not.toBe(firstTimer);

      await act(async () => {
        vi.advanceTimersByTime(1800);
      });
      expect(hoisted.runCloudAppFolderSync).toHaveBeenCalledWith(
        expect.objectContaining({ trigger: 'auto_background', uploadRollingBackup: false })
      );
      expect(deps.cloudBackgroundTimerRef.current).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('skips the background schedule when the client state does not allow it', () => {
    const deps = syncActionDeps();
    hoisted.getCloudSyncClientState.mockReturnValue({
      settings: { provider: 'google_drive', enabled: false, autoBackgroundSync: true },
      circuitBreaker: { tripped: false, pausedAutomatedSync: false },
      hasMemoryTokenByProvider: { google_drive: true },
    });
    const { result } = renderHook(() => useSyncActions(deps));

    act(() => {
      result.current.scheduleBackgroundCloudSync();
    });

    expect(deps.cloudBackgroundTimerRef.current).toBeNull();
  });

  it('stops a cold-store bundle restore when no fresh base can be read', async () => {
    const deps = syncActionDeps({ adapterRef: { current: null }, snapshotRef: { current: null } });
    const { result } = renderHook(() => useSyncActions(deps));

    await act(() => result.current.restoreColdStoreBundle('archive-1'));

    expect(hoisted.loadOpfsColdBundle).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('rebuilds with the sample seed and the empty seed through the clean-database path', async () => {
    const rebuildCleanDatabase = vi.fn(async () => snapshot);
    const deps = syncActionDeps({
      adapterRef: { current: { rebuildCleanDatabase } as never },
    });
    const { result } = renderHook(() => useSyncActions(deps));

    await act(() => result.current.startFreshAfterWipedRecovery());
    expect(rebuildCleanDatabase).toHaveBeenCalledWith({
      lightweightPhotos: true,
      initialSeed: 'sample',
    });
    expect(deps.notify).toHaveBeenCalledWith('Reloaded the sample herds (0 sample animals).');

    await act(() => result.current.startOverEmptyAfterWipedRecovery());
    expect(rebuildCleanDatabase).toHaveBeenLastCalledWith({
      lightweightPhotos: true,
      initialSeed: 'empty',
    });
    expect(deps.notify).toHaveBeenCalledWith(
      'Started over with an empty workspace — your preset species are ready.'
    );
    expect(deps.setRoute).toHaveBeenCalledWith('home');
  });
});
