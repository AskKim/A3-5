// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Residual arms of the diagnostics and maintenance slice: the empty-workspace guards, the
 * second-pass zero results after hydration, a repair that actually writes, the pre-recovery
 * backup download, and the adapter fallbacks. The main suite covers the happy paths; this one
 * covers what happens around them.
 */
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import type { SliceCorePorts } from '../workspaceStore/slicePorts';
import {
  pruneOrphanAnimalPhotosAction,
  purgeCorruptedCachesAndRecoverAction,
  reoptimizeOversizedAnimalPhotosAction,
  runHealthCheckAndRepairAction,
  useDiagnosticsMaintenance,
  type DiagnosticsMaintenanceDeps,
  type DiagnosticsMaintenanceStoragePort,
} from '../workspaceStore/useDiagnosticsMaintenance';

const reoptimizeSpy = vi.fn();

vi.mock('../../storage/webSqliteAdapter', () => ({
  purgeStaleBrowserCaches: vi.fn(async () => ({
    cachesCleared: 2,
    serviceWorkersUnregistered: 0,
  })),
}));

vi.mock('../../storage/crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/crashLogger')>();
  return { ...actual, logDiagnosticEvent: vi.fn() };
});

vi.mock('../../storage/webImageOptimizer', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/webImageOptimizer')>();
  return {
    ...actual,
    reoptimizeAnimalPhotoRecord: (
      photo: Parameters<typeof actual.reoptimizeAnimalPhotoRecord>[0],
      preset: Parameters<typeof actual.reoptimizeAnimalPhotoRecord>[1]
    ) => reoptimizeSpy(photo, preset),
  };
});

vi.mock('../../storage/offThreadWorkerClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/offThreadWorkerClient')>();
  return {
    ...actual,
    buildCompleteBackupZipToOpfsTmpOffThread: vi.fn(async () => 'tmp/recovery.zip'),
  };
});

const downloadSpy = vi.fn(async (_name: string, _zip: string, _mime: string) => {});

vi.mock('../../utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/webFileActions')>();
  return {
    ...actual,
    downloadTempOpfsExport: (name: string, zip: string, mime: string) =>
      downloadSpy(name, zip, mime),
  };
});

