// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Sending chores to a calendar when the device is offline, when the calendar
 * module is hidden, when the Google session has expired, and when Google only saves some of the
 * events. Each of those must still leave the keeper a file they can open.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual coverage for `src/hooks/workspaceStore/useTaskCalendarActions.ts`: the arms
 * `taskAndCareLogWrites.test.tsx` leaves dark — the delivery-mode routing, every Google connection
 * answer, the queued-sync confirm and cancel paths, the app-link copy and the returned hook surface.
 */

import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot, WorkspaceTask } from '../../domain/models';
import { makeEmptySnapshot, makeTask} from '../../domain/__tests__/testFixtures';
import type { EntityCrudPorts } from '../workspaceStore/entityCrudController';
import type { TaskCalendarActionsDeps } from '../workspaceStore/useTaskCalendarActions';
import { useTaskCalendarActions } from '../workspaceStore/useTaskCalendarActions';

const copyTextWithFallback = vi.fn(async (_text: string) => 'clipboard' as 'clipboard' | 'prompt' | 'unsupported');
const downloadOfflineIcsForTasksAction = vi.fn(async (..._args: unknown[]) => 7);
const isAppRouteEnabled = vi.fn((_route: string) => true);
const getBrowserOnlineStatus = vi.fn(() => true);
const getEffectiveOnlineStatus = vi.fn(() => true);

const getGoogleCalendarAccessToken = vi.fn<() => string | null>(() => null);
const getCurrentGoogleCalendarUser = vi.fn<() => { email?: string; displayName?: string } | null>(
  () => null
);
const listWritableGoogleCalendars = vi.fn(async (_token: string) => [{ id: 'cal-1', summary: 'Work' }]);
const resolveGoogleCalendarClientId = vi.fn<(clientId?: string) => string>(() => '');
const shouldTrySilentGoogleCalendarAuth = vi.fn(() => false);
const startGoogleCalendarOAuthRedirect = vi.fn(async (..._args: unknown[]) => undefined);
const signOutGoogleCalendar = vi.fn(async () => undefined);
const pushTasksToGoogleCalendar = vi.fn(async (..._args: unknown[]) => ({
  createdCount: 1,
  failedCount: 0,
  authExpired: false,
}));

vi.mock('@utils/webFileActions', () => ({
  copyTextWithFallback: (text: string) => copyTextWithFallback(text),
  downloadTextFile: vi.fn(async () => undefined),
  shareTextFileOrDownload: vi.fn(async () => 'shared'),
}));

vi.mock('../../app/ModuleHider', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ModuleHider')>();
  return { ...actual, isAppRouteEnabled: (route: string) => isAppRouteEnabled(route) };
});

vi.mock('../../storage/storageProtection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/storageProtection')>();
  return {
    ...actual,
    getBrowserOnlineStatus: () => getBrowserOnlineStatus(),
    getEffectiveOnlineStatus: () => getEffectiveOnlineStatus(),
  };
});

vi.mock('../workspaceStore/useBreedingAndTasks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../workspaceStore/useBreedingAndTasks')>();
  return {
    ...actual,
    downloadOfflineIcsForTasksAction: (...args: unknown[]) => downloadOfflineIcsForTasksAction(...args),
  };
});

vi.mock('../../app/pedigreeCalendarClient', () => ({
  getCurrentGoogleCalendarUser: () => getCurrentGoogleCalendarUser(),
  getGoogleCalendarAccessToken: () => getGoogleCalendarAccessToken(),
  listWritableGoogleCalendars: (token: string) => listWritableGoogleCalendars(token),
  resolveGoogleCalendarClientId: (clientId?: string) => resolveGoogleCalendarClientId(clientId),
  shouldTrySilentGoogleCalendarAuth: () => shouldTrySilentGoogleCalendarAuth(),
  startGoogleCalendarOAuthRedirect: (clientId: string, options?: unknown) =>
    startGoogleCalendarOAuthRedirect(clientId, options),
  signOutGoogleCalendar: () => signOutGoogleCalendar(),
  pushTasksToGoogleCalendar: (payload: unknown) => pushTasksToGoogleCalendar(payload),
}));

const TS = '2026-01-15T12:00:00.000Z';

