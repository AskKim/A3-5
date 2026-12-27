// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Everything that moves a barn between devices has to tell the truth about it:
 * a LAN peer's edits, the cloud app-folder sync, the pre-upgrade safety backup, and the archive
 * downloads. A silent failure here means a breeder believes their herd is safe when it is not.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `useSyncActions` (src/hooks/workspaceStore/useSyncActions.ts): P2P reconciliation, the local delta
 * payload, cloud app-folder sync and its background timer, the pre-upgrade backup, prune-warning
 * dismissal, archive download/delete and the wiped-recovery entry points.
 *
 * The merge itself (`mergeDeltaOperations`) stays real, so the applied counts and conflicts are the
 * ones the app produces; only the storage/cloud boundaries are stubbed. The Backup Sync folder
 * actions are covered separately in `backupSyncFolderActions.test.tsx` and are not repeated here.
 */

import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultCloudSyncState } from '../../domain/cloudAppFolderSync';
import type { WorkspaceTask } from '../../domain/models';
import { diffEntityFieldsToOperations } from '../../domain/syncOutbox';
import type { SyncOperation } from '../../domain/syncOutbox';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import type { CloudSyncClientState, RunCloudAppFolderSyncResult } from '../../storage/cloudAppFolderSync';
import type { WipedStorageRecoveryContext } from '../../storage/opfsStorage';
import type { WorkspaceSnapshot } from '../../domain/models';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';
import { useSyncActions, type SyncActionsDeps } from '../workspaceStore/useSyncActions';
import {
  resetConnectivityStateForTests,
  setManualOfflineMode,
} from '../../storage/storageProtection';

const TS = '2026-04-10T10:00:00.000Z';
const TS2 = '2026-04-10T11:00:00.000Z';

const cloud = vi.hoisted(() => ({
  run: vi.fn(),
  state: vi.fn(),
  reset: vi.fn(),
  acknowledge: vi.fn(),
}));

const opfs = vi.hoisted(() => ({
  supported: vi.fn(),
  save: vi.fn(),
  list: vi.fn(),
  clearWarning: vi.fn(),
  flush: vi.fn(),
  loadArchive: vi.fn(),
  deleteArchive: vi.fn(),
  readBlob: vi.fn(),
}));

const channels = vi.hoisted(() => ({
  appendConflicts: vi.fn(),
  saveConflict: vi.fn(),
  configure: vi.fn(),
  reauthorize: vi.fn(),
  disconnect: vi.fn(),
}));

const files = vi.hoisted(() => ({
  downloadText: vi.fn(),
  downloadBlob: vi.fn(),
}));

const pwa = vi.hoisted(() => ({ markVerified: vi.fn() }));

vi.mock('../../storage/cloudAppFolderSync', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/cloudAppFolderSync')>();
  return {
    ...actual,
    runCloudAppFolderSync: (...args: unknown[]) => cloud.run(...args),
  };
});

vi.mock('../../storage/cloudAppFolderSyncClientState', async (importOriginal) => {
  const actual = await importOriginal<
    typeof import('../../storage/cloudAppFolderSyncClientState')
  >();
  return {
    ...actual,
    getCloudSyncClientState: () => cloud.state(),
    resetPersistedCloudCircuitBreaker: () => cloud.reset(),
    acknowledgeCloudCircuitBreakerWarning: () => cloud.acknowledge(),
  };
});

vi.mock('../../storage/opfsStorage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/opfsStorage')>();
  return {
    ...actual,
    isOpfsSupported: () => opfs.supported(),
    saveOpfsVaultBackup: (...args: unknown[]) => opfs.save(...args),
    listOpfsVaultBackups: (...args: unknown[]) => opfs.list(...args),
    clearOpfsPruneSyncWarning: (...args: unknown[]) => opfs.clearWarning(...args),
    flushOpfsBackupsToSyncFolder: (...args: unknown[]) => opfs.flush(...args),
    loadOpfsColdBundle: (...args: unknown[]) => opfs.loadArchive(...args),
    deleteOpfsColdBundle: (...args: unknown[]) => opfs.deleteArchive(...args),
    readOpfsColdBundleBlob: (...args: unknown[]) => opfs.readBlob(...args),
  };
});

