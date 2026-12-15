// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breeding arms the older suites leave untested — a pairing with no
 * parents, quick-typed parents, saving a litter without touching its optional fields, and moving
 * post-birth chores to the real birth date.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual coverage for `src/hooks/workspaceStore/useBreeding.ts`. `breeding`, `breedingAndTasks`
 * and `useBreedingResiduals` stay untouched; this file owns the dark arms those leave: the
 * no-parent refusal, the quick-parent notes, the bare outcome patch, the post-birth chore shift
 * on both the outcome and the recalculate paths, and every hook callback.
 */

import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Animal, BreedingRecord, WorkspaceSnapshot, WorkspaceTask } from '../../domain/models';
import type { BreedingDeps } from '../workspaceStore/useBreeding';
import {
  completeBreedingTaskWithOutcomeAction,
  logBreedingAction,
  recalculateBreedingPostBirthTasksAction,
  updateBreedingOutcomeAction,
  useBreeding,
} from '../workspaceStore/useBreeding';

vi.mock('../../utils/webFileActions', () => ({
  downloadTextFile: vi.fn(async () => undefined),
}));

const sire = { id: 's1', name: 'Buck', species: 'Rabbit', sex: 'Male', tattoo: 'B1' } as Animal;
const dam = { id: 'd1', name: 'Doe', species: 'Rabbit', sex: 'Female', tattoo: 'D1' } as Animal;

const breeding = (over: Partial<BreedingRecord> = {}): BreedingRecord =>
  ({
    id: 'b1',
    species: 'Rabbit',
    sireId: 's1',
    damId: 'd1',
    sireName: 'Buck',
    damName: 'Doe',
    bredDateIso: '2026-01-01',
    expectedDueDateIso: '2026-01-31',
    actualBirthDateIso: '',
    status: 'Bred',
    notes: '',
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    _rev: 1,
    ...over,
  }) as BreedingRecord;

/** A weaning chore whose due date never matches the birth date, so the shift always has work. */
const weaningTask = (over: Partial<WorkspaceTask> = {}): WorkspaceTask =>
  ({
    id: 't-wean',
    title: 'Wean kits: Doe litter',
    category: 'Weaning',
    completed: false,
    dueDateIso: '2026-01-05',
    linkedBreedingId: 'b1',
    linkedAnimalIds: [],
    _rev: 1,
    ...over,
  }) as WorkspaceTask;

function snapshotOf(over: Partial<WorkspaceSnapshot> = {}): WorkspaceSnapshot {
  return {
    animals: [sire, dam],
    breedings: [breeding()],
    tasks: [],
    speciesProfiles: [],
    settings: {
      workspaceName: 'Workspace',
      breederName: 'Kim',
      calendarSync: {
        autoAddNewTasks: false,
        includeBreedingTasks: false,
        deliveryMode: 'offline_ics',
      },
    },
    ...over,
  } as unknown as WorkspaceSnapshot;
}

function makeDeps(over: Partial<WorkspaceSnapshot> = {}) {
  const snapshot = snapshotOf(over);
  const adapter = {
    saveAnimalsBatch: vi.fn(async () => undefined),
    saveBreeding: vi.fn(async () => undefined),
    saveTasksBatch: vi.fn(async () => undefined),
    saveTask: vi.fn(async () => undefined),
    deleteTasksBatch: vi.fn(async () => undefined),
    deleteBreeding: vi.fn(async () => undefined),
  };
  const deps: BreedingDeps = {
    snapshot,
    snapshotRef: { current: snapshot },
    activeSpeciesName: 'Rabbit',
    enqueueStoreMutation: vi.fn(async (fn: () => Promise<unknown>) => fn()) as unknown as <
      T,
    >(
      fn: () => Promise<T>
    ) => Promise<T>,
    adapter,
    deviceId: 'dev-1',
    nextEntityRev: vi.fn((_id: string, rev?: number) => (rev ?? 0) + 1),
    allocateNextLogicalCounter: vi.fn(() => 1),
    nowIsoUtc: vi.fn(() => '2026-02-01T10:00:00.000Z'),
    recordOutboxOps: vi.fn(async () => undefined),
    reloadFromAdapter: vi.fn(async () => undefined),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    isOnline: vi.fn(() => false),
    setPendingCalendarSync: vi.fn(),
  };
  return { deps, adapter };
}