function snapshotWith(calendarSync: Record<string, unknown> = {}): WorkspaceSnapshot {
  return makeEmptySnapshot({
    tasks: [makeTask()],
    settings: {
      ...makeEmptySnapshot().settings,
      workspaceName: 'Meadowbrook Rabbitry',
      calendarSync: {
        autoAddNewTasks: true,
        includeBreedingTasks: true,
        deliveryMode: 'offline_ics',
        ...calendarSync,
      },
    },
  } as Partial<WorkspaceSnapshot>);
}

interface HarnessOptions {
  snapshot?: WorkspaceSnapshot | null;
  pending?: { tasks: WorkspaceTask[]; filenameHint?: string } | null;
}

function makeHarness(options: HarnessOptions = {}) {
  const snapshot = options.snapshot === undefined ? snapshotWith() : options.snapshot;
  const pendingCalendarSync = options.pending ?? null;
  const adapter = {
    saveTask: vi.fn(async () => undefined),
    saveTasksBatch: vi.fn(async () => undefined),
    deleteTask: vi.fn(async () => undefined),
    deleteTasksBatch: vi.fn(async () => undefined),
  };
  const setPendingCalendarSync = vi.fn();
  const setGoogleSyncBusy = vi.fn();
  const setGoogleAuthConnected = vi.fn();
  const setGoogleUserEmail = vi.fn();
  const setGoogleCalendars = vi.fn();
  const setErrorMessage = vi.fn();

  const entityCrudPorts: EntityCrudPorts = {
    snapshotRef: { current: snapshot },
    fallbackSnapshot: () => snapshot,
    enqueueStoreMutation: async (task) => task(),
    nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
    recordOutboxOps: vi.fn(async () => undefined),
    reloadFromAdapter: vi.fn(async () => undefined),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    deviceId: 'dev-1',
    allocateNextLogicalCounter: vi.fn(() => 1),
    nowIsoUtc: () => TS,
    generateId: () => 'generated-id',
  };

  const deps: TaskCalendarActionsDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef: { current: snapshot },
    deviceId: 'dev-1',
    nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => TS,
    recordOutboxOps: vi.fn(async () => undefined),
    reloadFromAdapter: vi.fn(async () => undefined),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    entityCrudPorts,
    adapterRef: { current: adapter },
    snapshot,
    pendingCalendarSync,
    setPendingCalendarSync,
    setGoogleSyncBusy,
    setGoogleAuthConnected,
    setGoogleUserEmail,
    setGoogleCalendars,
    setErrorMessage,
  };

  return {
    deps,
    adapter,
    entityCrudPorts,
    setPendingCalendarSync,
    setGoogleSyncBusy,
    setGoogleAuthConnected,
    setGoogleUserEmail,
    setGoogleCalendars,
    setErrorMessage,
  };
}

function hookFor(deps: TaskCalendarActionsDeps) {
  return renderHook(() => useTaskCalendarActions(deps)).result;
}

const firstCallArg = (mock: { mock: { calls: unknown[][] } }) =>
  mock.mock.calls[0][0] as Record<string, unknown>;

beforeEach(() => {
  vi.clearAllMocks();
  getGoogleCalendarAccessToken.mockReturnValue(null);
  getCurrentGoogleCalendarUser.mockReturnValue(null);
  listWritableGoogleCalendars.mockResolvedValue([{ id: 'cal-1', summary: 'Work' }]);
  resolveGoogleCalendarClientId.mockReturnValue('');
  shouldTrySilentGoogleCalendarAuth.mockReturnValue(false);
  pushTasksToGoogleCalendar.mockResolvedValue({
    createdCount: 1,
    failedCount: 0,
    authExpired: false,
  });
  copyTextWithFallback.mockResolvedValue('clipboard');
  isAppRouteEnabled.mockReturnValue(true);
  getBrowserOnlineStatus.mockReturnValue(true);
  getEffectiveOnlineStatus.mockReturnValue(true);
});