vi.mock('../../storage/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/localSyncChannels')>();
  return {
    ...actual,
    appendSyncConflictsToIdb: (...args: unknown[]) => channels.appendConflicts(...args),
    saveSyncConflictInIdb: (...args: unknown[]) => channels.saveConflict(...args),
    configureBackupSyncFolder: (...args: unknown[]) => channels.configure(...args),
    reauthorizeBackupSyncFolder: (...args: unknown[]) => channels.reauthorize(...args),
    disconnectBackupSyncFolder: (...args: unknown[]) => channels.disconnect(...args),
  };
});

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadTextFile: (...args: unknown[]) => files.downloadText(...args),
    downloadBlobDirect: (...args: unknown[]) => files.downloadBlob(...args),
  };
});

vi.mock('../../storage/pwaUpdateManager', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/pwaUpdateManager')>();
  return {
    ...actual,
    markPreUpgradeBackupVerified: (...args: unknown[]) => pwa.markVerified(...args),
  };
});

function cloudState(overrides: Partial<CloudSyncClientState> = {}): CloudSyncClientState {
  const base = createDefaultCloudSyncState();
  return {
    ...base,
    hasMemoryTokenByProvider: { google_drive: false, onedrive: false },
    ...overrides,
    settings: { ...base.settings, ...(overrides.settings ?? {}) },
    circuitBreaker: { ...base.circuitBreaker, ...(overrides.circuitBreaker ?? {}) },
  };
}

function syncResult(
  overrides: Partial<RunCloudAppFolderSyncResult> = {}
): RunCloudAppFolderSyncResult {
  return {
    ok: true,
    skipped: false,
    circuitBreakerTripped: false,
    prunedRollingCount: 0,
    pulledOpsCount: 0,
    uploadedOpsCount: 0,
    uploadedChunksCount: 0,
    uploadedRollingBackupName: null,
    chunkStrategy: 'normal',
    state: cloudState(),
    ...overrides,
  };
}

