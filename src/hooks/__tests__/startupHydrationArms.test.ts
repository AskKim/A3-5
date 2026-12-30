// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proof for the startup hydration corners the normal boot suites never walked:
 * a stored workspace from a newer app version, a first open with no stored workspace at all, a
 * storage port that throws on read, an aged kit promoted on load, a boot slow enough to say so, the
 * deferred tidy-up's failures, and a mount that goes away before its work finishes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behavioural proof suite for row M3 H3 of `workorder-coverage-repo-sweep-3` and its file
 * `src/hooks/workspaceStore/useStartupHydration.ts`. The module under test is never mocked; every
 * switch is at its edges (`storageProtection`, `localSyncChannels`, `bootLog`, `crashLogger`).
 * Snapshot values come from real fixtures, and each assertion is read from the real hook result.
 */

import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildEmptyShellSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { AppDeepLinkTarget } from '@askkim/qr-codes/qrCode';
import type { StorageAdapter } from '../../storage/storageAdapter';
import { rememberRoute } from '../useLastRouteMemory';
import { resolveStartupLanding, useStartupHydration } from '../workspaceStore/useStartupHydration';

const mocks = vi.hoisted(() => ({
  requestPersistentStorage: vi.fn(),
  checkStorageStatus: vi.fn(),
  listRollingSnapshotBackups: vi.fn(),
  loadRollingSnapshotBackup: vi.fn(),
  loadAllSyncConflictsFromIdb: vi.fn(),
  deleteSyncConflictsFromIdb: vi.fn(),
  logDiagnosticEvent: vi.fn(),
  beginBoot: vi.fn(() => ({ id: 'boot-test', bootNumber: 1 })),
  finishBoot: vi.fn(),
  recordBootEntry: vi.fn(),
}));

vi.mock('../../storage/storageProtection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/storageProtection')>();
  return {
    ...actual,
    requestPersistentStorage: () => mocks.requestPersistentStorage(),
    checkStorageStatus: () => mocks.checkStorageStatus(),
    listRollingSnapshotBackups: () => mocks.listRollingSnapshotBackups(),
    loadRollingSnapshotBackup: (key: string) => mocks.loadRollingSnapshotBackup(key),
  };
});

vi.mock('../../storage/localSyncChannels', () => ({
  loadAllSyncConflictsFromIdb: () => mocks.loadAllSyncConflictsFromIdb(),
  deleteSyncConflictsFromIdb: (ids: readonly string[]) => mocks.deleteSyncConflictsFromIdb(ids),
}));

vi.mock('../../storage/bootLog', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/bootLog')>();
  return {
    ...actual,
    beginBoot: () => mocks.beginBoot(),
    finishBoot: (...args: unknown[]) => mocks.finishBoot(...args),
    recordBootEntry: (...args: unknown[]) => mocks.recordBootEntry(...args),
  };
});

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return {
    ...actual,
    logDiagnosticEvent: (...args: unknown[]) => mocks.logDiagnosticEvent(...args),
  };
});

const persistedStatus = {
  supported: true,
  persisted: true,
  usageBytes: 0,
  quotaBytes: 0,
  percentUsed: 0,
  checkedAtIso: '2026-12-18T00:00:00.000Z',
  isNativeWrapper: false,
  nativeContainerInfo: null,
};

function makeDeepTarget(overrides: Partial<AppDeepLinkTarget> = {}): AppDeepLinkTarget {
  return {
    taskId: '',
    animalId: '',
    cageId: '',
    species: '',
    route: '',
    emergencyReset: false,
    hasDeepLink: false,
    isHandoff: false,
    ...overrides,
  };
}

interface AdapterOverrides {
  initialize?: () => Promise<WorkspaceSnapshot>;
  replaceSnapshot?: (snapshot: WorkspaceSnapshot) => Promise<void>;
  getWipedRecoveryContext?: () => unknown;
  getCorruptionRecoveryNotice?: () => string | null;
  getNewerSchemaNotice?: () => string | null;
}

