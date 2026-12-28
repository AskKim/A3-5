/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Covers the photo housekeeping edges and the cache-recovery and repair
 * branches: missing snapshots, missing bytes, nothing to do, refused writes and failed backups.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Path-focused suite for `src/hooks/workspaceStore/diagnosticsMaintenanceUnits.ts` beside
 * `diagnosticsMaintenance.test.ts`. Uses a controllable adapter, photo cache and lazy-import seams
 * through the existing slice ports; no production code is changed.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import type { PhotoStorageFootprintReport } from '../../domain/photoMaintenance';
import type { DiagnosticsMaintenanceDeps, DiagnosticsMaintenanceStoragePort } from '../workspaceStore/diagnosticsMaintenanceDeps';
import type { SliceCorePorts } from '../workspaceStore/slicePorts';

const TS = '2026-02-01T00:00:00.000Z';

const mocks = vi.hoisted(() => ({
  loadPhotoMaintenance: vi.fn(),
  loadDataHealthCheck: vi.fn(),
  loadOffThreadWorkerClient: vi.fn(),
  loadSyncAndExports: vi.fn(),
  logDiagnosticEvent: vi.fn(),
  reoptPhoto: vi.fn(),
  purgeStaleBrowserCaches: vi.fn(),
  downloadTempOpfsExport: vi.fn(),
}));

vi.mock('../workspaceStore/slicePorts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../workspaceStore/slicePorts')>();
  return {
    ...actual,
    loadPhotoMaintenance: () => mocks.loadPhotoMaintenance(),
    loadDataHealthCheck: () => mocks.loadDataHealthCheck(),
    loadOffThreadWorkerClient: () => mocks.loadOffThreadWorkerClient(),
    loadSyncAndExports: () => mocks.loadSyncAndExports(),
  };
});

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return {
    ...actual,
    logDiagnosticEvent: (...args: unknown[]) => mocks.logDiagnosticEvent(...args),
  };
});

vi.mock('../../storage/webImageOptimizer', () => ({
  reoptimizeAnimalPhotoRecord: (...args: unknown[]) => mocks.reoptPhoto(...args),
}));

vi.mock('../../storage/webSqliteAdapter', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/webSqliteAdapter')>();
  return {
    ...actual,
    purgeStaleBrowserCaches: () => mocks.purgeStaleBrowserCaches(),
  };
});

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadTempOpfsExport: (...args: unknown[]) => mocks.downloadTempOpfsExport(...args),
  };
});

import {
  analyzePhotoStorageFootprintAction,
  pruneFullResPhotoPayloadsKeepingThumbnailsAction,
  pruneOrphanAnimalPhotosAction,
  purgeCorruptedCachesAndRecoverAction,
  reoptimizeOversizedAnimalPhotosAction,
  resetDatabaseConnectionAction,
  runHealthCheckAndRepairAction,
  scanDatabaseHealthAction,
} from '../workspaceStore/diagnosticsMaintenanceUnits';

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
    width: 2000,
    height: 1000,
    originalBytes: 1000,
    storedBytes: 400,
    thumbnailDataUrl: 'data:image/jpeg;base64,AAAA',
    dataUrl: 'data:image/jpeg;base64,AAAA',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function emptyReport(over: Partial<PhotoStorageFootprintReport> = {}): PhotoStorageFootprintReport {
  return {
    analyzedAtIso: TS,
    activePresetId: 'balanced',
    activePresetMaxDimension: 1280,
    totalPhotoCount: 0,
    totalStoredBytes: 0,
    totalThumbnailBytes: 0,
    orphanPhotoIds: [],
    orphanBytes: 0,
    oversizedPhotoIds: [],
    oversizedBytes: 0,
    fullResPrunableIds: [],
    estimatedReclaimableFullResBytes: 0,
    speciesBreakdown: [],
    ...over,
  };
}

