// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the chore write actions keep their rows, revisions and outbox diffs
 * straight, and that every calendar path — downloaded .ICS, share sheet, Google sync, offline
 * fallback and clipboard link — says what actually happened.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Path-focused suite beside the calendar and task tests. Exercises the exported actions of
 * `src/hooks/workspaceStore/taskCalendarUnits.ts` with a controllable adapter, mocked browser file
 * actions and a mocked Google Calendar client. No production code is changed.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CalendarSyncSettings, WorkspaceTask } from '../../domain/models';
import type { GoogleCalendarOption, GoogleCalendarUser } from '../../app/pedigreeCalendarClient';
import { DEFAULT_CALENDAR_SYNC_SETTINGS } from '../../domain/models';
import { makeEmptySnapshot, makeSettings } from '../../domain/__tests__/testFixtures';
import type { EntityCrudPorts } from '../workspaceStore/entityCrudController';
import type { TaskCalendarActionsDeps } from '../workspaceStore/taskCalendarActionDeps';
import {
  applySmartTaskEscalationsAction,
  cancelPendingCalendarSyncAction,
  confirmGoogleCalendarSyncAction,
  connectGoogleCalendarAction,
  copyTaskAppLinkAction,
  deleteTaskAction,
  deleteTasksAction,
  disconnectGoogleCalendarAction,
  exportTasksToCalendarAction,
  fallbackPendingCalendarSyncToIcsAction,
  refreshGoogleCalendarsAction,
  rescheduleTaskAction,
  toggleTaskCompletedAction,
} from '../workspaceStore/taskCalendarUnits';

const TS = '2026-01-20T00:00:00.000Z';

const state = vi.hoisted(() => ({
  online: true,
  routeEnabled: true,
  copyMode: 'clipboard' as 'clipboard' | 'unsupported',
  download: vi.fn(async (..._args: unknown[]) => {}),
  share: vi.fn<(...args: unknown[]) => Promise<'shared' | 'downloaded' | 'cancelled'>>(
    async () => 'downloaded'
  ),
}));

const google = vi.hoisted(() => ({
  token: vi.fn<() => string | null>(() => 'token-1'),
  user: vi.fn<() => GoogleCalendarUser | null>(() => ({
    email: 'keeper@example.com',
    displayName: 'Keeper',
  })),
  list: vi.fn<(token: string) => Promise<GoogleCalendarOption[]>>(async () => [
    { id: 'primary', summary: 'Primary Calendar', primary: true, timeZone: 'America/Chicago' },
  ]),
  push: vi.fn<
    (params: unknown) => Promise<{
      createdCount: number;
      failedCount: number;
      htmlLinks: string[];
      authExpired: boolean;
    }>
  >(),
  start: vi.fn<(clientId: string, options?: unknown) => Promise<void>>(async () => {}),
  resolve: vi.fn<(value?: string) => string>((value?: string) => (value || '').trim()),
  silent: vi.fn<() => boolean>(() => false),
  signOut: vi.fn(async () => {}),
}));

vi.mock('../../app/pedigreeCalendarClient', () => ({
  getCurrentGoogleCalendarUser: () => google.user(),
  getGoogleCalendarAccessToken: () => google.token(),
  listWritableGoogleCalendars: (token: string) => google.list(token),
  resolveGoogleCalendarClientId: (value?: string) => google.resolve(value),
  shouldTrySilentGoogleCalendarAuth: () => google.silent(),
  startGoogleCalendarOAuthRedirect: (clientId: string, options?: unknown) =>
    google.start(clientId, options),
  signOutGoogleCalendar: () => google.signOut(),
  pushTasksToGoogleCalendar: (params: unknown) => google.push(params),
}));

vi.mock('../../app/ModuleHider', () => ({
  isAppRouteEnabled: () => state.routeEnabled,
}));

vi.mock('../../storage/storageProtection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/storageProtection')>();
  return {
    ...actual,
    getBrowserOnlineStatus: () => state.online,
    getEffectiveOnlineStatus: () => state.online,
  };
});

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadTextFile: (...args: unknown[]) => state.download(...args),
    shareTextFileOrDownload: (...args: unknown[]) => state.share(...args),
    copyTextWithFallback: async () => state.copyMode,
  };
});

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
    _rev: 1,
    ...overrides,
  };
}

