// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Direct `renderHook` paths for `useStorageStressRun`: refusals, failure classification, timer
 * heartbeat and stall, unmount guards, Clear/Export and the growth-batch cap.
 */
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useStorageStressRun } from '../storageStress/useStorageStressRun';
import type { StorageStressStorePort } from '../storageStress/types';
import type {
  AdminStorageStressAdapterPort,
  AdminStorageStressServices,
} from '../../domain/adminPluginTypes';
import type { WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  buildStorageStressDataset,
  type StorageStressPresetId,
  type StorageStressRowSet,
} from '../../domain/storageStress';
import { LAST_RUN_KEY } from '../storageStress/lastRunRecord';

const deps = vi.hoisted(() => ({
  batches: [
    { round: 1, animals: 2, animalsBefore: 0, rows: 3 },
    { round: 2, animals: 3, animalsBefore: 2, rows: 4 },
  ] as Array<{ round: number; animals: number; animalsBefore: number; rows: number }>,
}));

vi.mock('../../domain/storageStress', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../domain/storageStress')>();
  const template = actual.buildStorageStressDataset('small');
  return {
    ...actual,
    storageStressGrowthBatches: () => deps.batches,
    storageStressGrowthTotalRows: () => deps.batches.reduce((sum, batch) => sum + batch.rows, 0),
    buildStorageStressGrowthDataset: (batch: { round: number; animalsBefore: number }) => {
      if (!template) throw new Error('missing template');
      return {
        ...template,
        animals: template.animals.map((row, index) => ({
          ...row,
          id: `stress-a-${String(batch.animalsBefore + index + 1).padStart(6, '0')}`,
        })),
      };
    },
  };
});

const download = vi.hoisted(() => ({ calls: [] as Array<{ name: string; content: string }> }));

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadTextFile: async (name: string, content: string) => {
      download.calls.push({ name, content });
    },
  };
});

const small = buildStorageStressDataset('small');
if (!small) throw new Error('small preset unavailable');

function stressSnapshot(): WorkspaceSnapshot {
  if (!small) throw new Error('small preset unavailable');
  return makeEmptySnapshot({
    speciesProfiles: [small.speciesProfile],
    animals: [...small.animals],
    breedings: [...small.breedings],
    animalPhotos: [...small.photos],
  });
}

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function makeAdapter(): AdminStorageStressAdapterPort {
  return {
    saveSpeciesProfile: vi.fn(async () => undefined),
    deleteSpeciesProfile: vi.fn(async () => undefined),
    saveAnimalsBatch: vi.fn(async () => undefined),
    saveBreeding: vi.fn(async () => undefined),
    saveAnimalPhotosBatch: vi.fn(async () => undefined),
    deleteAnimalsBatch: vi.fn(async () => undefined),
    deleteBreeding: vi.fn(async () => undefined),
    deleteAnimalPhoto: vi.fn(async () => undefined),
  };
}

interface SetupOptions {
  snapshot?: WorkspaceSnapshot | null;
  storagePort?: Partial<AdminStorageStressServices['storagePort']>;
  getAdapter?: () => AdminStorageStressAdapterPort | null;
  run?: Partial<AdminStorageStressServices['run']>;
  getLocalStorage?: () => Storage | null;
}

function rowCount(dataset: StorageStressRowSet): number {
  return 1 + dataset.animals.length + dataset.breedings.length + dataset.photos.length;
}

function setup(options: SetupOptions = {}) {
  const adapter = makeAdapter();
  const storagePort: AdminStorageStressServices['storagePort'] = {
    hasLocalBackupStore: vi.fn(() => true),
    saveRollingBackup: vi.fn(async () => undefined),
    readUsageBytes: vi.fn(async () => 1000),
    readStorageEstimate: vi.fn(async () => null),
    resetRunBytesWritten: vi.fn(),
    readRunBytesWritten: vi.fn(() => 100),
    releaseStressCopies: vi.fn(async () => undefined),
    describeDevice: () => 'Test device',
    ...options.storagePort,
  };
  const run: AdminStorageStressServices['run'] = {
    writeRun: vi.fn(async (_adapter, dataset, onProgress) => {
      const total = rowCount(dataset);
      onProgress?.(total);
      return total;
    }),
    removeRun: vi.fn(async (_adapter, ids, onProgress) => {
      const total =
        ids.animalIds.length + ids.breedingIds.length + ids.photoIds.length + ids.profileIds.length;
      onProgress?.(total);
      return total;
    }),
    rowSetWritten: (dataset, done) => (done >= 1 ? dataset : null),
    ...options.run,
  };
  const snapshot = options.snapshot === undefined ? makeEmptySnapshot() : options.snapshot;
  const store: StorageStressStorePort = { snapshot };
  const services: AdminStorageStressServices = {
    storagePort,
    getAdapter: options.getAdapter ?? (() => adapter),
    run,
    getLocalStorage: options.getLocalStorage ?? (() => window.localStorage),
    outsideToolsRaw: '{}',
  };
  const hook = renderHook(() => useStorageStressRun(store, 'Test device', services));
  return { hook, adapter, storagePort, run, services };
}