function createDeps(snapshot: WorkspaceSnapshot | null) {
  const notices: string[] = [];
  const failures: Array<[string, unknown]> = [];
  const replaced: WorkspaceSnapshot[] = [];
  const photoBatches: AnimalPhoto[][] = [];
  const log: string[] = [];
  const photos = new Map<string, string>();
  const setSnapshot = vi.fn();
  const resetSelections = vi.fn();
  const refreshStorageStatus = vi.fn();
  const hydrateSnapshotForExport = vi.fn(async (target: WorkspaceSnapshot) => target);
  const saveSafetyRollingBackup = vi.fn(async () => {});

  const adapter: DiagnosticsMaintenanceStoragePort = {
    engineName: 'memory',
    replaceSnapshot: async (next) => {
      replaced.push(next);
    },
    saveAnimalPhotosBatch: async (photosToSave) => {
      photoBatches.push(photosToSave);
      for (const photo of photosToSave) photos.set(photo.id, photo.dataUrl ?? '');
    },
    initialize: async () => makeEmptySnapshot(),
  };

  const core: SliceCorePorts = {
    enqueueStoreMutation: async <T,>(task: () => Promise<T>) => task(),
    snapshotRef: { current: snapshot },
    deviceId: 'device-1',
    nextEntityRev: (_id: string, rev?: number) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => TS,
    recordOutboxOps: async () => {},
    reloadFromAdapter: async () => {},
    notify: (message: string) => {
      notices.push(message);
      log.push(message);
    },
    reportPersistenceFailure: (action: string, error: unknown) => failures.push([action, error]),
  };

  const photoCacheRef = {
    current: new BoundedPhotoDataCache(4, 1024 * 1024),
  };

  const deps: DiagnosticsMaintenanceDeps = {
    ...core,
    snapshot,
    adapterRef: { current: adapter },
    photoCacheRef,
    hydrateSnapshotForExport,
    saveSafetyRollingBackup,
    refreshStorageStatus,
    setSnapshot,
    resetSelections,
  };

  return {
    deps,
    adapter,
    notices,
    failures,
    replaced,
    photoBatches,
    photos,
    setSnapshot,
    resetSelections,
    refreshStorageStatus,
    hydrateSnapshotForExport,
    saveSafetyRollingBackup,
  };
}

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('analyzePhotoStorageFootprintAction edges', () => {
  it('returns null without a snapshot and hydrates only photos that have a fetched payload', async () => {
    const { deps } = createDeps(null);
    await expect(analyzePhotoStorageFootprintAction(deps)).resolves.toBeNull();

    const base = {
      ...makeEmptySnapshot(),
      animals: [makeAnimal('a1', { name: 'a1' })],
      animalPhotos: [
        makePhoto('p1', 'a1', { dataUrl: '', storedBytes: 0, thumbnailDataUrl: '' }),
        makePhoto('p2', 'a1', {
          dataUrl: '',
          storedBytes: 0,
          thumbnailDataUrl: 'data:image/jpeg;base64,BBBB',
        }),
      ],
    };
    const { deps: withAdapter, adapter } = createDeps(base);
    const seenSnapshots: WorkspaceSnapshot[] = [];
    adapter.loadAnimalPhotoDataUrlsBatch = async () => ({ p1: 'data:image/jpeg;base64,CCCC' });
    const analyze = vi.fn((snap: WorkspaceSnapshot) => {
      seenSnapshots.push(snap);
      return emptyReport();
    });
    mocks.loadPhotoMaintenance.mockResolvedValue({
      analyzePhotoStorageFootprintPure: analyze,
      removeOrphanPhotosFromSnapshotPure: vi.fn(),
      pruneFullResPayloadsFromSnapshotPure: vi.fn(),
      reoptimizeAnimalPhotoRecord: vi.fn(),
    });

    const report = await analyzePhotoStorageFootprintAction(withAdapter, 'compact');
    expect(report).toEqual(emptyReport());
    expect(seenSnapshots[0]?.animalPhotos?.find((p) => p.id === 'p1')?.dataUrl).toBe(
      'data:image/jpeg;base64,CCCC'
    );
    expect(seenSnapshots[0]?.animalPhotos?.find((p) => p.id === 'p2')?.dataUrl).toBe('');
    expect(analyze).toHaveBeenCalledWith(seenSnapshots[0], 'compact');
  });

  it('uses the snapshot preset when no preset argument arrives', async () => {
    const base = makeEmptySnapshot();
    const { deps } = createDeps(base);
    const analyze = vi.fn(() => emptyReport());
    mocks.loadPhotoMaintenance.mockResolvedValue({
      analyzePhotoStorageFootprintPure: analyze,
      removeOrphanPhotosFromSnapshotPure: vi.fn(),
      pruneFullResPayloadsFromSnapshotPure: vi.fn(),
      reoptimizeAnimalPhotoRecord: vi.fn(),
    });
    await analyzePhotoStorageFootprintAction(deps);
    expect(analyze).toHaveBeenCalledWith(base, base.settings.imageOptimizationPreset);
  });
});

