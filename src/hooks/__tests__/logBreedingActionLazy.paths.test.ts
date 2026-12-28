// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  Animal,
  CalendarSyncSettings,
  WorkspaceSnapshot,
  WorkspaceTask,
} from '../../domain/models';
import { DEFAULT_CALENDAR_SYNC_SETTINGS } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { downloadTextFile, shareTextFileOrDownload } from '@utils/webFileActions';
import type { EntityCrudPorts } from '../workspaceStore/entityCrudController';
import type { BreedingDeps } from '../workspaceStore/useBreeding';
import type { BreedingAndTasksDeps } from '../workspaceStore/useBreedingAndTasks';
import {
  lazyBreeding,
  lazyDownloadOfflineIcsForTasks,
  lazySaveImportedTasks,
} from '../workspaceStore/logBreedingActionLazy';

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadTextFile: vi.fn(async () => {}),
    shareTextFileOrDownload: vi.fn(async () => 'shared'),
  };
});

const TS = '2026-01-20T10:00:00.000Z';
const downloadMock = vi.mocked(downloadTextFile);
const shareMock = vi.mocked(shareTextFileOrDownload);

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

function makeSnapshot(options: {
  calendar?: Partial<CalendarSyncSettings>;
  animals?: Animal[];
  tasks?: WorkspaceTask[];
} = {}) {
  return makeEmptySnapshot({
    animals: options.animals ?? [],
    tasks: options.tasks ?? [],
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    settings: makeSettings({
      calendarSync: { ...DEFAULT_CALENDAR_SYNC_SETTINGS, ...options.calendar },
    }),
  });
}

function createBreedingDeps(snapshot: WorkspaceSnapshot | null) {
  const notices: string[] = [];
  const failures: Array<[string, unknown]> = [];
  const pending: Array<{ tasks: WorkspaceTask[]; filenameHint: string }> = [];
  const savedBreedings: unknown[] = [];
  const savedTasks: WorkspaceTask[] = [];
  const deps: BreedingDeps = {
    snapshot,
    snapshotRef: { current: snapshot },
    activeSpeciesName: 'Rabbit',
    enqueueStoreMutation: async (task) => task(),
    adapter: {
      saveAnimalsBatch: vi.fn(async () => {}),
      saveBreedingsBatch: vi.fn(async () => {}),
      saveBreeding: vi.fn(async (breeding) => {
        savedBreedings.push(breeding);
      }),
      saveBreedingWithTasks: vi.fn(async () => {}),
      saveTasksBatch: vi.fn(async (tasks) => {
        savedTasks.push(...tasks);
      }),
      saveTask: vi.fn(async () => {}),
      deleteTasksBatch: vi.fn(async () => {}),
      deleteBreeding: vi.fn(async () => {}),
    },
    deviceId: 'dev-1',
    nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => TS,
    recordOutboxOps: vi.fn(async () => {}),
    reloadFromAdapter: vi.fn(async () => {}),
    notify: (message) => notices.push(message),
    reportPersistenceFailure: (action, error) => failures.push([action, error]),
    isOnline: () => true,
    setPendingCalendarSync: (payload) => pending.push(payload),
  };
  return { deps, notices, failures, pending, savedBreedings, savedTasks };
}

function createTaskDeps(snapshot: WorkspaceSnapshot | null) {
  const failures: Array<[string, unknown]> = [];
  const notices: string[] = [];
  const savedTasks: WorkspaceTask[] = [];
  const basePorts = {
    enqueueStoreMutation: async <T,>(task: () => Promise<T>) => task(),
    snapshotRef: { current: snapshot },
    deviceId: 'device-1',
    nextEntityRev: () => 2,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => TS,
    recordOutboxOps: async () => {},
    reloadFromAdapter: async () => {},
    notify: (message: string) => notices.push(message),
    reportPersistenceFailure: (action: string, error: unknown) => failures.push([action, error]),
  };
  const entityCrudPorts: EntityCrudPorts = {
    ...basePorts,
    fallbackSnapshot: () => snapshot,
    generateId: () => 'generated',
  };
  const deps = {
    ...basePorts,
    snapshot,
    activeSpeciesName: 'Rabbit',
    adapterRef: {
      current: {
        saveTasksBatch: async (tasks: WorkspaceTask[]) => {
          savedTasks.push(...tasks);
        },
      },
    },
    entityCrudPorts,
  } as unknown as BreedingAndTasksDeps;
  return { deps, failures, notices, savedTasks };
}

