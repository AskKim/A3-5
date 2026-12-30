import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { AppDeepLinkTarget } from '@askkim/qr-codes/qrCode';
import type { StorageAdapter } from '../../storage/storageAdapter';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';

const hoisted = vi.hoisted(() => ({
  loadAllConflicts: vi.fn(),
  deleteConflicts: vi.fn(async (_ids: string[]) => {}),
  checkStorageStatus: vi.fn(),
  logDiagnosticEvent: vi.fn(),
  loadDataHealthCheck: vi.fn(),
}));

vi.mock('../../storage/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/localSyncChannels')>();
  return {
    ...actual,
    loadAllSyncConflictsFromIdb: () => hoisted.loadAllConflicts(),
    deleteSyncConflictsFromIdb: (ids: string[]) => hoisted.deleteConflicts(ids),
  };
});

vi.mock('../../storage/storageProtection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/storageProtection')>();
  return { ...actual, checkStorageStatus: () => hoisted.checkStorageStatus() };
});

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return {
    ...actual,
    logDiagnosticEvent: (entry: unknown) => hoisted.logDiagnosticEvent(entry),
  };
});

vi.mock('../workspaceStore/slicePorts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../workspaceStore/slicePorts')>();
  return { ...actual, loadDataHealthCheck: () => hoisted.loadDataHealthCheck() };
});

import {
  resolveStartupLanding,
  runDeferredStartupProbes,
} from '../workspaceStore/startupLanding';

const STATUS = {
  supported: true,
  persisted: true,
  usageBytes: 0,
  quotaBytes: 100,
  percentUsed: 0,
  checkedAtIso: '2026-02-01T00:00:00.000Z',
  isNativeWrapper: false,
  nativeContainerInfo: null,
};

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function makeDeepTarget(over: Partial<AppDeepLinkTarget> = {}): AppDeepLinkTarget {
  return {
    taskId: '',
    animalId: '',
    cageId: '',
    species: '',
    route: '',
    emergencyReset: false,
    hasDeepLink: false,
    isHandoff: false,
    ...over,
  };
}

type ProbeDeps = Parameters<typeof runDeferredStartupProbes>[1];
type ProbeMocks = ProbeDeps & {
  setSnapshot: ReturnType<typeof vi.fn>;
  setStorageStatus: ReturnType<typeof vi.fn>;
  setSyncConflicts: ReturnType<typeof vi.fn>;
  enqueueStoreMutation: ReturnType<typeof vi.fn>;
};

function makeProbeDeps(
  snapshot: WorkspaceSnapshot | null,
  enqueue = async <T,>(task: () => Promise<T>): Promise<T> => task()
): ProbeMocks {
  return {
    snapshotRef: { current: snapshot },
    setSnapshot: vi.fn(),
    setStorageStatus: vi.fn(),
    setSyncConflicts: vi.fn(),
    syncConflictsRef: { current: [] as never[] },
    refreshVaultAndColdStore: vi.fn(async () => {}),
    ensureMaxRevIndexInitialized: vi.fn(async () => {}),
    enqueueStoreMutation: vi.fn(enqueue),
  } as unknown as ProbeMocks;
}

beforeEach(() => {
  vi.clearAllMocks();
  hoisted.checkStorageStatus.mockResolvedValue(STATUS);
  hoisted.loadAllConflicts.mockResolvedValue([]);
  hoisted.deleteConflicts.mockResolvedValue(undefined);
});

describe('resolveStartupLanding fallback/default edges', () => {
  it('falls back to Rabbit when the default species is empty and accepts a species-only link', () => {
    const snapshot = makeEmptySnapshot();
    snapshot.settings = {
      ...snapshot.settings,
      defaultSpecies: '',
      setupCompletedAt: '2026-01-01T00:00:00.000Z',
    };

    const landing = resolveStartupLanding(
      snapshot,
      makeDeepTarget({ species: 'Rabbit' }),
      null
    );

    expect(landing.route).toBe('dashboard');
    expect(landing.activeSpeciesName).toBe('Rabbit');
    expect(landing.statusMessage).toBeNull();
  });
});

describe('runDeferredStartupProbes direct edges', () => {
  it('logs a failed sync-conflict load while the default mount check keeps storage status', async () => {
    hoisted.loadAllConflicts.mockRejectedValueOnce(new Error('idb unavailable'));
    const adapter = { replaceSnapshot: vi.fn(async () => {}) } as unknown as StorageAdapter;
    const deps = makeProbeDeps(null);

    await runDeferredStartupProbes(adapter, deps);
    await flush();

    expect(deps.setStorageStatus).toHaveBeenCalledWith(STATUS);
    expect(hoisted.logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: 'Failed loading sync conflicts on startup',
      })
    );
  });

  it('does not touch state when the mount check returns false', async () => {
    const adapter = { replaceSnapshot: vi.fn(async () => {}) } as unknown as StorageAdapter;
    const deps = makeProbeDeps(null);

    await runDeferredStartupProbes(adapter, deps, () => false);
    await flush();

    expect(deps.setStorageStatus).not.toHaveBeenCalled();
    expect(deps.setSyncConflicts).not.toHaveBeenCalled();
  });

  it('skips applying a repair when the analyzer has nothing to repair after the scan starts', async () => {
    const snapshot = makeEmptySnapshot();
    const repaired = { ...snapshot };
    hoisted.loadDataHealthCheck.mockResolvedValueOnce({
      analyzeWorkspaceDataHealth: () => ({ autoRepairableCount: 1 }),
      repairWorkspaceDataHealth: () => ({ nextSnapshot: repaired, repairsApplied: [] }),
    });
    const adapter = { replaceSnapshot: vi.fn(async () => {}) } as unknown as StorageAdapter;
    const deps = makeProbeDeps(snapshot);

    await runDeferredStartupProbes(adapter, deps);
    await flush();

    expect(deps.enqueueStoreMutation).toHaveBeenCalled();
    expect(deps.setSnapshot).not.toHaveBeenCalled();
    expect(adapter.replaceSnapshot).not.toHaveBeenCalled();
  });

  it('skips a queued repair when the snapshot disappeared before the queue ran', async () => {
    const snapshot = makeEmptySnapshot();
    hoisted.loadDataHealthCheck.mockResolvedValueOnce({
      analyzeWorkspaceDataHealth: () => ({ autoRepairableCount: 1 }),
      repairWorkspaceDataHealth: () => ({
        nextSnapshot: snapshot,
        repairsApplied: ['fixed'],
      }),
    });
    const adapter = { replaceSnapshot: vi.fn(async () => {}) } as unknown as StorageAdapter;
    const deps = makeProbeDeps(snapshot, async (task) => {
      deps.snapshotRef.current = null;
      return task();
    });

    await runDeferredStartupProbes(adapter, deps);
    await flush();

    expect(deps.setSnapshot).not.toHaveBeenCalled();
    expect(adapter.replaceSnapshot).not.toHaveBeenCalled();
  });
});