const firstCall = <T,>(spy: unknown): T => (spy as ReturnType<typeof vi.fn>).mock.calls[0][0] as T;

describe('logging a pairing with typed-in parents', () => {
  it('refuses a pairing that names neither parent', async () => {
    const { deps, adapter } = makeDeps();

    const ok = await logBreedingAction(deps, {
      bredDateIso: '2026-02-01',
      status: 'Bred',
      notes: '',
      autoScheduleChores: false,
    });

    expect(ok).toBe(false);
    expect(adapter.saveBreeding).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('creates both quick parents, flags them for attention and names them in the message', async () => {
    const { deps, adapter } = makeDeps();

    const ok = await logBreedingAction(deps, {
      quickSireName: '  Bucky ',
      quickDamName: 'Daisy',
      bredDateIso: '2026-02-01',
      status: 'Bred',
      notes: '',
      autoScheduleChores: false,
    });

    expect(ok).toBe(true);
    const created = firstCall<Animal[]>(adapter.saveAnimalsBatch);
    expect(created.map((a) => a.name)).toEqual(['Bucky', 'Daisy']);
    expect(created.map((a) => a.sex)).toEqual(['Male', 'Female']);
    expect(created.every((a) => a.needsAttention === true)).toBe(true);
    const saved = firstCall<BreedingRecord>(adapter.saveBreeding);
    expect(saved.sireName).toBe('Bucky');
    expect(saved.damName).toBe('Daisy');
    expect(deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('Added Bucky & Daisy (Needs Attention).')
    );
  });

  it('names a single quick parent without an ampersand', async () => {
    const { deps } = makeDeps();

    await logBreedingAction(deps, {
      dam,
      quickSireName: 'Bucky',
      bredDateIso: '2026-02-01',
      status: 'Planned',
      notes: 'Expected litter',
      autoScheduleChores: false,
    });

    expect(deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('Added Bucky (Needs Attention).')
    );
  });

  it('cascades chores without a calendar hand-off when auto-add is off', async () => {
    const { deps, adapter } = makeDeps();

    const ok = await logBreedingAction(deps, {
      sire,
      dam,
      bredDateIso: '2026-02-01',
      status: 'Bred',
      notes: '',
      autoScheduleChores: true,
    });

    expect(ok).toBe(true);
    const tasks = firstCall<WorkspaceTask[]>(adapter.saveTasksBatch);
    expect(tasks.length).toBeGreaterThan(0);
    expect(deps.setPendingCalendarSync).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('cascaded'));
  });
});

describe('saving a litter outcome without the optional fields', () => {
  it('keeps the stored fee, ultrasound and milestone rows when the patch omits them', async () => {
    const { deps, adapter } = makeDeps();
    const existing = breeding({
      serviceFeeCents: 2500,
      serviceFeeDirection: 'paid',
      ultrasoundDateIso: '2026-01-20',
      ultrasoundResult: 'Positive',
      ultrasoundFetalCount: 5,
      ultrasoundProjectedDueIso: '2026-01-30',
      weanedDateIso: '2026-02-15',
      litterWeightMilestones: [],
    });

    const ok = await updateBreedingOutcomeAction(deps, existing, {
      status: 'Born',
      actualBirthDateIso: '2026-01-29',
      liveCount: 4,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      notes: 'All well',
      registerJuniorCount: 0,
    });

    expect(ok).toBe(true);
    const saved = firstCall<BreedingRecord>(adapter.saveBreeding);
    expect(saved.serviceFeeCents).toBe(2500);
    expect(saved.serviceFeeDirection).toBe('paid');
    expect(saved.ultrasoundResult).toBe('Positive');
    expect(saved.ultrasoundFetalCount).toBe(5);
    expect(saved.ultrasoundProjectedDueIso).toBe('2026-01-30');
    expect(saved.weanedDateIso).toBe('2026-02-15');
    expect(adapter.saveAnimalsBatch).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith('Litter outcome saved.');
  });

  it('shifts the post-birth chores to the born date when the keeper asks for it', async () => {
    const { deps, adapter } = makeDeps({ tasks: [weaningTask()] });

    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Born',
      actualBirthDateIso: '2026-01-30',
      liveCount: 3,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 0,
      shiftPostBirthTasksToActualDate: true,
    });

    expect(ok).toBe(true);
    const shifted = firstCall<WorkspaceTask[]>(adapter.saveTasksBatch);
    expect(shifted).toHaveLength(1);
    expect(shifted[0].dueDateIso > '2026-01-05').toBe(true);
    expect(deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('shifted 1 post-birth chore to 2026-01-30')
    );
  });

  it('saves a miss without claiming chores were cleared when none were pending', async () => {
    const { deps, adapter } = makeDeps({ tasks: [] });

    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Missed',
      actualBirthDateIso: '',
      liveCount: 0,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      notes: 'No pregnancy',
      registerJuniorCount: 0,
    });

    expect(ok).toBe(true);
    expect(adapter.deleteTasksBatch).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith('Litter outcome saved.');
  });

  it('marks a checkoff miss without a chore-cleared note when none were pending', async () => {
    const { deps, adapter } = makeDeps({ tasks: [] });

    const ok = await completeBreedingTaskWithOutcomeAction(deps, weaningTask(), {
      kind: 'missed',
    });

    expect(ok).toBe(true);
    expect(adapter.deleteTasksBatch).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith('Marked Doe × Buck Missed.');
  });
});

