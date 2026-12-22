// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The leftover arms of the care, breeding, show, sale, alert and collection
 * log writes. Each of these decides whether a keeper's record lands or is quietly refused, so the
 * suite runs the refusal, the fallback and the no-snapshot paths that the older suites leave dark.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual coverage for six slices under `src/hooks/workspaceStore/`: `useCareLogActions`,
 * `useBreedingAndTasks`, `useShowAndFeedActions`, `useReservationSale`, `useAlertDismissals` and
 * `collectionLogActions`. The existing suites for each file stay untouched; this one only adds the
 * arms they do not enter — the empty snapshot or adapter, the Bench plan with no changes, the
 * one-by-one log fallback, the refused calendar share/download, the missing feed batch in a delete
 * cascade, an unchanged batch in the purge, and each hook's returned surface.
 */

import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi, type Mock } from 'vitest';
import type {
  Animal,
  BreedingRecord,
  CareLog,
  FeedAllocation,
  FeedBatch,
  WorkspaceSnapshot,
  WorkspaceTask,
} from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import type { EntityCrudPorts } from '../workspaceStore/entityCrudController';
import {
  commitBenchEntryAction,
  deleteCareLogAction,
  useCareLogActions,
  type CareLogActionDeps,
  type CareLogAdapterPort,
} from '../workspaceStore/useCareLogActions';
import {
  downloadOfflineIcsForTasksAction,
  saveTaskAction,
  useBreedingAndTasks,
  type BreedingAndTasksDeps,
  type BreedingStoragePort,
} from '../workspaceStore/useBreedingAndTasks';
import {
  applyShowLegDeltasAction,
  useShowAndFeedActions,
  type ShowFeedActionsDeps,
} from '../workspaceStore/useShowAndFeedActions';
import {
  completeReservationSaleAction,
  useReservationSale,
  type ReservationSaleDeps,
} from '../workspaceStore/useReservationSale';
import {
  clearTaskAlertGroupAction,
  dismissSpeciesMemoAlertAction,
  ignoreTaskAlertsPermanentlyAction,
  useAlertDismissals,
  type AlertDismissalDeps,
} from '../workspaceStore/useAlertDismissals';
import { useCollectionLogActions } from '../workspaceStore/collectionLogActions';
import type { CollectionActionsDeps } from '../workspaceStore/collectionActionDeps';

const downloadTextFile = vi.fn(async (): Promise<void> => undefined);
const shareTextFileOrDownload = vi.fn(
  async (): Promise<'shared' | 'downloaded' | 'cancelled'> => 'downloaded'
);

vi.mock('@utils/webFileActions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/webFileActions')>()),
  downloadTextFile: (...args: Parameters<typeof downloadTextFile>) => downloadTextFile(...args),
  shareTextFileOrDownload: (...args: Parameters<typeof shareTextFileOrDownload>) =>
    shareTextFileOrDownload(...args),
}));

const TS = '2026-12-01T12:00:00.000Z';

afterEach(() => {
  downloadTextFile.mockClear();
  shareTextFileOrDownload.mockClear();
});

function adapterPort(
  overrides: Partial<CareLogAdapterPort> = {}
): CareLogAdapterPort {
  return {
    saveCareLog: async () => undefined,
    saveAnimal: async () => undefined,
    deleteCareLog: async () => undefined,
    ...overrides,
  };
}

interface CareLogHarnessOptions {
  animalOverrides?: Partial<Animal>;
  adapter?: CareLogAdapterPort | null;
  snapshot?: WorkspaceSnapshot | null;
}

function careLogHarness(options: CareLogHarnessOptions = {}) {
  const animal = makeAnimal('animal-1', {
    weightGrams: 2000,
    legsCount: 1,
    _rev: 1,
    ...options.animalOverrides,
  });
  const snapshot =
    options.snapshot === undefined
      ? makeEmptySnapshot({ animals: [animal], careLogs: [] })
      : options.snapshot;
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();
  const recordOutboxOps = vi.fn(async () => {});
  const reloadFromAdapter = vi.fn(async () => {});
  let counter = 0;
  const deps: CareLogActionDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef: { current: snapshot },
    snapshot,
    adapterRef: {
      current: options.adapter === undefined ? adapterPort() : options.adapter,
    },
    deviceId: 'device-test',
    nextEntityRev: (_entityUuid, currentRev) => (currentRev ?? 0) + 1,
    allocateNextLogicalCounter: () => {
      counter += 1;
      return counter;
    },
    recordOutboxOps,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
  };
  return { deps, animal, notify, reportPersistenceFailure, recordOutboxOps, reloadFromAdapter };
}