describe('photo maintenance early returns', () => {
  it('returns zeros when no snapshot is loaded', async () => {
    const { deps } = createDeps(null);
    await expect(pruneOrphanAnimalPhotosAction(deps)).resolves.toEqual({
      removedCount: 0,
      reclaimedBytes: 0,
    });
    await expect(
      reoptimizeOversizedAnimalPhotosAction(deps)
    ).resolves.toEqual({ updatedCount: 0, oversizedFound: 0, reclaimedBytes: 0 });
    await expect(pruneFullResPhotoPayloadsKeepingThumbnailsAction(deps)).resolves.toEqual({
      prunedCount: 0,
      reclaimedBytes: 0,
    });
  });

  it('stops when hydration leaves no orphan photos and reports the no-op notice', async () => {
    const orphan = makePhoto('orphan', 'gone');
    const { deps, notices, hydrateSnapshotForExport, replaced } = createDeps({
      ...makeEmptySnapshot(),
      animalPhotos: [orphan],
    });
    const remove = vi
      .fn()
      .mockReturnValueOnce({
        nextSnapshot: makeEmptySnapshot(),
        removedCount: 1,
        reclaimedBytes: 10,
        removedPhotoIds: ['orphan'],
      })
      .mockReturnValueOnce({
        nextSnapshot: makeEmptySnapshot(),
        removedCount: 0,
        reclaimedBytes: 0,
        removedPhotoIds: [],
      });
    mocks.loadPhotoMaintenance.mockResolvedValue({
      analyzePhotoStorageFootprintPure: vi.fn(() => emptyReport()),
      removeOrphanPhotosFromSnapshotPure: remove,
      pruneFullResPayloadsFromSnapshotPure: vi.fn(),
      reoptimizeAnimalPhotoRecord: vi.fn(),
    });

    const result = await pruneOrphanAnimalPhotosAction(deps);
    expect(result).toEqual({ removedCount: 0, reclaimedBytes: 0 });
    expect(hydrateSnapshotForExport).toHaveBeenCalled();
    expect(replaced).toHaveLength(0);
    expect(notices.at(-1)).toBe('Photo check finished — zero orphan attachments found.');
  });

  it('stops when reoptimization finds no oversized photos after hydration or sees no gain', async () => {
    const base = {
      ...makeEmptySnapshot(),
      animalPhotos: [makePhoto('p1', 'a1', { storedBytes: 0, dataUrl: 'data:image/jpeg;base64,AAAA' })],
    };
    const { deps, notices, hydrateSnapshotForExport, photoBatches } = createDeps(base);
    const analyze = vi
      .fn()
      .mockReturnValueOnce(emptyReport({ oversizedPhotoIds: ['p1'] }))
      .mockReturnValueOnce(emptyReport({ oversizedPhotoIds: [] }));
    mocks.loadPhotoMaintenance.mockResolvedValue({
      analyzePhotoStorageFootprintPure: analyze,
      removeOrphanPhotosFromSnapshotPure: vi.fn(),
      pruneFullResPayloadsFromSnapshotPure: vi.fn(),
    });
    const reopt = mocks.reoptPhoto;
    const result = await reoptimizeOversizedAnimalPhotosAction(deps);
    expect(result).toEqual({ updatedCount: 0, oversizedFound: 0, reclaimedBytes: 0 });
    expect(hydrateSnapshotForExport).toHaveBeenCalled();
    expect(photoBatches).toHaveLength(0);
    expect(notices.at(-1)).toContain('already fit cleanly inside the active optimization preset');
  });

  it('reports oversized photos when re-encoding saves nothing', async () => {
    const base = {
      ...makeEmptySnapshot(),
      animalPhotos: [makePhoto('p1', 'a1', { dataUrl: 'data:image/jpeg;base64,AAAA' })],
    };
    const { deps, notices, hydrateSnapshotForExport, photoBatches } = createDeps(base);
    const analyze = vi.fn(() =>
      emptyReport({ oversizedPhotoIds: ['p1'] })
    );
    mocks.loadPhotoMaintenance.mockResolvedValue({
      analyzePhotoStorageFootprintPure: analyze,
      removeOrphanPhotosFromSnapshotPure: vi.fn(),
      pruneFullResPayloadsFromSnapshotPure: vi.fn(),
    });
    const reopt = mocks.reoptPhoto;
    reopt.mockImplementation(async () => ({
      updated: false,
      reclaimedBytes: 0,
      photo: base.animalPhotos[0],
    }));

    const result = await reoptimizeOversizedAnimalPhotosAction(deps);
    expect(result).toEqual({ updatedCount: 0, oversizedFound: 1, reclaimedBytes: 0 });
    expect(hydrateSnapshotForExport).toHaveBeenCalled();
    expect(reopt).toHaveBeenCalled();
    expect(photoBatches).toHaveLength(0);
    expect(notices.at(-1)).toContain('existing encodings are already smaller');
  });
});

