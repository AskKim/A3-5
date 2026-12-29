import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CalendarSyncSettings, WorkspaceSnapshot, WorkspaceTask } from '../../domain/models';
import { DEFAULT_CALENDAR_SYNC_SETTINGS } from '../../domain/models';
import { makeEmptySnapshot, makeSettings } from '../../domain/__tests__/testFixtures';
import { downloadTextFile } from '@utils/webFileActions';
import type { EntityCrudPorts } from '../workspaceStore/entityCrudController';
import {
  downloadOfflineIcsForTasksAction,
  saveTaskAction,
  type BreedingAndTasksDeps,
} from '../workspaceStore/useBreedingAndTasks';
import { lazySaveImportedTasks } from '../workspaceStore/logBreedingActionLazy';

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

function snapshotWithTasks(tasks: WorkspaceTask[], calendar: Partial<CalendarSyncSettings> = {}) {
  return {
    ...makeEmptySnapshot(),
    tasks,
    settings: makeSettings({
      calendarSync: { ...DEFAULT_CALENDAR_SYNC_SETTINGS, ...calendar },
    }),
  };
}

function createDeps(snapshot: WorkspaceSnapshot | null, online = true) {
  const savedTasks: WorkspaceTask[] = [];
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

  const deps: BreedingAndTasksDeps = {
    ...basePorts,
    snapshot,
    activeSpeciesName: 'Rabbit',
    adapterRef: {
      current: {
        saveAnimalsBatch: async () => {},
        saveBreeding: async () => {},
        saveTasksBatch: async (tasks) => {
          savedTasks.push(...tasks);
        },
        saveTask: async (task) => {
          savedTasks.push(task);
        },
        deleteTasksBatch: async () => {},
        deleteBreeding: async () => {},
      },
    },
    entityCrudPorts,
    isOnline: () => online,
    setPendingCalendarSync: (payload) => pending.push(payload),
  };

  return { deps, savedTasks, pending, notices, failures };
}

describe('saveTaskAction', () => {
  beforeEach(() => {
    downloadTextFileMock.mockClear();
  });

  it('queues a new dated chore for Google Calendar when online', async () => {
    const { deps, savedTasks, pending, notices } = createDeps(
      snapshotWithTasks([], {
        deliveryMode: 'google_calendar',
        autoAddNewTasks: true,
        includeManualTasks: true,
      })
    );

    const saved = await saveTaskAction(deps, {
      species: 'Rabbit',
      title: '  Weigh kits  ',
      category: 'Care',
      priority: 'Normal',
      startDateIso: '',
      dueDateIso: '2026-12-01',
      linkedAnimalId: '',
      linkedAnimalName: '',
      linkedBreedingId: '',
      completed: false,
    });

    expect(saved).toBe(true);
    expect(savedTasks[0]).toMatchObject({ id: 'task-new', title: 'Weigh kits', _rev: 1 });
    expect(pending).toHaveLength(1);
    expect(pending[0]?.filenameHint).toContain('Weigh kits');
    expect(notices.join(' ')).toContain('Ready to add to Google Calendar.');
    expect(downloadTextFileMock).not.toHaveBeenCalled();
  });

  it('downloads the .ICS file for a new dated chore in file mode', async () => {
    const { deps, notices } = createDeps(
      snapshotWithTasks([], {
        deliveryMode: 'offline_ics',
        autoAddNewTasks: true,
        includeManualTasks: true,
      })
    );

    await saveTaskAction(deps, {
      species: 'Rabbit',
      title: 'Trim nails',
      category: 'Care',
      priority: 'Normal',
      startDateIso: '',
      dueDateIso: '2026-12-02',
      linkedAnimalId: '',
      linkedAnimalName: '',
      linkedBreedingId: '',
      completed: false,
    });

    expect(downloadTextFileMock).toHaveBeenCalledTimes(1);
    expect(downloadTextFileMock.mock.calls[0]?.[2]).toBe('text/calendar');
    expect(notices.join(' ')).toContain(
      'Exported to calendar (.ICS) with an alarm. The alarm rings only once you import the file or connect Google Calendar.'
    );
  });

  it('leaves an existing chore alone and respects a disabled auto-add setting', async () => {
    const existing = makeTask('task-1');
    const first = createDeps(
      snapshotWithTasks([existing], {
        deliveryMode: 'offline_ics',
        autoAddNewTasks: true,
        includeManualTasks: true,
      })
    );

    await saveTaskAction(first.deps, {
      id: 'task-1',
      species: 'Rabbit',
      title: 'Chore task-1',
      category: 'Care',
      priority: 'Normal',
      startDateIso: '',
      dueDateIso: '2026-12-01',
      linkedAnimalId: '',
      linkedAnimalName: '',
      linkedBreedingId: '',
      completed: true,
    });

    expect(first.pending).toEqual([]);
    expect(downloadTextFileMock).not.toHaveBeenCalled();

    const second = createDeps(
      snapshotWithTasks([], {
        deliveryMode: 'google_calendar',
        autoAddNewTasks: false,
        includeManualTasks: true,
      })
    );

    await saveTaskAction(second.deps, {
      species: 'Rabbit',
      title: 'Untracked chore',
      category: 'Care',
      priority: 'Normal',
      startDateIso: '',
      dueDateIso: '2026-12-03',
      linkedAnimalId: '',
      linkedAnimalName: '',
      linkedBreedingId: '',
      completed: false,
    });

    expect(second.pending).toEqual([]);
  });
});

describe('lazySaveImportedTasks', () => {
  it('saves every imported task in one batch and keeps its exported timestamps', async () => {
    const { deps, savedTasks, failures } = createDeps(snapshotWithTasks([]));
    const imported = makeTask('import-1', {
      title: 'Imported chore',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });

    expect(await lazySaveImportedTasks(deps, [imported])).toBe(true);
    expect(savedTasks).toEqual([imported]);
    expect(failures).toEqual([]);
  });
});

describe('downloadOfflineIcsForTasksAction', () => {
  beforeEach(() => {
    downloadTextFileMock.mockClear();
  });

  it('does nothing without a snapshot', async () => {
    const { deps, notices } = createDeps(null);
    expect(await downloadOfflineIcsForTasksAction(deps, [makeTask('a')])).toBe(0);
    expect(notices).toEqual([]);
  });

  it('explains that undated chores cannot be exported', async () => {
    const { deps, notices } = createDeps(snapshotWithTasks([]));
    expect(
      await downloadOfflineIcsForTasksAction(deps, [makeTask('a', { dueDateIso: 'next tuesday' })])
    ).toBe(0);
    expect(notices).toEqual(['Selected task(s) have no due date. Add a due date first.']);
    expect(downloadTextFileMock).not.toHaveBeenCalled();
  });

  it('downloads the dated chores and reports the event count', async () => {
    const { deps, notices } = createDeps(snapshotWithTasks([]));
    const count = await downloadOfflineIcsForTasksAction(deps, [
      makeTask('a'),
      makeTask('b', { dueDateIso: '2026-12-04' }),
      makeTask('c', { dueDateIso: '' }),
    ]);

    expect(count).toBe(2);
    expect(downloadTextFileMock).toHaveBeenCalledTimes(1);
    expect(notices[0]).toContain('Downloaded 2 calendar events');
  });

  it('prefixes the fallback message when asked', async () => {
    const { deps, notices } = createDeps(snapshotWithTasks([]));
    await downloadOfflineIcsForTasksAction(deps, [makeTask('a')], undefined, {
      fallbackPrefix: 'Offline:',
    });
    expect(notices[0]).toContain('Offline: Downloaded 1 calendar event');
  });
});