function makeTask(overrides: Partial<WorkspaceTask> = {}): WorkspaceTask {
  return {
    id: 'task-1',
    species: 'Rabbit',
    title: 'Clean nestbox',
    category: 'Nestbox',
    priority: 'Normal',
    startDateIso: '',
    dueDateIso: '2026-12-01',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    _rev: 1,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function titleOp(title: string, logicalCounter: number, recordRev = 2): SyncOperation {
  return diffEntityFieldsToOperations({
    entityType: 'task',
    previous: makeTask(),
    next: { ...makeTask(), title, _rev: recordRev, updatedAt: TS2 },
    deviceId: 'peer-device',
    nextCounter: () => logicalCounter,
    timestamp: TS2,
    recordRev,
  })[0];
}

interface HarnessOptions {
  snapshot?: Partial<WorkspaceSnapshot>;
  syncOperations?: SyncOperation[];
  hydrated?: boolean;
  noSnapshot?: boolean;
  wipedRecoveryContext?: WipedStorageRecoveryContext | null;
}

function createHarness(options: HarnessOptions = {}) {
  const snapshot = makeEmptySnapshot(options.snapshot ?? {});
  const adapter = createMemoryStorageAdapter(snapshot);
  const snapshotRef: { current: WorkspaceSnapshot | null } = {
    current: options.noSnapshot ? null : snapshot,
  };
  const syncOperations = options.syncOperations ?? [];
  const syncOperationsRef = { current: syncOperations };
  const syncOperationsHydratedRef = { current: options.hydrated ?? true };
  const cloudBackgroundTimerRef: { current: ReturnType<typeof setTimeout> | null } = {
    current: null,
  };
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();
  const recordBackupExport = vi.fn(async () => {});
  const refreshVaultAndColdStore = vi.fn(async () => {});
  const refreshStorageStatus = vi.fn(async () => ({}));
  const restoreOpfsVaultBackupUnqueued = vi.fn(async () => {});
  const replaceSyncOperationsWithRetention = vi.fn(async () => {});
  const rebuildMaxRevIndex = vi.fn();
  const reloadFromAdapter = vi.fn(async () => {});
  const loadSyncOperationsFromIdbAndIndex = vi.fn(async () => syncOperations);
  const setCloudSyncState = vi.fn();
  const setCloudSyncBusy = vi.fn();
  const setErrorMessage = vi.fn();
  const setPruneSyncWarning = vi.fn();
  const setSyncConflicts = vi.fn();
  const setSyncOperations = vi.fn();
  const setSnapshot = vi.fn();
  const setWipedRecoveryContext = vi.fn();
  const setRoute = vi.fn();
  const setActiveSpeciesName = vi.fn();
  const setSelectedAnimalId = vi.fn();
  const setPedigreeAnimalId = vi.fn();
  const setBackupSyncStatus = vi.fn();
  const clearLocalSyncAndBackupReminderState = vi.fn(async () => {});

  const deps: SyncActionsDeps = {
    adapterRef: { current: adapter },
    snapshot: options.noSnapshot ? null : snapshot,
    hydrateSnapshotForExport: async (snap) => snap ?? snapshot,
    mirrorSnapshotToNativeVaultIfWrapped: vi.fn(async () => false),
    clearLocalSyncAndBackupReminderState,
    loadSyncOperationsFromIdbAndIndex,
    replaceSyncOperationsWithRetention,
    rebuildMaxRevIndex,
    refreshStorageStatus,
    refreshVaultAndColdStore,
    syncOperationsRef,
    syncOperationsHydratedRef,
    cloudBackgroundTimerRef,
    snapshotRef,
    restoreOpfsVaultBackupUnqueued,
    photoCacheRef: { current: new BoundedPhotoDataCache(8, 8192) },
    recordBackupExport,
    syncOperations,
    wipedRecoveryContext: options.wipedRecoveryContext ?? null,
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
    enqueueStoreMutation: async <T,>(task: () => Promise<T>) => task(),
    deviceId: 'device-test',
    nextEntityRev: (_entityUuid, currentRev) => (currentRev ?? 0) + 1,
    allocateNextLogicalCounter: (() => {
      let counter = 0;
      return () => {
        counter += 1;
        return counter;
      };
    })(),
    nowIsoUtc: () => TS,
    recordOutboxOps: vi.fn(async () => {}),
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
  };

  const { result } = renderHook(() => useSyncActions(deps));

  return {
    actions: result.current,
    deps,
    adapter,
    notify,
    reportPersistenceFailure,
    recordBackupExport,
    refreshVaultAndColdStore,
    refreshStorageStatus,
    restoreOpfsVaultBackupUnqueued,
    replaceSyncOperationsWithRetention,
    rebuildMaxRevIndex,
    reloadFromAdapter,
    loadSyncOperationsFromIdbAndIndex,
    cloudBackgroundTimerRef,
    setCloudSyncState,
    setCloudSyncBusy,
    setErrorMessage,
    setPruneSyncWarning,
    setSyncConflicts,
    setSyncOperations,
    setSnapshot,
    setWipedRecoveryContext,
    setRoute,
    setActiveSpeciesName,
    clearLocalSyncAndBackupReminderState,
  };
}

function setNavigatorOnline(online: boolean): void {
  Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => online });
}

beforeEach(() => {
  resetConnectivityStateForTests();
  setNavigatorOnline(true);
  cloud.run.mockReset();
  cloud.state.mockReset();
  cloud.reset.mockReset();
  cloud.acknowledge.mockReset();
  for (const fn of Object.values(opfs)) fn.mockReset();
  for (const fn of Object.values(channels)) fn.mockReset();
  for (const fn of Object.values(files)) fn.mockReset();
  pwa.markVerified.mockReset();
  cloud.state.mockReturnValue(cloudState());
});

afterEach(() => {
  vi.useRealTimers();
});

