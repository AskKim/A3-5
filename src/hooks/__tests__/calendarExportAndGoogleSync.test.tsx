// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A chore added to the calendar has three possible destinations — a downloaded
 * .ics file, the system calendar app, or the breeder's Google Calendar — and each one has to say
 * plainly what happened, especially when the phone was offline or Google stopped answering.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Calendar export delivery modes and Google Calendar sync in `useWorkspaceStore` (this file).
 *
 * `exportTasksToCalendar` forks on `deliveryMode` and on the browser online status: Google mode
 * queues a confirmation, everything else writes a file or hands it to another app, and Google mode
 * offline immediately degrades to a device-offline file. `confirmGoogleCalendarSync` forks again on
 * the missing session token, on a push that partially saved, on a push that saved nothing, and on a
 * push that threw. Each branch ends in a different sentence shown to the breeder, and a wrong one
 * leaves them believing events reached a calendar that never received them.
 *
 * The Google client is mocked as a module because the store imports it dynamically at call time,
 * and the file actions are mocked because jsdom has neither a download nor a share sheet.
 */

import 'fake-indexeddb/auto';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_CALENDAR_SYNC_SETTINGS,
  type CalendarSyncSettings,
  type WorkspaceTask,
} from '../../domain/models';
import type {
  GoogleCalendarOption,
  GoogleCalendarUser,
} from '../../app/pedigreeCalendarClient';
import { makeEmptySnapshot, makeSettings } from '../../domain/__tests__/testFixtures';
import { setManualOfflineMode, resetConnectivityStateForTests } from '../../storage/storageProtection';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

const TS = '2026-01-15T12:00:00.000Z';

/** Controllable Google Calendar client; only the entry points these actions reach are replaced. */
const google = vi.hoisted(() => ({
  signIn: vi.fn(),
  list: vi.fn(),
  signOut: vi.fn(),
  token: vi.fn(),
  push: vi.fn(),
  startRedirect: vi.fn(),
  consumeCallback: vi.fn(),
  currentUser: vi.fn(),
  resolveClientId: vi.fn((value?: string) => (value || '').trim()),
  shouldTrySilent: vi.fn(() => false),
}));

vi.mock('../../app/pedigreeCalendarClient', () => ({
  configureGoogleCalendarClient: () => {},
  startGoogleCalendarOAuthRedirect: (clientId: string, options?: unknown) =>
    google.startRedirect(clientId, options),
  resolveGoogleCalendarClientId: (value?: string) => google.resolveClientId(value),
  shouldTrySilentGoogleCalendarAuth: () => google.shouldTrySilent(),
  consumeGoogleCalendarOAuthCallback: () => google.consumeCallback(),
  listWritableGoogleCalendars: (accessToken: string) => google.list(accessToken),
  signOutGoogleCalendar: () => google.signOut(),
  getGoogleCalendarAccessToken: () => google.token(),
  pushTasksToGoogleCalendar: (params: unknown) => google.push(params),
  getCurrentGoogleCalendarUser: () => google.currentUser(),
}));

/** Download and share side effects, both of which jsdom cannot perform. */
const files = vi.hoisted(() => ({
  download: vi.fn(),
  share: vi.fn(),
}));

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadTextFile: (...args: unknown[]) => files.download(...args),
    shareTextFileOrDownload: (...args: unknown[]) => files.share(...args),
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
    ...overrides,
  };
}

const calendar = (overrides: Partial<CalendarSyncSettings> = {}): CalendarSyncSettings => ({
  ...DEFAULT_CALENDAR_SYNC_SETTINGS,
  ...overrides,
});

const connectedUser: GoogleCalendarUser = {
  email: 'breeder@example.com',
  displayName: 'Meadowbrook',
};
const writeableCalendar: GoogleCalendarOption = {
  id: 'primary',
  summary: 'Primary Google Calendar',
  primary: true,
  timeZone: 'America/Chicago',
};

const mountedViews: Array<{ unmount: () => void }> = [];