describe('exportTasksToCalendar — delivery routing', () => {
  it('exportTasksToCalendar does nothing when the workspace is not loaded', async () => {
    const harness = makeHarness({ snapshot: null });
    const result = hookFor(harness.deps);

    expect(await result.current.exportTasksToCalendar([makeTask()])).toBe(0);
    expect(harness.setPendingCalendarSync).not.toHaveBeenCalled();
    expect(downloadOfflineIcsForTasksAction).not.toHaveBeenCalled();
  });

  it('refuses a chore list with no usable due date', async () => {
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    expect(await result.current.exportTasksToCalendar([makeTask({ dueDateIso: '' })])).toBe(0);
    expect(harness.deps.notify).toHaveBeenCalledWith(
      'Selected task(s) have no due date. Add a due date first.'
    );
    expect(downloadOfflineIcsForTasksAction).not.toHaveBeenCalled();
  });

  it('queues a dated chore for Google Calendar when online', async () => {
    const harness = makeHarness({ snapshot: snapshotWith({ deliveryMode: 'google_calendar' }) });
    const result = hookFor(harness.deps);

    expect(await result.current.exportTasksToCalendar([makeTask()], 'nestbox')).toBe(1);
    expect(harness.setPendingCalendarSync).toHaveBeenCalledWith({
      tasks: [expect.objectContaining({ id: 'task-1' })],
      filenameHint: 'nestbox',
    });
    expect(downloadOfflineIcsForTasksAction).not.toHaveBeenCalled();
  });

  it('downloads the .ics and shows the keeper sentence when the switch blocks a Google sync', async () => {
    getEffectiveOnlineStatus.mockReturnValue(false);
    const harness = makeHarness({ snapshot: snapshotWith({ deliveryMode: 'google_calendar' }) });
    const result = hookFor(harness.deps);

    expect(await result.current.exportTasksToCalendar([makeTask()], 'nestbox')).toBe(7);
    expect(harness.setPendingCalendarSync).not.toHaveBeenCalled();
    expect(downloadOfflineIcsForTasksAction.mock.calls[0][3]).toMatchObject({
      fallbackPrefix: 'Turn off Manual Offline Mode to sync Calendar.',
    });
    expect(harness.setErrorMessage).toHaveBeenCalledWith(
      'Turn off Manual Offline Mode to sync Calendar.'
    );
  });

  it('downloads the .ics instead of queueing when the device is offline', async () => {
    getBrowserOnlineStatus.mockReturnValue(false);
    getEffectiveOnlineStatus.mockReturnValue(false);
    const harness = makeHarness({ snapshot: snapshotWith({ deliveryMode: 'google_calendar' }) });
    const result = hookFor(harness.deps);

    expect(await result.current.exportTasksToCalendar([makeTask()])).toBe(7);
    expect(harness.setPendingCalendarSync).not.toHaveBeenCalled();
    expect(firstCallArg(downloadOfflineIcsForTasksAction).useExternalShare).toBeUndefined();
    expect(downloadOfflineIcsForTasksAction.mock.calls[0][3]).toMatchObject({
      fallbackPrefix: 'Device is offline —',
    });
  });

  it('falls back to the download when the calendar module is hidden', async () => {
    isAppRouteEnabled.mockReturnValue(false);
    const harness = makeHarness({ snapshot: snapshotWith({ deliveryMode: 'google_calendar' }) });
    const result = hookFor(harness.deps);

    expect(await result.current.exportTasksToCalendar([makeTask()])).toBe(7);
    expect(harness.setPendingCalendarSync).not.toHaveBeenCalled();
    expect(downloadOfflineIcsForTasksAction).toHaveBeenCalledTimes(1);
  });

  it('asks for the share sheet in the external-app mode', async () => {
    const harness = makeHarness({ snapshot: snapshotWith({ deliveryMode: 'external_app_or_ics' }) });
    const result = hookFor(harness.deps);

    expect(await result.current.exportTasksToCalendar([makeTask()])).toBe(7);
    expect(downloadOfflineIcsForTasksAction.mock.calls[0][3]).toMatchObject({
      useExternalShare: true,
    });
  });

  it('downloads a plain file in the default offline mode', async () => {
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    expect(await result.current.exportTasksToCalendar([makeTask()])).toBe(7);
    expect(downloadOfflineIcsForTasksAction.mock.calls[0][3]).toBeUndefined();
  });
});