describe('care-log Bench residuals', () => {
  it('refuses a Bench save when the snapshot is gone', async () => {
    const h = careLogHarness({ snapshot: null });

    await expect(
      commitBenchEntryAction(h.deps, { animalId: 'animal-1', weightGrams: 2500 })
    ).resolves.toEqual({ ok: false, animalId: 'animal-1', summary: [] });
  });

  it('refuses a Bench save when the adapter is not ready', async () => {
    const h = careLogHarness({ adapter: null });

    await expect(
      commitBenchEntryAction(h.deps, { animalId: 'animal-1', weightGrams: 2500 })
    ).resolves.toEqual({ ok: false, animalId: 'animal-1', summary: [] });
  });

  it('refuses a Bench save for an animal the snapshot does not hold', async () => {
    const h = careLogHarness();

    await expect(
      commitBenchEntryAction(h.deps, { animalId: 'ghost', weightGrams: 2500 })
    ).resolves.toEqual({ ok: false, animalId: 'ghost', summary: [] });
  });

  it('refuses a Bench save for an offloaded animal instead of rewriting the cold-store stub', async () => {
    const h = careLogHarness({ animalOverrides: { offloadedColdKey: 'vault/old.zip' } });

    await expect(
      commitBenchEntryAction(h.deps, { animalId: 'animal-1', weightGrams: 2500 })
    ).resolves.toEqual({ ok: false, animalId: 'animal-1', summary: [] });
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('reports no changes when the draft says nothing new', async () => {
    const h = careLogHarness();

    await expect(commitBenchEntryAction(h.deps, { animalId: 'animal-1' })).resolves.toEqual({
      ok: false,
      animalId: 'animal-1',
      summary: [],
    });
  });

  it('writes the Bench logs in one batch and bumps the animal weight', async () => {
    const savedLogs: CareLog[] = [];
    const savedAnimals: Animal[] = [];
    const h = careLogHarness({
      adapter: adapterPort({
        saveCareLogsBatch: async (logs) => {
          savedLogs.push(...logs);
        },
        saveAnimal: async (next) => {
          savedAnimals.push(next);
        },
      }),
    });

    const result = await commitBenchEntryAction(h.deps, { animalId: 'animal-1', weightGrams: 2500 });

    expect(result.ok).toBe(true);
    expect(result.summary).toContain('Weight');
    expect(savedLogs).toHaveLength(1);
    expect(savedAnimals[0]).toMatchObject({ weightGrams: 2500, _rev: 2 });
    expect(h.recordOutboxOps).toHaveBeenCalledTimes(1);
    expect(h.reloadFromAdapter).toHaveBeenCalledTimes(1);
    expect(h.notify).toHaveBeenCalledWith(expect.stringContaining('saved.'));
  });

  it('saves each Bench log one by one when the adapter has no batch method', async () => {
    const savedLogs: CareLog[] = [];
    const h = careLogHarness({
      adapter: adapterPort({
        saveCareLog: async (log) => {
          savedLogs.push(log);
        },
      }),
    });

    const result = await commitBenchEntryAction(h.deps, {
      animalId: 'animal-1',
      weightGrams: 2500,
      bodyConditionScore: 3,
    });

    expect(result.ok).toBe(true);
    expect(savedLogs).toHaveLength(2);
    expect(result.summary).toEqual(expect.arrayContaining(['Weight', 'BCS 3/9']));
    expect(savedLogs[1]).toMatchObject({ bodyConditionScore: 3, bodyConditionScale: 9 });
  });

  it('tags a new 7 as 1–9 and leaves an old untagged 3 unchanged', async () => {
    const oldLog: CareLog = {
      id: 'log-old-bcs',
      species: 'Rabbit',
      animalId: 'animal-1',
      dateIso: '2026-11-01',
      type: 'Health Score / BCS',
      title: 'Body Condition Score (3)',
      weightGrams: 0,
      showLegEarned: false,
      bodyConditionScore: 3,
      notes: '',
      createdAt: TS,
      updatedAt: TS,
    };
    const savedLogs: CareLog[] = [];
    const h = careLogHarness({
      snapshot: makeEmptySnapshot({ animals: [makeAnimal('animal-1')], careLogs: [oldLog] }),
      adapter: adapterPort({
        saveCareLogsBatch: async (logs) => {
          savedLogs.push(...logs);
        },
      }),
    });

    const result = await commitBenchEntryAction(h.deps, {
      animalId: 'animal-1',
      bodyConditionScore: 7,
    });

    expect(result.ok).toBe(true);
    expect(result.summary).toContain('BCS 7/9');
    expect(savedLogs).toHaveLength(1);
    expect(savedLogs[0]).toMatchObject({ bodyConditionScore: 7, bodyConditionScale: 9 });
    expect(oldLog.bodyConditionScore).toBe(3);
    expect(oldLog.bodyConditionScale).toBeUndefined();
  });

  it('reports a missing adapter on delete and writes no tombstone', async () => {
    const h = careLogHarness({ adapter: null });

    await expect(deleteCareLogAction(h.deps, 'log-9')).resolves.toBeUndefined();

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'delete care log entry',
      expect.any(Error)
    );
    expect(h.recordOutboxOps).not.toHaveBeenCalled();
  });

  it('returns callbacks for the hook surface that reach the same actions', async () => {
    const h = careLogHarness();
    const { result } = renderHook(() => useCareLogActions(h.deps));

    await expect(
      result.current.addCareLog({
        species: 'Rabbit',
        animalId: 'animal-1',
        dateIso: '2026-12-01',
        type: 'Weight Check',
        title: 'Weigh-in',
        weightGrams: 0,
        showLegEarned: false,
        notes: '',
      })
    ).resolves.toBe(true);
    await expect(
      result.current.commitBenchEntry({ animalId: 'animal-1' })
    ).resolves.toMatchObject({ ok: false });
    await expect(result.current.deleteCareLog('log-9')).resolves.toBeUndefined();
  });
});

function taskDraft(overrides: Partial<WorkspaceTask> = {}): Omit<
  WorkspaceTask,
  'id' | 'createdAt' | 'updatedAt'
> {
  return {
    species: 'Rabbit',
    title: 'Clean nestbox',
    category: 'Nestbox',
    priority: 'Normal',
    startDateIso: '',
    dueDateIso: '2026-12-05',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    ...overrides,
  };
}

function taskRow(overrides: Partial<WorkspaceTask> = {}): WorkspaceTask {
  return {
    id: 'task-1',
    _rev: 1,
    createdAt: TS,
    updatedAt: TS,
    ...taskDraft(),
    ...overrides,
  };
}

function breedingRow(overrides: Partial<BreedingRecord> = {}): BreedingRecord {
  return {
    id: 'br-1',
    species: 'Rabbit',
    sireId: 'sire-1',
    damId: 'dam-1',
    sireName: 'Riley',
    damName: 'Daisy',
    bredDateIso: '2026-10-01',
    expectedDueDateIso: '2026-11-01',
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: '',
    _rev: 1,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function withCalendar(snapshot: WorkspaceSnapshot, calendarSync: Record<string, unknown>) {
  return {
    ...snapshot,
    settings: {
      ...snapshot.settings,
      workspaceName: 'Meadowbrook Rabbitry',
      calendarSync: {
        autoAddNewTasks: true,
        includeManualTasks: true,
        deliveryMode: 'offline_ics',
        ...calendarSync,
      },
    },
  } as WorkspaceSnapshot;
}

interface CrudHarness {
  ports: EntityCrudPorts;
  snapshotRef: { current: WorkspaceSnapshot | null };
  notify: Mock;
  reportPersistenceFailure: Mock;
}

function crudPorts(
  snapshot: WorkspaceSnapshot | null,
  fail?: boolean,
  shared?: {
    notify?: Mock;
    reportPersistenceFailure?: Mock;
  }
): CrudHarness {
  const snapshotRef: { current: WorkspaceSnapshot | null } = { current: snapshot };
  // One toast and one failure channel: the controller reports through these, so they must be the
  // same spies the slice deps carry or a test sees the write but not its report.
  const notify = shared?.notify ?? vi.fn();
  const reportPersistenceFailure = shared?.reportPersistenceFailure ?? vi.fn();
  let counter = 0;
  let generated = 0;
  const ports: EntityCrudPorts = {
    snapshotRef,
    fallbackSnapshot: () => snapshot,
    enqueueStoreMutation: async (task) => task(),
    nextEntityRev: (_entityUuid, currentRev) => (currentRev ?? 0) + 1,
    recordOutboxOps: vi.fn(async () => {}),
    reloadFromAdapter: vi.fn(async () => {
      if (fail) throw new Error('reload failed');
    }),
    notify,
    reportPersistenceFailure,
    deviceId: 'device-test',
    allocateNextLogicalCounter: () => {
      counter += 1;
      return counter;
    },
    nowIsoUtc: () => TS,
    generateId: () => {
      generated += 1;
      return `generated-${generated}`;
    },
  };
  return { ports, snapshotRef, notify, reportPersistenceFailure };
}

function breedingStorage(overrides: Partial<BreedingStoragePort> = {}): BreedingStoragePort {
  return {
    saveAnimalsBatch: async () => undefined,
    saveBreeding: async () => undefined,
    saveTasksBatch: async () => undefined,
    saveTask: async () => undefined,
    deleteTasksBatch: async () => undefined,
    deleteBreeding: async () => undefined,
    ...overrides,
  };
}

interface BreedingHarnessOptions {
  snapshot?: WorkspaceSnapshot | null;
  storage?: BreedingStoragePort;
  online?: boolean;
}

function breedingHarness(options: BreedingHarnessOptions = {}) {
  const snapshot =
    options.snapshot === undefined
      ? withCalendar(makeEmptySnapshot({ tasks: [taskRow()] }), {})
      : options.snapshot;
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();
  const crud = crudPorts(snapshot, false, { notify, reportPersistenceFailure });
  const setPendingCalendarSync = vi.fn();
  const deps: BreedingAndTasksDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef: crud.snapshotRef,
    deviceId: 'device-test',
    nextEntityRev: (_entityUuid, currentRev) => (currentRev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => TS,
    recordOutboxOps: async () => undefined,
    reloadFromAdapter: async () => undefined,
    notify,
    reportPersistenceFailure,
    snapshot,
    activeSpeciesName: 'Rabbit',
    adapterRef: { current: options.storage ?? breedingStorage() },
    entityCrudPorts: crud.ports,
    isOnline: () => options.online ?? true,
    setPendingCalendarSync,
  };
  return { deps, notify, reportPersistenceFailure, setPendingCalendarSync, crud };
}

describe('chore save and calendar export residuals', () => {
  it('saves a new chore and downloads its offline ICS', async () => {
    const h = breedingHarness();

    await expect(saveTaskAction(h.deps, taskDraft())).resolves.toBe(true);

    expect(downloadTextFile).toHaveBeenCalledTimes(1);
    expect(h.notify).toHaveBeenCalledWith(
      expect.stringContaining('Exported to calendar (.ICS) with an alarm.')
    );
  });

  it('reports a refused chore write with the save-chore label', async () => {
    const h = breedingHarness({
      storage: breedingStorage({
        saveTask: async () => {
          throw new Error('disk full');
        },
      }),
    });

    await expect(saveTaskAction(h.deps, taskDraft({ id: 'task-1' }))).resolves.toBe(false);

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith('save task', expect.any(Error));
  });

  it('saves the chore but skips the calendar when the due date is not a real date', async () => {
    const h = breedingHarness();

    await expect(
      saveTaskAction(h.deps, taskDraft({ dueDateIso: 'sometime soon' }))
    ).resolves.toBe(true);

    expect(downloadTextFile).not.toHaveBeenCalled();
    expect(h.notify).toHaveBeenCalledWith('Task Clean nestbox saved.');
  });

  it('names the pen and next due date in the notice for a maintenance task', async () => {
    const h = breedingHarness({
      snapshot: withCalendar(makeEmptySnapshot({ tasks: [taskRow()] }), {
        autoAddNewTasks: false,
      }),
    });

    await expect(
      saveTaskAction(
        h.deps,
        taskDraft({
          title: '[Hutch R-06] Sanitize & clean pan',
          dueDateIso: '2026-12-29',
        })
      )
    ).resolves.toBe(true);

    expect(h.notify).toHaveBeenCalledWith(
      'Task [Hutch R-06] Sanitize & clean pan saved. Next due 2026-12-29.'
    );
  });

  it('returns zero from the offline export when the snapshot is gone', async () => {
    const h = breedingHarness({ snapshot: null });

    expect(await downloadOfflineIcsForTasksAction(h.deps, [taskRow()])).toBe(0);
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('explains that a chore without a due date cannot be exported', async () => {
    const h = breedingHarness({ snapshot: makeEmptySnapshot() });

    expect(await downloadOfflineIcsForTasksAction(h.deps, [taskRow({ dueDateIso: '' })])).toBe(0);
    expect(h.notify).toHaveBeenCalledWith(
      'Selected task(s) have no due date. Add a due date first.'
    );
  });

  it('reports a refused share and a cancelled share instead of a silent export', async () => {
    const h = breedingHarness({
      snapshot: withCalendar(makeEmptySnapshot(), { deliveryMode: 'device_handoff' }),
    });

    shareTextFileOrDownload.mockResolvedValueOnce('cancelled');
    expect(
      await downloadOfflineIcsForTasksAction(h.deps, [taskRow()], undefined, { useExternalShare: true })
    ).toBe(1);
    await vi.waitFor(() => expect(h.notify).toHaveBeenCalledWith('Calendar share cancelled.'));

    shareTextFileOrDownload.mockRejectedValueOnce(new Error('no share target'));
    expect(
      await downloadOfflineIcsForTasksAction(h.deps, [taskRow()], undefined, { useExternalShare: true })
    ).toBe(1);
    await vi.waitFor(() =>
      expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
        'share .ICS calendar file',
        expect.any(Error)
      )
    );
  });

  it('reports a refused download of the .ICS file', async () => {
    const h = breedingHarness();
    downloadTextFile.mockRejectedValueOnce(new Error('download blocked'));

    expect(
      await downloadOfflineIcsForTasksAction(h.deps, [taskRow()], undefined, {
        fallbackPrefix: 'Chores',
      })
    ).toBe(1);
    await vi.waitFor(() =>
      expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
        'download .ICS calendar file',
        expect.any(Error)
      )
    );
    expect(h.notify).toHaveBeenCalledWith(expect.stringContaining('Chores Downloaded 1'));
  });

  it('drives the store adapter through the breeding cascade the hook hands to useBreeding', async () => {
    const savedBreedings: unknown[] = [];
    const savedTaskBatches: unknown[] = [];
    const snapshot = withCalendar(
      makeEmptySnapshot({
        animals: [
          makeAnimal('sire-1', { name: 'Riley', sex: 'Male', species: 'Rabbit' }),
          makeAnimal('dam-1', { name: 'Daisy', sex: 'Female', species: 'Rabbit' }),
        ],
      }),
      {}
    );
    const h = breedingHarness({
      snapshot,
      storage: breedingStorage({
        saveBreeding: async (row) => {
          savedBreedings.push(row);
        },
        saveTasksBatch: async (rows) => {
          savedTaskBatches.push(rows);
        },
      }),
    });
    const { result } = renderHook(() => useBreedingAndTasks(h.deps));

    await result.current.logBreedingWithCascade({
      sire: snapshot.animals[0],
      dam: snapshot.animals[1],
      bredDateIso: '2026-12-01',
      status: 'Bred',
      notes: '',
      autoScheduleChores: true,
    });

    expect(savedBreedings).toHaveLength(1);
    expect(savedTaskBatches.length).toBeGreaterThan(0);
  });

  it('deletes a breeding record and its linked chores through the adapter facade', async () => {
    const deletedBreedings: string[] = [];
    const deletedTaskBatches: string[][] = [];
    const breeding = breedingRow();
    const snapshot = withCalendar(
      makeEmptySnapshot({
        breedings: [breeding],
        tasks: [taskRow({ id: 'task-9', linkedBreedingId: 'br-1' })],
      }),
      {}
    );
    const h = breedingHarness({
      snapshot,
      storage: breedingStorage({
        deleteBreeding: async (id) => {
          deletedBreedings.push(id);
        },
        deleteTasksBatch: async (ids) => {
          deletedTaskBatches.push(ids);
        },
      }),
    });
    const { result } = renderHook(() => useBreedingAndTasks(h.deps));

    await result.current.deleteBreeding('br-1');

    expect(deletedBreedings).toEqual(['br-1']);
    // The linked chores leave as tombstones in the same outbox batch; the adapter batch delete is
    // the post-birth recalculation's tool, not this path.
    expect(deletedTaskBatches).toEqual([]);
    expect(h.notify).toHaveBeenCalledWith('Breeding & linked tasks removed.');
  });

  it('saves a completed chore through the breeding adapter facade', async () => {
    const savedTasks: WorkspaceTask[] = [];
    const h = breedingHarness({
      snapshot: withCalendar(makeEmptySnapshot(), {}),
      storage: breedingStorage({
        saveTask: async (task) => {
          savedTasks.push(task);
        },
      }),
    });
    const { result } = renderHook(() => useBreedingAndTasks(h.deps));

    await expect(
      result.current.completeBreedingTaskWithOutcome(taskRow({ id: 'task-7' }), {
        kind: 'missed',
      })
    ).resolves.toBe(true);

    expect(savedTasks[0]).toMatchObject({ id: 'task-7', completed: true });
  });

  it('registers newborn kits through the animals-batch facade', async () => {
    const savedAnimalBatches: Animal[][] = [];
    const breeding = breedingRow();
    const snapshot = withCalendar(
      makeEmptySnapshot({
        animals: [
          makeAnimal('sire-1', { name: 'Riley', sex: 'Male', species: 'Rabbit' }),
          makeAnimal('dam-1', { name: 'Daisy', sex: 'Female', species: 'Rabbit' }),
        ],
        breedings: [breeding],
      }),
      {}
    );
    const h = breedingHarness({
      snapshot,
      storage: breedingStorage({
        saveAnimalsBatch: async (animals) => {
          savedAnimalBatches.push(animals);
        },
      }),
    });
    const { result } = renderHook(() => useBreedingAndTasks(h.deps));

    await expect(
      result.current.updateBreedingOutcome(breeding, {
        status: 'Born',
        actualBirthDateIso: '2026-11-02',
        liveCount: 1,
        stillbornCount: 0,
        fosteredCount: 0,
        weanedCount: 0,
        notes: '',
        registerJuniorCount: 1,
      })
    ).resolves.toBe(true);

    expect(savedAnimalBatches).toHaveLength(1);
    // A newborn is a Kit; `promoteAgedKits` makes it a Junior at the species' junior age, which
    // `src/domain/__tests__/modelsHelpers.test.ts` covers.
    expect(savedAnimalBatches[0][0]).toMatchObject({ status: 'Kit', damId: 'dam-1' });
  });

  it('exposes the same chore and calendar actions from the hook', async () => {
    const h = breedingHarness();
    const { result } = renderHook(() => useBreedingAndTasks(h.deps));

    await expect(result.current.saveTask(taskDraft())).resolves.toBe(true);
    expect(await result.current.downloadOfflineIcsForTasks([taskRow()])).toBe(1);
  });
});

function feedBatch(overrides: Partial<FeedBatch> = {}): FeedBatch {
  return {
    id: 'batch-1',
    species: 'Rabbit',
    brand: 'Manna Pro',
    productName: 'Pellets',
    lotNumber: 'LOT-1',
    millCode: '',
    manufactureDateIso: '',
    purchaseDateIso: '2025-01-01',
    bagCount: 1,
    bagWeightValue: 50,
    bagWeightUnit: 'lbs',
    totalQuantity: 50,
    remainingQuantity: 50,
    lowStockThreshold: 5,
    supplierName: '',
    notes: '',
    _rev: 1,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function feedAllocation(overrides: Partial<FeedAllocation> = {}): FeedAllocation {
  return {
    id: 'alloc-1',
    species: 'Rabbit',
    feedBatchId: 'batch-1',
    quantity: 2,
    unit: 'lbs',
    dateIso: '2026-12-01',
    targetType: 'general',
    targetId: '',
    targetLabel: 'General Facility',
    notes: '',
    _rev: 1,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

interface ShowFeedHarnessOptions {
  snapshot?: WorkspaceSnapshot | null;
  failSave?: ReadonlyArray<'saveFeedAllocation' | 'deleteFeedAllocation' | 'deleteShow'>;
}

function showFeedHarness(options: ShowFeedHarnessOptions = {}) {
  const failing = new Set<string>(options.failSave ?? []);
  const guard = (name: string) => {
    if (failing.has(name)) throw new Error(`${name} failed`);
  };
  const adapterRef = {
    current: {
      saveAnimal: async () => undefined,
      saveCage: async () => undefined,
      saveShow: async () => undefined,
      deleteShow: async () => {
        guard('deleteShow');
      },
      saveFeedBatch: async () => undefined,
      saveFeedBatchesBatch: async () => undefined,
      deleteFeedBatch: async () => undefined,
      saveFeedAllocation: async () => {
        guard('saveFeedAllocation');
      },
      deleteFeedAllocation: async () => {
        guard('deleteFeedAllocation');
      },
    },
  };
  const snapshot =
    options.snapshot === undefined
      ? makeEmptySnapshot({ feedBatches: [feedBatch()], feedAllocations: [] })
      : options.snapshot;
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();
  const crud = crudPorts(snapshot, false, { notify, reportPersistenceFailure });
  const deps: ShowFeedActionsDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef: crud.snapshotRef,
    deviceId: 'device-test',
    nextEntityRev: (_entityUuid, currentRev) => (currentRev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => TS,
    recordOutboxOps: async () => undefined,
    reloadFromAdapter: async () => undefined,
    notify,
    reportPersistenceFailure,
    entityCrudPorts: crud.ports,
    adapterRef,
  };
  return { deps, notify, reportPersistenceFailure, crud, adapterRef };
}

describe('show and feed residuals', () => {
  it('returns from the leg-delta cascade when nothing moved or no snapshot is given', async () => {
    const h = showFeedHarness();
    const ops: never[] = [];

    await applyShowLegDeltasAction(h.deps, [], [], h.crud.snapshotRef.current, TS, ops);
    expect(ops).toHaveLength(0);

    const earlier = [
      {
        animalId: 'a1',
        classPlacement: '1st',
        awards: [],
        judgeName: '',
        judgeNotes: '',
        legsEarned: 1,
        pointsEarned: 0,
        eLegAttachments: [],
      },
    ];
    await applyShowLegDeltasAction(h.deps, earlier, [], null, TS, ops);
    expect(ops).toHaveLength(0);
  });

  it('reports a refused feed allocation with the log-allocation label', async () => {
    const h = showFeedHarness({ failSave: ['saveFeedAllocation'] });
    const { result } = renderHook(() => useShowAndFeedActions(h.deps));

    await expect(
      result.current.logFeedAllocation({
        species: 'Rabbit',
        feedBatchId: 'batch-1',
        quantity: 2,
        unit: 'lbs',
        dateIso: '2026-12-01',
        targetType: 'general',
        targetId: '',
        targetLabel: '',
        notes: '',
      })
    ).resolves.toBe(false);

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'log feed allocation',
      expect.any(Error)
    );
  });

  it('skips the stock restore when the allocation points at a batch the snapshot lost', async () => {
    const snapshot = makeEmptySnapshot({ feedBatches: [], feedAllocations: [feedAllocation()] });
    const h = showFeedHarness({ snapshot });
    const { result } = renderHook(() => useShowAndFeedActions(h.deps));

    await result.current.deleteFeedAllocation('alloc-1');

    expect(h.notify).toHaveBeenCalledWith('Feed allocation removed and batch stock restored.');
  });

  it('keeps an unchanged batch out of the biosecurity purge write', async () => {
    const snapshot = makeEmptySnapshot({
      feedBatches: [
        feedBatch({
          id: 'batch-old',
          tagPhotoDataUrl: 'data:image/webp;base64,AAAA',
          tagPhotoCapturedDateIso: '2024-01-01',
          tagPhotoBytes: 2048,
        }),
        feedBatch({ id: 'batch-new', tagPhotoDataUrl: undefined }),
      ],
    });
    const h = showFeedHarness({ snapshot });
    const { result } = renderHook(() => useShowAndFeedActions(h.deps));

    const outcome = await result.current.runFeedTagBiosecurityAutoPurge({ windowDays: 30 });

    expect(outcome.purgedCount).toBe(1);
    expect(h.notify).toHaveBeenCalledWith(expect.stringContaining('reclaimed'));
  });
});

function reservationDeps(snapshot: WorkspaceSnapshot | null): ReservationSaleDeps {
  return {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef: { current: snapshot },
    fallbackSnapshot: null,
    getAdapter: () => ({
      saveLedgerEntry: async () => undefined,
      saveAnimal: async () => undefined,
      saveWaitlistEntry: async () => undefined,
      saveAnimalReservation: async () => undefined,
    }),
    deviceId: 'device-test',
    nextEntityRev: (_entityUuid, currentRev) => (currentRev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => TS,
    recordOutboxOps: async () => undefined,
    reloadFromAdapter: async () => undefined,
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
  };
}

describe('reservation sale residuals', () => {
  it('refuses to complete a sale when no snapshot is loaded', async () => {
    const deps = reservationDeps(null);

    await expect(
      completeReservationSaleAction(deps, { reservationId: 'res-1' })
    ).resolves.toBe(false);
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('returns the sale callback from the hook and refuses an unknown reservation', async () => {
    const deps = reservationDeps(makeEmptySnapshot({ animalReservations: [] }));
    const { result } = renderHook(() => useReservationSale(deps));

    await expect(
      result.current.completeReservationSale({ reservationId: 'missing' })
    ).resolves.toBe(false);
  });
});

function alertDeps(snapshot: WorkspaceSnapshot | null) {
  const updateSettingsInternal = vi.fn(async () => true);
  const notify = vi.fn();
  const deps: AlertDismissalDeps = {
    enqueueStoreMutation: async (task) => task(),
    updateSettingsInternal,
    snapshotRef: { current: snapshot },
    notify,
  };
  return { deps, updateSettingsInternal, notify };
}

describe('alert dismissal residuals', () => {
  it('does nothing when the snapshot is gone', async () => {
    const h = alertDeps(null);

    await ignoreTaskAlertsPermanentlyAction(h.deps, ['task-1']);
    await clearTaskAlertGroupAction(h.deps, 'Rabbit', ['task-1']);
    await dismissSpeciesMemoAlertAction(h.deps, 'Rabbit', 'memo-1');

    expect(h.updateSettingsInternal).not.toHaveBeenCalled();
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('exposes all three dismissals from the hook', async () => {
    const h = alertDeps(makeEmptySnapshot());
    const { result } = renderHook(() => useAlertDismissals(h.deps));

    await result.current.ignoreTaskAlertsPermanently(['task-1']);
    await result.current.clearTaskAlertGroup('Rabbit', ['task-1']);
    await result.current.dismissSpeciesMemoAlert('Rabbit', 'memo-1');

    expect(h.updateSettingsInternal).toHaveBeenCalledTimes(3);
  });
});

function collectionLogDeps(snapshot: WorkspaceSnapshot | null, fail?: boolean) {
  const saved: string[] = [];
  const persist =
    (name: string) =>
    async (): Promise<void> => {
      if (fail) throw new Error(`${name} failed`);
      saved.push(name);
    };
  const snapshotRef: { current: WorkspaceSnapshot | null } = { current: snapshot };
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();
  let counter = 0;
  let generated = 0;
  const entityCrudPorts: EntityCrudPorts = {
    snapshotRef,
    fallbackSnapshot: () => snapshot,
    enqueueStoreMutation: async (task) => task(),
    nextEntityRev: (_entityUuid, currentRev) => (currentRev ?? 0) + 1,
    recordOutboxOps: async () => undefined,
    reloadFromAdapter: async () => undefined,
    notify,
    reportPersistenceFailure,
    deviceId: 'device-test',
    allocateNextLogicalCounter: () => {
      counter += 1;
      return counter;
    },
    nowIsoUtc: () => TS,
    generateId: () => {
      generated += 1;
      return `generated-${generated}`;
    },
  };
  const deps: CollectionActionsDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef,
    deviceId: 'device-test',
    nextEntityRev: (_entityUuid, currentRev) => (currentRev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => TS,
    recordOutboxOps: async () => undefined,
    reloadFromAdapter: async () => undefined,
    notify,
    reportPersistenceFailure,
    entityCrudPorts,
    adapterRef: {
      current: {
        saveWoolHarvest: persist('saveWoolHarvest'),
        deleteWoolHarvest: persist('deleteWoolHarvest'),
        saveMileageLog: persist('saveMileageLog'),
        deleteMileageLog: persist('deleteMileageLog'),
        saveJournalEntry: persist('saveJournalEntry'),
        deleteJournalEntry: persist('deleteJournalEntry'),
      } as unknown as NonNullable<CollectionActionsDeps['adapterRef']['current']>,
    },
    snapshot,
    photoCacheRef: { current: new BoundedPhotoDataCache(8, 8192) },
    saveSafetyRollingBackup: async () => null,
    activeSpeciesNameRef: { current: 'Angora' },
    clearLocalSyncAndBackupReminderState: async () => {},
    setWipedRecoveryContext: vi.fn(),
    setImportConflictAlert: vi.fn(),
  };
  return { deps, saved, notify, reportPersistenceFailure };
}

describe('collection log residuals', () => {
  it('reads wool, mileage and journal rows from a null snapshot and saves each', async () => {
    const h = collectionLogDeps(null);
    const { result } = renderHook(() => useCollectionLogActions(h.deps));

    await expect(
      result.current.saveWoolHarvest({
        id: 'wool-1',
        species: 'Angora',
        animalId: 'animal-1',
        harvestDateIso: '2026-12-01',
        primeWeightGrams: 100,
        gradeWeightGrams: 20,
        harvestMethod: 'Shear',
        notes: '',
      })
    ).resolves.toBeTruthy();
    await expect(
      result.current.saveMileageLog({
        id: 'mile-1',
        species: 'Angora',
        dateIso: '2026-12-01',
        purpose: 'Show Travel',
        origin: 'Home',
        destination: 'Fair',
        roundTrip: true,
        miles: 40,
        rateCentsPerMile: 70,
        taxDeductible: true,
        notes: '',
      })
    ).resolves.toBeTruthy();
    await expect(
      result.current.saveJournalEntry({
        id: 'journal-1',
        species: 'Angora',
        entryDateIso: '2026-12-01',
        title: 'Note',
        body: '',
        colorCategory: 'sage',
        starRating: 0,
        tags: [],
        pinned: false,
      })
    ).resolves.toBeTruthy();

    expect(h.saved).toEqual(['saveWoolHarvest', 'saveMileageLog', 'saveJournalEntry']);
  });

  it('reports a refused write for each collection log family', async () => {
    const h = collectionLogDeps(null, true);
    const { result } = renderHook(() => useCollectionLogActions(h.deps));

    await expect(
      result.current.saveWoolHarvest({
        id: 'wool-1',
        species: 'Angora',
        animalId: 'animal-1',
        harvestDateIso: '2026-12-01',
        primeWeightGrams: 100,
        gradeWeightGrams: 20,
        harvestMethod: 'Shear',
        notes: '',
      })
    ).resolves.toBeNull();
    await expect(
      result.current.saveMileageLog({
        id: 'mile-1',
        species: 'Angora',
        dateIso: '2026-12-01',
        purpose: 'Show Travel',
        origin: 'Home',
        destination: 'Fair',
        roundTrip: true,
        miles: 40,
        rateCentsPerMile: 70,
        taxDeductible: true,
        notes: '',
      })
    ).resolves.toBeNull();
    await expect(
      result.current.saveJournalEntry({
        id: 'journal-1',
        species: 'Angora',
        entryDateIso: '2026-12-01',
        title: 'Note',
        body: '',
        colorCategory: 'sage',
        starRating: 0,
        tags: [],
        pinned: false,
      })
    ).resolves.toBeNull();

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'save wool harvest',
      expect.any(Error)
    );
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'save mileage trip',
      expect.any(Error)
    );
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'save journal entry',
      expect.any(Error)
    );
  });
});
