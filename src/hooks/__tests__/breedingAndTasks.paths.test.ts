// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Covers the task/breeding hook's adapter facade, failed task saves, both
 * calendar export outcomes, batch task saves and offline export through the returned callback.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Path-focused suite for `src/hooks/workspaceStore/useBreedingAndTasks.ts` beside
 * `breedingAndTasks.test.ts`.
 */

import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  BreedingRecord,
  CalendarSyncSettings,
  WorkspaceSnapshot,
  WorkspaceTask,
} from '../../domain/models';
import { DEFAULT_CALENDAR_SYNC_SETTINGS } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { downloadTextFile } from '@utils/webFileActions';
import type { EntityCrudPorts } from '../workspaceStore/entityCrudController';
import {
  useBreedingAndTasks,
  type BreedingAndTasksDeps,
  type BreedingStoragePort,
} from '../workspaceStore/useBreedingAndTasks';

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return { ...actual, downloadTextFile: vi.fn(async () => {}) };
});

const TS = '2026-01-20T00:00:00.000Z';
const downloadTextFileMock = vi.mocked(downloadTextFile);

function makeTask(id: string, overrides: Partial<WorkspaceTask> = {}): WorkspaceTask {
  return {
    id,
    species: 'Rabbit',
    title: `Chore ${id}`,
    category: 'Care',
    priority: 'Normal',
    startDateIso: '',
    dueDateIso: '2026-12-01',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function snapshotWith(calendar: Partial<CalendarSyncSettings> = {}): WorkspaceSnapshot {
  return {
    ...makeEmptySnapshot(),
    animals: [
      makeAnimal('sire-1', { name: 'Buck', sex: 'Male' }),
      makeAnimal('dam-1', { name: 'Doe', sex: 'Female' }),
    ],
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    settings: makeSettings({
      calendarSync: { ...DEFAULT_CALENDAR_SYNC_SETTINGS, ...calendar },
    }),
  };
}

function createDeps(snapshot: WorkspaceSnapshot, options: { online?: boolean; failSave?: boolean } = {}) {
  const savedTasks: WorkspaceTask[] = [];
  const deletedTaskIds: string[] = [];
  const pending: Array<{ tasks: WorkspaceTask[]; filenameHint: string }> = [];
  const notices: string[] = [];
  const failures: Array<[string, unknown]> = [];

  const basePorts = {
    enqueueStoreMutation: async <T,>(task: () => Promise<T>) => task(),
    snapshotRef: { current: snapshot },
    deviceId: 'device-1',
    nextEntityRev: (_entityUuid: string, currentRev?: number) => (currentRev ?? 0) + 1,
    allocateNextLogicalCounter: () => 5,
    nowIsoUtc: () => TS,
    recordOutboxOps: async () => {},
    reloadFromAdapter: async () => {},
    notify: (message: string) => notices.push(message),
    reportPersistenceFailure: (action: string, error: unknown) => failures.push([action, error]),
  };

  const entityCrudPorts: EntityCrudPorts = {
    ...basePorts,
    fallbackSnapshot: () => snapshot,
    generateId: () => 'task-new',
  };

  const adapter: BreedingStoragePort = {
    saveAnimalsBatch: async () => {},
    saveBreeding: async () => {},
    saveBreedingWithTasks: vi.fn(async () => {}),
    saveTasksBatch: async (tasks: WorkspaceTask[]) => {
      savedTasks.push(...tasks);
    },
    saveTask: async (task: WorkspaceTask) => {
      if (options.failSave) throw new Error('save refused');
      savedTasks.push(task);
    },
    deleteTasksBatch: async (taskIds: string[]) => {
      deletedTaskIds.push(...taskIds);
    },
    deleteBreeding: async () => {},
  };

  const deps: BreedingAndTasksDeps = {
    ...basePorts,
    snapshot,
    activeSpeciesName: 'Rabbit',
    adapterRef: { current: adapter },
    entityCrudPorts,
    isOnline: () => options.online ?? true,
    setPendingCalendarSync: (payload) => pending.push(payload),
  };

  return { deps, adapter, savedTasks, deletedTaskIds, pending, notices, failures };
}

describe('useBreedingAndTasks path coverage', () => {
  beforeEach(() => {
    downloadTextFileMock.mockClear();
  });

  it('reports a failed task save through the controller failure label', async () => {
    const { deps, failures, notices } = createDeps(snapshotWith(), { failSave: true });
    const { result } = renderHook(() => useBreedingAndTasks(deps));

    const saved = await result.current.saveTask({
      species: 'Rabbit',
      title: 'Trim nails',
      category: 'Care',
      priority: 'Normal',
      startDateIso: '',
      dueDateIso: '2026-12-01',
      linkedAnimalId: '',
      linkedAnimalName: '',
      linkedBreedingId: '',
      completed: false,
    });

    expect(saved).toBe(false);
    expect(failures.map(([action]) => action)).toContain('save task');
    expect(notices).toEqual([]);
  });

  it('reports a plain online ICS export when the alarm is disabled', async () => {
    const { deps, notices } = createDeps(
      snapshotWith({
        deliveryMode: 'offline_ics',
        autoAddNewTasks: true,
        includeManualTasks: true,
        alarmEnabled: false,
      })
    );
    const { result } = renderHook(() => useBreedingAndTasks(deps));

    await expect(
      result.current.saveTask({
        species: 'Rabbit',
        title: 'Check water',
        category: 'Care',
        priority: 'Normal',
        startDateIso: '',
        dueDateIso: '2026-12-02',
        linkedAnimalId: '',
        linkedAnimalName: '',
        linkedBreedingId: '',
        completed: false,
      })
    ).resolves.toBe(true);

    expect(downloadTextFileMock).toHaveBeenCalledTimes(1);
    expect(notices.join(' ')).toContain('Exported to calendar (.ICS).');
  });

  it('reports the offline Google fallback when the alarm is disabled', async () => {
    const { deps, notices } = createDeps(
      snapshotWith({
        deliveryMode: 'google_calendar',
        autoAddNewTasks: true,
        includeManualTasks: true,
        alarmEnabled: false,
      }),
      { online: false }
    );
    const { result } = renderHook(() => useBreedingAndTasks(deps));

    await result.current.saveTask({
      species: 'Rabbit',
      title: 'Weigh kits',
      category: 'Care',
      priority: 'Normal',
      startDateIso: '',
      dueDateIso: '2026-12-03',
      linkedAnimalId: '',
      linkedAnimalName: '',
      linkedBreedingId: '',
      completed: false,
    });

    expect(downloadTextFileMock).toHaveBeenCalledTimes(1);
    expect(notices.join(' ')).toContain('Offline — downloaded .ICS fallback.');
  });

  it('rejects when the breeding-with-tasks adapter method disappears after render', async () => {
    const { deps, adapter, failures } = createDeps(snapshotWith());
    const { result } = renderHook(() => useBreedingAndTasks(deps));
    delete adapter.saveBreedingWithTasks;

    const ok = await result.current.logBreedingWithCascade({
      sire: makeAnimal('sire-1', { name: 'Buck', sex: 'Male' }),
      dam: makeAnimal('dam-1', { name: 'Doe', sex: 'Female' }),
      bredDateIso: '2026-02-01',
      status: 'Bred',
      notes: '',
      autoScheduleChores: true,
    });

    expect(ok).toBe(false);
    expect(failures[0]?.[0]).toBe('save breeding record');
  });

  it('routes the adapter saveTask/deleteTasksBatch callbacks and hook calendar helpers', async () => {
    const snapshot = snapshotWith({
      deliveryMode: 'offline_ics',
      autoAddNewTasks: true,
      includeManualTasks: true,
    });
    const { deps, savedTasks, deletedTaskIds, notices } = createDeps(snapshot);
    const { result } = renderHook(() => useBreedingAndTasks(deps));

    await result.current.saveTask([
      makeTask('import-1', { title: 'Imported chore' }),
      makeTask('import-2', { title: 'Second imported chore' }),
    ]);
    expect(savedTasks.map((task) => task.id)).toEqual(['import-1', 'import-2']);

    await result.current.saveTask({
      species: 'Rabbit',
      title: 'Saved through adapter facade',
      category: 'Care',
      priority: 'Normal',
      startDateIso: '',
      dueDateIso: '',
      linkedAnimalId: '',
      linkedAnimalName: '',
      linkedBreedingId: '',
      completed: false,
    });
    expect(savedTasks.some((task) => task.title === 'Saved through adapter facade')).toBe(true);

    const breeding = {
      id: 'b1',
      species: 'Rabbit',
      sireId: 'sire-1',
      damId: 'dam-1',
      sireName: 'Buck',
      damName: 'Doe',
      bredDateIso: '2026-01-01',
      expectedDueDateIso: '2026-01-31',
      actualBirthDateIso: '',
      status: 'Bred' as const,
      notes: '',
      liveCount: 0,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      offspringCreated: false,
      _rev: 1,
    } as BreedingRecord;
    const linkedTask = makeTask('t-linked', { linkedBreedingId: 'b1', category: 'Nestbox' });
    const linkedSnapshot = { ...snapshot, breedings: [breeding], tasks: [linkedTask] };
    const linked = createDeps(linkedSnapshot);
    const linkedHook = renderHook(() => useBreedingAndTasks(linked.deps));
    await linkedHook.result.current.updateBreedingOutcome(breeding, {
      status: 'Missed',
      actualBirthDateIso: '',
      liveCount: 0,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 0,
    });
    expect(linked.deletedTaskIds).toEqual(['t-linked']);

    await expect(
      linkedHook.result.current.completeBreedingTaskWithOutcome(linkedTask, {
        kind: 'palpated_positive',
      })
    ).resolves.toBe(true);
    await linkedHook.result.current.deleteBreeding('b1');

    await expect(result.current.downloadOfflineIcsForTasks([])).resolves.toBe(0);
    expect(notices.length).toBeGreaterThan(0);
  });
});