describe('connectGoogleCalendar — every connection answer', () => {
  it('asks for a client id when the build ships none', async () => {
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    let connected = true;
    await act(async () => {
      connected = await result.current.connectGoogleCalendar();
    });

    expect(connected).toBe(false);
    expect(harness.setErrorMessage).toHaveBeenCalledWith(
      expect.stringContaining('This build ships no Google OAuth Client ID')
    );
    expect(startGoogleCalendarOAuthRedirect).not.toHaveBeenCalled();
    expect(harness.setGoogleSyncBusy).toHaveBeenLastCalledWith(false);
  });

  it('keeps the page and says there is no connection when Connect is pressed offline (NETWORK-GAIN-LOSS-1-A)', async () => {
    getBrowserOnlineStatus.mockReturnValue(false);
    getEffectiveOnlineStatus.mockReturnValue(false);
    resolveGoogleCalendarClientId.mockReturnValue('client-123');
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    let connected = true;
    await act(async () => {
      connected = await result.current.connectGoogleCalendar();
    });

    expect(connected).toBe(false);
    expect(startGoogleCalendarOAuthRedirect).not.toHaveBeenCalled();
    expect(harness.setErrorMessage).toHaveBeenCalledWith(
      'No connection. Reconnect, then press Connect to try again.'
    );
  });

  it('turns a raw failed-to-fetch error while listing calendars into the plain connection sentence (NETWORK-GAIN-LOSS-1-A)', async () => {
    getGoogleCalendarAccessToken.mockReturnValue('token-1');
    listWritableGoogleCalendars.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.connectGoogleCalendar();
    });

    expect(harness.setErrorMessage).toHaveBeenCalledWith(
      'No connection. Reconnect, then press Connect to try again.'
    );
  });

  it('starts the redirect and asks for a silent retry when the tab already consented', async () => {
    resolveGoogleCalendarClientId.mockReturnValue('client-123');
    shouldTrySilentGoogleCalendarAuth.mockReturnValue(true);
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.connectGoogleCalendar();
    });

    expect(startGoogleCalendarOAuthRedirect).toHaveBeenCalledWith('client-123', {
      prompt: 'none',
    });
  });

  it('starts the redirect without the silent hint on a first consent', async () => {
    resolveGoogleCalendarClientId.mockReturnValue('client-123');
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.connectGoogleCalendar();
    });

    expect(startGoogleCalendarOAuthRedirect).toHaveBeenCalledWith('client-123', {});
  });

  it('finishes a connection with a pasted token and lists the calendars', async () => {
    getGoogleCalendarAccessToken.mockReturnValue('token-1');
    getCurrentGoogleCalendarUser.mockReturnValue({ email: 'kim@example.com' });
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    let connected = false;
    await act(async () => {
      connected = await result.current.connectGoogleCalendar();
    });

    expect(connected).toBe(true);
    expect(harness.setGoogleAuthConnected).toHaveBeenCalledWith(true);
    expect(harness.setGoogleUserEmail).toHaveBeenCalledWith('kim@example.com');
    expect(harness.setGoogleCalendars).toHaveBeenCalledWith([{ id: 'cal-1', summary: 'Work' }]);
    expect(harness.deps.notify).toHaveBeenCalledWith('Connected Google Calendar (kim@example.com).');
  });

  it('names the account generically when the token has no user profile', async () => {
    getGoogleCalendarAccessToken.mockReturnValue('token-1');
    getCurrentGoogleCalendarUser.mockReturnValue(null);
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.connectGoogleCalendar();
    });

    expect(harness.setGoogleUserEmail).toHaveBeenCalledWith('Google Account');
  });

  it('reports a failed connection without leaving the busy flag on', async () => {
    getGoogleCalendarAccessToken.mockReturnValue('token-1');
    listWritableGoogleCalendars.mockRejectedValueOnce(new Error('quota exceeded'));
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    let connected = true;
    await act(async () => {
      connected = await result.current.connectGoogleCalendar();
    });

    expect(connected).toBe(false);
    expect(harness.setErrorMessage).toHaveBeenCalledWith(
      'Could not connect to Google Calendar. Allow pop-ups for this app and check your connection, then try again.'
    );
    expect(harness.setErrorMessage).not.toHaveBeenCalledWith(
      expect.stringContaining('quota exceeded')
    );
    expect(harness.setGoogleSyncBusy).toHaveBeenLastCalledWith(false);
  });
});