function snapshotWithTasks(
  tasks: WorkspaceTask[],
  calendar: Partial<CalendarSyncSettings> = {}
) {
  return {
    ...makeEmptySnapshot(),
    tasks,
    settings: makeSettings({
      calendarSync: { ...DEFAULT_CALENDAR_SYNC_SETTINGS, ...calendar },
      workspaceName: 'Meadowbrook Rabbitry',
    }),
  };
}

interface HarnessOptions {
  failSaveTask?: boolean;
  failSaveBatch?: boolean;
  failDeleteTask?: boolean;
  failDeleteBatch?: boolean;
}

function createDeps(
  snapshot: ReturnType<typeof makeEmptySnapshot> | null,
  options: HarnessOptions = {}
) {
  const savedTasks: WorkspaceTask[] = [];
  const savedBatches: WorkspaceTask[][] = [];
  const deleted: string[] = [];
  const deletedBatches: string[][] = [];
  const outboxOps: unknown[][] = [];
  const notices: string[] = [];
  const failures: Array<[string, unknown]> = [];
  const errors: Array<string | null> = [];
  const calendars: unknown[] = [];
  const emails: Array<string | null> = [];
  const authConnected: boolean[] = [];
  const busy: boolean[] = [];
  const pending: Array<unknown> = [];
  let reloads = 0;

  const adapter = {
    saveTask: async (task: WorkspaceTask) => {
      if (options.failSaveTask) throw new Error('save task failed');
      savedTasks.push(task);
    },
    saveTasksBatch: async (tasks: WorkspaceTask[]) => {
      if (options.failSaveBatch) throw new Error('save batch failed');
      savedBatches.push(tasks);
    },
    deleteTask: async (id: string) => {
      if (options.failDeleteTask) throw new Error('delete task failed');
      deleted.push(id);
    },
    deleteTasksBatch: async (ids: string[]) => {
      if (options.failDeleteBatch) throw new Error('delete batch failed');
      deletedBatches.push(ids);
    },
  };

  const basePorts = {
    enqueueStoreMutation: async <T,>(task: () => Promise<T>) => task(),
    snapshotRef: { current: snapshot },
    deviceId: 'device-1',
    nextEntityRev: (_entityUuid: string, currentRev?: number) => (currentRev ?? 0) + 1,
    allocateNextLogicalCounter: () => 9,
    nowIsoUtc: () => TS,
    recordOutboxOps: async (ops: unknown[]) => {
      outboxOps.push(ops);
    },
    reloadFromAdapter: async () => {
      reloads += 1;
    },
    notify: (message: string) => notices.push(message),
    reportPersistenceFailure: (action: string, error: unknown) => failures.push([action, error]),
  };

  const entityCrudPorts: EntityCrudPorts = {
    ...basePorts,
    fallbackSnapshot: () => snapshot,
    generateId: () => 'task-new',
  };

  const deps: TaskCalendarActionsDeps = {
    ...basePorts,
    entityCrudPorts,
    adapterRef: { current: adapter },
    snapshot,
    pendingCalendarSync: null,
    setPendingCalendarSync: (value) => {
      pending.push(value);
      deps.pendingCalendarSync = value;
    },
    setGoogleSyncBusy: (value) => busy.push(value),
    setGoogleAuthConnected: (value) => authConnected.push(value),
    setGoogleUserEmail: (value) => emails.push(value),
    setGoogleCalendars: (value) => calendars.push(value),
    setErrorMessage: (value) => errors.push(value),
  };

  return {
    deps,
    adapter,
    savedTasks,
    savedBatches,
    deleted,
    deletedBatches,
    outboxOps,
    notices,
    failures,
    errors,
    calendars,
    emails,
    authConnected,
    busy,
    pending,
    get reloads() {
      return reloads;
    },
  };
}