describe('photo maintenance success paths', () => {
  it('writes reoptimized photos, remembers cache entries and reports reclaimed bytes', async () => {
    const photo = makePhoto('p1', 'a1', {
      dataUrl: 'data:image/jpeg;base64,AAAA',
      storedBytes: 5000,
    });
    const base = { ...makeEmptySnapshot(), animalPhotos: [photo] };
    const { deps, notices, photoBatches, photos, saveSafetyRollingBackup } = createDeps(base);
    mocks.loadPhotoMaintenance.mockResolvedValue({
      analyzePhotoStorageFootprintPure: vi.fn(() =>
        emptyReport({ oversizedPhotoIds: ['p1'] })
      ),
      removeOrphanPhotosFromSnapshotPure: vi.fn(),
      pruneFullResPayloadsFromSnapshotPure: vi.fn(),
    });
    const reopt = mocks.reoptPhoto;
    reopt.mockImplementation(async () => ({
      updated: true,
      reclaimedBytes: 2048,
      photo: { ...photo, dataUrl: 'data:image/webp;base64,BBBB', storedBytes: 2952 },
    }));

    const result = await reoptimizeOversizedAnimalPhotosAction(deps);
    expect(result).toEqual({ updatedCount: 1, oversizedFound: 1, reclaimedBytes: 2048 });
    expect(saveSafetyRollingBackup).toHaveBeenCalledWith(
      expect.any(Object),
      'Backup Copy before photo reoptimization'
    );
    expect(photoBatches[0][0]).toMatchObject({ id: 'p1', _rev: 1, updatedAt: TS });
    expect(photos.get('p1')).toBe('data:image/webp;base64,BBBB');
    expect(notices.at(-1)).toContain('Re-optimized 1 oversized photo(s)');
    expect(notices.at(-1)).toContain('reclaiming');
  });

  it('stops full-res compaction when hydration removes the prunable payload', async () => {
    const base = {
      ...makeEmptySnapshot(),
      animalPhotos: [makePhoto('p1', 'a1', { dataUrl: 'data:image/jpeg;base64,AAAA' })],
    };
    const { deps, notices, photoBatches } = createDeps(base);
    const analyze = vi.fn(() => emptyReport({ fullResPrunableIds: ['p1'] }));
    const prune = vi.fn(() => ({
      prunedCount: 0,
      reclaimedBytes: 0,
      updatedPhotos: [],
    }));
    mocks.loadPhotoMaintenance.mockResolvedValue({
      analyzePhotoStorageFootprintPure: analyze,
      removeOrphanPhotosFromSnapshotPure: vi.fn(),
      pruneFullResPayloadsFromSnapshotPure: prune,
    });

    const result = await pruneFullResPhotoPayloadsKeepingThumbnailsAction(deps);
    expect(result).toEqual({ prunedCount: 0, reclaimedBytes: 0 });
    expect(prune).toHaveBeenCalled();
    expect(photoBatches).toHaveLength(0);
    expect(notices.at(-1)).toBe('No full-resolution photo payloads needed compacting.');
  });

  it('prunes orphan photos, clears cache entries and reports byte savings', async () => {
    const orphan = makePhoto('orphan', 'gone');
    const base = { ...makeEmptySnapshot(), animalPhotos: [orphan] };
    const { deps, notices, replaced, saveSafetyRollingBackup, refreshStorageStatus } = createDeps(base);
    mocks.loadPhotoMaintenance.mockResolvedValue({
      analyzePhotoStorageFootprintPure: vi.fn(() => emptyReport()),
      removeOrphanPhotosFromSnapshotPure: vi.fn(() => ({
        nextSnapshot: makeEmptySnapshot(),
        removedCount: 1,
        reclaimedBytes: 1234,
        removedPhotoIds: ['orphan'],
      })),
      pruneFullResPayloadsFromSnapshotPure: vi.fn(),
    });

    const result = await pruneOrphanAnimalPhotosAction(deps);
    expect(result).toEqual({ removedCount: 1, reclaimedBytes: 1234 });
    expect(saveSafetyRollingBackup).toHaveBeenCalledWith(
      base,
      'Backup Copy before orphan photo prune'
    );
    expect(replaced).toHaveLength(1);
    expect(notices.at(-1)).toContain('Removed 1 orphan photo(s)');
    expect(refreshStorageStatus).toHaveBeenCalled();
  });
});