describe('disconnect and refresh', () => {
  it('clears every Google field on sign-out', async () => {
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.disconnectGoogleCalendar();
    });

    expect(signOutGoogleCalendar).toHaveBeenCalledTimes(1);
    expect(harness.setGoogleAuthConnected).toHaveBeenCalledWith(false);
    expect(harness.setGoogleUserEmail).toHaveBeenCalledWith(null);
    expect(harness.setGoogleCalendars).toHaveBeenCalledWith([]);
    expect(harness.deps.notify).toHaveBeenCalledWith('Signed out of Google Calendar.');
  });

  it('marks the account disconnected when no token is left to refresh with', async () => {
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.refreshGoogleCalendars();
    });

    expect(harness.setGoogleAuthConnected).toHaveBeenCalledWith(false);
    expect(harness.setGoogleSyncBusy).not.toHaveBeenCalled();
    expect(listWritableGoogleCalendars).not.toHaveBeenCalled();
  });

  it('says Calendar sync waits while offline and makes no list call', async () => {
    getEffectiveOnlineStatus.mockReturnValueOnce(false);
    getGoogleCalendarAccessToken.mockReturnValue('token-1');
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.refreshGoogleCalendars();
    });

    expect(listWritableGoogleCalendars).not.toHaveBeenCalled();
    expect(harness.setGoogleSyncBusy).not.toHaveBeenCalled();
    expect(harness.setErrorMessage).toHaveBeenCalledWith(
      'Turn off Manual Offline Mode to sync Calendar.'
    );
  });

  it('drops the connection when the calendar list cannot be fetched', async () => {
    getGoogleCalendarAccessToken.mockReturnValue('token-1');
    listWritableGoogleCalendars.mockRejectedValueOnce(new Error('revoked'));
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.refreshGoogleCalendars();
    });

    expect(harness.setGoogleAuthConnected).toHaveBeenCalledWith(false);
    expect(harness.setGoogleSyncBusy).toHaveBeenLastCalledWith(false);
  });
});

