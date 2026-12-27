/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour tests for editing an existing pairing: record update, quick parents,
 * stale-revision refusal and linked-task reconciliation.
 */

import { describe, expect, it, vi } from 'vitest';
import updateBreedingPairingAction from '../breedingPairingEdit';
import { STALE_RECORD_SAVE_NOTICE } from '../syncOutbox';
import { generateCascadedTasksForBreeding } from '../taskMaster';
import type { Animal, BreedingRecord, WorkspaceSnapshot, WorkspaceTask } from '../models';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from './testFixtures';

const TS = '2026-12-27T12:00:00.000Z';

function breedingRecord(overrides: Partial<BreedingRecord> = {}): BreedingRecord {
  return {
    id: 'b1',
    species: 'Rabbit',
    sireId: 'sire-1',
    damId: 'dam-1',
    sireName: 'Apollo',
    damName: 'Willow',
    bredDateIso: '2026-01-01',
    expectedDueDateIso: '2026-02-01',
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: 'old note',
    serviceFeeCents: 100,
    serviceFeeDirection: 'earned',
    _rev: 2,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeDeps(snapshot: WorkspaceSnapshot | null) {
  const counter = { n: 0 };
  const adapter = {
    saveAnimalsBatch: vi.fn(async (_animals: Animal[]) => undefined),
    saveBreeding: vi.fn(async (_breeding: BreedingRecord) => undefined),
    saveTasksBatch: vi.fn(async (_tasks: WorkspaceTask[]) => undefined),
    deleteTasksBatch: vi.fn(async (_ids: string[]) => undefined),
  };
  const deps = {
    snapshot,
    snapshotRef: { current: snapshot },
    activeSpeciesName: 'Rabbit',
    enqueueStoreMutation: async <T,>(task: () => Promise<T>): Promise<T> => task(),
    adapter,
    deviceId: 'device-1',
    nextEntityRev: (_uuid: string, currentRev?: number) => (currentRev ?? 0) + 1,
    allocateNextLogicalCounter: () => ++counter.n,
    nowIsoUtc: () => TS,
    recordOutboxOps: vi.fn(async () => undefined),
    reloadFromAdapter: vi.fn(async () => undefined),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
  };
  return { deps, adapter };
}

const baseParams = {
  sire: makeAnimal('sire-1', { name: 'Apollo', sex: 'Male' }),
  dam: makeAnimal('dam-1', { name: 'Willow', sex: 'Female' }),
  bredDateIso: '2026-01-11',
  status: 'Bred' as const,
  serviceFeeCents: 2500,
  serviceFeeDirection: 'earned' as const,
  notes: '  updated note  ',
  autoScheduleChores: false,
};

describe('updateBreedingPairingAction', () => {
  it('updates the same record with new dates, fee, notes and reconnected tasks', async () => {
    const profile = makeSpeciesProfile('Rabbit');
    const existing = breedingRecord();
    const generated = generateCascadedTasksForBreeding(
      { ...existing, bredDateIso: '2026-01-01', expectedDueDateIso: '2026-02-01' },
      profile
    );
    const linkedPending: WorkspaceTask = {
      ...generated[0],
      id: 'task-linked',
      dueDateIso: '2026-01-20',
      _rev: 1,
    };
    const completedLinked: WorkspaceTask = {
      ...generated[1],
      id: 'task-done',
      completed: true,
      _rev: 1,
    };
    const extraPending: WorkspaceTask = {
      id: 'task-extra',
      species: 'Rabbit',
      title: 'Keeper chore: check nest',
      category: 'Care',
      priority: 'Normal',
      dueDateIso: '2026-01-15',
      linkedAnimalId: 'dam-1',
      linkedAnimalName: 'Willow',
      linkedBreedingId: 'b1',
      completed: false,
      _rev: 2,
      createdAt: TS,
      updatedAt: TS,
    };
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [profile],
      animals: [baseParams.sire, baseParams.dam],
      breedings: [existing],
      tasks: [linkedPending, completedLinked, extraPending],
    });
    const { deps, adapter } = makeDeps(snapshot);

    const ok = await updateBreedingPairingAction(deps, existing, baseParams);

    expect(ok).toBe(true);
    expect(adapter.saveBreeding).toHaveBeenCalledTimes(1);
    const saved = adapter.saveBreeding.mock.calls[0][0] as BreedingRecord;
    expect(saved).toMatchObject({
      id: 'b1',
      bredDateIso: '2026-01-11',
      serviceFeeCents: 2500,
      notes: 'updated note',
      _rev: 3,
      updatedAt: TS,
    });
    expect(saved.expectedDueDateIso).not.toBe(existing.expectedDueDateIso);

    expect(adapter.saveTasksBatch).toHaveBeenCalledTimes(1);
    const savedTasks = adapter.saveTasksBatch.mock.calls[0][0] as WorkspaceTask[];
    const shiftedExtra = savedTasks.find((task) => task.id === 'task-extra');
    expect(shiftedExtra?.dueDateIso).toBe('2026-01-25');
    const retitled = savedTasks.find((task) => task.id === 'task-linked');
    expect(retitled?.linkedBreedingId).toBe('b1');
    expect(deps.recordOutboxOps).toHaveBeenCalled();
    expect(deps.reloadFromAdapter).toHaveBeenCalled();
    expect(deps.notify.mock.calls[0][0]).toMatch(/^Updated Apollo × Willow/);
    expect(deps.notify.mock.calls[0][0]).toContain('shifted');
  });

  it('creates quick parents, schedules missing chores, and reports failures', async () => {
    const profile = makeSpeciesProfile('Rabbit');
    const existing = breedingRecord({
      sireId: '',
      damId: '',
      sireName: '',
      damName: '',
      bredDateIso: '2026-01-01',
      expectedDueDateIso: '2026-02-01',
    });
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [profile],
      animals: [],
      breedings: [existing],
    });
    const { deps, adapter } = makeDeps(snapshot);

    const ok = await updateBreedingPairingAction(deps, existing, {
      quickSireName: 'Quick Buck',
      quickDamName: 'Quick Doe',
      bredDateIso: '2026-01-05',
      status: 'Bred',
      notes: '',
      autoScheduleChores: true,
      suppressStatusMessage: true,
    });

    expect(ok).toBe(true);
    expect(adapter.saveAnimalsBatch).toHaveBeenCalledTimes(1);
    const createdParents = adapter.saveAnimalsBatch.mock.calls[0][0] as Animal[];
    expect(createdParents).toHaveLength(2);
    expect(adapter.saveTasksBatch).toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();

    adapter.saveBreeding.mockRejectedValueOnce(new Error('disk full'));
    const failed = await updateBreedingPairingAction(deps, existing, baseParams);
    expect(failed).toBe(false);
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'update breeding pairing',
      expect.any(Error)
    );
  });

  it('refuses a stale edit, a missing snapshot and missing parents', async () => {
    const existing = breedingRecord({ _rev: 3 });
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [baseParams.sire, baseParams.dam],
      breedings: [existing],
    });
    const { deps } = makeDeps(snapshot);
    const stale = await updateBreedingPairingAction(deps, existing, {
      ...baseParams,
      editBreedingBaseRev: 2,
    });
    expect(stale).toBe(false);
    expect(deps.notify).toHaveBeenCalledWith(STALE_RECORD_SAVE_NOTICE);

    const noSnapshot = makeDeps(null);
    expect(await updateBreedingPairingAction(noSnapshot.deps, existing, baseParams)).toBe(false);
    expect(noSnapshot.deps.reportPersistenceFailure).not.toHaveBeenCalled();

    const noParents = makeDeps(snapshot);
    expect(
      await updateBreedingPairingAction(noParents.deps, existing, {
        ...baseParams,
        sire: undefined,
        dam: undefined,
      })
    ).toBe(false);
  });

  it('removes pending linked chores when the pairing schedules none and counts created tasks', async () => {
    const profile = makeSpeciesProfile('Rabbit');
    const existing = breedingRecord({ status: 'Missed', _rev: 1 });
    const pending: WorkspaceTask = {
      id: 'task-pending',
      species: 'Rabbit',
      title: 'Palpation: Willow (× Apollo)',
      category: 'Health',
      priority: 'Normal',
      dueDateIso: '2026-01-20',
      linkedAnimalId: 'dam-1',
      linkedAnimalName: 'Willow',
      linkedBreedingId: 'b1',
      completed: false,
      _rev: 1,
      createdAt: TS,
      updatedAt: TS,
    };
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [profile],
      animals: [baseParams.sire, baseParams.dam],
      breedings: [existing],
      tasks: [pending],
    });
    const { deps, adapter } = makeDeps(snapshot);
    const suppressed = await updateBreedingPairingAction(deps, existing, {
      ...baseParams,
      status: 'Missed',
      notes: '',
      autoScheduleChores: false,
    });
    expect(suppressed).toBe(true);
    expect(adapter.deleteTasksBatch).toHaveBeenCalledWith(['task-pending']);
    expect(deps.notify.mock.calls[0][0]).toContain('removed 1 task');

    const recreated = await updateBreedingPairingAction(deps, existing, {
      ...baseParams,
      status: 'Born',
      autoScheduleChores: true,
    });
    expect(recreated).toBe(true);
    expect(deps.notify.mock.calls[1][0]).toContain('added');
  });
});