describe('P2P outbox reconciliation', () => {
  it('answers with an empty summary when there is no workspace yet', async () => {
    const h = createHarness({ noSnapshot: true });

    const summary = await h.actions.reconcileP2pOutboxOps([titleOp('Fresh bedding', 5)]);

    expect(summary).toMatchObject({
      peerDeviceId: 'peer',
      receivedOpsCount: 1,
      appliedOpCount: 0,
      newConflictCount: 0,
    });
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('applies a peer edit, records the ops and names the peer', async () => {
    const h = createHarness({ snapshot: { tasks: [makeTask()] } });

    const summary = await h.actions.reconcileP2pOutboxOps(
      [titleOp('Fresh bedding', 5)],
      'peer-7'
    );

    expect(summary).toMatchObject({ peerDeviceId: 'peer-7', appliedOpCount: 1 });
    const saved = await h.adapter.loadSnapshot();
    expect(saved.tasks[0].title).toBe('Fresh bedding');
    expect(h.replaceSyncOperationsWithRetention).toHaveBeenCalledTimes(1);
    expect(h.rebuildMaxRevIndex).toHaveBeenCalledTimes(1);
    expect(h.setSyncOperations).toHaveBeenCalledTimes(1);
    expect(h.reloadFromAdapter).toHaveBeenCalledTimes(1);
    expect(h.notify).toHaveBeenCalledWith('LAN P2P merged 1 op(s) cleanly.');
  });

  it('logs a field collision and still merges the non-conflicting fields', async () => {
    const baseTask = makeTask({
      id: 'task-99',
      title: 'Wean Litter A',
      startDateIso: '2026-04-10',
      dueDateIso: '2026-04-14',
      _rev: 1,
    });
    const localDueOp = diffEntityFieldsToOperations({
      entityType: 'task',
      previous: baseTask,
      next: { ...baseTask, dueDateIso: '2026-04-16', _rev: 2, updatedAt: TS },
      deviceId: 'device-test',
      nextCounter: () => 5,
      timestamp: TS,
      recordRev: 2,
    });
    let counterB = 10;
    const remoteOps = diffEntityFieldsToOperations({
      entityType: 'task',
      previous: baseTask,
      next: {
        ...baseTask,
        startDateIso: '2026-04-11',
        dueDateIso: '2026-04-18',
        _rev: 2,
        updatedAt: TS2,
      },
      deviceId: 'peer-device',
      nextCounter: () => {
        counterB += 1;
        return counterB;
      },
      timestamp: TS2,
      recordRev: 2,
    });

    const h = createHarness({
      snapshot: { tasks: [{ ...baseTask, dueDateIso: '2026-04-16', _rev: 2 }] },
      syncOperations: localDueOp,
    });

    const summary = await h.actions.reconcileP2pOutboxOps(remoteOps, 'peer-b');

    expect(summary.appliedOpCount).toBeGreaterThan(0);
    expect(summary.newConflictCount).toBeGreaterThanOrEqual(1);
    expect(summary.newTaskConflictCount).toBeGreaterThanOrEqual(1);
    expect(channels.appendConflicts).toHaveBeenCalledTimes(1);
    expect(h.setSyncConflicts).toHaveBeenCalledTimes(1);
    const conflictNotifier = h.setSyncConflicts.mock.calls[0][0] as (
      prev: unknown[]
    ) => unknown[];
    expect(conflictNotifier([])).toHaveLength(summary.newConflictCount);
    expect(h.notify).toHaveBeenCalledWith(
      `LAN P2P merged ${summary.appliedOpCount} op(s); ${summary.newConflictCount} conflict(s) logged.`
    );
    const saved = await h.adapter.loadSnapshot();
    expect(saved.tasks[0].startDateIso).toBe('2026-04-11');
    expect(saved.tasks[0].dueDateIso).toBe('2026-04-18');
  });

  it('reports a refused peer write and rethrows for the LAN caller', async () => {
    const h = createHarness({ snapshot: { tasks: [makeTask()] } });
    h.adapter.replaceSnapshot = async () => {
      throw new Error('disk full');
    };

    await expect(
      h.actions.reconcileP2pOutboxOps([titleOp('Fresh bedding', 5)])
    ).rejects.toThrow('disk full');
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'reconcile LAN P2P outbox',
      expect.any(Error)
    );
  });
});

describe('local delta payload', () => {
  it('names the file after this device and carries its own pending operations', () => {
    const localOp = diffEntityFieldsToOperations({
      entityType: 'task',
      previous: makeTask(),
      next: { ...makeTask(), title: 'Fresh bedding', _rev: 2, updatedAt: TS2 },
      deviceId: 'device-test',
      nextCounter: () => 5,
      timestamp: TS2,
      recordRev: 2,
    })[0];
    const h = createHarness({ syncOperations: [localOp, titleOp('Peer edit', 6)] });

    const payload = h.actions.buildLocalDeltaJsonPayload();
    const parsed = JSON.parse(payload.content) as {
      format: string;
      device_id: string;
      operations: unknown[];
    };

    expect(payload.filename).toBe('delta_device-test.json');
    expect(parsed.format).toBe('pedigree-delta-v1');
    expect(parsed.device_id).toBe('device-test');
    expect(parsed.operations).toHaveLength(1);
  });
});

describe('cloud app-folder sync', () => {
  it('reports what a manual sync uploaded and pulled', async () => {
    const result = syncResult({
      uploadedOpsCount: 3,
      uploadedChunksCount: 2,
      pulledOpsCount: 1,
      chunkStrategy: 'tight_storage_incremental',
    });
    cloud.run.mockResolvedValue(result);
    const h = createHarness();

    const returned = await h.actions.runManualCloudSyncNow();

    expect(returned).toBe(result);
    expect(cloud.run).toHaveBeenCalledWith(
      expect.objectContaining({ trigger: 'manual', deviceId: 'device-test', uploadRollingBackup: true })
    );
    expect(h.setCloudSyncBusy.mock.calls).toEqual([[true], [false]]);
    expect(h.setCloudSyncState).toHaveBeenCalledWith(result.state);
    expect(h.notify).toHaveBeenCalledWith(
      'Cloud App-Folder Sync complete (3 ops uploaded across 2 tight-storage incremental chunk(s), 1 pulled).'
    );
  });

  it('explains a tripped quota circuit breaker and a plain skip', async () => {
    cloud.run.mockResolvedValue(
      syncResult({ ok: false, circuitBreakerTripped: true, error: '' })
    );
    const h = createHarness();

    await h.actions.executeCloudAppFolderSync('manual');

    expect(h.setErrorMessage).toHaveBeenCalledWith(
      'Cloud storage/quota limit hit (HTTP 403/507). Automated cloud sync paused; local IndexedDB saves are unaffected.'
    );
    expect(h.notify).not.toHaveBeenCalled();

    const skip = createHarness();
    cloud.run.mockResolvedValue(syncResult({ ok: false, skipped: true, skipReason: 'Sign in required.' }));
    await skip.actions.executeCloudAppFolderSync('manual');
    expect(skip.setErrorMessage).toHaveBeenCalledWith(
      'Cloud sync did not run. Check your sign-in and connection, then try sync again.'
    );
  });

  it('stays quiet on a background tick and never uploads the rolling backup', async () => {
    cloud.run.mockResolvedValue(syncResult({ ok: false, error: 'offline' }));
    const h = createHarness();

    await h.actions.executeCloudAppFolderSync('auto_background');

    expect(h.setCloudSyncBusy).not.toHaveBeenCalled();
    expect(h.notify).not.toHaveBeenCalled();
    expect(h.setErrorMessage).not.toHaveBeenCalled();
    expect(cloud.run).toHaveBeenCalledWith(
      expect.objectContaining({ trigger: 'auto_background', uploadRollingBackup: false })
    );
  });

  it('schedules only when sync is enabled, automatic and holding a token', async () => {
    vi.useFakeTimers();
    const disabled = createHarness();

    cloud.state.mockReturnValue(
      cloudState({ settings: { ...cloudState().settings, enabled: true, autoBackgroundSync: false } })
    );
    disabled.actions.scheduleBackgroundCloudSync();
    await vi.advanceTimersByTimeAsync(2000);
    expect(disabled.cloudBackgroundTimerRef.current).toBeNull();
    expect(cloud.run).not.toHaveBeenCalled();

    const enabled = createHarness();
    cloud.state.mockReturnValue(
      cloudState({
        settings: { ...cloudState().settings, enabled: true, autoBackgroundSync: true },
        hasMemoryTokenByProvider: { google_drive: true, onedrive: false },
      })
    );
    cloud.run.mockResolvedValue(syncResult());
    enabled.actions.scheduleBackgroundCloudSync();
    expect(enabled.cloudBackgroundTimerRef.current).not.toBeNull();

    await vi.advanceTimersByTimeAsync(1800);

    expect(enabled.cloudBackgroundTimerRef.current).toBeNull();
    expect(cloud.run).toHaveBeenCalledWith(
      expect.objectContaining({ trigger: 'auto_background' })
    );
  });

  it('retriggers the background scheduler when Manual Offline Mode is turned off after an offline save', async () => {
    vi.useFakeTimers();
    setManualOfflineMode(true);
    cloud.state.mockReturnValue(
      cloudState({
        settings: { ...cloudState().settings, enabled: true, autoBackgroundSync: true },
        hasMemoryTokenByProvider: { google_drive: true, onedrive: false },
      })
    );
    cloud.run.mockResolvedValue(syncResult());
    const queuedOp = titleOp('Queued offline', 7);
    const h = createHarness({ syncOperations: [queuedOp] });

    // A save while manual-offline calls the scheduler, whose tick is skipped offline.
    act(() => h.actions.scheduleBackgroundCloudSync());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1800);
    });
    cloud.run.mockClear();

    // The browser online event while the switch is still on must not retrigger.
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1800);
    });
    expect(cloud.run).not.toHaveBeenCalled();

    // Turning the switch off retriggers the scheduler with the queued work.
    act(() => setManualOfflineMode(false));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1800);
    });
    expect(cloud.run).toHaveBeenCalledTimes(1);
    expect(cloud.run).toHaveBeenCalledWith(
      expect.objectContaining({ trigger: 'auto_background' })
    );
    const syncArgs = cloud.run.mock.calls[0][0] as {
      loadLocalSyncOperations: () => Promise<SyncOperation[]>;
    };
    expect(await syncArgs.loadLocalSyncOperations()).toEqual([queuedOp]);
  });

  it('retriggers the background scheduler on the browser online event, but not while offline or manual-offline', async () => {
    vi.useFakeTimers();
    cloud.state.mockReturnValue(
      cloudState({
        settings: { ...cloudState().settings, enabled: true, autoBackgroundSync: true },
        hasMemoryTokenByProvider: { google_drive: true, onedrive: false },
      })
    );
    cloud.run.mockResolvedValue(syncResult());
    setNavigatorOnline(false);
    const queuedOp = titleOp('Queued offline', 8);
    const h = createHarness({ syncOperations: [queuedOp] });

    // A save while the browser is offline schedules a tick that is skipped.
    act(() => h.actions.scheduleBackgroundCloudSync());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1800);
    });
    cloud.run.mockClear();

    // Turning the switch off while the browser is still offline must not retrigger.
    act(() => setManualOfflineMode(true));
    act(() => setManualOfflineMode(false));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1800);
    });
    expect(cloud.run).not.toHaveBeenCalled();

    // The browser online event retriggers the scheduler with the queued work.
    setNavigatorOnline(true);
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1800);
    });
    expect(cloud.run).toHaveBeenCalledTimes(1);
    expect(cloud.run).toHaveBeenCalledWith(
      expect.objectContaining({ trigger: 'auto_background' })
    );
    const syncArgs = cloud.run.mock.calls[0][0] as {
      loadLocalSyncOperations: () => Promise<SyncOperation[]>;
    };
    expect(await syncArgs.loadLocalSyncOperations()).toEqual([queuedOp]);
  });

  it('resets the breaker before retrying and acknowledges the warning', async () => {
    const reset = cloudState({ circuitBreaker: { ...cloudState().circuitBreaker, tripped: false } });
    const acknowledged = cloudState({
      circuitBreaker: { ...cloudState().circuitBreaker, trippedAtIso: TS },
    });
    cloud.reset.mockReturnValue(reset);
    cloud.acknowledge.mockReturnValue(acknowledged);
    const result = syncResult({ state: cloudState() });
    cloud.run.mockResolvedValue(result);
    const h = createHarness();

    await h.actions.resetAndRetryCloudSync();
    expect(h.setCloudSyncState).toHaveBeenCalledWith(reset);

    h.actions.dismissCloudCircuitBreakerWarning();
    expect(h.setCloudSyncState).toHaveBeenCalledWith(acknowledged);
  });
});

