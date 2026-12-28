// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Covers the unanswered-kit-count refusal, a successful post-birth chore shift,
 * and the hook's recalculate/complete callbacks.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Path-focused suite for `src/hooks/workspaceStore/useBreeding.ts` beside `breeding.test.ts`.
 */

import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Animal, BreedingRecord, WorkspaceSnapshot, WorkspaceTask } from '../../domain/models';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  recalculateBreedingPostBirthTasksAction,
  updateBreedingOutcomeAction,
  useBreeding,
  type BreedingDeps,
} from '../workspaceStore/useBreeding';

const sire = {
  id: 's1',
  name: 'Buck',
  species: 'Rabbit',
  sex: 'Male',
  tattoo: 'B1',
} as Animal;
const dam = { id: 'd1', name: 'Doe', species: 'Rabbit', sex: 'Female', tattoo: 'D1' } as Animal;
const TS = '2026-01-20T10:00:00.000Z';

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

const task = (over: Partial<WorkspaceTask> = {}): WorkspaceTask =>
  ({
    id: 't1',
    title: 'Palpate Doe',
    completed: false,
    dueDateIso: '2026-01-15',
    linkedBreedingId: 'b1',
    linkedAnimalIds: [],
    _rev: 1,
    ...over,
  }) as WorkspaceTask;

const snapshotOf = (over: Partial<WorkspaceSnapshot> = {}) =>
  ({
    ...makeEmptySnapshot(),
    animals: [sire, dam],
    breedings: [breeding()],
    tasks: [],
    speciesProfiles: [],
    settings: { workspaceName: 'Workspace', breederName: 'Kim' },
    ...over,
  }) as unknown as WorkspaceSnapshot;

function makeDeps(over: Partial<WorkspaceSnapshot> = {}) {
  const snapshot = snapshotOf(over);
  const deps: BreedingDeps = {
    snapshot,
    snapshotRef: { current: snapshot },
    activeSpeciesName: 'Rabbit',
    enqueueStoreMutation: vi.fn(async (fn: () => Promise<unknown>) => fn()) as unknown as <
      T,
    >(
      fn: () => Promise<T>
    ) => Promise<T>,
    adapter: {
      saveAnimalsBatch: vi.fn(async () => undefined),
      saveBreedingsBatch: vi.fn(async () => undefined),
      saveBreeding: vi.fn(async () => undefined),
      saveTasksBatch: vi.fn(async () => undefined),
      saveTask: vi.fn(async () => undefined),
      deleteTasksBatch: vi.fn(async () => undefined),
      deleteBreeding: vi.fn(async () => undefined),
    },
    deviceId: 'dev-1',
    nextEntityRev: vi.fn((_id: string, rev?: number) => (rev ?? 0) + 1),
    allocateNextLogicalCounter: vi.fn(() => 1),
    nowIsoUtc: vi.fn(() => TS),
    recordOutboxOps: vi.fn(async () => undefined),
    reloadFromAdapter: vi.fn(async () => undefined),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    isOnline: vi.fn(() => false),
    setPendingCalendarSync: vi.fn(),
  };
  return deps;
}

describe('useBreeding path coverage', () => {
  it('refuses a litter whose weaned count leaves kits unaccounted for', async () => {
    const deps = makeDeps({ breedings: [breeding()] });

    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Born',
      actualBirthDateIso: '2026-01-30',
      liveCount: 4,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 2,
      notes: '',
      registerJuniorCount: 0,
    });

    expect(ok).toBe(false);
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('not accounted for'));
    expect(deps.adapter.saveBreeding).not.toHaveBeenCalled();
    expect(deps.reloadFromAdapter).not.toHaveBeenCalled();
  });

  it('shifts post-birth chores and reports the new count', async () => {
    const deps = makeDeps({
      breedings: [breeding({ actualBirthDateIso: '2026-01-30', status: 'Born' })],
      tasks: [
        task({
          id: 't1',
          category: 'Weaning',
          title: 'Wean kits: first litter',
          dueDateIso: '2026-03-01',
        }),
      ],
    });

    const ok = await recalculateBreedingPostBirthTasksAction(deps, 'b1');

    expect(ok).toBe(true);
    expect(deps.adapter.saveTasksBatch).toHaveBeenCalled();
    expect(deps.recordOutboxOps).toHaveBeenCalled();
    expect(deps.reloadFromAdapter).toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('Shifted 1 post-birth task to 2026-01-30.')
    );
  });

  it('exposes the recalculate and complete-task callbacks from the hook', async () => {
    const deps = makeDeps();
    const { result } = renderHook(() => useBreeding(deps));

    await expect(result.current.recalculateBreedingPostBirthTasks('b1')).resolves.toBe(false);
    expect(deps.notify).toHaveBeenCalledWith(
      'Record an actual birth date before recalculating post-birth tasks.'
    );

    await expect(
      result.current.completeBreedingTaskWithOutcome(
        task({ linkedBreedingId: undefined }),
        { kind: 'palpated_positive' }
      )
    ).resolves.toBe(true);
    expect(deps.notify).toHaveBeenCalledWith('Task marked complete.');
  });
});