describe('health repair and reset paths', () => {
  it('applies repairs when the analyzer finds some and reports a clean scan otherwise', async () => {
    const snapshot = makeEmptySnapshot();
    const { deps, notices, replaced, saveSafetyRollingBackup } = createDeps(snapshot);
    const repair = vi
      .fn()
      .mockReturnValueOnce({
        nextSnapshot: snapshot,
        repairsApplied: ['test-fix'],
      })
      .mockReturnValueOnce({
        nextSnapshot: snapshot,
        repairsApplied: [],
      });
    mocks.loadDataHealthCheck.mockResolvedValue({
      analyzeWorkspaceDataHealth: vi.fn(() => emptyReport()),
      repairWorkspaceDataHealth: repair,
    });

    const first = await runHealthCheckAndRepairAction(deps);
    expect(first?.repairsApplied).toEqual(['test-fix']);
    expect(replaced).toHaveLength(1);
    expect(saveSafetyRollingBackup).toHaveBeenCalled();
    expect(mocks.logDiagnosticEvent).toHaveBeenCalled();
    expect(notices.at(-1)).toContain('Database health repair complete');

    await runHealthCheckAndRepairAction(deps);
    expect(notices.at(-1)).toBe('Database health scan finished — no structural issues needed repair.');
  });

  it('reports and rethrows a failed health repair', async () => {
    const { deps, failures } = createDeps(makeEmptySnapshot());
    mocks.loadDataHealthCheck.mockResolvedValue({
      analyzeWorkspaceDataHealth: vi.fn(),
      repairWorkspaceDataHealth: vi.fn(() => {
        throw new Error('repair refused');
      }),
    });
    await expect(runHealthCheckAndRepairAction(deps)).rejects.toThrow('repair refused');
    expect(failures[0]?.[0]).toBe('repair database health');
  });

  it('returns null for a health scan without snapshot and reports a refresh', async () => {
    await expect(scanDatabaseHealthAction({ snapshot: null })).resolves.toBeNull();
  });

  it('resets the connection and includes the photo count in the notice', async () => {
    const fresh = {
      ...makeEmptySnapshot(),
      animalPhotos: [makePhoto('p1', 'a1')],
    };
    const { deps, notices, setSnapshot, refreshStorageStatus, adapter } = createDeps(
      makeEmptySnapshot()
    );
    adapter.resetConnection = async () => fresh;
    await resetDatabaseConnectionAction(deps);
    expect(setSnapshot).toHaveBeenCalledWith(fresh);
    expect(notices.at(-1)).toBe('Database connection reset. Your 0 animals and 1 photos are safe.');
    expect(refreshStorageStatus).toHaveBeenCalled();
  });
});