describe('pre-upgrade safety backup', () => {
  it('downloads a verified backup, mirrors it and records it', async () => {
    opfs.supported.mockReturnValue(true);
    opfs.save.mockResolvedValue(null);
    files.downloadText.mockResolvedValue(undefined);
    const h = createHarness({ snapshot: { animals: [makeAnimal('animal-1')] } });
    (h.deps.mirrorSnapshotToNativeVaultIfWrapped as ReturnType<typeof vi.fn>).mockResolvedValue(
      true
    );

    const result = await h.actions.createAndVerifyPreUpgradeBackup();

    expect(result?.verified).toBe(true);
    expect(result?.checksumSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(result?.fileName).toMatch(/^pedigree-pre-upgrade-backup-.*\.json$/);
    expect(files.downloadText).toHaveBeenCalledWith(
      result?.fileName,
      expect.any(String),
      'application/json'
    );
    expect(opfs.save).toHaveBeenCalledTimes(1);
    expect(h.refreshVaultAndColdStore).toHaveBeenCalledTimes(1);
    expect(h.refreshStorageStatus).toHaveBeenCalledTimes(1);
    expect(h.recordBackupExport).toHaveBeenCalledWith('json', result?.fileName);
    expect(pwa.markVerified).toHaveBeenCalledWith(true);
    expect(h.notify).toHaveBeenCalledWith(
      expect.stringContaining('Verified Pre-Upgrade Safety Backup saved (1 animals')
    );
  });

  it('reports a failed OPFS mirror instead of dropping the safety copy silently', async () => {
    opfs.supported.mockReturnValue(true);
    opfs.save.mockRejectedValue(new Error('OPFS quota exceeded'));
    files.downloadText.mockResolvedValue(undefined);
    const h = createHarness({ snapshot: { animals: [makeAnimal('animal-1')] } });
    (h.deps.mirrorSnapshotToNativeVaultIfWrapped as ReturnType<typeof vi.fn>).mockResolvedValue(
      false
    );

    const result = await h.actions.createAndVerifyPreUpgradeBackup();

    // The downloaded JSON is the keeper's copy, so the export still succeeds; the in-app mirror is
    // what failed, and before this the failure was dropped by `.catch(() => null)`.
    expect(result?.verified).toBe(true);
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'mirror the pre-upgrade backup',
      expect.any(Error)
    );
    expect(h.notify).toHaveBeenCalledWith(
      expect.stringContaining('Verified Pre-Upgrade Safety Backup saved')
    );
  });

  it('returns null without a snapshot and reports a failed download', async () => {
    const empty = createHarness({ noSnapshot: true });
    await expect(empty.actions.createAndVerifyPreUpgradeBackup()).resolves.toBeNull();
    expect(files.downloadText).not.toHaveBeenCalled();

    files.downloadText.mockRejectedValue(new Error('download blocked'));
    const failing = createHarness({ snapshot: { animals: [makeAnimal('animal-1')] } });
    await expect(failing.actions.createAndVerifyPreUpgradeBackup()).resolves.toBeNull();
    expect(failing.reportPersistenceFailure).toHaveBeenCalledWith(
      'create verified pre-upgrade safety backup',
      expect.any(Error)
    );
  });
});