describe('recalculating the post-birth chores', () => {
  it('asks for an actual birth date first', async () => {
    const { deps, adapter } = makeDeps();

    const ok = await recalculateBreedingPostBirthTasksAction(deps, 'b1');

    expect(ok).toBe(false);
    expect(deps.notify).toHaveBeenCalledWith(
      'Record an actual birth date before recalculating post-birth chores.'
    );
    expect(adapter.saveTasksBatch).not.toHaveBeenCalled();
  });

  it('moves every stale chore to the birth date and says how many', async () => {
    const { deps, adapter } = makeDeps({
      breedings: [breeding({ status: 'Born', actualBirthDateIso: '2026-01-30' })],
      tasks: [weaningTask(), weaningTask({ id: 't-wean-2' })],
    });

    const ok = await recalculateBreedingPostBirthTasksAction(deps, 'b1');

    expect(ok).toBe(true);
    const shifted = firstCall<WorkspaceTask[]>(adapter.saveTasksBatch);
    expect(shifted).toHaveLength(2);
    expect(deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('Shifted 2 post-birth chores to 2026-01-30.')
    );
  });

  it('says the chores already match instead of rewriting them', async () => {
    const { deps, adapter } = makeDeps({
      breedings: [breeding({ status: 'Born', actualBirthDateIso: '2026-01-30' })],
    });

    const ok = await recalculateBreedingPostBirthTasksAction(deps, 'b1');

    expect(ok).toBe(true);
    expect(adapter.saveTasksBatch).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith(
      'Post-birth chores already match the actual birth date.'
    );
  });

  it('reports a refused chore write instead of throwing', async () => {
    const { deps, adapter } = makeDeps({
      breedings: [breeding({ status: 'Born', actualBirthDateIso: '2026-01-30' })],
      tasks: [weaningTask()],
    });
    adapter.saveTasksBatch.mockRejectedValueOnce(new Error('writer offline'));

    const ok = await recalculateBreedingPostBirthTasksAction(deps, 'b1');

    expect(ok).toBe(false);
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'recalculate post-birth chores',
      expect.any(Error)
    );
  });
});