function makeAdapter(overrides: AdapterOverrides = {}): StorageAdapter {
  return {
    engineName: 'sqlite-wasm',
    initialize: vi.fn(overrides.initialize ?? (async () => makeEmptySnapshot())),
    replaceSnapshot: vi.fn(overrides.replaceSnapshot ?? (async () => {})),
    ...(overrides.getWipedRecoveryContext
      ? { getWipedRecoveryContext: vi.fn(overrides.getWipedRecoveryContext) }
      : {}),
    ...(overrides.getCorruptionRecoveryNotice
      ? { getCorruptionRecoveryNotice: vi.fn(overrides.getCorruptionRecoveryNotice) }
      : {}),
    ...(overrides.getNewerSchemaNotice
      ? { getNewerSchemaNotice: vi.fn(overrides.getNewerSchemaNotice) }
      : {}),
  } as unknown as StorageAdapter;
}

function withoutAnimalPhotos(snapshot: WorkspaceSnapshot): WorkspaceSnapshot {
  const copy: Record<string, unknown> = { ...snapshot };
  delete copy.animalPhotos;
  return copy as unknown as WorkspaceSnapshot;
}

function duplicateSpeciesSnapshot(): WorkspaceSnapshot {
  return makeEmptySnapshot({
    animals: [makeAnimal('a1')],
    speciesProfiles: [
      { name: 'Rabbit', gestationDays: 31 },
      { name: 'rabbit', gestationDays: 31 },
    ],
  } as never);
}

function makeDeps(
  adapter: StorageAdapter | null,
  overrides: {
    setSnapshot?: (next: unknown) => void;
    setIsLoading?: (next: boolean) => void;
    enqueueStoreMutation?: <T>(task: () => Promise<T>) => Promise<T>;
  } = {}
) {
  const setters = {
    setSnapshot: vi.fn(overrides.setSnapshot ?? (() => {})),
    setIsLoading: vi.fn(overrides.setIsLoading ?? (() => {})),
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
  const snapshotRef: { current: WorkspaceSnapshot | null } = { current: null };
  const syncConflictsRef = { current: [] as never[] };
  const deps = {
    adapterRef: { current: adapter },
    snapshotRef,
    syncConflictsRef,
    refreshVaultAndColdStore: vi.fn(async () => {}),
    ensureMaxRevIndexInitialized: vi.fn(async () => {}),
    enqueueStoreMutation:
      overrides.enqueueStoreMutation ?? vi.fn(async (task: () => Promise<unknown>) => task()),
    ...setters,
  } as unknown as Parameters<typeof useStartupHydration>[0];
  return { deps, setters, snapshotRef };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  mocks.requestPersistentStorage.mockReset();
  mocks.requestPersistentStorage.mockResolvedValue(persistedStatus);
  mocks.checkStorageStatus.mockReset();
  mocks.checkStorageStatus.mockResolvedValue(persistedStatus);
  mocks.listRollingSnapshotBackups.mockReset();
  mocks.listRollingSnapshotBackups.mockResolvedValue([]);
  mocks.loadRollingSnapshotBackup.mockReset();
  mocks.loadRollingSnapshotBackup.mockResolvedValue(null);
  mocks.loadAllSyncConflictsFromIdb.mockReset();
  mocks.loadAllSyncConflictsFromIdb.mockResolvedValue([]);
  mocks.deleteSyncConflictsFromIdb.mockReset();
  mocks.logDiagnosticEvent.mockReset();
  mocks.beginBoot.mockClear();
  mocks.finishBoot.mockClear();
  mocks.recordBootEntry.mockClear();
  window.localStorage.clear();
  window.history.replaceState({}, '', '/');
});

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
  window.history.replaceState({}, '', '/');
});