describe('prune warning and herd archives', () => {
  it('clears the prune warning and reports a missing archive file', async () => {
    opfs.readBlob.mockResolvedValue(null);
    const h = createHarness();

    h.actions.dismissPruneSyncWarning();
    expect(opfs.clearWarning).toHaveBeenCalledTimes(1);
    expect(h.setPruneSyncWarning).toHaveBeenCalledWith(null);

    await h.actions.downloadColdStoreBundle('missing-key');
    expect(h.notify).toHaveBeenCalledWith('Could not find the saved offload file. Reload and try again.');
    expect(files.downloadBlob).not.toHaveBeenCalled();
  });

  it('downloads an archive and clears the stubs of a deleted one', async () => {
    opfs.readBlob.mockResolvedValue({ fileName: 'herd.zip', blob: new Blob(['x']) });
    opfs.deleteArchive.mockResolvedValue(undefined);
    const h = createHarness({
      snapshot: {
        animals: [
          makeAnimal('animal-1', { offloadedColdKey: 'archive-1', offloadedAtIso: TS }),
          makeAnimal('animal-2', { offloadedColdKey: 'other-archive' }),
        ],
      },
    });

    await h.actions.downloadColdStoreBundle('archive-1');
    expect(files.downloadBlob).toHaveBeenCalledWith('herd.zip', expect.any(Blob));
    expect(h.notify).toHaveBeenCalledWith('Downloaded herd.zip.');

    await h.actions.deleteColdStoreBundle('archive-1');

    expect(opfs.deleteArchive).toHaveBeenCalledWith('archive-1');
    const saved = await h.adapter.loadSnapshot();
    expect(saved.animals[0]).toMatchObject({
      id: 'animal-1',
      offloadedColdKey: '',
      offloadedAtIso: '',
    });
    expect(saved.animals[1].offloadedColdKey).toBe('other-archive');
    expect(h.reloadFromAdapter).toHaveBeenCalledTimes(1);
    expect(h.notify).toHaveBeenCalledWith('Deleted the offloaded animals from this browser.');
  });
});