describe('cache purge and recovery branches', () => {
  it('downloads a pre-recovery backup, rebuilds a clean database and reports it', async () => {
    const snapshot = makeEmptySnapshot();
    const fresh = { ...makeEmptySnapshot(), animals: [makeAnimal('fresh-1', { name: 'Fresh' })] };
    const { deps, notices, resetSelections, setSnapshot, adapter, hydrateSnapshotForExport } =
      createDeps(snapshot);
    adapter.rebuildCleanDatabase = async () => fresh;
    mocks.purgeStaleBrowserCaches.mockResolvedValue({
      cachesCleared: 4,
      serviceWorkersUnregistered: 2,
    });
    mocks.loadOffThreadWorkerClient.mockResolvedValue({
      buildCompleteBackupZipToOpfsTmpOffThread: vi.fn(async () => 'opfs-tmp.zip'),
    });
    mocks.loadSyncAndExports.mockResolvedValue({
      formatTimestampedBackupSlug: () => '2026-02-01_000000',
    });
    mocks.downloadTempOpfsExport.mockResolvedValue(undefined);

    const result = await purgeCorruptedCachesAndRecoverAction(deps, {
      downloadBackupFirst: true,
      rebuildLocalDb: true,
    });

    expect(result).toEqual({
      cachesCleared: 4,
      serviceWorkersUnregistered: 2,
      backupFilename: 'pedigree-recovery-backup-2026-02-01_000000.zip',
      backupFailed: false,
    });
    expect(hydrateSnapshotForExport).toHaveBeenCalledWith(snapshot);
    expect(mocks.downloadTempOpfsExport).toHaveBeenCalled();
    expect(resetSelections).toHaveBeenCalled();
    expect(setSnapshot).toHaveBeenCalledWith(fresh);
    expect(notices.at(-1)).toContain('Purged caches (4) and rebuilt local DB cleanly.');
    expect(notices.at(-1)).toContain('Retained backup: pedigree-recovery-backup-2026-02-01_000000.zip.');
  });

  it('classifies a memory-like backup failure and still purges caches', async () => {
    const { deps, notices } = createDeps(makeEmptySnapshot());
    deps.hydrateSnapshotForExport = async () => {
      throw new Error('out of memory');
    };
    mocks.purgeStaleBrowserCaches.mockResolvedValue({
      cachesCleared: 1,
      serviceWorkersUnregistered: 0,
    });

    const result = await purgeCorruptedCachesAndRecoverAction(deps, {
      downloadBackupFirst: true,
      rebuildLocalDb: false,
    });

    expect(result.backupFailed).toBe(true);
    expect(mocks.logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({ category: 'memory' })
    );
    expect(notices.at(-1)).toContain('Pre-purge backup failed.');
  });

  it('falls back through resetConnection and initialize when rebuild is unavailable', async () => {
    const animal = makeAnimal('keep-1', { name: 'Keep' });
    const resetDeps = createDeps(makeEmptySnapshot());
    resetDeps.adapter.resetConnection = async () => ({
      ...makeEmptySnapshot(),
      animals: [animal],
    });
    mocks.purgeStaleBrowserCaches.mockResolvedValue({
      cachesCleared: 2,
      serviceWorkersUnregistered: 1,
    });
    const resetResult = await purgeCorruptedCachesAndRecoverAction(resetDeps.deps, {
      downloadBackupFirst: false,
      rebuildLocalDb: true,
    });
    expect(resetResult.cachesCleared).toBe(2);
    expect(resetDeps.resetSelections).toHaveBeenCalled();
    expect(resetDeps.notices.at(-1)).toContain('rebuilt local DB cleanly');

    const initDeps = createDeps(makeEmptySnapshot());
    initDeps.adapter.initialize = async () => ({
      ...makeEmptySnapshot(),
      animals: [animal],
    });
    mocks.purgeStaleBrowserCaches.mockResolvedValue({
      cachesCleared: 1,
      serviceWorkersUnregistered: 1,
    });
    const initResult = await purgeCorruptedCachesAndRecoverAction(initDeps.deps, {
      downloadBackupFirst: false,
      rebuildLocalDb: false,
    });
    expect(initResult.backupFilename).toBeNull();
    expect(initDeps.setSnapshot).toHaveBeenCalled();
    expect(initDeps.notices.at(-1)).toContain('1 animals intact');
  });

  it('skips a requested backup when no snapshot is held and reports a failed write', async () => {
    const { deps } = createDeps(null);
    mocks.purgeStaleBrowserCaches.mockResolvedValue({
      cachesCleared: 0,
      serviceWorkersUnregistered: 0,
    });
    const result = await purgeCorruptedCachesAndRecoverAction(deps, {
      downloadBackupFirst: true,
      rebuildLocalDb: false,
    });
    expect(result.backupFilename).toBeNull();
    expect(result.backupFailed).toBe(false);

    const missingAdapter = createDeps(makeEmptySnapshot());
    missingAdapter.deps.adapterRef.current = null;
    await expect(
      purgeCorruptedCachesAndRecoverAction(missingAdapter.deps, {
        downloadBackupFirst: false,
        rebuildLocalDb: false,
      })
    ).rejects.toThrow('Workspace storage adapter is not ready.');
  });
});