describe('resolveStartupLanding — the remaining landing arms', () => {
  it('falls back to Rabbit when the workspace has no default species', () => {
    const snapshot = makeEmptySnapshot();
    snapshot.settings = { ...snapshot.settings, defaultSpecies: '', pinnedLandingSpecies: '' };

    const landing = resolveStartupLanding(snapshot, makeDeepTarget(), null);

    expect(landing.activeSpeciesName).toBe('Rabbit');
    expect(landing.route).toBe('home');
  });

  it('opens the matched species quietly when the link names only a species', () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Sheep')],
    });
    snapshot.settings = { ...snapshot.settings, setupCompletedAt: '2026-01-01T00:00:00.000Z' };

    const landing = resolveStartupLanding(
      snapshot,
      makeDeepTarget({ species: 'Sheep', route: '' }),
      null
    );

    expect(landing.activeSpeciesName).toBe('Sheep');
    expect(landing.route).toBe('dashboard');
    expect(landing.statusMessage).toBeNull();
  });
});

describe('startup hydration — newer schema, absent snapshot and a throwing port', () => {
  it('records a newer-schema notice on its own channel', async () => {
    const adapter = makeAdapter({
      getNewerSchemaNotice: () =>
        'This device database was written by a newer version of the app (SQLite schema v9).',
      getCorruptionRecoveryNotice: () => null,
    });
    const { deps, setters } = makeDeps(adapter);

    renderHook(() => useStartupHydration(deps));

    await waitFor(() => expect(setters.setStartupSchemaNotice).toHaveBeenCalled());
    expect(setters.setStartupSchemaNotice).toHaveBeenCalledWith(
      expect.stringContaining('newer version of the app')
    );
    expect(setters.setErrorMessage).not.toHaveBeenCalled();
    expect(setters.setIsLoading).toHaveBeenCalledWith(false);
    expect(mocks.recordBootEntry).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'notice', raised: 'newer-database-notice' })
    );
  });

  it('opens an empty workspace when the stored snapshot is absent', async () => {
    const adapter = makeAdapter({ initialize: async () => buildEmptyShellSnapshot() });
    const { deps, setters } = makeDeps(adapter);

    renderHook(() => useStartupHydration(deps));

    await waitFor(() => expect(setters.setIsLoading).toHaveBeenCalledWith(false));
    expect(setters.setSnapshot).toHaveBeenCalledWith(
      expect.objectContaining({ animals: [] })
    );
    expect(setters.setRoute).toHaveBeenCalledWith('home');
    expect(setters.setStartupSchemaNotice).not.toHaveBeenCalled();
    expect(setters.setErrorMessage).not.toHaveBeenCalled();
  });

  it('recovers to the empty shell when the port throws and the newest rolling backup is gone', async () => {
    mocks.listRollingSnapshotBackups.mockResolvedValueOnce([
      { key: 'rolling-missing', savedAtIso: '2026-12-01T09:00:00.000Z' },
    ]);
    mocks.loadRollingSnapshotBackup.mockResolvedValueOnce(null);
    const adapter = makeAdapter({
      initialize: async () => {
        throw new Error('database is locked');
      },
    });
    const { deps, setters } = makeDeps(adapter);

    renderHook(() => useStartupHydration(deps));

    await waitFor(() => expect(setters.setErrorMessage).toHaveBeenCalled());
    expect(setters.setErrorMessage).toHaveBeenCalledWith(
      'The database could not be opened, so the app used a saved copy. Review recent edits and download a backup.'
    );
    expect(setters.setIsLoading).toHaveBeenCalledWith(false);
  });

  it('recovers from a legacy rolling backup after a memory-like port failure', async () => {
    const legacy = withoutAnimalPhotos(
      makeEmptySnapshot({
        animals: [makeAnimal('r1', { species: 'Rabbit' })],
        settings: { ...makeEmptySnapshot().settings, defaultSpecies: '' },
      })
    );
    mocks.listRollingSnapshotBackups.mockResolvedValueOnce([
      { key: 'rolling-legacy', savedAtIso: '2026-12-01T09:00:00.000Z' },
    ]);
    mocks.loadRollingSnapshotBackup.mockResolvedValueOnce(legacy);
    const adapter = makeAdapter({
      initialize: async () => {
        throw new Error('Out of memory');
      },
    });
    const { deps, setters } = makeDeps(adapter);

    renderHook(() => useStartupHydration(deps));

    await waitFor(() => expect(setters.setErrorMessage).toHaveBeenCalled());
    expect(setters.setErrorMessage).toHaveBeenCalledWith(
      'The database could not be opened, so the app used a saved copy. Review recent edits and download a backup.'
    );
    expect(setters.setActiveSpeciesName).toHaveBeenCalledWith('Rabbit');
    expect(mocks.logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({ level: 'fatal', category: 'memory' })
    );
  });
});

