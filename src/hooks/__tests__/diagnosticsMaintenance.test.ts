import { describe, expect, it, vi } from 'vitest';
import type { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import type { SliceCorePorts } from '../workspaceStore/slicePorts';
import {
  analyzePhotoStorageFootprintAction,
  pruneOrphanAnimalPhotosAction,
  purgeCorruptedCachesAndRecoverAction,
  reoptimizeOversizedAnimalPhotosAction,
  resetDatabaseConnectionAction,
  runHealthCheckAndRepairAction,
  scanDatabaseHealthAction,
  type DiagnosticsMaintenanceDeps,
  type DiagnosticsMaintenanceStoragePort,
} from '../workspaceStore/useDiagnosticsMaintenance';

vi.mock('../../storage/webSqliteAdapter', () => ({
  purgeStaleBrowserCaches: vi.fn(async () => ({
    cachesCleared: 3,
    serviceWorkersUnregistered: 1,
  })),
}));

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return { ...actual, logDiagnosticEvent: vi.fn() };
});

const TS = '2026-02-01T00:00:00.000Z';

function makePhoto(id: string, animalId: string, overrides: Partial<AnimalPhoto> = {}): AnimalPhoto {
  return {
    id,
    species: 'Rabbit',
    animalId,
    isPrimary: false,
    sortOrder: 0,
    caption: '',
    originalFileName: `${id}.jpg`,
    mimeType: 'image/jpeg',
    width: 100,
    height: 100,
    originalBytes: 1000,
    storedBytes: 400,
    thumbnailDataUrl: 'data:image/jpeg;base64,AAAA',
    dataUrl: 'data:image/jpeg;base64,AAAA',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function createDeps(snapshot: WorkspaceSnapshot | null) {
  const notices: string[] = [];
  const failures: Array<[string, unknown]> = [];
  const replaced: WorkspaceSnapshot[] = [];
  const photoBatches: AnimalPhoto[][] = [];
  const resetSelections = vi.fn();
  const setSnapshot = vi.fn();

  const adapter: DiagnosticsMaintenanceStoragePort = {
    engineName: 'memory',
    replaceSnapshot: async (next) => {
      replaced.push(next);
    },
    saveAnimalPhotosBatch: async (photos) => {
      photoBatches.push(photos);
    },
    initialize: async () => makeEmptySnapshot(),
    resetConnection: async () => makeEmptySnapshot(),
  };

  const core: SliceCorePorts = {
    enqueueStoreMutation: async <T,>(task: () => Promise<T>) => task(),
    snapshotRef: { current: snapshot },
    deviceId: 'device-1',
    nextEntityRev: (_entityUuid: string, currentRev?: number) => (currentRev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => TS,
    recordOutboxOps: async () => {},
    reloadFromAdapter: async () => {},
    notify: (message: string) => notices.push(message),
    reportPersistenceFailure: (action: string, error: unknown) => failures.push([action, error]),
  };

  const deps: DiagnosticsMaintenanceDeps = {
    ...core,
    snapshot,
    adapterRef: { current: adapter },
    photoCacheRef: { current: new BoundedPhotoDataCache(4, 1024 * 1024) },
    hydrateSnapshotForExport: async (target) => target,
    saveSafetyRollingBackup: async () => {},
    refreshStorageStatus: () => {},
    setSnapshot,
    resetSelections,
  };

  return { deps, notices, failures, replaced, photoBatches, resetSelections, setSnapshot, adapter };
}

describe('scanDatabaseHealthAction', () => {
  it('returns null without a loaded snapshot and a report with one', () => {
    expect(scanDatabaseHealthAction({ snapshot: null })).toBeNull();
    expect(scanDatabaseHealthAction({ snapshot: makeEmptySnapshot() })).not.toBeNull();
  });
});

describe('analyzePhotoStorageFootprintAction', () => {
  it('returns null when no snapshot is loaded', async () => {
    const { deps } = createDeps(null);
    await expect(analyzePhotoStorageFootprintAction(deps)).resolves.toBeNull();
  });

  it('analyses the rendered snapshot and its photos', async () => {
    const animal = makeAnimal('a1', { name: 'a1' });
    const snapshot = {
      ...makeEmptySnapshot(),
      animals: [animal],
      animalPhotos: [makePhoto('p1', 'a1')],
    };
    const { deps } = createDeps(snapshot);

    const report = await analyzePhotoStorageFootprintAction(deps);

    expect(report).not.toBeNull();
  });
});

describe('pruneOrphanAnimalPhotosAction', () => {
  it('leaves a clean workspace untouched and says so', async () => {
    const animal = makeAnimal('a1', { name: 'a1' });
    const { deps, notices, replaced } = createDeps({
      ...makeEmptySnapshot(),
      animals: [animal],
      animalPhotos: [makePhoto('p1', 'a1')],
    });

    const result = await pruneOrphanAnimalPhotosAction(deps);

    expect(result).toEqual({ removedCount: 0, reclaimedBytes: 0 });
    expect(replaced).toHaveLength(0);
    expect(notices.join(' ')).toContain('zero orphan attachments');
  });

  it('removes a photo whose animal no longer exists and reloads', async () => {
    const { deps, notices, replaced } = createDeps({
      ...makeEmptySnapshot(),
      animalPhotos: [makePhoto('orphan-1', 'gone')],
    });

    const result = await pruneOrphanAnimalPhotosAction(deps);

    expect(result.removedCount).toBe(1);
    expect(replaced).toHaveLength(1);
    expect(replaced[0]?.animalPhotos).toHaveLength(0);
    expect(notices.join(' ')).toContain('Removed 1 orphan photo(s)');
  });
});

describe('reoptimizeOversizedAnimalPhotosAction', () => {
  it('reports photos that already fit instead of writing', async () => {
    const { deps, notices, photoBatches } = createDeps(makeEmptySnapshot());

    const result = await reoptimizeOversizedAnimalPhotosAction(deps);

    expect(result).toEqual({ updatedCount: 0, oversizedFound: 0, reclaimedBytes: 0 });
    expect(photoBatches).toHaveLength(0);
    expect(notices.join(' ')).toContain('already fit cleanly');
  });
});

describe('runHealthCheckAndRepairAction', () => {
  it('returns null when no snapshot is loaded', async () => {
    const { deps } = createDeps(null);
    await expect(runHealthCheckAndRepairAction(deps)).resolves.toBeNull();
  });

  it('reports a clean workspace without replacing the snapshot', async () => {
    const { deps, notices, replaced } = createDeps(makeEmptySnapshot());

    const result = await runHealthCheckAndRepairAction(deps);

    expect(result).not.toBeNull();
    expect(replaced).toHaveLength(0);
    expect(notices.join(' ')).toContain('no structural issues needed repair');
  });
});

describe('resetDatabaseConnectionAction', () => {
  it('re-opens the connection and renders the fresh snapshot', async () => {
    const { deps, notices, setSnapshot } = createDeps(makeEmptySnapshot());

    await resetDatabaseConnectionAction(deps);

    expect(setSnapshot).toHaveBeenCalledTimes(1);
    expect(notices.join(' ')).toContain('Local database connection reset (0 animals & 0 photos intact)');
  });

  it('reports a failed reset instead of throwing', async () => {
    const { deps, failures, adapter } = createDeps(makeEmptySnapshot());
    adapter.resetConnection = async () => {
      throw new Error('connection lost');
    };

    await resetDatabaseConnectionAction(deps);

    expect(failures).toHaveLength(1);
    expect(failures[0]?.[0]).toBe('reset database connection');
  });
});

describe('purgeCorruptedCachesAndRecoverAction', () => {
  it('rebuilds a clean database, clears selections and keeps a retained backup', async () => {
    const { deps, notices, resetSelections, setSnapshot, adapter } = createDeps(
      makeEmptySnapshot()
    );
    const rebuildCleanDatabase = vi.fn(async () => makeEmptySnapshot());
    adapter.rebuildCleanDatabase = rebuildCleanDatabase;

    const result = await purgeCorruptedCachesAndRecoverAction(deps, {
      downloadBackupFirst: false,
      rebuildLocalDb: true,
    });

    expect(rebuildCleanDatabase).toHaveBeenCalledTimes(1);
    expect(resetSelections).toHaveBeenCalledTimes(1);
    expect(setSnapshot).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      cachesCleared: 3,
      serviceWorkersUnregistered: 1,
      backupFilename: null,
    });
    expect(notices.join(' ')).toContain('rebuilt local DB cleanly');
  });
});
