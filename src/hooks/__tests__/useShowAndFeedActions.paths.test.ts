// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Animal, FeedAllocation, FeedBatch, WorkspaceSnapshot } from '../../domain/models';
import type { SyncOperation } from '../../domain/syncOutbox';
import { makeAnimal, makeEmptySnapshot, makeSettings } from '../../domain/__tests__/testFixtures';
import type { EntityCrudPorts } from '../workspaceStore/entityCrudController';
import {
  useShowAndFeedActions,
  type ShowFeedActionsDeps,
} from '../workspaceStore/useShowAndFeedActions';

type ShowFeedAdapterPort = NonNullable<ShowFeedActionsDeps['adapterRef']['current']>;

const TS = '2026-03-01T12:00:00.000Z';

function makeFeedBatch(id: string, overrides: Partial<FeedBatch> = {}): FeedBatch {
  return {
    id,
    species: 'Rabbit',
    brand: 'Purina',
    productName: 'Complete',
    lotNumber: 'L-1',
    millCode: '',
    manufactureDateIso: '',
    purchaseDateIso: '2026-02-01',
    bagCount: 1,
    bagWeightValue: 50,
    bagWeightUnit: 'lbs',
    totalQuantity: 50,
    remainingQuantity: 50,
    lowStockThreshold: 5,
    supplierName: '',
    notes: '',
    createdAt: '2026-02-01T00:00:00.000Z',
    updatedAt: '2026-02-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeAllocation(id: string, overrides: Partial<FeedAllocation> = {}): FeedAllocation {
  return {
    id,
    species: 'Rabbit',
    feedBatchId: 'batch-1',
    targetType: 'general',
    targetId: '',
    targetLabel: 'General Facility',
    dateIso: '2026-02-10',
    quantity: 5,
    unit: 'lbs',
    notes: '',
    createdAt: '2026-02-10T00:00:00.000Z',
    updatedAt: '2026-02-10T00:00:00.000Z',
    ...overrides,
  };
}

function createHarness(snapshotOverrides: Partial<WorkspaceSnapshot> = {}) {
  const snapshot = makeEmptySnapshot(snapshotOverrides);
  const savedAnimals: Animal[] = [];
  const savedBatchLists: FeedBatch[][] = [];
  const savedAllocations: FeedAllocation[] = [];
  const outbox: SyncOperation[][] = [];
  const reloadFromAdapter = vi.fn(async () => {});
  const recordOutboxOps = vi.fn(async (ops: SyncOperation[]) => {
    outbox.push(ops);
  });
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();

  const adapter: ShowFeedAdapterPort = {
    saveAnimal: async (animal) => {
      savedAnimals.push(animal);
    },
    saveCage: async () => {},
    saveShow: async () => {},
    deleteShow: async () => {},
    saveFeedBatch: async () => {},
    saveFeedBatchesBatch: async (batches) => {
      savedBatchLists.push(batches);
    },
    deleteFeedBatch: async () => {},
    saveFeedAllocation: async (allocation) => {
      if (allocation.notes === 'fail') throw new Error('allocation write failed');
      savedAllocations.push(allocation);
    },
    deleteFeedAllocation: async () => {},
  };

  const snapshotRef = { current: snapshot as WorkspaceSnapshot | null };
  const entityCrudPorts: EntityCrudPorts = {
    snapshotRef,
    fallbackSnapshot: () => snapshot,
    enqueueStoreMutation: async (task) => task(),
    nextEntityRev: (_entityUuid, currentRev) => (currentRev ?? 0) + 1,
    recordOutboxOps,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
    deviceId: 'device-test',
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => TS,
    generateId: () => 'generated-1',
  };

  const deps: ShowFeedActionsDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef,
    deviceId: 'device-test',
    nextEntityRev: (_entityUuid, currentRev) => (currentRev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => TS,
    recordOutboxOps,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
    entityCrudPorts,
    adapterRef: { current: adapter },
  };

  return {
    deps,
    snapshotRef,
    savedAnimals,
    savedBatchLists,
    savedAllocations,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
  };
}

afterEach(() => {
  cleanup();
  vi.clearAllTimers();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('useShowAndFeedActions paths', () => {
  it('refuses stale and deleted show and feed batch drafts without writing', async () => {
    const storedBatch = makeFeedBatch('batch-1', { _rev: 2 });
    const h = createHarness({
      shows: [{ id: 'show-1', _rev: 2 } as never],
      feedBatches: [storedBatch],
    });
    const { result } = renderHook(() => useShowAndFeedActions(h.deps));
    const { createdAt: _createdAt, updatedAt: _updatedAt, ...batchDraft } = makeFeedBatch('batch-1');

    await expect(result.current.saveShow({ id: 'show-1', _rev: 1 } as never)).resolves.toBe(
      false
    );
    await expect(
      result.current.saveFeedBatch({ ...batchDraft, _rev: 1 })
    ).resolves.toBe(false);
    await expect(
      result.current.saveFeedBatch({ ...batchDraft, id: 'deleted-batch', _rev: 1 })
    ).resolves.toBe(false);

    expect(h.reloadFromAdapter).not.toHaveBeenCalled();
    expect(h.notify).toHaveBeenCalledWith(
      'Not saved: this record changed in another tab. Reload and try again.'
    );
  });

  it('reports a failed feed allocation write through the failure label', async () => {
    const h = createHarness({ feedBatches: [makeFeedBatch('batch-1')] });
    const { result } = renderHook(() => useShowAndFeedActions(h.deps));

    const saved = await result.current.logFeedAllocation({
      species: 'Rabbit',
      feedBatchId: 'batch-1',
      targetType: 'general',
      targetId: '',
      targetLabel: '',
      dateIso: '2026-03-01',
      quantity: 2,
      unit: 'lbs',
      notes: 'fail',
    });

    expect(saved).toBe(false);
    expect(h.savedAllocations).toHaveLength(0);
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'log feed allocation',
      expect.any(Error)
    );
    expect(h.notify).not.toHaveBeenCalledWith(expect.stringContaining('Logged'));
  });

  it('fires the delayed biosecurity purge once the workspace is ready', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const h = createHarness({
      feedBatches: [
        makeFeedBatch('batch-1', {
          tagPhotoCapturedDateIso: '2020-01-01',
          tagPhotoDataUrl: 'data:image/webp;base64,AAAA',
          tagPhotoBytes: 128,
        }),
      ],
      settings: makeSettings({ feedTagPurgeWindowDays: 30 }),
    });
    const deps: ShowFeedActionsDeps = { ...h.deps, ready: true, loading: false, wiped: false };
    const { unmount } = renderHook(() => useShowAndFeedActions(deps));

    expect(h.savedBatchLists).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(2500);
    vi.useRealTimers();
    await vi.waitFor(() => expect(h.savedBatchLists).toHaveLength(1));
    expect(h.reloadFromAdapter).toHaveBeenCalled();
    unmount();
  });

  it('skips the delayed purge while the document tab is hidden', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    const h = createHarness({
      feedBatches: [
        makeFeedBatch('batch-1', {
          tagPhotoCapturedDateIso: '2020-01-01',
          tagPhotoDataUrl: 'data:image/webp;base64,AAAA',
          tagPhotoBytes: 128,
        }),
      ],
      settings: makeSettings({ feedTagPurgeWindowDays: 30 }),
    });
    const deps: ShowFeedActionsDeps = { ...h.deps, ready: true, loading: false, wiped: false };
    renderHook(() => useShowAndFeedActions(deps));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
    });

    expect(h.savedBatchLists).toHaveLength(0);
    visibility.mockRestore();
  });

  it('clears the pending purge timer on unmount', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const h = createHarness({
      feedBatches: [
        makeFeedBatch('batch-1', {
          tagPhotoCapturedDateIso: '2020-01-01',
          tagPhotoDataUrl: 'data:image/webp;base64,AAAA',
          tagPhotoBytes: 128,
        }),
      ],
      settings: makeSettings({ feedTagPurgeWindowDays: 30 }),
    });
    const deps: ShowFeedActionsDeps = { ...h.deps, ready: true, loading: false, wiped: false };
    const { unmount } = renderHook(() => useShowAndFeedActions(deps));
    unmount();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
    });

    expect(h.savedBatchLists).toHaveLength(0);
  });

  it('does not schedule a purge while loading, not ready, wiped, or without work', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const baseSnapshot = makeEmptySnapshot({
      feedBatches: [
        makeFeedBatch('batch-1', {
          tagPhotoCapturedDateIso: '2020-01-01',
          tagPhotoDataUrl: 'data:image/webp;base64,AAAA',
          tagPhotoBytes: 128,
        }),
      ],
      settings: makeSettings({ feedTagPurgeWindowDays: 30 }),
    });
    const h = createHarness(baseSnapshot);

    const cases: Array<Partial<ShowFeedActionsDeps>> = [
      { loading: true, ready: true },
      { loading: false, ready: false },
      { loading: false, ready: true, wiped: true },
    ];
    for (const flags of cases) {
      const view = renderHook(() =>
        useShowAndFeedActions({ ...h.deps, ...flags })
      );
      expect(vi.getTimerCount()).toBe(0);
      view.unmount();
    }

    h.snapshotRef.current = null;
    const nullSnap = renderHook(() => useShowAndFeedActions({ ...h.deps, ready: true }));
    expect(vi.getTimerCount()).toBe(0);
    nullSnap.unmount();

    const manual = createHarness({
      feedBatches: [makeFeedBatch('batch-1', { tagPhotoDataUrl: 'data:image/webp;base64,AAAA' })],
      settings: makeSettings({ feedTagPurgeWindowDays: 0 }),
    });
    const manualView = renderHook(() =>
      useShowAndFeedActions({ ...manual.deps, ready: true })
    );
    expect(vi.getTimerCount()).toBe(0);
    manualView.unmount();

    const noPhotos = createHarness({
      feedBatches: [makeFeedBatch('batch-1')],
      settings: makeSettings({ feedTagPurgeWindowDays: 30 }),
    });
    const noPhotosView = renderHook(() =>
      useShowAndFeedActions({ ...noPhotos.deps, ready: true })
    );
    expect(vi.getTimerCount()).toBe(0);
    noPhotosView.unmount();
  });
});