describe('startup hydration — boot result arms', () => {
  it('promotes an aged kit on load and queues the re-save', async () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('k1', {
          name: 'Ash',
          status: 'Kit',
          birthDateIso: '2025-01-01',
        }),
      ],
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
    });
    const adapter = makeAdapter({ initialize: async () => snapshot });
    const { deps, setters } = makeDeps(adapter);

    renderHook(() => useStartupHydration(deps));

    await waitFor(() =>
      expect((adapter.replaceSnapshot as unknown as ReturnType<typeof vi.fn>)).toHaveBeenCalled()
    );
    const promoted = setters.setSnapshot.mock.calls[0][0] as WorkspaceSnapshot;
    expect(promoted.animals[0].status).toBe('Junior');
    expect(promoted.animals[0].notes).toContain('Became Junior automatically');
  });

  it('counts a snapshot with no photo list as zero photos', async () => {
    const snapshot = withoutAnimalPhotos(makeEmptySnapshot());
    const adapter = makeAdapter({ initialize: async () => snapshot });
    const { deps, setters } = makeDeps(adapter);

    renderHook(() => useStartupHydration(deps));

    await waitFor(() => expect(setters.setIsLoading).toHaveBeenCalledWith(false));
    expect(mocks.logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('0 photos') })
    );
  });

  it('does nothing when the mount has no storage adapter', async () => {
    const { deps, setters } = makeDeps(null);

    renderHook(() => useStartupHydration(deps));
    await act(async () => {});

    expect(setters.setSnapshot).not.toHaveBeenCalled();
    expect(setters.setIsLoading).not.toHaveBeenCalled();
    expect(mocks.beginBoot).toHaveBeenCalledTimes(1);
  });

  it('drops a recovered workspace when the mount is gone before recovery finishes', async () => {
    const init = deferred<WorkspaceSnapshot>();
    const adapter = makeAdapter({ initialize: () => init.promise });
    const { deps, setters } = makeDeps(adapter);
    const view = renderHook(() => useStartupHydration(deps));

    await waitFor(() =>
      expect((adapter.initialize as unknown as ReturnType<typeof vi.fn>)).toHaveBeenCalled()
    );
    view.unmount();
    init.reject(new Error('disk went away'));
    await act(async () => {});

    expect(setters.setErrorMessage).not.toHaveBeenCalled();
    expect(setters.setSnapshot).not.toHaveBeenCalled();
  });

  it('writes a large-workspace notice when the boot passes the slow threshold', async () => {
    let clock = 1_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => clock);
    const adapter = makeAdapter({
      initialize: async () => {
        clock += 3500;
        return makeEmptySnapshot();
      },
      getCorruptionRecoveryNotice: () => null,
    });
    const { deps, setters } = makeDeps(adapter);

    renderHook(() => useStartupHydration(deps));

    await waitFor(() =>
      expect(mocks.recordBootEntry).toHaveBeenCalledWith(
        expect.objectContaining({ raised: 'large-workspace' })
      )
    );
    const slowNote = setters.setErrorMessage.mock.calls[0][0] as string;
    expect(slowNote).toContain('Opening it took 4 seconds');
    expect(mocks.recordBootEntry).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'notice', raised: 'large-workspace' })
    );
  });

  it('keeps a corruption notice ahead of the slow-boot explanation', async () => {
    let clock = 2_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => clock);
    const adapter = makeAdapter({
      initialize: async () => {
        clock += 3500;
        return makeEmptySnapshot();
      },
      getCorruptionRecoveryNotice: () => 'The local database was repaired from a backup.',
    });
    const { deps, setters } = makeDeps(adapter);

    renderHook(() => useStartupHydration(deps));

    await waitFor(() =>
      expect(mocks.recordBootEntry).toHaveBeenCalledWith(
        expect.objectContaining({ raised: 'large-workspace' })
      )
    );
    expect(setters.setErrorMessage).toHaveBeenCalledWith(
      'The local database was repaired from a backup.'
    );
    expect(mocks.recordBootEntry).toHaveBeenCalledWith(
      expect.objectContaining({ raised: 'corruption-notice' })
    );
  });

  it('restores the remembered screen on a reload', async () => {
    rememberRoute('herd');
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([
      { type: 'reload' } as PerformanceNavigationTiming,
    ]);
    const snapshot = makeEmptySnapshot();
    snapshot.settings = { ...snapshot.settings, setupCompletedAt: '2026-01-01T00:00:00.000Z' };
    const adapter = makeAdapter({ initialize: async () => snapshot });
    const { deps, setters } = makeDeps(adapter);

    renderHook(() => useStartupHydration(deps));

    await waitFor(() => expect(setters.setRoute).toHaveBeenCalledWith('herd'));
  });

  it('keeps the canonical path when a deep link already names its screen by path', async () => {
    window.history.replaceState({}, '', '/herd/?animalId=a1');
    const replaceSpy = vi.spyOn(window.history, 'replaceState').mockImplementation(() => {});
    const adapter = makeAdapter();
    const { deps, setters } = makeDeps(adapter);

    renderHook(() => useStartupHydration(deps));

    await waitFor(() => expect(replaceSpy).toHaveBeenCalled());
    expect(replaceSpy).toHaveBeenCalledWith({ pendingSetupRoute: 'herd' }, '', '/herd/');
    expect(setters.setIsLoading).toHaveBeenCalledWith(false);
  });

  it('keeps the screen path when the deep link also carries a conflicting route alias', async () => {
    window.history.replaceState({}, '', '/herd/?route=dashboard');
    const replaceSpy = vi.spyOn(window.history, 'replaceState').mockImplementation(() => {});
    const adapter = makeAdapter();
    const { deps, setters } = makeDeps(adapter);

    renderHook(() => useStartupHydration(deps));

    await waitFor(() => expect(replaceSpy).toHaveBeenCalled());
    expect(replaceSpy).toHaveBeenCalledWith({ pendingSetupRoute: 'herd' }, '', '/herd/');
    expect(setters.setRoute).toHaveBeenCalledWith('home');
    expect(setters.setIsLoading).toHaveBeenCalledWith(false);
  });
});

