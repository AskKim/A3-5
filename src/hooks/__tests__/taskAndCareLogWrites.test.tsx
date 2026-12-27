// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The daily loop is ticking chores off, moving them to another day, and writing
 * care history — a weight check that also updates the animal, a leg that adds to its count. Each of
 * those touches two records at once, so a half-finished write would leave the chore list and the
 * animal disagreeing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Task completion, rescheduling and care-log writes in `useWorkspaceStore` (this file).
 *
 * `toggleTaskCompleted` and `rescheduleTask` bump the record revision, write the row, record the
 * field-level outbox operations and reload; both return a boolean so the caller can keep a dialog
 * open on failure. `addCareLog` writes the log and, when the entry carries a weight or a leg, the
 * animal in the same mutation — that pairing is the reason this suite exists. Deletes go through the
 * shared CRUD helper for tasks and a hand-written path for care logs. Everything runs against the
 * memory adapter with the outbox on fake IndexedDB.
 */

import 'fake-indexeddb/auto';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { CareLog, WorkspaceTask } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

const TS = '2026-01-15T12:00:00.000Z';

function makeTask(overrides: Partial<WorkspaceTask> = {}): WorkspaceTask {
  return {
    id: 'task-1',
    species: 'Rabbit',
    title: 'Clean nestbox',
    category: 'Nestbox',
    priority: 'Normal',
    startDateIso: '',
    dueDateIso: '2026-12-01',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    _rev: 1,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeCareLog(overrides: Partial<CareLog> = {}): CareLog {
  return {
    id: 'log-1',
    species: 'Rabbit',
    animalId: 'animal-1',
    dateIso: '2026-02-02',
    type: 'Weight Check',
    title: 'Weight check',
    weightGrams: 0,
    showLegEarned: false,
    notes: '',
    _rev: 1,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

type CareLogDraft = Omit<CareLog, 'id' | 'createdAt' | 'updatedAt'>;

const mountedViews: Array<{ unmount: () => void }> = [];

afterEach(async () => {
  await act(async () => {
    for (const view of mountedViews.splice(0)) view.unmount();
  });
});

async function bootStore(snapshotOverrides = {}) {
  const adapter = createMemoryStorageAdapter(makeEmptySnapshot(snapshotOverrides));
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  mountedViews.push(view);
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  return { view, adapter };
}

describe('Chore completion and rescheduling', () => {
  it('ticks a chore off and bumps its revision', async () => {
    const { view } = await bootStore({ tasks: [makeTask()] });

    let ok = false;
    await act(async () => {
      ok = await view.result.current.toggleTaskCompleted(makeTask());
    });

    expect(ok).toBe(true);
    const stored = view.result.current.snapshot?.tasks.find((t) => t.id === 'task-1');
    expect(stored?.completed).toBe(true);
    expect(stored?._rev).toBe(2);
  });

  it('untucks a completed chore too', async () => {
    const done = makeTask({ completed: true, _rev: 3 });
    const { view } = await bootStore({ tasks: [done] });

    await act(async () => {
      await view.result.current.toggleTaskCompleted(done);
    });

    expect(view.result.current.snapshot?.tasks[0].completed).toBe(false);
  });

  it('chore completion returns false and reports when the completion write fails', async () => {
    const { view, adapter } = await bootStore({ tasks: [makeTask()] });
    const original = adapter.saveTask;
    adapter.saveTask = async () => {
      throw new Error('write failed');
    };

    let ok = true;
    await act(async () => {
      ok = await view.result.current.toggleTaskCompleted(makeTask());
    });

    adapter.saveTask = original;
    expect(ok).toBe(false);
    expect(view.result.current.errorMessage).toBe('Could not update task completion. Nothing was saved; try again.');
    expect(view.result.current.snapshot?.tasks[0].completed).toBe(false);
  });

  it('reschedules a chore and trims the dates it was given', async () => {
    const { view } = await bootStore({ tasks: [makeTask()] });

    let ok = false;
    await act(async () => {
      ok = await view.result.current.rescheduleTask(makeTask(), {
        startDateIso: ' 2026-12-05 ',
        dueDateIso: ' 2026-12-06 ',
      });
    });

    expect(ok).toBe(true);
    const stored = view.result.current.snapshot?.tasks[0];
    expect(stored?.startDateIso).toBe('2026-12-05');
    expect(stored?.dueDateIso).toBe('2026-12-06');
    expect(stored?._rev).toBeGreaterThan(1);
  });

  it('clears the start date and keeps the old due date when the input is empty', async () => {
    const task = makeTask({ startDateIso: '2026-11-30' });
    const { view } = await bootStore({ tasks: [task] });

    await act(async () => {
      await view.result.current.rescheduleTask(task, { startDateIso: '   ', dueDateIso: '' });
    });

    const stored = view.result.current.snapshot?.tasks[0];
    expect(stored?.startDateIso).toBe('');
    expect(stored?.dueDateIso).toBe('2026-12-01');
  });

  it('chore rescheduling returns false and reports when the reschedule write fails', async () => {
    const { view, adapter } = await bootStore({ tasks: [makeTask()] });
    const original = adapter.saveTask;
    adapter.saveTask = async () => {
      throw new Error('write failed');
    };

    let ok = true;
    await act(async () => {
      ok = await view.result.current.rescheduleTask(makeTask(), { dueDateIso: '2026-12-09' });
    });

    adapter.saveTask = original;
    expect(ok).toBe(false);
    expect(view.result.current.errorMessage).toBe('Could not reschedule task. Nothing was saved; try again.');
    expect(view.result.current.snapshot?.tasks[0].dueDateIso).toBe('2026-12-01');
  });

  it('chore escalation returns 0 and reports when the escalation batch write fails', async () => {
    const overdue = makeTask({ category: 'Nestbox', dueDateIso: '2026-01-01', priority: 'Normal' });
    const { view, adapter } = await bootStore({ tasks: [overdue] });
    const original = adapter.saveTasksBatch;
    adapter.saveTasksBatch = async () => {
      throw new Error('write failed');
    };

    let escalated = -1;
    await act(async () => {
      escalated = await view.result.current.applySmartTaskEscalations();
    });

    adapter.saveTasksBatch = original;
    expect(escalated).toBe(0);
    expect(view.result.current.errorMessage).toBe('Could not escalate tasks. Nothing was saved; try again.');
    expect(view.result.current.snapshot?.tasks[0].priority).toBe('Normal');
    expect(view.result.current.statusMessage ?? '').not.toContain('Escalated');
  });

  it('deletes a chore from the list', async () => {
    const { view } = await bootStore({ tasks: [makeTask(), makeTask({ id: 'task-2' })] });

    await act(async () => {
      await view.result.current.deleteTask('task-1');
    });

    expect(view.result.current.snapshot?.tasks.map((t) => t.id)).toEqual(['task-2']);
  });
});

describe('Care log writes', () => {
  it('logs a weight check and updates the animal in the same write', async () => {
    const animal = makeAnimal('animal-1', { weightGrams: 3000, legsCount: 2 });
    const { view } = await bootStore({ animals: [animal] });

    let ok = false;
    await act(async () => {
      ok = await view.result.current.addCareLog({
        species: 'Rabbit',
        animalId: 'animal-1',
        dateIso: '2026-02-02',
        type: 'Weight Check',
        title: 'Weight check',
        weightGrams: 3400,
        showLegEarned: true,
        notes: '',
      });
    });

    expect(ok).toBe(true);
    const snapshot = view.result.current.snapshot;
    expect(snapshot?.careLogs).toHaveLength(1);
    const storedAnimal = snapshot?.animals.find((a) => a.id === 'animal-1');
    expect(storedAnimal?.weightGrams).toBe(3400);
    expect(storedAnimal?.legsCount).toBe(2);
    expect(view.result.current.statusMessage).toBe('Weight Check logged.');
  });

  it('refuses an entry for an animal that is no longer in the barn and saves nothing', async () => {
    const { view, adapter } = await bootStore();
    let ok = true;

    await act(async () => {
      ok = await view.result.current.addCareLog({
        species: 'Rabbit',
        animalId: 'ghost-animal',
        dateIso: '2026-02-02',
        type: 'Health / Vet',
        title: 'Check-up',
        weightGrams: 0,
        showLegEarned: false,
        notes: '',
      });
    });

    expect(ok).toBe(false);
    expect(adapter.read().careLogs).toHaveLength(0);
    expect(view.result.current.snapshot?.careLogs).toHaveLength(0);
    expect(view.result.current.snapshot?.animals).toHaveLength(0);
    expect(view.result.current.statusMessage ?? '').not.toContain('logged');
  });

  it('reports a refused care-log write without adding the entry', async () => {
    const { view, adapter } = await bootStore({ animals: [makeAnimal('animal-1')] });
    const original = adapter.saveCareLogWithAnimal;
    adapter.saveCareLogWithAnimal = async () => {
      throw new Error('write failed');
    };

    let ok = true;
    await act(async () => {
      ok = await view.result.current.addCareLog({
        species: 'Rabbit',
        animalId: 'animal-1',
        dateIso: '2026-02-02',
        type: 'Weight Check',
        title: 'Weight check',
        weightGrams: 3200,
        showLegEarned: false,
        notes: '',
      });
    });

    adapter.saveCareLogWithAnimal = original;
    expect(ok).toBe(false);
    expect(view.result.current.snapshot?.careLogs).toHaveLength(0);
    expect(view.result.current.errorMessage).toBe(
      'Could not save Weight Check entry. Nothing was saved; try again.'
    );
  });

  it('reports a refused care-log delete and keeps the row', async () => {
    const { view, adapter } = await bootStore({
      animals: [makeAnimal('animal-1')],
      careLogs: [makeCareLog()],
    });
    const original = adapter.deleteCareLog;
    adapter.deleteCareLog = async () => {
      throw new Error('delete refused');
    };

    await act(async () => {
      await view.result.current.deleteCareLog('log-1');
    });

    adapter.deleteCareLog = original;
    expect(view.result.current.errorMessage).toBe(
      'Could not delete care log entry. Nothing was saved; try again.'
    );
    expect(view.result.current.snapshot?.careLogs).toHaveLength(1);
  });

  it('deletes a care log and leaves the animal untouched', async () => {
    const animal = makeAnimal('animal-1', { weightGrams: 3400, legsCount: 3 });
    const { view } = await bootStore({ animals: [animal], careLogs: [makeCareLog()] });

    await act(async () => {
      await view.result.current.deleteCareLog('log-1');
    });

    expect(view.result.current.snapshot?.careLogs).toHaveLength(0);
    expect(view.result.current.snapshot?.animals[0].weightGrams).toBe(3400);
  });
});
