// @vitest-environment jsdom
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  Animal,
  CageLocation,
  FeedAllocation,
  FeedBatch,
  ShowAnimalResult,
  ShowEvent,
  WorkspaceSnapshot,
} from '../../domain/models';
import type { SyncOperation } from '../../domain/syncOutbox';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  useShowAndFeedActions,
  type ShowFeedActionsDeps,
} from '../workspaceStore/useShowAndFeedActions';

/** The record surface the hook expects; the port itself is module-private now. */
type ShowFeedAdapterPort = NonNullable<ShowFeedActionsDeps['adapterRef']['current']>;

afterEach(cleanup);
import type { EntityCrudPorts } from '../workspaceStore/entityCrudController';

const TS = '2026-03-01T12:00:00.000Z';

function makeShowResult(
  animalId: string,
  overrides: Partial<ShowAnimalResult> = {}
): ShowAnimalResult {
  return {
    animalId,
    classPlacement: '',
    awards: [],
    judgeNotes: '',
    legsEarned: 0,
    eLegAttachments: [],
    ...overrides,
  };
}

function makeShow(id: string, overrides: Partial<ShowEvent> = {}): ShowEvent {
  return {
    id,
    species: 'Rabbit',
    name: 'Spring Show',
    location: 'Fairgrounds',
    sanctioningBody: 'ARBA',
    eventDateIso: '2026-04-01',
    entryDeadlineIso: '',
    enteredAnimalIds: [],
    notes: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeFeedBatch(id: string, overrides: Partial<FeedBatch> = {}): FeedBatch {
  return {
    id,
    species: 'Rabbit',
    brand: 'Purina',
    productName: 'Complete',
    lotNumber: '',
    millCode: '',
    manufactureDateIso: '',
    purchaseDateIso: '2026-02-01',
    bagCount: 2,
    bagWeightValue: 50,
    bagWeightUnit: 'lbs',
    totalQuantity: 100,
    remainingQuantity: 100,
    lowStockThreshold: 10,
    supplierName: 'Feed Co',
    notes: '',
    createdAt: '2026-02-01T00:00:00.000Z',
    updatedAt: '2026-02-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeCage(id: string, overrides: Partial<CageLocation> = {}): CageLocation {
  return {
    id,
    species: 'Rabbit',
    label: 'R-1',
    section: 'Barn',
    capacity: 2,
    notes: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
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

interface HarnessOptions {
  snapshot?: Partial<WorkspaceSnapshot>;
  fail?: ReadonlyArray<keyof ShowFeedAdapterPort>;
}

function createHarness(options: HarnessOptions = {}) {
  const savedAnimals: Animal[] = [];
  const savedCages: CageLocation[] = [];
  const savedShows: ShowEvent[] = [];
  const deletedShows: string[] = [];
  const savedBatches: FeedBatch[] = [];
  const savedBatchLists: FeedBatch[][] = [];
  const deletedBatches: string[] = [];
  const savedAllocations: FeedAllocation[] = [];
  const deletedAllocations: string[] = [];

  const maybeFail = (name: keyof ShowFeedAdapterPort) => {
    if (options.fail?.includes(name)) throw new Error(`${name} failed`);
  };

  const adapter: ShowFeedAdapterPort = {
    saveAnimal: async (animal) => {
      maybeFail('saveAnimal');
      savedAnimals.push(animal);
    },
    saveCage: async (cage) => {
      maybeFail('saveCage');
      savedCages.push(cage);
    },
    saveShow: async (show) => {
      maybeFail('saveShow');
      savedShows.push(show);
    },
    deleteShow: async (id) => {
      maybeFail('deleteShow');
      deletedShows.push(id);
    },
    saveFeedBatch: async (batch) => {
      maybeFail('saveFeedBatch');
      savedBatches.push(batch);
    },
    saveFeedBatchesBatch: async (batches) => {
      maybeFail('saveFeedBatchesBatch');
      savedBatchLists.push(batches);
    },
    deleteFeedBatch: async (id) => {
      maybeFail('deleteFeedBatch');
      deletedBatches.push(id);
    },
    saveFeedAllocation: async (allocation) => {
      maybeFail('saveFeedAllocation');
      savedAllocations.push(allocation);
    },
    deleteFeedAllocation: async (id) => {
      maybeFail('deleteFeedAllocation');
      deletedAllocations.push(id);
    },
  };

  const snapshot = makeEmptySnapshot(options.snapshot ?? {});
  const recordedOps: SyncOperation[][] = [];
  const recordOutboxOps = vi.fn(async (ops: SyncOperation[]) => {
    recordedOps.push(ops);
  });
  const reloadFromAdapter = vi.fn(async () => {});
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();
  const snapshotRef = { current: snapshot as WorkspaceSnapshot | null };
  let counter = 0;
  let generatedId = 0;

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
    allocateNextLogicalCounter: () => {
      counter += 1;
      return counter;
    },
    nowIsoUtc: () => TS,
    generateId: () => {
      generatedId += 1;
      return `generated-${generatedId}`;
    },
  };

  const deps: ShowFeedActionsDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef,
    deviceId: 'device-test',
    nextEntityRev: (_entityUuid, currentRev) => (currentRev ?? 0) + 1,
    allocateNextLogicalCounter: () => {
      counter += 1;
      return counter;
    },
    nowIsoUtc: () => TS,
    recordOutboxOps,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
    entityCrudPorts,
    adapterRef: { current: adapter },
  };
  const view = renderHook(() => useShowAndFeedActions(deps));

  return {
    deps,
    actions: view.result.current,
    snapshotRef,
    savedAnimals,
    savedCages,
    savedShows,
    deletedShows,
    savedBatches,
    savedBatchLists,
    deletedBatches,
    savedAllocations,
    deletedAllocations,
    recordedOps,
    recordOutboxOps,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
  };
}

describe('saveShowAction', () => {
  it('stores a trimmed show, merges result animals into the roster and cascades legs', async () => {
    const h = createHarness({
      snapshot: {
        animals: [
          makeAnimal('animal-1', { legsCount: 1, _rev: 1 }),
          makeAnimal('animal-2', { legsCount: 0, _rev: 1 }),
        ],
      },
    });

    const saved = await h.actions.saveShow({
      species: 'Rabbit',
      name: '  Spring Show  ',
      location: 'Fairgrounds',
      sanctioningBody: 'ARBA',
      eventDateIso: '2026-04-01',
      entryDeadlineIso: '',
      enteredAnimalIds: [],
      notes: '',
      results: [
        makeShowResult('animal-1', { classPlacement: '1st', legsEarned: 1, awards: ['BOB'] }),
        makeShowResult('animal-2'),
      ],
    });

    expect(saved).toBe(true);
    expect(h.savedShows).toHaveLength(1);
    expect(h.savedShows[0]).toMatchObject({
      id: 'generated-1',
      name: 'Spring Show',
      enteredAnimalIds: ['animal-1'],
      _rev: 1,
      createdAt: TS,
      updatedAt: TS,
    });
    expect(h.savedShows[0].results).toHaveLength(1);
    expect(h.savedShows[0].results?.[0]).toMatchObject({ animalId: 'animal-1', legsEarned: 1 });
    expect(h.savedAnimals).toHaveLength(1);
    expect(h.savedAnimals[0]).toMatchObject({ id: 'animal-1', legsCount: 2, _rev: 2 });
    expect(h.recordedOps).toHaveLength(1);
    expect(h.recordedOps[0].some((op) => op.entity_type === 'animal')).toBe(true);
    expect(h.reloadFromAdapter).toHaveBeenCalledTimes(1);
    expect(h.notify).toHaveBeenCalledWith('Show "Spring Show" saved.');
    expect(h.reportPersistenceFailure).not.toHaveBeenCalled();
  });

  it('reverses an edited show’s legs without dropping below zero, and skips unknown or unchanged animals', async () => {
    const h = createHarness({
      snapshot: {
        animals: [
          makeAnimal('animal-1', { legsCount: 1, _rev: 3 }),
          makeAnimal('animal-zero', { legsCount: 0, _rev: 1 }),
        ],
        shows: [
          makeShow('show-1', {
            results: [
              makeShowResult('animal-1', { legsEarned: 3 }),
              makeShowResult('animal-zero', { legsEarned: 2 }),
            ],
          }),
        ],
      },
    });

    const saved = await h.actions.saveShow({
      id: 'show-1',
      species: 'Rabbit',
      name: 'Spring Show',
      location: 'Fairgrounds',
      sanctioningBody: 'ARBA',
      eventDateIso: '2026-04-01',
      entryDeadlineIso: '',
      enteredAnimalIds: [],
      notes: '',
      results: [
        makeShowResult('animal-1', { classPlacement: '3rd', legsEarned: 1 }),
        makeShowResult('ghost-animal', { classPlacement: '2nd', legsEarned: 2 }),
      ],
    });

    expect(saved).toBe(true);
    expect(h.savedShows[0]).toMatchObject({
      id: 'show-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      _rev: 1,
    });
    expect(h.savedShows[0].enteredAnimalIds).toEqual(['animal-1', 'ghost-animal']);
    expect(h.savedAnimals).toHaveLength(1);
    expect(h.savedAnimals[0]).toMatchObject({ id: 'animal-1', legsCount: 0, _rev: 4 });
  });

  it('reports a refused show save', async () => {
    const h = createHarness({ fail: ['saveShow'] });

    const saved = await h.actions.saveShow({
      species: 'Rabbit',
      name: 'Spring Show',
      location: 'Fairgrounds',
      sanctioningBody: 'ARBA',
      eventDateIso: '2026-04-01',
      entryDeadlineIso: '',
      enteredAnimalIds: [],
      notes: '',
    });

    expect(saved).toBe(false);
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'save show "Spring Show"',
      expect.any(Error)
    );
    expect(h.reloadFromAdapter).not.toHaveBeenCalled();
    expect(h.notify).not.toHaveBeenCalled();
  });
});

describe('deleteShowAction', () => {
  it('deletes the show and takes its legs back off every entered animal', async () => {
    const h = createHarness({
      snapshot: {
        animals: [makeAnimal('animal-1', { legsCount: 2, _rev: 1 })],
        shows: [
          makeShow('show-1', { results: [makeShowResult('animal-1', { legsEarned: 2 })] }),
        ],
      },
    });

    await h.actions.deleteShow('show-1');

    expect(h.deletedShows).toEqual(['show-1']);
    expect(h.savedAnimals).toHaveLength(1);
    expect(h.savedAnimals[0]).toMatchObject({ id: 'animal-1', legsCount: 0, _rev: 2 });
    expect(h.recordedOps[0][0]).toMatchObject({
      entity_type: 'show',
      entity_uuid: 'show-1',
      field_name: '__delete__',
    });
    expect(h.notify).toHaveBeenCalledWith('Show removed.');
    expect(h.reloadFromAdapter).toHaveBeenCalledTimes(1);
  });
});

describe('saveFeedBatchAction', () => {
  it('trims, defaults and clamps a new feed lot', async () => {
    const h = createHarness();

    const saved = await h.actions.saveFeedBatch({
      species: 'Rabbit',
      brand: '  Purina ',
      productName: ' Complete ',
      lotNumber: ' L-9 ',
      millCode: ' 7 ',
      manufactureDateIso: '',
      purchaseDateIso: '',
      bagCount: -2,
      bagWeightValue: -50,
      bagWeightUnit: ' ',
      totalQuantity: 0,
      remainingQuantity: 0,
      lowStockThreshold: -5,
      supplierName: ' Feed Co ',
      notes: ' ',
    });

    expect(saved).toBe(true);
    expect(h.savedBatches[0]).toMatchObject({
      id: 'generated-1',
      brand: 'Purina',
      productName: 'Complete',
      lotNumber: 'L-9',
      millCode: '7',
      bagCount: 0,
      bagWeightValue: 0,
      bagWeightUnit: 'lbs',
      lowStockThreshold: 0,
      supplierName: 'Feed Co',
      notes: '',
      _rev: 1,
    });
    expect(h.savedBatches[0].purchaseDateIso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(h.notify).toHaveBeenCalledWith('Saved feed batch Purina (Lot L-9).');
    expect(h.reloadFromAdapter).toHaveBeenCalledTimes(1);
  });

  it('keeps a lot’s identity when it is edited', async () => {
    const h = createHarness({
      snapshot: { feedBatches: [makeFeedBatch('batch-1', { brand: 'Old', _rev: 4 })] },
    });

    const saved = await h.actions.saveFeedBatch({
      id: 'batch-1',
      species: 'Rabbit',
      brand: 'New',
      productName: 'Complete',
      lotNumber: '',
      millCode: '',
      manufactureDateIso: '',
      purchaseDateIso: '2026-02-01',
      bagCount: 2,
      bagWeightValue: 50,
      bagWeightUnit: 'lbs',
      totalQuantity: 100,
      remainingQuantity: 90,
      lowStockThreshold: 10,
      supplierName: 'Feed Co',
      notes: '',
    });

    expect(saved).toBe(true);
    expect(h.savedBatches[0]).toMatchObject({
      id: 'batch-1',
      brand: 'New',
      createdAt: '2026-02-01T00:00:00.000Z',
      _rev: 5,
    });
    expect(h.notify).toHaveBeenCalledWith('Saved feed batch New.');
  });

  it('reports a refused feed-lot save', async () => {
    const h = createHarness({ fail: ['saveFeedBatch'] });

    const saved = await h.actions.saveFeedBatch({
      species: 'Rabbit',
      brand: 'Purina',
      productName: 'Complete',
      lotNumber: '',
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
    });

    expect(saved).toBe(false);
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'save feed batch Purina',
      expect.any(Error)
    );
  });
});

describe('deleteFeedBatchAction', () => {
  it('removes the lot and each allocation charged to it', async () => {
    const h = createHarness({
      snapshot: {
        feedBatches: [makeFeedBatch('batch-1')],
        feedAllocations: [
          makeAllocation('alloc-1', { feedBatchId: 'batch-1' }),
          makeAllocation('alloc-2', { feedBatchId: 'batch-2' }),
        ],
      },
    });

    await h.actions.deleteFeedBatch('batch-1');

    expect(h.deletedBatches).toEqual(['batch-1']);
    expect(h.deletedAllocations).toEqual(['alloc-1']);
    expect(h.recordedOps[0]).toHaveLength(2);
    expect(h.recordedOps[0][1]).toMatchObject({
      entity_type: 'feedAllocation',
      entity_uuid: 'alloc-1',
      field_name: '__delete__',
    });
    expect(h.notify).toHaveBeenCalledWith('Feed batch and linked allocations removed.');
  });
});

describe('logFeedAllocationAction', () => {
  it('refuses an allocation whose feed lot no longer exists', async () => {
    const h = createHarness();

    const saved = await h.actions.logFeedAllocation({
      species: 'Rabbit',
      feedBatchId: 'missing-batch',
      targetType: 'general',
      targetId: '',
      targetLabel: '',
      dateIso: '2026-03-01',
      quantity: 3,
      unit: 'lbs',
      notes: '',
    });

    expect(saved).toBe(false);
    expect(h.savedAllocations).toHaveLength(0);
    expect(h.reloadFromAdapter).not.toHaveBeenCalled();
    expect(h.notify).toHaveBeenCalledWith('Selected feed batch no longer exists.');
  });

  it('deducts the lot, fills blank fields and tops up the charged cage', async () => {
    const h = createHarness({
      snapshot: {
        feedBatches: [
          makeFeedBatch('batch-1', {
            lotNumber: 'L-9',
            remainingQuantity: 10,
            totalQuantity: 20,
            _rev: 2,
          }),
        ],
        cages: [makeCage('cage-1', { feedStockRemaining: 4, _rev: 1 })],
      },
    });

    const saved = await h.actions.logFeedAllocation({
        species: 'Rabbit',
        feedBatchId: 'batch-1',
        targetType: 'cage',
        targetId: 'cage-1',
        targetLabel: ' ',
        dateIso: '',
        quantity: 5,
        unit: ' ',
        notes: ' ',
      },
      { syncLinkedCageFeed: true }
    );

    expect(saved).toBe(true);
    expect(h.savedAllocations[0]).toMatchObject({
      id: 'generated-1',
      quantity: 5,
      unit: 'lbs',
      targetLabel: 'General Facility',
      notes: '',
      _rev: 1,
    });
    expect(h.savedAllocations[0].dateIso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(h.savedBatches[0]).toMatchObject({ id: 'batch-1', remainingQuantity: 5, _rev: 3 });
    expect(h.savedCages[0]).toMatchObject({
      id: 'cage-1',
      feedLotName: 'Purina (Lot L-9)',
      feedStockRemaining: 9,
      feedStockUnit: 'lbs',
      _rev: 2,
    });
    expect(new Set(h.recordedOps[0].map((op) => op.entity_type))).toEqual(
      new Set(['feedAllocation', 'feedBatch', 'cage'])
    );
    expect(h.notify).toHaveBeenCalledWith('Logged 5 lbs feed allocation to General Facility.');
  });

  it('does not re-deduct stock when an allocation is edited, and does not touch a non-cage target', async () => {
    const h = createHarness({
      snapshot: {
        feedBatches: [makeFeedBatch('batch-1', { remainingQuantity: 50, _rev: 2 })],
        cages: [makeCage('cage-1')],
        feedAllocations: [makeAllocation('alloc-1', { quantity: 5, _rev: 1 })],
      },
    });

    const saved = await h.actions.logFeedAllocation({
        id: 'alloc-1',
        species: 'Rabbit',
        feedBatchId: 'batch-1',
        targetType: 'litter',
        targetId: 'cage-1',
        targetLabel: 'Litter A',
        dateIso: '2026-03-02',
        quantity: 8,
        unit: 'lbs',
        notes: 'top-off',
      },
      { syncLinkedCageFeed: true }
    );

    expect(saved).toBe(true);
    expect(h.savedAllocations[0]).toMatchObject({ id: 'alloc-1', quantity: 8, _rev: 2 });
    expect(h.savedBatches).toHaveLength(0);
    expect(h.savedCages).toHaveLength(0);
    expect(new Set(h.recordedOps[0].map((op) => op.entity_type))).toEqual(
      new Set(['feedAllocation'])
    );
  });
});

describe('deleteFeedAllocationAction', () => {
  it('ignores an allocation that is no longer in the snapshot', async () => {
    const h = createHarness();

    await h.actions.deleteFeedAllocation('missing-allocation');

    expect(h.deletedAllocations).toHaveLength(0);
    expect(h.recordOutboxOps).not.toHaveBeenCalled();
    expect(h.reloadFromAdapter).not.toHaveBeenCalled();
  });

  it('restores the deducted stock, capped at the lot total', async () => {
    const h = createHarness({
      snapshot: {
        feedBatches: [makeFeedBatch('batch-1', { remainingQuantity: 18, totalQuantity: 20, _rev: 3 })],
        feedAllocations: [makeAllocation('alloc-1', { quantity: 5, _rev: 1 })],
      },
    });

    await h.actions.deleteFeedAllocation('alloc-1');

    expect(h.deletedAllocations).toEqual(['alloc-1']);
    expect(h.savedBatches[0]).toMatchObject({ id: 'batch-1', remainingQuantity: 20, _rev: 4 });
    expect(h.notify).toHaveBeenCalledWith('Feed allocation removed and batch stock restored.');
  });

  it('subtracts a cage allocation from the linked pen hopper and clears the lot link when it empties', async () => {
    const h = createHarness({
      snapshot: {
        feedBatches: [
          makeFeedBatch('batch-1', {
            lotNumber: 'L-9',
            remainingQuantity: 8.99,
            totalQuantity: 20,
            _rev: 3,
          }),
        ],
        cages: [
          makeCage('cage-1', {
            feedLotName: 'Purina (Lot L-9)',
            feedStockRemaining: 10.01,
            feedStockUnit: 'lbs',
            _rev: 1,
          }),
        ],
        feedAllocations: [
          makeAllocation('alloc-1', {
            quantity: 10.01,
            targetType: 'cage',
            targetId: 'cage-1',
            targetLabel: 'R-1',
            _rev: 1,
          }),
        ],
      },
    });

    await h.actions.deleteFeedAllocation('alloc-1');

    expect(h.savedBatches[0]).toMatchObject({ id: 'batch-1', remainingQuantity: 19, _rev: 4 });
    expect(h.savedCages[0]).toMatchObject({ id: 'cage-1', _rev: 2 });
    expect(h.savedCages[0].feedStockRemaining ?? 0).toBe(0);
    expect(h.savedCages[0].feedLotName).toBe('');
    expect(new Set(h.recordedOps[0].map((op) => op.entity_type))).toEqual(
      new Set(['feedAllocation', 'feedBatch', 'cage'])
    );
  });

  it('does not touch a cage whose feed link belongs to another lot', async () => {
    const h = createHarness({
      snapshot: {
        feedBatches: [
          makeFeedBatch('batch-1', {
            lotNumber: 'L-9',
            remainingQuantity: 18,
            totalQuantity: 20,
            _rev: 3,
          }),
        ],
        cages: [
          makeCage('cage-1', {
            feedLotName: 'Other Mill (Lot Z-1)',
            feedStockRemaining: 10,
            feedStockUnit: 'lbs',
            _rev: 1,
          }),
        ],
        feedAllocations: [
          makeAllocation('alloc-1', {
            quantity: 5,
            targetType: 'cage',
            targetId: 'cage-1',
            targetLabel: 'R-1',
            _rev: 1,
          }),
        ],
      },
    });

    await h.actions.deleteFeedAllocation('alloc-1');

    expect(h.savedCages).toHaveLength(0);
  });

  it('leaves stock alone for a zero-quantity allocation', async () => {
    const h = createHarness({
      snapshot: {
        feedBatches: [makeFeedBatch('batch-1', { remainingQuantity: 50, _rev: 2 })],
        feedAllocations: [makeAllocation('alloc-1', { quantity: 0, _rev: 1 })],
      },
    });

    await h.actions.deleteFeedAllocation('alloc-1');

    expect(h.deletedAllocations).toEqual(['alloc-1']);
    expect(h.savedBatches).toHaveLength(0);
    expect(h.recordedOps[0]).toHaveLength(1);
  });
});

describe('runFeedTagBiosecurityAutoPurgeAction', () => {
  it('does nothing without a workspace snapshot', async () => {
    const h = createHarness();
    h.deps.snapshotRef.current = null;

    await expect(h.actions.runFeedTagBiosecurityAutoPurge()).resolves.toEqual({
      purgedCount: 0,
      reclaimedBytes: 0,
    });
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('honours the manual-only window and stays silent when asked', async () => {
    const h = createHarness({ snapshot: { feedBatches: [makeFeedBatch('batch-1')] } });

    await expect(
      h.actions.runFeedTagBiosecurityAutoPurge({ windowDays: 0 })
    ).resolves.toEqual({ purgedCount: 0, reclaimedBytes: 0 });
    expect(h.notify).toHaveBeenCalledWith(
      'Biosecurity auto-purge is set to Manual Only (0 days).'
    );

    h.notify.mockClear();
    await h.actions.runFeedTagBiosecurityAutoPurge({ windowDays: 0, silent: true });
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('reports a workspace with no expired tag photos', async () => {
    const h = createHarness({
      snapshot: {
        feedBatches: [
          makeFeedBatch('batch-1', {
            lotNumber: 'L-9',
            tagPhotoCapturedDateIso: '2026-02-20',
            tagPhotoDataUrl: 'data:image/webp;base64,AAAA',
            tagPhotoBytes: 4096,
          }),
        ],
      },
    });

    await expect(
      h.actions.runFeedTagBiosecurityAutoPurge({ windowDays: 30, todayIso: '2026-03-01' })
    ).resolves.toEqual({ purgedCount: 0, reclaimedBytes: 0 });
    expect(h.notify).toHaveBeenCalledWith(
      'No indexed feed tag photos older than 30 days needed purging.'
    );
    expect(h.savedBatchLists).toHaveLength(0);
  });

  it('never purges a photo before its lot number is indexed', async () => {
    const h = createHarness({
      snapshot: {
        feedBatches: [
          makeFeedBatch('batch-1', {
            lotNumber: ' ',
            tagPhotoCapturedDateIso: '2026-01-01',
            tagPhotoDataUrl: 'data:image/webp;base64,AAAA',
            tagPhotoBytes: 2048,
          }),
        ],
      },
    });

    await expect(
      h.actions.runFeedTagBiosecurityAutoPurge({ windowDays: 30, todayIso: '2026-03-01' })
    ).resolves.toEqual({ purgedCount: 0, reclaimedBytes: 0 });
    expect(h.savedBatchLists).toHaveLength(0);
  });

  it('purges expired tag photos, bumps the lot revision and records the diff', async () => {
    const h = createHarness({
      snapshot: {
        feedBatches: [
          makeFeedBatch('batch-1', {
            lotNumber: 'L-9',
            tagPhotoCapturedDateIso: '2026-01-01',
            tagPhotoDataUrl: 'data:image/webp;base64,AAAA',
            tagPhotoThumbnailDataUrl: 'data:image/webp;base64,AA',
            tagPhotoBytes: 2048,
            _rev: 2,
          }),
        ],
      },
    });

    await expect(
      h.actions.runFeedTagBiosecurityAutoPurge({ windowDays: 30, todayIso: '2026-03-01' })
    ).resolves.toEqual({ purgedCount: 1, reclaimedBytes: 2048 });

    expect(h.savedBatchLists).toHaveLength(1);
    expect(h.savedBatchLists[0][0]).toMatchObject({
      id: 'batch-1',
      lotNumber: 'L-9',
      tagPhotoPurgedAtIso: TS,
      tagPhotoBytesReclaimed: 2048,
      _rev: 3,
    });
    expect(h.savedBatchLists[0][0].tagPhotoDataUrl).toBeUndefined();
    expect(new Set(h.recordedOps[0].map((op) => op.entity_type))).toEqual(
      new Set(['feedBatch'])
    );
    expect(h.reloadFromAdapter).toHaveBeenCalledTimes(1);
    expect(h.notify).toHaveBeenCalledWith(
      expect.stringContaining('across 1 indexed feed tag photo')
    );
  });

  it('reports a failed purge write without throwing', async () => {
    const h = createHarness({
      snapshot: {
        feedBatches: [
          makeFeedBatch('batch-1', {
            lotNumber: 'L-9',
            tagPhotoCapturedDateIso: '2026-01-01',
            tagPhotoDataUrl: 'data:image/webp;base64,AAAA',
            tagPhotoBytes: 2048,
            _rev: 2,
          }),
        ],
      },
      fail: ['saveFeedBatchesBatch'],
    });

    await expect(
      h.actions.runFeedTagBiosecurityAutoPurge({ windowDays: 30, todayIso: '2026-03-01' })
    ).resolves.toEqual({ purgedCount: 0, reclaimedBytes: 0 });
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'purge expired feed tag photos',
      expect.any(Error)
    );
    expect(h.notify).not.toHaveBeenCalled();
  });
});