describe('wiped-storage recovery', () => {
  it('restores the latest listed backup when the context has none', async () => {
    opfs.list.mockResolvedValue([{ key: 'vault-latest' }]);
    const h = createHarness();

    await h.actions.restoreLatestOpfsOnWipedRecovery();

    expect(opfs.list).toHaveBeenCalledTimes(1);
    expect(h.restoreOpfsVaultBackupUnqueued).toHaveBeenCalledWith('vault-latest');
  });

  it('uses the recovery context key and says when nothing can be restored', async () => {
    const withContext = createHarness({
      wipedRecoveryContext: {
        latestOpfsBackup: { key: 'vault-from-panel' },
      } as WipedStorageRecoveryContext,
    });
    await withContext.actions.restoreLatestOpfsOnWipedRecovery();
    expect(withContext.restoreOpfsVaultBackupUnqueued).toHaveBeenCalledWith('vault-from-panel');
    expect(opfs.list).not.toHaveBeenCalled();

    opfs.list.mockResolvedValue([]);
    const empty = createHarness();
    await empty.actions.restoreLatestOpfsOnWipedRecovery();
    expect(empty.notify).toHaveBeenCalledWith('No local backup found to restore.');
  });

  it('rebuilds starter herds and reports a failed rebuild', async () => {
    const h = createHarness({ snapshot: { animals: [makeAnimal('animal-1')] } });
    h.adapter.rebuildCleanDatabase = async () =>
      makeEmptySnapshot({ animals: [makeAnimal('sample-1'), makeAnimal('sample-2')] });

    await h.actions.startFreshAfterWipedRecovery();

    expect(h.setSnapshot).toHaveBeenCalledTimes(1);
    expect(h.setWipedRecoveryContext).toHaveBeenCalledWith(null);
    expect(h.setRoute).toHaveBeenCalledWith('home');
    expect(h.setActiveSpeciesName).toHaveBeenCalledWith('Rabbit');
    expect(h.clearLocalSyncAndBackupReminderState).toHaveBeenCalledTimes(1);
    expect(h.refreshVaultAndColdStore).toHaveBeenCalledTimes(1);
    expect(h.notify).toHaveBeenCalledWith(
      'Reloaded the sample herds (2 sample animals).'
    );

    const failing = createHarness();
    failing.adapter.rebuildCleanDatabase = async () => {
      throw new Error('database locked');
    };
    await failing.actions.startFreshAfterWipedRecovery();
    expect(failing.reportPersistenceFailure).toHaveBeenCalledWith(
      'reload sample starter herds',
      expect.any(Error)
    );
    expect(failing.setSnapshot).not.toHaveBeenCalled();
  });
});