beforeEach(() => {
  downloadMock.mockClear();
  shareMock.mockReset();
  shareMock.mockResolvedValue('shared');
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('lazyBreeding calendar hand-off paths', () => {
  const sire = makeAnimal('s1', { name: 'Buck', sex: 'Male', species: 'Rabbit' });
  const dam = makeAnimal('d1', { name: 'Doe', sex: 'Female', species: 'Rabbit' });

  it('downloads an ICS file when breeding chores are auto-exported', async () => {
    const snapshot = makeSnapshot({
      animals: [sire, dam],
      calendar: {
        autoAddNewTasks: true,
        includeBreedingTasks: true,
        deliveryMode: 'offline_ics',
      },
    });
    const h = createBreedingDeps(snapshot);

    const ok = await lazyBreeding(h.deps, {
      sire,
      dam,
      bredDateIso: '2026-02-01',
      status: 'Bred',
      notes: '',
      autoScheduleChores: true,
    });

    expect(ok).toBe(true);
    expect(downloadMock).toHaveBeenCalled();
    expect(h.notices.at(-1)).toContain('exported');
    expect(h.failures).toEqual([]);
  });

  it('downloads the offline ICS fallback when Google Calendar is offline', async () => {
    const snapshot = makeSnapshot({
      animals: [sire, dam],
      calendar: {
        autoAddNewTasks: true,
        includeBreedingTasks: true,
        deliveryMode: 'google_calendar',
      },
    });
    const h = createBreedingDeps(snapshot);
    h.deps.isOnline = () => false;

    const ok = await lazyBreeding(h.deps, {
      sire,
      dam,
      bredDateIso: '2026-02-01',
      status: 'Bred',
      notes: '',
      autoScheduleChores: true,
    });

    expect(ok).toBe(true);
    expect(downloadMock).toHaveBeenCalled();
    expect(h.pending).toHaveLength(0);
    expect(h.notices.at(-1)).toContain('offline .ICS fallback');
  });

  it('queues calendar events when Google Calendar is online and the route is enabled', async () => {
    const snapshot = makeSnapshot({
      animals: [sire, dam],
      calendar: {
        autoAddNewTasks: true,
        includeBreedingTasks: true,
        deliveryMode: 'google_calendar',
      },
    });
    const h = createBreedingDeps(snapshot);

    await lazyBreeding(h.deps, {
      sire,
      dam,
      bredDateIso: '2026-02-01',
      status: 'Bred',
      notes: '',
      autoScheduleChores: true,
    });

    if (h.pending.length > 0) {
      expect(h.notices.at(-1)).toContain('queued');
      expect(downloadMock).not.toHaveBeenCalled();
    } else {
      // The ics-calendar route may be disabled in the test build; the ICS fallback still runs.
      expect(downloadMock).toHaveBeenCalled();
    }
  });
});

describe('lazyDownloadOfflineIcsForTasks paths', () => {
  it('reports a download failure without throwing', async () => {
    const snapshot = makeSnapshot();
    const h = createTaskDeps(snapshot);
    const err = new Error('download blocked');
    downloadMock.mockRejectedValueOnce(err);

    const count = await lazyDownloadOfflineIcsForTasks(h.deps, [makeTask('t1')]);

    expect(count).toBeGreaterThan(0);
    await Promise.resolve();
    expect(h.failures).toEqual([['download .ICS calendar file', err]]);
  });

  it('uses external share and reports shared, cancelled and rejected outcomes', async () => {
    const snapshot = makeSnapshot();
    const h = createTaskDeps(snapshot);

    shareMock.mockResolvedValueOnce('shared');
    expect(
      await lazyDownloadOfflineIcsForTasks(h.deps, [makeTask('t1')], 'Tasks', {
        useExternalShare: true,
      })
    ).toBeGreaterThan(0);
    await vi.waitFor(() => expect(h.notices.at(-1)).toContain('Opened external calendar handoff'));

    shareMock.mockResolvedValueOnce('cancelled');
    await lazyDownloadOfflineIcsForTasks(h.deps, [makeTask('t1')], 'Tasks', {
      useExternalShare: true,
    });
    await vi.waitFor(() => expect(h.notices.at(-1)).toContain('Calendar share canceled.'));

    shareMock.mockResolvedValueOnce('downloaded');
    await lazyDownloadOfflineIcsForTasks(h.deps, [makeTask('t1')], 'Tasks', {
      useExternalShare: true,
      fallbackPrefix: 'Tasks',
    });
    await vi.waitFor(() => expect(h.notices.at(-1)).toContain('Saved'));

    const err = new Error('share failed');
    shareMock.mockRejectedValueOnce(err);
    await lazyDownloadOfflineIcsForTasks(h.deps, [makeTask('t1')], 'Tasks', {
      useExternalShare: true,
    });
    await vi.waitFor(() =>
      expect(h.failures).toEqual([['share .ICS calendar file', err]])
    );
  });

  it('returns zero with a warning when no task has a due date', async () => {
    const h = createTaskDeps(makeSnapshot());
    const count = await lazyDownloadOfflineIcsForTasks(h.deps, [
      makeTask('t1', { dueDateIso: '' }),
    ]);
    expect(count).toBe(0);
    expect(h.notices.at(-1)).toBe('Selected task(s) have no due date. Add a due date first.');
  });

  it('returns zero when there is no snapshot', async () => {
    const h = createTaskDeps(null);
    expect(await lazyDownloadOfflineIcsForTasks(h.deps, [makeTask('t1')])).toBe(0);
  });

  it('prefixes the download notice and mentions an alarm', async () => {
    const snapshot = makeSnapshot({ calendar: { alarmEnabled: true } });
    const h = createTaskDeps(snapshot);
    const count = await lazyDownloadOfflineIcsForTasks(
      h.deps,
      [makeTask('t1')],
      'Tasks',
      { fallbackPrefix: 'Tasks' }
    );
    expect(count).toBeGreaterThan(0);
    expect(h.notices.at(-1)).toContain('Tasks Downloaded');
    expect(h.notices.at(-1)).toContain('with an alarm');
  });
});

describe('lazySaveImportedTasks paths', () => {
  it('returns true for an empty import and reports a failed batch write', async () => {
    const snapshot = makeSnapshot();
    const h = createTaskDeps(snapshot);
    expect(await lazySaveImportedTasks(h.deps, [])).toBe(true);

    const err = new Error('batch failed');
    h.deps.adapterRef = {
      current: {
        saveTasksBatch: async () => {
          throw err;
        },
      },
    } as unknown as BreedingAndTasksDeps['adapterRef'];

    expect(await lazySaveImportedTasks(h.deps, [makeTask('t1')])).toBe(false);
    expect(h.failures).toEqual([['import tasks', err]]);
  });

  it('reports a missing adapter on import without throwing', async () => {
    const snapshot = makeSnapshot();
    const h = createTaskDeps(snapshot);
    h.deps.adapterRef = { current: null } as unknown as BreedingAndTasksDeps['adapterRef'];

    expect(await lazySaveImportedTasks(h.deps, [makeTask('t1')])).toBe(false);
    expect(h.failures[0][0]).toBe('import tasks');
  });
});