describe('startup hydration — deferred probes and their failures', () => {
  it('logs a failed sync-conflict read and leaves the conflict list alone', async () => {
    mocks.loadAllSyncConflictsFromIdb.mockRejectedValueOnce(new Error('IndexedDB blocked'));
    const adapter = makeAdapter();
    const { deps, setters } = makeDeps(adapter);

    renderHook(() => useStartupHydration(deps));

    await waitFor(() =>
      expect(mocks.logDiagnosticEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          level: 'warn',
          message: expect.stringContaining('Failed loading sync conflicts on startup'),
        })
      )
    );
    expect(setters.setSyncConflicts).not.toHaveBeenCalled();
  });

  it('skips the health scan when the snapshot is gone by probe time', async () => {
    const adapter = makeAdapter({ initialize: async () => duplicateSpeciesSnapshot() });
    const { deps, setters, snapshotRef } = makeDeps(adapter, {
      setSnapshot: () => {
        snapshotRef.current = null;
      },
    });

    renderHook(() => useStartupHydration(deps));
    await waitFor(() => expect(mocks.loadAllSyncConflictsFromIdb).toHaveBeenCalled());
    await act(async () => {
      for (let tick = 0; tick < 8; tick += 1) await Promise.resolve();
    });

    expect(setters.setIsLoading).toHaveBeenCalledWith(false);
    expect(adapter.replaceSnapshot).not.toHaveBeenCalled();
  });

  it('skips the repair when the snapshot changed to a clean one before the queued write runs', async () => {
    const adapter = makeAdapter({ initialize: async () => duplicateSpeciesSnapshot() });
    const clean = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    let snapshotRef!: { current: WorkspaceSnapshot | null };
    let queued = 0;
    const enqueue = async <T,>(task: () => Promise<T>): Promise<T> => {
      queued += 1;
      if (snapshotRef) snapshotRef.current = clean;
      return task();
    };
    const { deps, setters } = makeDeps(adapter, { enqueueStoreMutation: enqueue });
    snapshotRef = (deps as unknown as { snapshotRef: { current: WorkspaceSnapshot | null } })
      .snapshotRef;

    renderHook(() => useStartupHydration(deps));
    await waitFor(() => expect(queued).toBe(1));
    await act(async () => {
      for (let tick = 0; tick < 8; tick += 1) await Promise.resolve();
    });

    expect(setters.setIsLoading).toHaveBeenCalledWith(false);
    expect(adapter.replaceSnapshot).not.toHaveBeenCalled();
    expect(mocks.logDiagnosticEvent).not.toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('Startup health auto-repair fixed') })
    );
  });

  it('skips the repair when the snapshot is cleared inside the queued write', async () => {
    const adapter = makeAdapter({ initialize: async () => duplicateSpeciesSnapshot() });
    let snapshotRef!: { current: WorkspaceSnapshot | null };
    let queued = 0;
    const enqueue = async <T,>(task: () => Promise<T>): Promise<T> => {
      queued += 1;
      if (snapshotRef) snapshotRef.current = null;
      return task();
    };
    const { deps, setters } = makeDeps(adapter, { enqueueStoreMutation: enqueue });
    snapshotRef = (deps as unknown as { snapshotRef: { current: WorkspaceSnapshot | null } })
      .snapshotRef;

    renderHook(() => useStartupHydration(deps));
    await waitFor(() => expect(queued).toBe(1));
    await act(async () => {
      for (let tick = 0; tick < 8; tick += 1) await Promise.resolve();
    });

    expect(setters.setIsLoading).toHaveBeenCalledWith(false);
    expect(adapter.replaceSnapshot).not.toHaveBeenCalled();
  });

  it('applies the repair in memory only when the mount is gone before the re-save finishes', async () => {
    const save = deferred<void>();
    const adapter = makeAdapter({
      initialize: async () => duplicateSpeciesSnapshot(),
      replaceSnapshot: () => save.promise,
    });
    const { deps, setters } = makeDeps(adapter);
    const view = renderHook(() => useStartupHydration(deps));

    await waitFor(() =>
      expect((adapter.replaceSnapshot as unknown as ReturnType<typeof vi.fn>)).toHaveBeenCalled()
    );
    view.unmount();
    save.resolve();
    await waitFor(() =>
      expect(mocks.logDiagnosticEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('Startup health auto-repair fixed'),
        })
      )
    );

    expect(setters.setSnapshot).toHaveBeenCalledTimes(1);
  });

  it('does not publish a persistence status after the mount is gone', async () => {
    const pending = deferred<typeof persistedStatus>();
    mocks.checkStorageStatus.mockReturnValueOnce(pending.promise);
    const adapter = makeAdapter();
    const { deps, setters } = makeDeps(adapter);
    const view = renderHook(() => useStartupHydration(deps));

    await waitFor(() => expect(mocks.checkStorageStatus).toHaveBeenCalled());
    view.unmount();
    pending.resolve(persistedStatus);
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(setters.setStorageStatus).not.toHaveBeenCalled();
  });

  it('does not start the deferred probes when the mount is gone before the timer fires', async () => {
    vi.useFakeTimers();
    try {
      let view: { unmount: () => void } | null = null;
      const adapter = makeAdapter();
      const { deps, setters } = makeDeps(adapter, {
        setIsLoading: (isLoading) => {
          if (isLoading === false) view?.unmount();
        },
      });

      await act(async () => {
        view = renderHook(() => useStartupHydration(deps));
      });
      await act(async () => {
        await vi.runOnlyPendingTimersAsync();
      });

      expect(setters.setIsLoading).toHaveBeenCalledWith(false);
      expect(mocks.requestPersistentStorage).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});