beforeEach(() => {
  state.online = true;
  state.routeEnabled = true;
  state.copyMode = 'clipboard';
  state.download.mockClear();
  state.share.mockReset();
  state.share.mockResolvedValue('downloaded');
  google.token.mockReset();
  google.token.mockReturnValue('token-1');
  google.user.mockReset();
  google.user.mockReturnValue({ email: 'keeper@example.com', displayName: 'Keeper' });
  google.list.mockReset();
  google.list.mockResolvedValue([
    { id: 'primary', summary: 'Primary Calendar', primary: true, timeZone: 'America/Chicago' },
  ]);
  google.push.mockReset();
  google.start.mockReset();
  google.start.mockResolvedValue(undefined);
  google.resolve.mockReset();
  google.resolve.mockImplementation((value?: string) => (value || '').trim());
  google.silent.mockReset();
  google.silent.mockReturnValue(false);
  google.signOut.mockReset();
  google.signOut.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('task write actions', () => {
  it('refuses stale and deleted task toggles and reschedules without writing', async () => {
    const staleTask = makeTask('t1', { _rev: 1 });
    const saved = makeTask('t1', { _rev: 2, updatedAt: '2026-12-02T00:00:00.000Z' });
    const h = createDeps(snapshotWithTasks([saved]));

    await expect(toggleTaskCompletedAction(h.deps, staleTask)).resolves.toBe(false);
    await expect(
      rescheduleTaskAction(h.deps, staleTask, { dueDateIso: '2026-12-20' })
    ).resolves.toBe(false);
    await expect(
      toggleTaskCompletedAction(h.deps, makeTask('deleted-task', { _rev: 1 }))
    ).resolves.toBe(false);

    expect(h.savedTasks).toHaveLength(0);
    expect(h.notices).toContain(
      'Not saved: this record changed in another tab. Reload and try again.'
    );
  });

  it('toggles completion, bumps the revision, records the diff and reloads', async () => {
    const task = makeTask('t1', { completed: false });
    const h = createDeps(snapshotWithTasks([task]));

    await expect(toggleTaskCompletedAction(h.deps, task)).resolves.toBe(true);
    expect(h.savedTasks[0]).toMatchObject({ id: 't1', completed: true, _rev: 2, updatedAt: TS });
    expect(h.outboxOps).toHaveLength(1);
    expect(h.outboxOps[0]).not.toHaveLength(0);
    expect(h.reloads).toBe(1);
  });

  it('reports a completion write failure and a missing adapter without throwing', async () => {
    const task = makeTask('t1');
    const failed = createDeps(snapshotWithTasks([task]), { failSaveTask: true });
    await expect(toggleTaskCompletedAction(failed.deps, task)).resolves.toBe(false);
    expect(failed.failures[0]?.[0]).toBe('update task completion');

    const missing = createDeps(snapshotWithTasks([task]));
    missing.deps.adapterRef.current = null;
    await expect(toggleTaskCompletedAction(missing.deps, task)).resolves.toBe(false);
    expect(missing.failures[0]?.[0]).toBe('update task completion');
  });

  it('reschedules with trimmed dates, clears an empty start date and preserves a blank due date', async () => {
    const task = makeTask('t1', { startDateIso: '2026-11-20', dueDateIso: '2026-12-01' });
    const h = createDeps(snapshotWithTasks([task]));

    await expect(
      rescheduleTaskAction(h.deps, task, {
        startDateIso: ' 2026-12-05 ',
        dueDateIso: ' 2026-12-10 ',
      })
    ).resolves.toBe(true);
    expect(h.savedTasks[0]).toMatchObject({
      startDateIso: '2026-12-05',
      dueDateIso: '2026-12-10',
      _rev: 2,
    });

    await rescheduleTaskAction(h.deps, task, { startDateIso: '   ', dueDateIso: '   ' });
    expect(h.savedTasks[1]).toMatchObject({
      startDateIso: '',
      dueDateIso: '2026-12-01',
    });
  });

  it('reports a reschedule write failure', async () => {
    const task = makeTask('t1');
    const h = createDeps(snapshotWithTasks([task]), { failSaveTask: true });
    await expect(
      rescheduleTaskAction(h.deps, task, { dueDateIso: '2026-12-20' })
    ).resolves.toBe(false);
    expect(h.failures[0]?.[0]).toBe('reschedule task');
  });

  it('escalates overdue critical tasks with aligned revisions and singular/plural notices', async () => {
    const one = makeTask('t1', {
      category: 'Nestbox',
      priority: 'Low',
      dueDateIso: '2020-01-01',
    });
    const h = createDeps(snapshotWithTasks([one]));
    await expect(applySmartTaskEscalationsAction(h.deps)).resolves.toBe(1);
    expect(h.savedBatches[0][0]).toMatchObject({ id: 't1', priority: 'High', _rev: 2 });
    expect(h.notices[0]).toBe('Escalated 1 time-critical task.');

    const second = makeTask('t2', {
      category: 'Health',
      priority: 'Normal',
      dueDateIso: '2020-01-01',
    });
    const h2 = createDeps(snapshotWithTasks([one, second]));
    await expect(applySmartTaskEscalationsAction(h2.deps)).resolves.toBe(2);
    expect(h2.notices[0]).toBe('Escalated 2 time-critical tasks.');

    const missingFromSnapshot = makeTask('extra', {
      category: 'Birth Check',
      priority: 'Low',
      dueDateIso: '2020-01-01',
    });
    await expect(applySmartTaskEscalationsAction(h.deps, [missingFromSnapshot])).resolves.toBe(1);
    expect(h.savedBatches[1][0]).toMatchObject({ id: 'extra', priority: 'High' });
  });

  it('returns zero for escalations with no snapshot, no updates or a failed batch', async () => {
    const empty = createDeps(null);
    await expect(applySmartTaskEscalationsAction(empty.deps, [])).resolves.toBe(0);

    const calm = createDeps(
      snapshotWithTasks([makeTask('calm', { dueDateIso: '2099-01-01' })])
    );
    await expect(applySmartTaskEscalationsAction(calm.deps)).resolves.toBe(0);

    const failing = createDeps(
      snapshotWithTasks([
        makeTask('late', { category: 'Nestbox', priority: 'Low', dueDateIso: '2020-01-01' }),
      ]),
      { failSaveBatch: true }
    );
    await expect(applySmartTaskEscalationsAction(failing.deps)).resolves.toBe(0);
    expect(failing.failures[0]?.[0]).toBe('escalate tasks');
  });

  it('deletes one task and reports a refused delete', async () => {
    const task = makeTask('t1');
    const h = createDeps(snapshotWithTasks([task]));
    await deleteTaskAction(h.deps, 't1');
    expect(h.deleted).toEqual(['t1']);
    expect(h.outboxOps).toHaveLength(1);
    expect(h.reloads).toBe(1);

    const failing = createDeps(snapshotWithTasks([task]), { failDeleteTask: true });
    await deleteTaskAction(failing.deps, 't1');
    expect(failing.failures[0]?.[0]).toBe('delete task');
  });

  it('deletes many tasks in one batch, dedupes ids, tolerates missing rows and handles failures', async () => {
    const task = makeTask('t1', { _rev: 4 });
    const h = createDeps(snapshotWithTasks([task]));
    await expect(deleteTasksAction(h.deps, [])).resolves.toBe(true);

    await expect(deleteTasksAction(h.deps, ['t1', 't2', 't1'])).resolves.toBe(true);
    expect(h.deletedBatches[0]).toEqual(['t1', 't2']);
    expect(h.outboxOps[0]).toHaveLength(2);
    expect(h.reloads).toBe(1);

    const failing = createDeps(snapshotWithTasks([task]), { failDeleteBatch: true });
    await expect(deleteTasksAction(failing.deps, ['t1'])).resolves.toBe(false);
    expect(failing.failures[0]?.[0]).toBe('delete tasks');
  });
});

describe('task export to calendar', () => {
  it('returns zero without a snapshot or dated tasks and explains the missing dates', async () => {
    const h = createDeps(null);
    await expect(exportTasksToCalendarAction(h.deps, [makeTask('a')])).resolves.toBe(0);

    const undated = createDeps(snapshotWithTasks([makeTask('a', { dueDateIso: '' })]));
    await expect(
      exportTasksToCalendarAction(undated.deps, [
        makeTask('a', { dueDateIso: '' }),
        makeTask('b', { dueDateIso: 'tomorrow' }),
      ])
    ).resolves.toBe(0);
    expect(undated.notices[0]).toBe('Selected task(s) have no due date. Add a due date first.');
    expect(state.download).not.toHaveBeenCalled();
  });

  it('queues Google sync when online and the calendar route is visible', async () => {
    const h = createDeps(snapshotWithTasks([], { deliveryMode: 'google_calendar' }));
    const dated = makeTask('a');
    await expect(exportTasksToCalendarAction(h.deps, [dated], 'Barn Chores')).resolves.toBe(1);
    expect(h.deps.pendingCalendarSync).toEqual({ tasks: [dated], filenameHint: 'Barn Chores' });
    expect(state.download).not.toHaveBeenCalled();
  });

  it('falls back to .ICS when Google mode is offline or the calendar route is hidden', async () => {
    const dated = makeTask('a');
    const h = createDeps(snapshotWithTasks([], { deliveryMode: 'google_calendar' }));
    state.online = false;
    await expect(exportTasksToCalendarAction(h.deps, [dated])).resolves.toBe(1);
    await Promise.resolve();
    expect(state.download).toHaveBeenCalledTimes(1);
    expect(h.notices.join(' ')).toContain('Device is offline —');

    state.online = true;
    state.routeEnabled = false;
    await expect(exportTasksToCalendarAction(h.deps, [dated])).resolves.toBe(1);
    await Promise.resolve();
    expect(state.download).toHaveBeenCalledTimes(2);
    expect(h.pending).toHaveLength(0);
  });

  it('uses the external share path for external_app_or_ics and the download path for offline_ics', async () => {
    const dated = makeTask('a');
    const external = createDeps(
      snapshotWithTasks([], { deliveryMode: 'external_app_or_ics' })
    );
    await expect(exportTasksToCalendarAction(external.deps, [dated])).resolves.toBe(1);
    await Promise.resolve();
    expect(state.share).toHaveBeenCalledTimes(1);
    expect(external.notices.join(' ')).toContain('Saved 1 event (.ICS)');

    state.share.mockResolvedValue('shared');
    await expect(exportTasksToCalendarAction(external.deps, [dated])).resolves.toBe(1);
    await Promise.resolve();
    expect(external.notices.join(' ')).toContain('Opened external calendar handoff for 1 event.');

    state.share.mockResolvedValue('cancelled');
    await expect(exportTasksToCalendarAction(external.deps, [dated])).resolves.toBe(1);
    await Promise.resolve();
    expect(external.notices.join(' ')).toContain('Calendar share canceled.');

    const ics = createDeps(snapshotWithTasks([], { deliveryMode: 'offline_ics' }));
    await expect(exportTasksToCalendarAction(ics.deps, [dated])).resolves.toBe(1);
    await Promise.resolve();
    expect(state.download).toHaveBeenCalled();
  });
});

describe('Google Calendar connect and refresh', () => {
  it('reports offline, missing client id and OAuth redirect outcomes', async () => {
    const offline = createDeps(makeEmptySnapshot());
    state.online = false;
    await expect(connectGoogleCalendarAction(offline.deps)).resolves.toBe(false);
    expect(offline.errors[0]).toMatch(/No connection/);
    expect(offline.busy).toEqual([true, false]);

    state.online = true;
    google.token.mockReturnValue(null);
    const noClient = createDeps(makeEmptySnapshot());
    await expect(connectGoogleCalendarAction(noClient.deps)).resolves.toBe(false);
    expect(noClient.errors[0]).toContain('no Google OAuth Client ID');

    const redirect = createDeps(makeEmptySnapshot());
    google.silent.mockReturnValue(true);
    await expect(connectGoogleCalendarAction(redirect.deps, ' client-1 ')).resolves.toBe(false);
    expect(google.start).toHaveBeenCalledWith('client-1', { prompt: 'none' });

    google.silent.mockReturnValue(false);
    await connectGoogleCalendarAction(redirect.deps, 'client-2');
    expect(google.start).toHaveBeenLastCalledWith('client-2', {});
  });

  it('connects with an access token and falls back across user label shapes', async () => {
    const h = createDeps(makeEmptySnapshot());
    await expect(connectGoogleCalendarAction(h.deps)).resolves.toBe(true);
    expect(h.authConnected).toEqual([true]);
    expect(h.emails).toEqual(['keeper@example.com']);
    expect(h.calendars).toHaveLength(1);
    expect(h.notices[0]).toBe('Connected Google Calendar (keeper@example.com).');

    google.user.mockReturnValue({ displayName: 'Only Name' });
    const display = createDeps(makeEmptySnapshot());
    await expect(connectGoogleCalendarAction(display.deps)).resolves.toBe(true);
    expect(display.emails).toEqual(['Only Name']);
    expect(display.notices[0]).toBe('Connected Google Calendar.');

    google.user.mockReturnValue(null);
    const anonymous = createDeps(makeEmptySnapshot());
    await expect(connectGoogleCalendarAction(anonymous.deps)).resolves.toBe(true);
    expect(anonymous.emails).toEqual(['Google Account']);
  });

  it('maps TypeError, expired-session and generic connect failures to keeper sentences', async () => {
    const typeErr = createDeps(makeEmptySnapshot());
    google.list.mockRejectedValueOnce(new TypeError('network'));
    await expect(connectGoogleCalendarAction(typeErr.deps)).resolves.toBe(false);
    expect(typeErr.errors[0]).toMatch(/No connection/);

    const expired = createDeps(makeEmptySnapshot());
    google.list.mockRejectedValueOnce(new Error('GOOGLE_AUTH_EXPIRED'));
    await expect(connectGoogleCalendarAction(expired.deps)).resolves.toBe(false);
    expect(expired.errors[0]).toContain('session expired');

    const generic = createDeps(makeEmptySnapshot());
    google.list.mockRejectedValueOnce(new Error('boom'));
    await expect(connectGoogleCalendarAction(generic.deps)).resolves.toBe(false);
    expect(generic.errors[0]).toContain('Allow pop-ups');
  });

  it('disconnects and refreshes calendars across offline, missing-token, success and failure', async () => {
    const disconnected = createDeps(makeEmptySnapshot());
    await disconnectGoogleCalendarAction(disconnected.deps);
    expect(google.signOut).toHaveBeenCalled();
    expect(disconnected.authConnected).toEqual([false]);
    expect(disconnected.emails).toEqual([null]);
    expect(disconnected.calendars).toEqual([[]]);
    expect(disconnected.notices[0]).toBe('Signed out of Google Calendar.');

    const offline = createDeps(makeEmptySnapshot());
    state.online = false;
    await refreshGoogleCalendarsAction(offline.deps);
    expect(offline.errors[0]).toContain('Pause App Updates');

    state.online = true;
    google.token.mockReturnValue(null);
    const noToken = createDeps(makeEmptySnapshot());
    await refreshGoogleCalendarsAction(noToken.deps);
    expect(noToken.authConnected).toEqual([false]);
    expect(noToken.busy).toEqual([]);

    google.token.mockReturnValue('token-1');
    const ok = createDeps(makeEmptySnapshot());
    await refreshGoogleCalendarsAction(ok.deps);
    expect(ok.calendars).toHaveLength(1);
    expect(ok.busy).toEqual([true, false]);

    google.list.mockRejectedValueOnce(new Error('list failed'));
    const failed = createDeps(makeEmptySnapshot());
    await refreshGoogleCalendarsAction(failed.deps);
    expect(failed.authConnected).toEqual([false]);
    expect(failed.busy).toEqual([true, false]);
  });
});

describe('confirming and falling back a pending Google sync', () => {
  it('returns quietly without snapshot or pending sync', async () => {
    const noSnapshot = createDeps(null);
    await confirmGoogleCalendarSyncAction(noSnapshot.deps);
    expect(google.push).not.toHaveBeenCalled();

    const noPending = createDeps(makeEmptySnapshot());
    await confirmGoogleCalendarSyncAction(noPending.deps);
    expect(google.push).not.toHaveBeenCalled();
  });

  it('falls back to .ICS when offline or when the token is missing', async () => {
    const task = makeTask('a');
    const offline = createDeps(snapshotWithTasks([task]));
    offline.deps.pendingCalendarSync = { tasks: [task] };
    state.online = false;
    await confirmGoogleCalendarSyncAction(offline.deps);
    await Promise.resolve();
    expect(offline.pending.at(-1)).toBeNull();
    expect(state.download).toHaveBeenCalled();

    state.online = true;
    google.token.mockReturnValue(null);
    const noToken = createDeps(snapshotWithTasks([task]));
    noToken.deps.pendingCalendarSync = { tasks: [task], filenameHint: 'Hints' };
    await confirmGoogleCalendarSyncAction(noToken.deps);
    await Promise.resolve();
    expect(noToken.pending.at(-1)).toBeNull();
    expect(state.download).toHaveBeenCalled();
  });

  it('pushes all events and reports singular/plural success, auth expiry and partial fallback', async () => {
    const task = makeTask('a');
    const success = createDeps(snapshotWithTasks([task]));
    success.deps.pendingCalendarSync = { tasks: [task] };
    google.push.mockResolvedValueOnce({
      createdCount: 1,
      failedCount: 0,
      htmlLinks: [],
      authExpired: false,
    });
    await confirmGoogleCalendarSyncAction(success.deps);
    expect(google.push).toHaveBeenCalledWith(
      expect.objectContaining({
        accessToken: 'token-1',
        calendarId: 'primary',
        tasks: [task],
        workspaceName: 'Meadowbrook Rabbitry',
      })
    );
    expect(success.notices[0]).toBe('Added 1 event to Primary Google Calendar.');
    expect(success.busy).toEqual([true, false]);

    const plural = createDeps(snapshotWithTasks([task]));
    plural.deps.pendingCalendarSync = { tasks: [task, makeTask('b')] };
    google.push.mockResolvedValueOnce({
      createdCount: 2,
      failedCount: 0,
      htmlLinks: [],
      authExpired: false,
    });
    await confirmGoogleCalendarSyncAction(plural.deps);
    expect(plural.notices[0]).toBe('Added 2 events to Primary Google Calendar.');

    const partial = createDeps(snapshotWithTasks([task]));
    partial.deps.pendingCalendarSync = { tasks: [task] };
    google.push.mockResolvedValueOnce({
      createdCount: 1,
      failedCount: 1,
      htmlLinks: [],
      authExpired: false,
    });
    await confirmGoogleCalendarSyncAction(partial.deps);
    await Promise.resolve();
    expect(partial.pending.at(-1)).toBeNull();
    expect(partial.notices.join(' ')).toContain('Added 1 to Google Calendar; saved offline .ICS fallback');

    const expired = createDeps(snapshotWithTasks([task]));
    expired.deps.pendingCalendarSync = { tasks: [task] };
    google.push.mockResolvedValueOnce({
      createdCount: 0,
      failedCount: 1,
      htmlLinks: [],
      authExpired: true,
    });
    await confirmGoogleCalendarSyncAction(expired.deps);
    await Promise.resolve();
    expect(expired.authConnected).toEqual([false]);
    expect(expired.notices.join(' ')).toContain('Could not reach Google Calendar');

    const thrown = createDeps(snapshotWithTasks([task]));
    thrown.deps.pendingCalendarSync = { tasks: [task] };
    google.push.mockRejectedValueOnce(new Error('boom'));
    await confirmGoogleCalendarSyncAction(thrown.deps);
    await Promise.resolve();
    expect(thrown.pending.at(-1)).toBeNull();
    expect(thrown.notices.join(' ')).toContain('Could not reach Google Calendar');
    expect(thrown.busy.at(-1)).toBe(false);
  });

  it('falls back and cancels pending syncs', async () => {
    const h = createDeps(snapshotWithTasks([makeTask('a')]));
    expect(fallbackPendingCalendarSyncToIcsAction(h.deps)).toBeUndefined();

    h.deps.pendingCalendarSync = { tasks: [makeTask('a')], filenameHint: 'Chores' };
    const result = fallbackPendingCalendarSyncToIcsAction(h.deps);
    expect(result).toBeInstanceOf(Promise);
    await expect(result as Promise<number>).resolves.toBe(1);
    expect(h.pending.at(-1)).toBeNull();
    await Promise.resolve();
    expect(state.share).toHaveBeenCalled();

    cancelPendingCalendarSyncAction(h.deps);
    expect(h.pending.at(-1)).toBeNull();
  });
});

describe('copying a task app link', () => {
  it('notifies on clipboard copy and prints the link when copy is unsupported', async () => {
    const h = createDeps(snapshotWithTasks([makeTask('t1')]));
    await copyTaskAppLinkAction(h.deps, makeTask('t1'));
    expect(h.notices[0]).toBe('Copied direct app task link to clipboard.');

    state.copyMode = 'unsupported';
    await copyTaskAppLinkAction(h.deps, makeTask('t1'));
    expect(h.notices[1]).toContain('App task link:');
    expect(h.notices[1]).toContain('taskId=t1');
  });

  it('does nothing when no app base URL exists', async () => {
    const h = createDeps(snapshotWithTasks([makeTask('t1')]));
    vi.stubGlobal('window', undefined);
    await copyTaskAppLinkAction(h.deps, makeTask('t1'));
    expect(h.notices).toEqual([]);
  });
});