afterEach(() => {
  cleanup();
  reoptimizeSpy.mockReset();
  downloadSpy.mockClear();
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

/** A snapshot whose photo rows carry a payload far above the compact preset's limit. */
function snapshotWithOversizedPhoto(): WorkspaceSnapshot {
  return {
    ...makeEmptySnapshot(),
    settings: { ...makeEmptySnapshot().settings, imageOptimizationPreset: 'compact' },
    animals: [makeAnimal('a1', { name: 'a1' })],
    animalPhotos: [
      makePhoto('p1', 'a1', {
        width: 4000,
        height: 4000,
        dataUrl: `data:image/jpeg;base64,${'A'.repeat(60000)}`,
        storedBytes: 60000,
      }),
    ],
  };
}

function createDeps(snapshot: WorkspaceSnapshot | null) {
  const notices: string[] = [];
  const failures: Array<[string, unknown]> = [];
  const replaced: WorkspaceSnapshot[] = [];
  const photoBatches: AnimalPhoto[][] = [];
  const backups: Array<[WorkspaceSnapshot, string | undefined]> = [];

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
    saveSafetyRollingBackup: async (target, note) => {
      backups.push([target, note]);
    },
    refreshStorageStatus: () => {},
    setSnapshot: vi.fn(),
    resetSelections: vi.fn(),
  };

  return { deps, notices, failures, replaced, photoBatches, backups, adapter };
}

describe('diagnostics maintenance without a loaded workspace', () => {
  it('returns the empty result of every queued maintenance action', async () => {
    const { deps, backups } = createDeps(null);

    await expect(pruneOrphanAnimalPhotosAction(deps)).resolves.toEqual({
      removedCount: 0,
      reclaimedBytes: 0,
    });
    await expect(reoptimizeOversizedAnimalPhotosAction(deps)).resolves.toEqual({
      updatedCount: 0,
      oversizedFound: 0,
      reclaimedBytes: 0,
    });
    const { result } = renderHook(() => useDiagnosticsMaintenance(deps));
    await expect(result.current.pruneFullResPhotoPayloadsKeepingThumbnails()).resolves.toEqual({
      prunedCount: 0,
      reclaimedBytes: 0,
    });
    expect(backups).toHaveLength(0);
  });

  it('exposes the maintenance actions through the hook', async () => {
    const { deps } = createDeps(null);
    const { result } = renderHook(() => useDiagnosticsMaintenance(deps));

    expect(await result.current.scanDatabaseHealth()).toBeNull();
    expect(typeof result.current.purgeCorruptedCachesAndRecover).toBe('function');
  });
});

describe('pruning after hydration finds nothing left to remove', () => {
  it('reports zero orphan photos when the hydrated copy is already clean', async () => {
    const orphanSnapshot = {
      ...makeEmptySnapshot(),
      animalPhotos: [makePhoto('orphan-1', 'gone')],
    };
    const { deps, notices, replaced } = createDeps(orphanSnapshot);
    // The lightweight rows look orphaned, the full copy proves the photo is referenced.
    deps.hydrateSnapshotForExport = async () => ({
      ...makeEmptySnapshot(),
      animals: [makeAnimal('a1', { name: 'a1' })],
      animalPhotos: [makePhoto('orphan-1', 'a1')],
    });

    const result = await pruneOrphanAnimalPhotosAction(deps);

    expect(result).toEqual({ removedCount: 0, reclaimedBytes: 0 });
    expect(replaced).toHaveLength(0);
    expect(notices.join(' ')).toContain('zero orphan attachments');
  });

  it('reports zero pruned payloads when the hydrated copy is already compact', async () => {
    const { deps, notices, photoBatches } = createDeps(snapshotWithOversizedPhoto());
    deps.hydrateSnapshotForExport = async () => makeEmptySnapshot();

    const { result: hook } = renderHook(() => useDiagnosticsMaintenance(deps));
    let result = { prunedCount: -1, reclaimedBytes: -1 };
    await act(async () => {
      result = await hook.current.pruneFullResPhotoPayloadsKeepingThumbnails();
    });

    expect(result).toEqual({ prunedCount: 0, reclaimedBytes: 0 });
    expect(photoBatches).toHaveLength(0);
    expect(notices.join(' ')).toContain('No full-resolution photo payloads needed compacting.');
  });
});

describe('reoptimizing photos that overflow the preset', () => {
  it('reports a clean pass when the hydrated copy has nothing oversized', async () => {
    const { deps, notices, photoBatches } = createDeps(snapshotWithOversizedPhoto());
    deps.hydrateSnapshotForExport = async () => makeEmptySnapshot();

    const result = await reoptimizeOversizedAnimalPhotosAction(deps);

    expect(result).toEqual({ updatedCount: 0, oversizedFound: 0, reclaimedBytes: 0 });
    expect(photoBatches).toHaveLength(0);
    expect(notices.join(' ')).toContain('already fit cleanly');
  });

  it('keeps the stored encoding when a re-encode would not be smaller', async () => {
    reoptimizeSpy.mockResolvedValue({ updated: false, reclaimedBytes: 0, photo: null });
    const { deps, notices, backups, photoBatches } = createDeps(snapshotWithOversizedPhoto());

    const result = await reoptimizeOversizedAnimalPhotosAction(deps, 'compact');

    expect(result.updatedCount).toBe(0);
    expect(result.oversizedFound).toBe(1);
    expect(photoBatches).toHaveLength(0);
    expect(backups).toHaveLength(0);
    expect(notices.join(' ')).toContain('already smaller than re-encoding');
  });

  it('writes a smaller encoding, remembers the new payload and reloads', async () => {
    const smaller = 'data:image/jpeg;base64,SMALL';
    reoptimizeSpy.mockResolvedValue({
      updated: true,
      reclaimedBytes: 59000,
      photo: { ...makePhoto('p1', 'a1'), dataUrl: smaller, storedBytes: 1000 },
    });
    const { deps, notices, backups, photoBatches } = createDeps(snapshotWithOversizedPhoto());
    const reload = vi.fn(async () => {});
    deps.reloadFromAdapter = reload;

    const result = await reoptimizeOversizedAnimalPhotosAction(deps, 'compact');

    expect(result).toEqual({ updatedCount: 1, oversizedFound: 1, reclaimedBytes: 59000 });
    expect(backups).toHaveLength(1);
    expect(backups[0][1]).toBe('Pre-photo-reoptimization safety snapshot');
    expect(photoBatches[0][0].dataUrl).toBe(smaller);
    expect(photoBatches[0][0]._rev).toBe(1);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(notices.join(' ')).toContain('Re-optimized 1 oversized photo(s)');
  });
});

describe('health repair that writes', () => {
  it('replaces the snapshot, logs the repair and reloads', async () => {
    const broken = {
      ...makeEmptySnapshot(),
      animals: [makeAnimal('a1', { name: 'a1', sireId: 'missing-sire' })],
    };
    const { deps, notices, replaced, backups } = createDeps(broken);
    const reload = vi.fn(async () => {});
    deps.reloadFromAdapter = reload;

    const result = await runHealthCheckAndRepairAction(deps);

    expect(result?.repairsApplied.length).toBeGreaterThan(0);
    expect(backups).toHaveLength(1);
    expect(replaced).toHaveLength(1);
    expect(replaced[0].animals[0].sireId).toBe('');
    expect(reload).toHaveBeenCalledTimes(1);
    expect(notices.join(' ')).toContain('Database health repair complete');
  });

  it('reports a failed repair and rethrows', async () => {
    const { deps, failures } = createDeps(makeEmptySnapshot());
    const boom = new Error('backup refused');
    deps.saveSafetyRollingBackup = async () => {
      throw boom;
    };

    await expect(runHealthCheckAndRepairAction(deps)).rejects.toThrow('backup refused');
    expect(failures).toHaveLength(1);
    expect(failures[0][0]).toBe('repair database health');
  });
});

describe('cache purge and recovery', () => {
  it('keeps the downloadable backup it made before the purge', async () => {
    const { deps, notices } = createDeps(makeEmptySnapshot());

    const result = await purgeCorruptedCachesAndRecoverAction(deps, {
      downloadBackupFirst: true,
      rebuildLocalDb: false,
    });

    expect(result.backupFilename).toMatch(/^pedigree-recovery-backup-.*\.zip$/);
    expect(downloadSpy).toHaveBeenCalledTimes(1);
    expect(downloadSpy.mock.calls[0][2]).toBe('application/zip');
    expect(notices.join(' ')).toContain(`Retained backup: ${result.backupFilename}`);
  });

  it('falls back to initialize when the adapter offers no reset and no rebuild', async () => {
    const { deps, notices, adapter } = createDeps(makeEmptySnapshot());
    const initialize = vi.fn(async () => makeEmptySnapshot());
    adapter.resetConnection = undefined;
    adapter.rebuildCleanDatabase = undefined;
    adapter.initialize = initialize;

    const result = await purgeCorruptedCachesAndRecoverAction(deps, {
      downloadBackupFirst: false,
      rebuildLocalDb: true,
    });

    expect(initialize).toHaveBeenCalledWith({ lightweightPhotos: true });
    expect(result.cachesCleared).toBe(2);
    expect(notices.join(' ')).toContain('rebuilt local DB cleanly');
  });
});