describe('a chore that points at a breeding record that is gone', () => {
  it('completes the chore and claims no litter outcome', async () => {
    const { deps, adapter } = makeDeps({ breedings: [] });

    const ok = await completeBreedingTaskWithOutcomeAction(
      deps,
      { ...weaningTask(), linkedBreedingId: 'missing' },
      { kind: 'palpated_positive' }
    );

    expect(ok).toBe(true);
    expect(adapter.saveTask).toHaveBeenCalledTimes(1);
    expect(adapter.saveBreeding).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith('Chore marked complete.');
  });
});

describe('a birth checkoff that moves the post-birth chores', () => {
  it('records the birth, shifts the stale chores and counts them in the message', async () => {
    const { deps, adapter } = makeDeps({
      breedings: [breeding()],
      tasks: [weaningTask()],
    });

    const ok = await completeBreedingTaskWithOutcomeAction(
      deps,
      { ...weaningTask(), id: 't-birth' },
      {
        kind: 'birth_recorded',
        actualBirthDateIso: '2026-01-30',
        liveCount: 3,
        stillbornCount: 0,
      }
    );

    expect(ok).toBe(true);
    const shifted = firstCall<WorkspaceTask[]>(adapter.saveTasksBatch);
    expect(shifted).toHaveLength(1);
    expect(firstCall<BreedingRecord>(adapter.saveBreeding).actualBirthDateIso).toBe('2026-01-30');
    expect(deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('& shifted 1 post-birth chore.')
    );
  });
});

describe('every write refuses once the workspace snapshot is gone', () => {
  it('refuses a litter outcome', async () => {
    const { deps, adapter } = makeDeps();
    deps.snapshot = null;
    deps.snapshotRef = { current: null };

    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Born',
      actualBirthDateIso: '2026-01-30',
      liveCount: 1,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 0,
    });

    expect(ok).toBe(false);
    expect(adapter.saveBreeding).not.toHaveBeenCalled();
  });

  it('refuses a chore recalculate', async () => {
    const { deps, adapter } = makeDeps();
    deps.snapshot = null;
    deps.snapshotRef = { current: null };

    expect(await recalculateBreedingPostBirthTasksAction(deps, 'b1')).toBe(false);
    expect(deps.notify).not.toHaveBeenCalled();
    expect(adapter.saveTasksBatch).not.toHaveBeenCalled();
  });

  it('refuses a breeding chore checkoff', async () => {
    const { deps, adapter } = makeDeps();
    deps.snapshot = null;
    deps.snapshotRef = { current: null };

    const ok = await completeBreedingTaskWithOutcomeAction(deps, weaningTask(), {
      kind: 'missed',
    });

    expect(ok).toBe(false);
    expect(adapter.saveTask).not.toHaveBeenCalled();
  });
});

describe('the returned hook surface', () => {
  it('drives every lifecycle write through the callbacks the store exposes', async () => {
    const { deps, adapter } = makeDeps({
      breedings: [breeding({ status: 'Born', actualBirthDateIso: '2026-01-30' })],
      tasks: [weaningTask()],
    });
    const { result } = renderHook(() => useBreeding(deps));

    await act(async () => {
      expect(
        await result.current.logBreedingWithCascade({
          sire,
          dam,
          bredDateIso: '2026-02-01',
          status: 'Bred',
          notes: '',
          autoScheduleChores: false,
        })
      ).toBe(true);
      expect(
        await result.current.updateBreedingOutcome(breeding(), {
          status: 'Born',
          actualBirthDateIso: '2026-01-30',
          liveCount: 2,
          stillbornCount: 0,
          fosteredCount: 0,
          weanedCount: 0,
          notes: '',
          registerJuniorCount: 0,
        })
      ).toBe(true);
      expect(await result.current.recalculateBreedingPostBirthTasks('b1')).toBe(true);
      expect(
        await result.current.completeBreedingTaskWithOutcome(
          { ...weaningTask(), id: 't-other' },
          { kind: 'palpated_positive' }
        )
      ).toBe(true);
      await result.current.deleteBreeding('b1');
    });

    expect(adapter.deleteBreeding).toHaveBeenCalledWith('b1');
  });
});