describe('confirmGoogleCalendarSync — queued events', () => {
  const queued = { tasks: [makeTask()], filenameHint: 'nestbox' };

  it('does nothing without a queued sync', async () => {
    const harness = makeHarness({ snapshot: snapshotWith({ deliveryMode: 'google_calendar' }) });
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.confirmGoogleCalendarSync();
    });

    expect(pushTasksToGoogleCalendar).not.toHaveBeenCalled();
    expect(downloadOfflineIcsForTasksAction).not.toHaveBeenCalled();
    expect(harness.setPendingCalendarSync).not.toHaveBeenCalled();
  });

  it('saves the queued events to Google Calendar', async () => {
    getGoogleCalendarAccessToken.mockReturnValue('token-1');
    const harness = makeHarness({
      snapshot: snapshotWith({ deliveryMode: 'google_calendar', googleCalendarName: 'Work' }),
      pending: queued,
    });
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.confirmGoogleCalendarSync();
    });

    expect(pushTasksToGoogleCalendar).toHaveBeenCalledTimes(1);
    expect(harness.setPendingCalendarSync).toHaveBeenCalledWith(null);
    expect(harness.deps.notify).toHaveBeenCalledWith('Added 1 event to Work.');
    expect(harness.setGoogleSyncBusy).toHaveBeenLastCalledWith(false);
  });

  it('falls back to the .ics download when the Google session is gone', async () => {
    getGoogleCalendarAccessToken.mockReturnValue(null);
    const harness = makeHarness({
      snapshot: snapshotWith({ deliveryMode: 'google_calendar' }),
      pending: queued,
    });
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.confirmGoogleCalendarSync();
    });

    expect(pushTasksToGoogleCalendar).not.toHaveBeenCalled();
    expect(harness.setPendingCalendarSync).toHaveBeenCalledWith(null);
    expect(downloadOfflineIcsForTasksAction.mock.calls[0][3]).toMatchObject({
      fallbackPrefix: 'Google session unavailable —',
    });
  });

  it('falls back to the .ics download when the device is offline or the switch blocks the sync', async () => {
    getGoogleCalendarAccessToken.mockReturnValue('token-1');
    getBrowserOnlineStatus.mockReturnValue(false);
    getEffectiveOnlineStatus.mockReturnValue(false);
    const offline = makeHarness({
      snapshot: snapshotWith({ deliveryMode: 'google_calendar' }),
      pending: queued,
    });
    const offlineResult = hookFor(offline.deps);

    await act(async () => {
      await offlineResult.current.confirmGoogleCalendarSync();
    });

    expect(downloadOfflineIcsForTasksAction.mock.calls[0][3]).toMatchObject({
      fallbackPrefix: 'Device is offline —',
    });
    expect(offline.setErrorMessage).not.toHaveBeenCalled();
    expect(offline.setGoogleSyncBusy).not.toHaveBeenCalled();

    getBrowserOnlineStatus.mockReturnValue(true);
    const blocked = makeHarness({
      snapshot: snapshotWith({ deliveryMode: 'google_calendar' }),
      pending: queued,
    });
    const blockedResult = hookFor(blocked.deps);

    await act(async () => {
      await blockedResult.current.confirmGoogleCalendarSync();
    });

    expect(pushTasksToGoogleCalendar).not.toHaveBeenCalled();
    expect(blocked.setErrorMessage).toHaveBeenCalledWith(
      'Turn off Manual Offline Mode to sync Calendar.'
    );
    expect(downloadOfflineIcsForTasksAction.mock.calls[1][3]).toMatchObject({
      fallbackPrefix: 'Turn off Manual Offline Mode to sync Calendar.',
    });
  });

  it('drops the connection when Google reports an expired session', async () => {
    getGoogleCalendarAccessToken.mockReturnValue('token-1');
    pushTasksToGoogleCalendar.mockResolvedValueOnce({
      createdCount: 0,
      failedCount: 1,
      authExpired: true,
    });
    const harness = makeHarness({
      snapshot: snapshotWith({ deliveryMode: 'google_calendar' }),
      pending: queued,
    });
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.confirmGoogleCalendarSync();
    });

    expect(harness.setGoogleAuthConnected).toHaveBeenCalledWith(false);
    expect(downloadOfflineIcsForTasksAction.mock.calls[0][3]).toMatchObject({
      fallbackPrefix: 'Could not reach Google Calendar —',
    });
  });

  it('saves the rest offline when Google only writes some of the events', async () => {
    getGoogleCalendarAccessToken.mockReturnValue('token-1');
    pushTasksToGoogleCalendar.mockResolvedValueOnce({
      createdCount: 2,
      failedCount: 1,
      authExpired: false,
    });
    const harness = makeHarness({
      snapshot: snapshotWith({ deliveryMode: 'google_calendar' }),
      pending: queued,
    });
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.confirmGoogleCalendarSync();
    });

    expect(downloadOfflineIcsForTasksAction.mock.calls[0][3]).toMatchObject({
      fallbackPrefix: expect.stringContaining('Added 2 to Google Calendar'),
    });
  });

  it('falls back to the .ics download when the sync call throws', async () => {
    getGoogleCalendarAccessToken.mockReturnValue('token-1');
    pushTasksToGoogleCalendar.mockRejectedValueOnce(new Error('network down'));
    const harness = makeHarness({
      snapshot: snapshotWith({ deliveryMode: 'google_calendar' }),
      pending: queued,
    });
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.confirmGoogleCalendarSync();
    });

    expect(harness.setPendingCalendarSync).toHaveBeenCalledWith(null);
    expect(downloadOfflineIcsForTasksAction.mock.calls[0][3]).toMatchObject({
      fallbackPrefix: 'Could not reach Google Calendar —',
    });
    expect(harness.setGoogleSyncBusy).toHaveBeenLastCalledWith(false);
  });
});