afterEach(async () => {
  resetConnectivityStateForTests();
  google.signIn.mockReset();
  google.list.mockReset();
  google.signOut.mockReset();
  google.token.mockReset();
  google.push.mockReset();
  google.startRedirect.mockReset();
  google.consumeCallback.mockReset();
  google.currentUser.mockReset();
  files.download.mockReset();
  files.share.mockReset();
  await act(async () => {
    for (const view of mountedViews.splice(0)) view.unmount();
  });
});

async function bootStore(calendarSync: Partial<CalendarSyncSettings> = {}) {
  const adapter = createMemoryStorageAdapter(
    makeEmptySnapshot({
      settings: makeSettings({
        workspaceName: 'Meadowbrook Rabbitry',
        calendarSync: calendar(calendarSync),
      }),
    })
  );
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  mountedViews.push(view);
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  return view;
}

describe('Calendar export delivery modes', () => {
  it('reports chores with no due date instead of exporting nothing', async () => {
    files.download.mockResolvedValue(undefined);
    const view = await bootStore({ deliveryMode: 'offline_ics' });

    let returned = -1;
    await act(async () => {
      returned = await view.result.current.exportTasksToCalendar([
        makeTask('a', { dueDateIso: '' }),
        makeTask('b', { dueDateIso: 'next tuesday' }),
      ]);
    });

    expect(returned).toBe(0);
    expect(files.download).not.toHaveBeenCalled();
    expect(view.result.current.statusMessage).toBe(
      'Selected task(s) have no due date. Add a due date first.'
    );
  });

  it('downloads an .ics for offline delivery and names the alarm', async () => {
    files.download.mockResolvedValue(undefined);
    const view = await bootStore({ deliveryMode: 'offline_ics' });

    let returned = -1;
    await act(async () => {
      returned = await view.result.current.exportTasksToCalendar([
        makeTask('a'),
        makeTask('b', { dueDateIso: '2026-12-02' }),
        makeTask('undated', { dueDateIso: '' }),
      ]);
    });

    expect(returned).toBe(2);
    expect(files.download).toHaveBeenCalledTimes(1);
    const [filename, content, mime] = files.download.mock.calls[0];
    expect(String(filename)).toContain('.ics');
    expect(String(content)).toContain('BEGIN:VCALENDAR');
    expect(String(content)).toContain('Chore a');
    expect(mime).toBe('text/calendar');
    expect(String(content)).not.toContain('Chore undated');
    expect(view.result.current.statusMessage).toBe(
      'Downloaded 2 calendar events (.ICS) with an alarm. The alarm rings only once you import the file or connect Google Calendar.'
    );
  });

  it('drops the alarm wording when alarms are turned off', async () => {
    files.download.mockResolvedValue(undefined);
    const view = await bootStore({ deliveryMode: 'offline_ics', alarmEnabled: false });

    await act(async () => {
      await view.result.current.exportTasksToCalendar([makeTask('a')]);
    });

    expect(view.result.current.statusMessage).toBe('Downloaded 1 calendar event (.ICS).');
  });

  it('queues a Google sync while online instead of writing a file', async () => {
    const view = await bootStore({ deliveryMode: 'google_calendar' });

    let returned = -1;
    await act(async () => {
      returned = await view.result.current.exportTasksToCalendar(
        [makeTask('a'), makeTask('b'), makeTask('undated', { dueDateIso: '' })],
        'Barn Chores'
      );
    });

    expect(returned).toBe(2);
    expect(files.download).not.toHaveBeenCalled();
    const pending = view.result.current.pendingCalendarSync;
    expect(pending?.tasks.map((t) => t.id)).toEqual(['a', 'b']);
    expect(pending?.filenameHint).toBe('Barn Chores');
  });

  it('downloads an .ics with the keeper sentence when Manual Offline Mode blocks a Google sync', async () => {
    files.download.mockResolvedValue(undefined);
    setManualOfflineMode(true);
    const view = await bootStore({ deliveryMode: 'google_calendar' });

    let returned = -1;
    await act(async () => {
      returned = await view.result.current.exportTasksToCalendar(
        [makeTask('a'), makeTask('b')],
        'Barn Chores'
      );
    });

    expect(returned).toBe(2);
    expect(view.result.current.pendingCalendarSync).toBeNull();
    expect(files.download).toHaveBeenCalledTimes(1);
    expect(view.result.current.statusMessage).toBe(
      'Turn off Manual Offline Mode to sync Calendar. Downloaded 2 calendar events (.ICS) with an alarm. The alarm rings only once you import the file or connect Google Calendar.'
    );
  });

  it('falls back to a device-offline .ics when the browser is offline', async () => {
    files.download.mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    try {
      const view = await bootStore({ deliveryMode: 'google_calendar' });

      await act(async () => {
        await view.result.current.exportTasksToCalendar([makeTask('a'), makeTask('b')]);
      });

      expect(view.result.current.pendingCalendarSync).toBeNull();
      expect(files.download).toHaveBeenCalledTimes(1);
      expect(view.result.current.statusMessage).toBe(
        'Device is offline — Downloaded 2 calendar events (.ICS) with an alarm. The alarm rings only once you import the file or connect Google Calendar.'
      );
    } finally {
      Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    }
  });

  it('hands the file to the system calendar for external-app delivery', async () => {
    files.share.mockResolvedValue('shared');
    const view = await bootStore({ deliveryMode: 'external_app_or_ics' });

    await act(async () => {
      await view.result.current.exportTasksToCalendar([makeTask('a'), makeTask('b')]);
    });
    await waitFor(() =>
      expect(view.result.current.statusMessage).toBe(
        'Opened external calendar handoff for 2 events.'
      )
    );
    expect(files.share).toHaveBeenCalledTimes(1);
    expect(files.download).not.toHaveBeenCalled();
  });

  it('says so when the share sheet was dismissed', async () => {
    files.share.mockResolvedValue('cancelled');
    const view = await bootStore({ deliveryMode: 'external_app_or_ics' });

    await act(async () => {
      await view.result.current.exportTasksToCalendar([makeTask('a')]);
    });

    await waitFor(() => expect(view.result.current.statusMessage).toBe('Calendar share canceled.'));
  });

  it('reports a saved file when the share fell back to a download', async () => {
    files.share.mockResolvedValue('downloaded');
    const view = await bootStore({ deliveryMode: 'external_app_or_ics' });

    await act(async () => {
      await view.result.current.exportTasksToCalendar([makeTask('a'), makeTask('b')]);
    });

    await waitFor(() =>
      expect(view.result.current.statusMessage).toBe(
        'Saved 2 events (.ICS) — open file to add to Outlook, Apple, or system calendar.'
      )
    );
  });
});