beforeEach(() => {
  window.localStorage.clear();
  download.calls.length = 0;
  deps.batches = [
    { round: 1, animals: 2, animalsBefore: 0, rows: 3 },
    { round: 2, animals: 3, animalsBefore: 2, rows: 4 },
  ];
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('useStorageStressRun direct paths', () => {
  it('returns early for busy, no rows, and keeper-row refusals on run, edge, clear and export', async () => {
    const keeper = makeAnimal('keeper-1', { species: 'Storage Stress' });
    const { hook, storagePort, run } = setup({
      snapshot: makeEmptySnapshot({ animals: [keeper] }),
    });
    const { result } = hook;
    expect(result.current.blockingKeeperRows).toBe(1);
    expect(result.current.markedCount).toBe(0);

    await act(async () => {
      await result.current.handleRun('small');
    });
    expect(result.current.refusal).toEqual({ count: 1 });
    expect(result.current.phase).toBe('idle');
    expect(storagePort.saveRollingBackup).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.handleFindEdge();
    });
    expect(result.current.refusal).toEqual({ count: 1 });
    expect(result.current.phase).toBe('idle');

    await act(async () => {
      await result.current.handleClear();
    });
    expect(run.removeRun).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.handleExport();
    });
    expect(download.calls).toHaveLength(0);

    const nullStore = setup({ snapshot: null });
    await act(async () => {
      await nullStore.hook.result.current.handleExport();
    });
    expect(download.calls).toHaveLength(0);
    expect(nullStore.hook.result.current.markedCount).toBe(0);
  });

  it('refuses a missing run record, backup store and adapter with named failures', async () => {
    let available: Storage | null = null;
    const blocked = setup({ getLocalStorage: () => available });
    await act(async () => {
      await blocked.hook.result.current.handleRun('small');
    });
    expect(blocked.hook.result.current.recordRefused).toBe(true);
    expect(blocked.hook.result.current.phase).toBe('idle');

    await act(async () => {
      await blocked.hook.result.current.handleFindEdge();
    });
    expect(blocked.hook.result.current.recordRefused).toBe(true);

    cleanup();
    window.localStorage.clear();
    available = window.localStorage;
    const noBackup = setup({ storagePort: { hasLocalBackupStore: () => false } });
    await act(async () => {
      await noBackup.hook.result.current.handleRun('small');
    });
    expect(noBackup.hook.result.current.phase).toBe('failed');
    expect(noBackup.hook.result.current.failure?.message).toContain('no local backup store');

    await act(async () => {
      await noBackup.hook.result.current.handleFindEdge();
    });
    expect(noBackup.hook.result.current.failure?.message).toContain('no local backup store');

    cleanup();
    window.localStorage.clear();
    const noAdapter = setup({ getAdapter: () => null });
    await act(async () => {
      await noAdapter.hook.result.current.handleRun('small');
    });
    expect(noAdapter.hook.result.current.failure?.message).toBe('The local database is not open.');

    await act(async () => {
      await noAdapter.hook.result.current.handleFindEdge();
    });
    expect(noAdapter.hook.result.current.failure?.message).toBe('The local database is not open.');
  });

  it('completes a small run, survives an estimate rejection, and stops a second run while busy', async () => {
    const estimateReject = setup({
      storagePort: {
        readStorageEstimate: vi.fn(async () => Promise.reject(new Error('estimate unavailable'))),
        readUsageBytes: vi.fn(async () => null),
      },
    });
    await act(async () => {
      await estimateReject.hook.result.current.handleRun('small');
    });
    expect(estimateReject.hook.result.current.phase).toBe('done');
    expect(estimateReject.hook.result.current.report?.rows).toBe(rowCount(small));
    expect(estimateReject.hook.result.current.report?.estimateUnsupported).toBe(true);

    cleanup();
    window.localStorage.clear();
    const backup = deferred<void>();
    const busy = setup({
      storagePort: { saveRollingBackup: vi.fn(() => backup.promise) },
    });
    const { result } = busy.hook;
    let first: Promise<void> | undefined;
    act(() => {
      first = result.current.handleRun('small');
    });
    await waitFor(() => expect(busy.storagePort.saveRollingBackup).toHaveBeenCalled());
    expect(result.current.phase).toBe('backup');
    await act(async () => {
      await result.current.handleRun('small');
    });
    expect(busy.run.writeRun).toHaveBeenCalledTimes(0);
    backup.resolve();
    await act(async () => {
      await first;
    });
    expect(result.current.phase).toBe('done');
    expect(busy.run.writeRun).toHaveBeenCalledTimes(1);
    expect(busy.storagePort.resetRunBytesWritten).toHaveBeenCalledTimes(1);
    expect(result.current.promisedPhotoBytes).not.toBeNull();
  });

  it('finds the edge, stops at a cap, and records partial rows on a refusal', async () => {
    const { hook } = setup();
    const { result } = hook;

    await act(async () => {
      await result.current.handleFindEdge();
    });
    expect(result.current.phase).toBe('done');
    expect(result.current.edgeReport?.batchesDone).toBe(2);
    expect(result.current.edgeReport?.refusalKind).toBeNull();

    cleanup();
    window.localStorage.clear();
    deps.batches = [
      { round: 1, animals: 2, animalsBefore: 0, rows: 3 },
      { round: 2, animals: 3, animalsBefore: 2, rows: 100001 },
    ];
    const capped = setup();
    await act(async () => {
      await capped.hook.result.current.handleFindEdge();
    });
    expect(capped.hook.result.current.edgeReport?.capReason).toBe('rows');
    expect(capped.hook.result.current.edgeReport?.batchesDone).toBe(1);
    expect(capped.hook.result.current.edgeReachable.count).toBe(1);

    cleanup();
    window.localStorage.clear();
    deps.batches = [
      { round: 1, animals: 2, animalsBefore: 0, rows: 3 },
      { round: 2, animals: 3, animalsBefore: 2, rows: 4 },
    ];
    let call = 0;
    const refused = setup({
      run: {
        writeRun: vi.fn(async (_adapter, dataset, onProgress) => {
          call += 1;
          if (call === 2) {
            onProgress?.(1);
            throw new Error('QuotaExceededError: full');
          }
          const total = rowCount(dataset);
          onProgress?.(total);
          return total;
        }),
        rowSetWritten: (dataset, done) => (done === 1 ? { ...dataset, animals: [], photos: [] } : null),
      },
    });
    await act(async () => {
      await refused.hook.result.current.handleFindEdge();
    });
    expect(refused.hook.result.current.phase).toBe('failed');
    expect(refused.hook.result.current.edgeReport?.refusalKind).toBe('quota');
    expect(refused.hook.result.current.markedCount).toBeGreaterThan(0);
  });

  it('clears marked rows, tolerates estimate failures, and reports a failed clear', async () => {
    const snapshot = stressSnapshot();
    const { hook, run, storagePort } = setup({
      snapshot,
      storagePort: {
        readUsageBytes: vi.fn(async () => null),
        releaseStressCopies: vi.fn(async () => {
          throw new Error('release failed');
        }),
      },
    });
    const { result } = hook;
    expect(result.current.markedCount).toBeGreaterThan(0);

    await act(async () => {
      await result.current.handleClear();
    });
    expect(result.current.phase).toBe('done');
    expect(result.current.clearedReport?.estimateChangeBytes).toBeNull();
    expect(run.removeRun).toHaveBeenCalledTimes(1);
    expect(storagePort.releaseStressCopies).toHaveBeenCalled();

    cleanup();
    window.localStorage.clear();
    let usageCall = 0;
    const failed = setup({
      snapshot: stressSnapshot(),
      storagePort: {
        readUsageBytes: vi.fn(async () => {
          usageCall += 1;
          if (usageCall === 1) return 100;
          return 50;
        }),
      },
      run: {
        removeRun: vi.fn(async () => {
          throw new Error('delete refused');
        }),
      },
    });
    await act(async () => {
      await failed.hook.result.current.handleClear();
    });
    expect(failed.hook.result.current.phase).toBe('failed');
    expect(failed.hook.result.current.failure?.presetId).toBe('clear');

    cleanup();
    window.localStorage.clear();
    const usageReject = setup({
      snapshot: stressSnapshot(),
      storagePort: { readUsageBytes: vi.fn(async () => Promise.reject(new Error('no estimate'))) },
    });
    await act(async () => {
      await usageReject.hook.result.current.handleClear();
    });
    expect(usageReject.hook.result.current.clearedReport?.estimateChangeBytes).toBeNull();
  });

  it('exports marked rows with fallback profiles and covers no-generated-profile fallbacks', async () => {
    const snapshot = stressSnapshot();
    const { hook } = setup({ snapshot });
    await act(async () => {
      await hook.result.current.handleExport();
    });
    expect(download.calls).toHaveLength(1);
    const parsed = JSON.parse(download.calls[0]!.content) as {
      animals: unknown[];
      speciesProfiles: Array<{ name: string }>;
    };
    expect(parsed.animals.length).toBeGreaterThan(0);
    expect(parsed.speciesProfiles).toHaveLength(1);

    download.calls.length = 0;
    const noProfile = setup({
      snapshot: makeEmptySnapshot({ animals: [...small.animals] }),
    });
    await act(async () => {
      await noProfile.hook.result.current.handleExport();
    });
    expect(JSON.parse(download.calls[0]!.content).speciesProfiles).toEqual([]);
  });

  it('writes heartbeats and stops a stalled run on the timer', async () => {
    vi.useFakeTimers();
    const write = deferred<number>();
    const { hook } = setup({
      run: { writeRun: vi.fn(() => write.promise) },
    });
    const { result, unmount } = hook;
    let runPromise: Promise<void> | undefined;
    act(() => {
      runPromise = result.current.handleRun('small');
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10);
    });
    expect(result.current.phase).toBe('writing');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    const heartbeat = JSON.parse(window.localStorage.getItem(LAST_RUN_KEY) ?? '{}') as {
      endedAtIso: string | null;
    };
    expect(heartbeat.endedAtIso).toBeNull();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(301_000);
    });
    expect(result.current.phase).toBe('failed');
    expect(result.current.failure?.message).toContain('stopped responding');
    expect(result.current.failure?.presetId).toBe('small');
    unmount();
    void runPromise;
  });

  it('cleans up an active timer on unmount and ignores late completions', async () => {
    vi.useFakeTimers();
    const write = deferred<number>();
    const mounted = setup({ run: { writeRun: vi.fn(() => write.promise) } });
    act(() => {
      void mounted.hook.result.current.handleRun('small');
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10);
    });
    expect(mounted.hook.result.current.phase).toBe('writing');
    mounted.hook.unmount();
    expect(vi.getTimerCount()).toBe(0);

    vi.useRealTimers();
    cleanup();
    window.localStorage.clear();

    const backup = deferred<void>();
    const lateBackup = setup({
      storagePort: { saveRollingBackup: vi.fn(() => backup.promise) },
    });
    let first: Promise<void> | undefined;
    act(() => {
      first = lateBackup.hook.result.current.handleRun('small');
    });
    await Promise.resolve();
    lateBackup.hook.unmount();
    backup.resolve();
    await first;
    expect(lateBackup.run.writeRun).not.toHaveBeenCalled();

    cleanup();
    window.localStorage.clear();
    const lateWrite = deferred<number>();
    const afterWrite = setup({ run: { writeRun: vi.fn(() => lateWrite.promise) } });
    act(() => {
      void afterWrite.hook.result.current.handleRun('small');
    });
    await waitFor(() => expect(afterWrite.run.writeRun).toHaveBeenCalled());
    afterWrite.hook.unmount();
    lateWrite.resolve(rowCount(small));
    await act(async () => {
      await Promise.resolve();
    });

    cleanup();
    window.localStorage.clear();
    const lateError = deferred<number>();
    const afterError = setup({ run: { writeRun: vi.fn(() => lateError.promise) } });
    act(() => {
      void afterError.hook.result.current.handleRun('small');
    });
    await waitFor(() => expect(afterError.run.writeRun).toHaveBeenCalled());
    afterError.hook.unmount();
    lateError.reject(new Error('late refusal'));
    await act(async () => {
      await Promise.resolve();
    });
  });

  it('ignores late edge completion, estimate, and refusal after unmount', async () => {
    const backup = deferred<void>();
    const edgeBackup = setup({
      storagePort: { saveRollingBackup: vi.fn(() => backup.promise) },
    });
    let edgeRun: Promise<void> | undefined;
    act(() => {
      edgeRun = edgeBackup.hook.result.current.handleFindEdge();
    });
    await Promise.resolve();
    edgeBackup.hook.unmount();
    backup.resolve();
    await edgeRun;

    cleanup();
    window.localStorage.clear();
    deps.batches = [{ round: 1, animals: 2, animalsBefore: 0, rows: 3 }];
    const write = deferred<number>();
    const edgeWrite = setup({ run: { writeRun: vi.fn(() => write.promise) } });
    act(() => {
      void edgeWrite.hook.result.current.handleFindEdge();
    });
    await waitFor(() => expect(edgeWrite.run.writeRun).toHaveBeenCalled());
    edgeWrite.hook.unmount();
    write.resolve(rowCount(small));
    await act(async () => {
      await Promise.resolve();
    });

    cleanup();
    window.localStorage.clear();
    deps.batches = [
      { round: 1, animals: 2, animalsBefore: 0, rows: 3 },
      { round: 2, animals: 3, animalsBefore: 2, rows: 4 },
    ];
    const estimate = deferred<number | null>();
    const edgeEstimate = setup({
      storagePort: { readUsageBytes: vi.fn(() => estimate.promise) },
    });
    act(() => {
      void edgeEstimate.hook.result.current.handleFindEdge();
    });
    await waitFor(() => expect(edgeEstimate.storagePort.readUsageBytes).toHaveBeenCalled());
    edgeEstimate.hook.unmount();
    estimate.resolve(null);
    await act(async () => {
      await Promise.resolve();
    });

    cleanup();
    window.localStorage.clear();
    const failingBackup = deferred<void>();
    const edgeError = setup({
      storagePort: { saveRollingBackup: vi.fn(() => failingBackup.promise) },
    });
    let edgeFail: Promise<void> | undefined;
    act(() => {
      edgeFail = edgeError.hook.result.current.handleFindEdge();
    });
    await Promise.resolve();
    edgeError.hook.unmount();
    failingBackup.reject(new Error('backup failed'));
    await edgeFail;
  });

  it('does not act on Clear while a clear is busy', async () => {
    const usage = deferred<number | null>();
    const remove = deferred<number>();
    const { hook, storagePort, run } = setup({
      snapshot: stressSnapshot(),
      storagePort: { readUsageBytes: vi.fn(() => usage.promise) },
      run: { removeRun: vi.fn(() => remove.promise) },
    });
    const first = hook.result.current.handleClear();
    await act(async () => {
      usage.resolve(100);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(hook.result.current.phase).toBe('removing');
    await act(async () => {
      await hook.result.current.handleClear();
    });
    expect(run.removeRun).toHaveBeenCalledTimes(1);
    remove.resolve(1);
    await act(async () => {
      await first;
    });
    expect(hook.result.current.phase).toBe('done');
    expect(storagePort.readUsageBytes).toHaveBeenCalled();
  });

  it('refuses a small run when free space is below the needed size and ignores edge calls while busy', async () => {
    const space = setup({
      storagePort: {
        readStorageEstimate: vi.fn(async () => ({ usageBytes: 9_000, quotaBytes: 10_000 })),
      },
    });
    await act(async () => {
      await space.hook.result.current.handleRun('small');
    });
    expect(space.hook.result.current.phase).toBe('idle');
    expect(space.hook.result.current.spaceRefusal).toContain('clear the marked rows');
    expect(space.storagePort.saveRollingBackup).not.toHaveBeenCalled();
    cleanup();
    window.localStorage.clear();

    const backup = deferred<void>();
    const busy = setup({
      storagePort: { saveRollingBackup: vi.fn(() => backup.promise) },
    });
    let first: Promise<void> | undefined;
    act(() => {
      first = busy.hook.result.current.handleRun('small');
    });
    await waitFor(() => expect(busy.storagePort.saveRollingBackup).toHaveBeenCalled());
    await act(async () => {
      await busy.hook.result.current.handleFindEdge();
    });
    expect(busy.run.writeRun).not.toHaveBeenCalled();
    backup.resolve();
    await act(async () => {
      await first;
    });
  });

  it('handles an invalid preset without writing', async () => {
    const { hook, storagePort } = setup();
    await act(async () => {
      await hook.result.current.handleRun('unknown' as StorageStressPresetId);
    });
    expect(storagePort.saveRollingBackup).not.toHaveBeenCalled();
    expect(hook.result.current.phase).toBe('idle');
  });
});