describe('pending sync fallback and cancel', () => {
  it('sends the queued chores to the share sheet on a manual fallback', () => {
    const harness = makeHarness({ pending: { tasks: [makeTask()], filenameHint: 'nestbox' } });
    const result = hookFor(harness.deps);

    result.current.fallbackPendingCalendarSyncToIcs();

    expect(harness.setPendingCalendarSync).toHaveBeenCalledWith(null);
    expect(downloadOfflineIcsForTasksAction.mock.calls[0][3]).toMatchObject({
      useExternalShare: true,
    });
  });

  it('does nothing on a fallback with no queued chores', () => {
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    result.current.fallbackPendingCalendarSyncToIcs();

    expect(harness.setPendingCalendarSync).not.toHaveBeenCalled();
    expect(downloadOfflineIcsForTasksAction).not.toHaveBeenCalled();
  });

  it('clears the queued chores on cancel', () => {
    const harness = makeHarness({ pending: { tasks: [makeTask()] } });
    const result = hookFor(harness.deps);

    result.current.cancelPendingCalendarSync();

    expect(harness.setPendingCalendarSync).toHaveBeenCalledWith(null);
  });
});

describe('copyTaskAppLink', () => {
  it('reports a copied link', async () => {
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.copyTaskAppLink(makeTask());
    });

    expect(copyTextWithFallback).toHaveBeenCalledWith(expect.stringContaining('taskId=task-1'));
    expect(harness.deps.notify).toHaveBeenCalledWith('Copied direct app task link to clipboard.');
  });

  it('shows the link when the browser has no clipboard', async () => {
    copyTextWithFallback.mockResolvedValueOnce('unsupported');
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.copyTaskAppLink(makeTask());
    });

    expect(harness.deps.notify).toHaveBeenCalledWith(expect.stringContaining('App task link: '));
  });

  it('copies nothing when the app has no base URL', async () => {
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    let pending: Promise<void> = Promise.resolve();
    vi.stubGlobal('window', undefined);
    try {
      pending = result.current.copyTaskAppLink(makeTask());
    } finally {
      vi.unstubAllGlobals();
    }
    await act(async () => {
      await pending;
    });

    expect(copyTextWithFallback).not.toHaveBeenCalled();
    expect(harness.deps.notify).not.toHaveBeenCalled();
  });
});