describe('Google Calendar connection', () => {
  beforeEach(() => {
    google.consumeCallback.mockResolvedValue({ handled: false });
  });

  it('connects, lists the writable calendars and stops the busy flag', async () => {
    google.token.mockReturnValue('token-1');
    google.currentUser.mockReturnValue(connectedUser);
    google.list.mockResolvedValue([writeableCalendar]);
    const view = await bootStore();

    let returned = false;
    await act(async () => {
      returned = await view.result.current.connectGoogleCalendar();
    });

    expect(returned).toBe(true);
    expect(google.list).toHaveBeenCalledWith('token-1');
    expect(view.result.current.googleAuthConnected).toBe(true);
    expect(view.result.current.googleUserEmail).toBe('breeder@example.com');
    expect(view.result.current.googleCalendars).toHaveLength(1);
    expect(view.result.current.googleSyncBusy).toBe(false);
    expect(view.result.current.statusMessage).toBe(
      'Connected Google Calendar (breeder@example.com).'
    );
  });

  it('starts the no-Firebase redirect for the owner client ID without claiming a connection', async () => {
    google.token.mockReturnValue(null);
    google.startRedirect.mockResolvedValue(undefined);
    const view = await bootStore();

    let returned = true;
    await act(async () => {
      returned = await view.result.current.connectGoogleCalendar('client-123.apps.googleusercontent.com');
    });

    expect(google.startRedirect).toHaveBeenCalledWith('client-123.apps.googleusercontent.com', {});
    expect(google.list).not.toHaveBeenCalled();
    expect(returned).toBe(false);
    expect(view.result.current.googleAuthConnected).toBe(false);
    expect(view.result.current.googleSyncBusy).toBe(false);
  });

  it('asks for a client ID or token instead of failing silently', async () => {
    google.token.mockReturnValue(null);
    const view = await bootStore();

    await act(async () => {
      await view.result.current.connectGoogleCalendar();
    });

    expect(google.startRedirect).not.toHaveBeenCalled();
    expect(view.result.current.errorMessage).toBe(
      'This build ships no Google OAuth Client ID. Enter one below (self-hosted builds), or paste an access token.'
    );
  });

  it('reports a refused redirect without claiming a connection', async () => {
    google.token.mockReturnValue(null);
    google.startRedirect.mockRejectedValue(new Error('popup blocked'));
    const view = await bootStore();

    await act(async () => {
      await view.result.current.connectGoogleCalendar('client-123');
    });

    expect(view.result.current.googleAuthConnected).toBe(false);
    expect(view.result.current.googleSyncBusy).toBe(false);
    expect(view.result.current.errorMessage).toBe(
      'Could not connect to Google Calendar. Allow pop-ups for this app and check your connection, then try again.'
    );
    expect(view.result.current.errorMessage).not.toContain('popup blocked');
  });

  it('reports a rejected pasted token as an expired session and clears the connected panel', async () => {
    google.token.mockReturnValue('expired-token');
    google.currentUser.mockReturnValue(connectedUser);
    google.list.mockRejectedValueOnce(new Error('GOOGLE_AUTH_EXPIRED'));
    const view = await bootStore();

    let returned = true;
    await act(async () => {
      returned = await view.result.current.connectGoogleCalendar();
    });

    expect(returned).toBe(false);
    expect(view.result.current.googleAuthConnected).toBe(false);
    expect(view.result.current.googleUserEmail).toBeNull();
    expect(view.result.current.googleCalendars).toEqual([]);
    expect(view.result.current.errorMessage).toBe(
      'The Google session expired; reconnect or paste a fresh access token.'
    );
    expect(view.result.current.googleSyncBusy).toBe(false);
  });

  it('names the account fallback when Google returns no email', async () => {
    google.token.mockReturnValue('token-1');
    google.currentUser.mockReturnValue({ email: '', displayName: 'Barn Tablet' });
    google.list.mockResolvedValue([]);
    const view = await bootStore();

    await act(async () => {
      await view.result.current.connectGoogleCalendar();
    });

    expect(view.result.current.googleUserEmail).toBe('Barn Tablet');
    expect(view.result.current.statusMessage).toBe('Connected Google Calendar.');
  });

  it('signs out and clears the calendars it had listed', async () => {
    google.token.mockReturnValue('token-1');
    google.currentUser.mockReturnValue(connectedUser);
    google.list.mockResolvedValue([writeableCalendar]);
    google.signOut.mockResolvedValue(undefined);
    const view = await bootStore();
    await act(async () => {
      await view.result.current.connectGoogleCalendar();
    });

    await act(async () => {
      await view.result.current.disconnectGoogleCalendar();
    });

    expect(google.signOut).toHaveBeenCalledTimes(1);
    expect(view.result.current.googleAuthConnected).toBe(false);
    expect(view.result.current.googleUserEmail).toBeNull();
    expect(view.result.current.googleCalendars).toEqual([]);
    expect(view.result.current.statusMessage).toBe('Signed out of Google Calendar.');
  });

  it('stops claiming a connection when the session token is gone', async () => {
    google.token.mockReturnValue(null);
    const view = await bootStore();

    await act(async () => {
      await view.result.current.refreshGoogleCalendars();
    });

    expect(google.list).not.toHaveBeenCalled();
    expect(view.result.current.googleAuthConnected).toBe(false);
    expect(view.result.current.googleSyncBusy).toBe(false);
  });

  it('refreshes the calendar list and drops the connection when listing fails', async () => {
    google.token.mockReturnValue('token-1');
    google.list.mockRejectedValue(new Error('401'));
    const view = await bootStore();

    await act(async () => {
      await view.result.current.refreshGoogleCalendars();
    });

    expect(view.result.current.googleCalendars).toEqual([]);
    expect(view.result.current.googleAuthConnected).toBe(false);
    expect(view.result.current.googleSyncBusy).toBe(false);
  });

  it('finishes a redirected sign-in on startup in google_calendar mode', async () => {
    google.consumeCallback.mockResolvedValue({ handled: true, user: connectedUser });
    const view = await bootStore({ deliveryMode: 'google_calendar' });

    await waitFor(() => expect(google.consumeCallback).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(view.result.current.googleAuthConnected).toBe(true));
    expect(view.result.current.googleUserEmail).toBe('breeder@example.com');
  });
});

describe('Confirming a Google Calendar sync', () => {
  it('sends the queued chores and confirms by calendar name', async () => {
    google.token.mockReturnValue('token-1');
    google.push.mockResolvedValue({ createdCount: 2, failedCount: 0, authExpired: false });
    const view = await bootStore({
      deliveryMode: 'google_calendar',
      googleCalendarName: 'Barn Calendar',
    });
    await act(async () => {
      await view.result.current.exportTasksToCalendar([makeTask('a'), makeTask('b')], 'Barn Chores');
    });

    await act(async () => {
      await view.result.current.confirmGoogleCalendarSync();
    });

    expect(google.push).toHaveBeenCalledTimes(1);
    const params = google.push.mock.calls[0][0] as {
      accessToken: string;
      calendarId: string;
      workspaceName: string;
      tasks: WorkspaceTask[];
      config: CalendarSyncSettings;
      context: { appBaseUrl: string };
    };
    expect(params.accessToken).toBe('token-1');
    expect(params.calendarId).toBe('primary');
    expect(params.workspaceName).toBe('Meadowbrook Rabbitry');
    expect(params.tasks.map((t) => t.id)).toEqual(['a', 'b']);
    expect(params.config.deliveryMode).toBe('google_calendar');
    expect(params.context.appBaseUrl).toContain('http');
    expect(view.result.current.pendingCalendarSync).toBeNull();
    expect(view.result.current.googleSyncBusy).toBe(false);
    expect(view.result.current.statusMessage).toBe('Added 2 events to Barn Calendar.');
  });

  it('splits the message when only some events saved', async () => {
    files.download.mockResolvedValue(undefined);
    google.token.mockReturnValue('token-1');
    google.push.mockResolvedValue({ createdCount: 1, failedCount: 1, authExpired: false });
    const view = await bootStore({ deliveryMode: 'google_calendar' });
    await act(async () => {
      await view.result.current.exportTasksToCalendar([makeTask('a'), makeTask('b')]);
    });

    await act(async () => {
      await view.result.current.confirmGoogleCalendarSync();
    });

    expect(view.result.current.pendingCalendarSync).toBeNull();
    expect(files.download).toHaveBeenCalledTimes(1);
    expect(view.result.current.statusMessage).toBe(
      'Added 1 to Google Calendar; saved offline .ICS fallback for remaining Downloaded 2 calendar events (.ICS) with an alarm. The alarm rings only once you import the file or connect Google Calendar.'
    );
  });

  it('falls back to .ics when nothing could be saved', async () => {
    files.download.mockResolvedValue(undefined);
    google.token.mockReturnValue('token-1');
    google.push.mockResolvedValue({ createdCount: 0, failedCount: 2, authExpired: false });
    const view = await bootStore({ deliveryMode: 'google_calendar' });
    await act(async () => {
      await view.result.current.exportTasksToCalendar([makeTask('a'), makeTask('b')]);
    });

    await act(async () => {
      await view.result.current.confirmGoogleCalendarSync();
    });

    expect(view.result.current.statusMessage).toBe(
      'Could not reach Google Calendar — Downloaded 2 calendar events (.ICS) with an alarm. The alarm rings only once you import the file or connect Google Calendar.'
    );
  });

  it('falls back to .ics and drops the expired session when the push throws', async () => {
    files.download.mockResolvedValue(undefined);
    google.token.mockReturnValue('token-1');
    google.push.mockRejectedValue(new Error('network down'));
    const view = await bootStore({ deliveryMode: 'google_calendar' });
    await act(async () => {
      await view.result.current.exportTasksToCalendar([makeTask('a')]);
    });

    await act(async () => {
      await view.result.current.confirmGoogleCalendarSync();
    });

    expect(view.result.current.pendingCalendarSync).toBeNull();
    expect(view.result.current.googleSyncBusy).toBe(false);
    expect(view.result.current.statusMessage).toBe(
      'Could not reach Google Calendar — Downloaded 1 calendar event (.ICS) with an alarm. The alarm rings only once you import the file or connect Google Calendar.'
    );
  });

  it('stops trusting the connection when Google reports the token expired', async () => {
    google.token.mockReturnValue('token-1');
    google.signIn.mockResolvedValue({ user: connectedUser, accessToken: 'token-1' });
    google.list.mockResolvedValue([writeableCalendar]);
    google.push.mockResolvedValue({ createdCount: 1, failedCount: 0, authExpired: true });
    const view = await bootStore({ deliveryMode: 'google_calendar' });
    await act(async () => {
      await view.result.current.connectGoogleCalendar();
    });
    await act(async () => {
      await view.result.current.exportTasksToCalendar([makeTask('a')]);
    });

    await act(async () => {
      await view.result.current.confirmGoogleCalendarSync();
    });

    expect(view.result.current.googleAuthConnected).toBe(false);
    expect(view.result.current.statusMessage).toBe('Added 1 event to Primary Google Calendar.');
  });

  it('writes an .ics when the session vanished before confirming', async () => {
    files.download.mockResolvedValue(undefined);
    const view = await bootStore({ deliveryMode: 'google_calendar' });
    await act(async () => {
      await view.result.current.exportTasksToCalendar([makeTask('a')]);
    });
    google.token.mockReturnValue(null);

    await act(async () => {
      await view.result.current.confirmGoogleCalendarSync();
    });

    expect(google.push).not.toHaveBeenCalled();
    expect(view.result.current.pendingCalendarSync).toBeNull();
    expect(view.result.current.statusMessage).toBe(
      'Google session unavailable — Downloaded 1 calendar event (.ICS) with an alarm. The alarm rings only once you import the file or connect Google Calendar.'
    );
  });

  it('re-shares the queued chores when the breeder picks the external app instead', async () => {
    files.share.mockResolvedValue('shared');
    const view = await bootStore({ deliveryMode: 'google_calendar' });
    await act(async () => {
      await view.result.current.exportTasksToCalendar([makeTask('a'), makeTask('b')]);
    });

    await act(async () => {
      view.result.current.fallbackPendingCalendarSyncToIcs();
    });

    expect(view.result.current.pendingCalendarSync).toBeNull();
    await waitFor(() => expect(files.share).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(view.result.current.statusMessage).toBe(
        'Opened external calendar handoff for 2 events.'
      )
    );
  });

  it('cancels the queued sync without writing anything', async () => {
    const view = await bootStore({ deliveryMode: 'google_calendar' });
    await act(async () => {
      await view.result.current.exportTasksToCalendar([makeTask('a')]);
    });

    act(() => view.result.current.cancelPendingCalendarSync());

    expect(view.result.current.pendingCalendarSync).toBeNull();
    expect(files.download).not.toHaveBeenCalled();
    expect(files.share).not.toHaveBeenCalled();
  });
});