describe('task writes through the hook', () => {
  it('ticks a chore off and records the field diff', async () => {
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    let ok = false;
    await act(async () => {
      ok = await result.current.toggleTaskCompleted(makeTask());
    });

    expect(ok).toBe(true);
    expect(firstCallArg(harness.adapter.saveTask)).toMatchObject({ completed: true, _rev: 2 });
    expect(harness.deps.recordOutboxOps).toHaveBeenCalledTimes(1);
    expect(harness.deps.reloadFromAdapter).toHaveBeenCalledTimes(1);
  });

  it('completeTask through the hook returns false and reports when the write fails', async () => {
    const harness = makeHarness();
    harness.adapter.saveTask.mockRejectedValueOnce(new Error('disk full'));
    const result = hookFor(harness.deps);

    let ok = true;
    await act(async () => {
      ok = await result.current.toggleTaskCompleted(makeTask());
    });

    expect(ok).toBe(false);
    expect(harness.deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'update task completion',
      expect.any(Error)
    );
  });

  it('clears the start date and keeps the due date when the reschedule input is empty', async () => {
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.rescheduleTask(makeTask({ startDateIso: '2026-11-30' }), {
        startDateIso: '  ',
        dueDateIso: '  ',
      });
    });

    expect(firstCallArg(harness.adapter.saveTask)).toMatchObject({
      startDateIso: '',
      dueDateIso: '2026-12-01',
    });
  });

  it('rescheduleTask through the hook returns false and reports when the write fails', async () => {
    const harness = makeHarness();
    harness.adapter.saveTask.mockRejectedValueOnce(new Error('read only'));
    const result = hookFor(harness.deps);

    let ok = true;
    await act(async () => {
      ok = await result.current.rescheduleTask(makeTask(), { dueDateIso: '2026-12-09' });
    });

    expect(ok).toBe(false);
    expect(harness.deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'reschedule task',
      expect.any(Error)
    );
  });

  it('returns 0 for escalation with no snapshot to read', async () => {
    const harness = makeHarness({ snapshot: null });
    const result = hookFor(harness.deps);

    let escalated = -1;
    await act(async () => {
      escalated = await result.current.applySmartTaskEscalations();
    });

    expect(escalated).toBe(0);
    expect(harness.adapter.saveTasksBatch).not.toHaveBeenCalled();
  });

  it('returns 0 without a batch write when no chore needs escalation', async () => {
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    let escalated = -1;
    await act(async () => {
      escalated = await result.current.applySmartTaskEscalations([
        makeTask({ category: 'Care', dueDateIso: '2099-01-01', priority: 'Normal' }),
      ]);
    });

    expect(escalated).toBe(0);
    expect(harness.adapter.saveTasksBatch).not.toHaveBeenCalled();
    expect(harness.deps.notify).not.toHaveBeenCalled();
  });

  it('escalation through the hook returns 0 and reports when the batch write fails', async () => {
    const harness = makeHarness();
    harness.adapter.saveTasksBatch.mockRejectedValueOnce(new Error('batch refused'));
    const result = hookFor(harness.deps);

    let escalated = -1;
    await act(async () => {
      escalated = await result.current.applySmartTaskEscalations([
        makeTask({ category: 'Nestbox', dueDateIso: '2026-01-01', priority: 'Normal' }),
      ]);
    });

    expect(escalated).toBe(0);
    expect(harness.deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'escalate tasks',
      expect.any(Error)
    );
  });

  it('deletes a chore through the shared CRUD helper', async () => {
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.deleteTask('task-1');
    });

    expect(harness.adapter.deleteTask).toHaveBeenCalledWith('task-1');
    expect(harness.entityCrudPorts.recordOutboxOps).toHaveBeenCalledTimes(1);
  });

  it('deletes many chores in one batch, one outbox batch and one reload', async () => {
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.deleteTasks(['task-1', 'task-2', 'task-1']);
    });

    expect(harness.adapter.deleteTasksBatch).toHaveBeenCalledTimes(1);
    expect(harness.adapter.deleteTasksBatch).toHaveBeenCalledWith(['task-1', 'task-2']);
    expect(harness.adapter.deleteTask).not.toHaveBeenCalled();
    expect(harness.entityCrudPorts.recordOutboxOps).toHaveBeenCalledTimes(1);
    expect(harness.entityCrudPorts.reloadFromAdapter).toHaveBeenCalledTimes(1);
  });

  it('does nothing for an empty bulk delete and reports a refused one', async () => {
    const harness = makeHarness();
    harness.adapter.deleteTasksBatch.mockRejectedValueOnce(new Error('locked'));
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.deleteTasks([]);
    });
    expect(harness.adapter.deleteTasksBatch).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.deleteTasks(['task-1', 'task-2']);
    });
    expect(harness.entityCrudPorts.reportPersistenceFailure).toHaveBeenCalledWith(
      'delete tasks',
      expect.any(Error)
    );
    expect(harness.entityCrudPorts.recordOutboxOps).not.toHaveBeenCalled();
    expect(harness.entityCrudPorts.reloadFromAdapter).not.toHaveBeenCalled();
  });

  it('reports a refused delete without hiding it', async () => {
    const harness = makeHarness();
    harness.adapter.deleteTask.mockRejectedValueOnce(new Error('locked'));
    const result = hookFor(harness.deps);

    await act(async () => {
      await result.current.deleteTask('task-1');
    });

    expect(harness.entityCrudPorts.reportPersistenceFailure).toHaveBeenCalledWith(
      'delete task',
      expect.any(Error)
    );
  });

  it('exposes every task and calendar action', () => {
    const harness = makeHarness();
    const result = hookFor(harness.deps);

    expect(Object.keys(result.current).sort()).toEqual([
      'applySmartTaskEscalations',
      'cancelPendingCalendarSync',
      'confirmGoogleCalendarSync',
      'connectGoogleCalendar',
      'copyTaskAppLink',
      'deleteTask',
      'deleteTasks',
      'disconnectGoogleCalendar',
      'downloadOfflineIcsForTasks',
      'exportTasksToCalendar',
      'fallbackPendingCalendarSyncToIcs',
      'refreshGoogleCalendars',
      'rescheduleTask',
      'toggleTaskCompleted',
    ]);
  });
});
