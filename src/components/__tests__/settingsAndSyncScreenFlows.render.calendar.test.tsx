// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * SettingsAndSyncScreen calendar connection flows.
 */

import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_CALENDAR_SYNC_SETTINGS, type WorkspaceSnapshot } from '../../domain/models';
import type { GoogleCalendarEventSummary } from '@app/pedigreeCalendarClient';
import { resetSandboxModuleOverridesCache, setSandboxModuleOverride } from '../../app/moduleHiderIds';
import {
  googleState,
  hasShippedGoogleCalendarClientId,
  openSection,
  renderScreen,
  setupSettingsAndSyncTestHooks,
  snapshotWith,
  snapshotWithGoogleCalendar,
  waitForPortSettled,
} from './settingsAndSyncScreenFlows.render.helper';

// Every icon in this screen is decorative (aria-hidden SVG paths) and the flows assert text, roles
// and classes, never the icon artwork. Present in each split file so the runner keeps the suite in
// the isolated jsdom project, as the single original file was.
vi.mock('lucide-react', async () => {
  const { createDecorativeIconMock } = await import('./support/lucideIconMock');
  return createDecorativeIconMock();
});

setupSettingsAndSyncTestHooks();

describe('SettingsAndSyncScreen calendar connection', () => {
  it('CALENDAR-OUTGOING-WORDS-1: says the calendar works both ways and the alarm rings after import or Google Calendar connection', () => {
    renderScreen();
    openSection('Calendar');

    expect(screen.getByText('Two-way')).toBeTruthy();
    expect(
      screen.getByText(
        /The app can read events from Google Calendar and send calendar events with alarms out\. The alarm rings only once you import the file or connect Google Calendar\./
      )
    ).toBeTruthy();
    expect(screen.queryByText('Outgoing')).toBeNull();
    expect(screen.queryByText(/Outgoing only:/)).toBeNull();
    expect(screen.getByLabelText('Calendar event with an alarm')).toBeTruthy();
    expect(screen.queryByText(/Include alarm notifications/)).toBeNull();
  });

  it('switches the delivery mode and alarm lead times silently', () => {
    const { onUpdateSettings } = renderScreen();
    openSection('Calendar');

    fireEvent.click(
      screen.getByRole('radio', { name: /External \/ Desktop Calendar App/ })
    );
    expect(onUpdateSettings.mock.calls[0][0]).toMatchObject({
      calendarSync: expect.objectContaining({ deliveryMode: 'external_app_or_ics' }),
    });
    expect(onUpdateSettings.mock.calls[0][1]).toEqual({ silent: true });

    fireEvent.click(screen.getByLabelText('15 minutes before'));
    const lastPatch = onUpdateSettings.mock.calls.at(-1)?.[0] as {
      calendarSync: { alarmMinutesBeforeList: number[] };
    };
    expect(lastPatch.calendarSync.alarmMinutesBeforeList).toContain(15);
  });

  it('counts and exports open dated tasks even when their linked animal is archived', () => {
    const base = snapshotWith();
    const archived = base.animals.find((animal) => animal.archived === true)!;
    const template = base.tasks[0]!;
    const activeTask = {
      ...template,
      id: 'active-dated',
      dueDateIso: '2099-01-02',
      linkedAnimalId: '',
      linkedAnimalName: '',
      completed: false,
    };
    const archivedLinkedTask = {
      ...template,
      id: 'archived-linked-dated',
      dueDateIso: '2099-01-03',
      linkedAnimalId: archived.id,
      linkedAnimalName: archived.name,
      completed: false,
    };
    const onExportTasksToCalendar = vi.fn(() => 1);
    renderScreen({
      snapshot: { ...base, tasks: [activeTask, archivedLinkedTask] },
      onExportTasksToCalendar,
    });
    openSection('Calendar');

    expect(screen.getByText('2 open dated tasks available')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Export 2 Open Tasks (.ICS)' }));
    expect(onExportTasksToCalendar).toHaveBeenCalledWith(
      [activeTask, archivedLinkedTask],
      'open-pedigree-tasks'
    );
  });

  it('refuses a task export while no open dated tasks exist', () => {
    const onExportTasksToCalendar = vi.fn(() => 0);
    const snapshot = snapshotWith();
    const undated: WorkspaceSnapshot = {
      ...snapshot,
      tasks: snapshot.tasks.map((task) => ({ ...task, completed: true })),
    };
    renderScreen({ snapshot: undated, onExportTasksToCalendar });
    openSection('Calendar');

    expect(
      (screen.getByRole('button', { name: /Export 0 Open Tasks \(\.ICS\)/ }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it('CALENDAR-EMPTY-STATE-1 explains why no dated chores are available and what to do next', () => {
    const onExportTasksToCalendar = vi.fn(() => 0);
    const snapshot = snapshotWith();
    const undated: WorkspaceSnapshot = {
      ...snapshot,
      tasks: snapshot.tasks.map((task) => ({ ...task, dueDateIso: '', completed: false })),
    };
    renderScreen({ snapshot: undated, onExportTasksToCalendar });
    openSection('Calendar');

    expect(
      screen.getByText(
        'No open task has a date yet, so add a date to a task in Tasks, then come back to export the calendar.'
      )
    ).toBeTruthy();
    expect(screen.queryByText('0 open dated tasks available')).toBeNull();
    expect(
      (screen.getByRole('button', { name: 'Export 0 Open Tasks (.ICS)' }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it('keeps calendar import but hides the task-only controls when tasks is hidden', () => {
    setSandboxModuleOverride('tasks', 'hidden');
    resetSandboxModuleOverridesCache();
    renderScreen({ onExportTasksToCalendar: vi.fn() });
    openSection('Calendar');

    expect(screen.getByText('Calendar import — incoming')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Review a calendar file/ })).toBeTruthy();
    expect(screen.queryByText(/open dated tasks? available/)).toBeNull();
    expect(screen.queryByRole('button', { name: /Export .*Open Tasks/ })).toBeNull();
    expect(screen.queryByLabelText('Automatically send newly added tasks to calendar')).toBeNull();
    expect(screen.queryByText('Task Naming Conventions')).toBeNull();
  });

  it('opens Calendar & Alarms with the Google Calendar path first, then manual .ics upload and sample', () => {
    renderScreen();
    openSection('Calendar');

    const radios = screen
      .getAllByRole('radio')
      .filter((radio) => radio.getAttribute('name') === 'calendar-delivery-mode') as HTMLInputElement[];
    expect(radios[0].getAttribute('name')).toBe('calendar-delivery-mode');
    expect(radios[0].checked).toBe(true);
    expect(radios[0].closest('label')?.textContent).toContain('Google Calendar Web Links + .ICS Fallback');

    const googleHeading = screen.getByText('Google Calendar — connect and fetch');
    const connect = screen.getByRole('button', { name: 'Connect Google Calendar' });
    const incomingHeading = screen.getByText('Calendar import — incoming');
    const manualHeading = screen.getByText('Use a calendar file (.ics/.cal)');
    const manualCopy = screen.getByText(/open Google Calendar settings → Export/);
    const reviewFile = screen.getByRole('button', { name: /Review a calendar file/ });
    const sampleButton = screen.getByRole('button', { name: 'Load the sample calendar' });

    const follows = (first: Node, second: Node) =>
      Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(follows(googleHeading, connect)).toBe(true);
    expect(follows(googleHeading, incomingHeading)).toBe(true);
    expect(follows(incomingHeading, manualHeading)).toBe(true);
    expect(follows(manualHeading, manualCopy)).toBe(true);
    expect(follows(manualCopy, reviewFile)).toBe(true);
    expect(follows(reviewFile, sampleButton)).toBe(true);
  });

  it('shows the short Google client notice only when no client ID ships', () => {
    renderScreen();
    openSection('Calendar');

    const googleHeading = screen.getByText('Google Calendar — connect and fetch');
    const notice = screen.getByRole('note');
    const connect = screen.getByRole('button', { name: 'Connect Google Calendar' });
    const follows = (first: Node, second: Node) =>
      Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(googleHeading.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(follows(notice, connect)).toBe(true);
    expect(notice.textContent).toContain(
      'This copy needs your Google client ID before Google sign-in will work.'
    );
    expect(notice.textContent).toContain(
      'Paste it below to connect. The rest of the app works without it.'
    );
    expect(screen.queryByText(/Google sign-in is not ready yet/)).toBeNull();
    expect(screen.queryByText(/Connecting may not finish/)).toBeNull();
    cleanup();

    vi.mocked(hasShippedGoogleCalendarClientId).mockReturnValue(true);
    try {
      renderScreen();
      openSection('Calendar');
      expect(screen.queryByRole('note')).toBeNull();
      expect(screen.getByText('This build ships its own Google client — press Connect.')).toBeTruthy();
    } finally {
      vi.mocked(hasShippedGoogleCalendarClientId).mockReturnValue(false);
    }
  });

  it('keeps Connect disabled without a client id, then forwards the configured one', async () => {
    const onConnectGoogleCalendar = vi.fn(async () => true);
    const base = snapshotWith();
    const withoutClient = {
      ...base,
      settings: {
        ...base.settings,
        calendarSync: {
          ...DEFAULT_CALENDAR_SYNC_SETTINGS,
          deliveryMode: 'google_calendar' as const,
          googleCalendarOAuthClientId: '',
        },
      },
    };
    const first = renderScreen({ snapshot: withoutClient, onConnectGoogleCalendar });
    openSection('Calendar');
    expect(
      (screen.getByRole('button', { name: 'Connect Google Calendar' }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(first.onUpdateSettings).not.toHaveBeenCalled();
    cleanup();

    const configured = {
      ...base,
      settings: {
        ...base.settings,
        calendarSync: {
          ...DEFAULT_CALENDAR_SYNC_SETTINGS,
          deliveryMode: 'google_calendar' as const,
          googleCalendarOAuthClientId: '1234-abcd.apps.googleusercontent.com',
        },
      },
    };
    renderScreen({ snapshot: configured, onConnectGoogleCalendar });
    openSection('Calendar');

    const connect = screen.getByRole('button', { name: 'Connect Google Calendar' });
    expect((connect as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(connect);
    await waitFor(() =>
      expect(onConnectGoogleCalendar).toHaveBeenCalledWith('1234-abcd.apps.googleusercontent.com')
    );
  });

  it('accepts a pasted access token and connects with it', async () => {
    const onConnectGoogleCalendar = vi.fn(async () => true);
    renderScreen({
      snapshot: snapshotWithGoogleCalendar(),
      onConnectGoogleCalendar,
    });
    openSection('Calendar');

    const tokenButton = screen.getByRole('button', { name: 'Use access token' });
    expect((tokenButton as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(screen.getByLabelText('Google access token'), {
      target: { value: 'ya29.short-lived' },
    });
    await waitFor(() =>
      expect(
        (screen.getByRole('button', { name: 'Use access token' }) as HTMLButtonElement).disabled
      ).toBe(false)
    );
    fireEvent.click(screen.getByRole('button', { name: 'Use access token' }));

    await waitFor(() => expect(googleState.setToken).toHaveBeenCalledWith('ya29.short-lived'));
    expect(onConnectGoogleCalendar).toHaveBeenCalled();
  });

  it('asks for a connection before reading events, then explains an expired session', async () => {
    renderScreen({
      snapshot: snapshotWithGoogleCalendar(),
      googleAuthConnected: true,
      googleUserEmail: 'owner@example.com',
    });
    openSection('Calendar');

    expect(screen.getByText('Connected as owner@example.com')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fetch next 14 days' }));
    await waitFor(() =>
      expect(screen.getByText('Connect Google Calendar first.')).toBeTruthy()
    );

    googleState.token = 'ya29.live';
    googleState.fetchEvents.mockRejectedValueOnce(new Error('GOOGLE_AUTH_EXPIRED'));
    fireEvent.click(screen.getByRole('button', { name: 'Fetch next 14 days' }));
    await waitFor(() =>
      expect(
        screen.getByText('The Google session expired; reconnect or paste a fresh access token.')
      ).toBeTruthy()
    );
  });

  it('lists the fetched events and lets the owner sign out or refresh', async () => {
    const onDisconnectGoogleCalendar = vi.fn(async () => {});
    const onRefreshGoogleCalendars = vi.fn(async () => {});
    googleState.token = 'ya29.live';
    googleState.fetchEvents.mockResolvedValue([
      {
        id: 'evt-1',
        summary: 'Palpation check',
        startIso: '2026-12-04T09:30:00Z',
        allDay: false,
      } as GoogleCalendarEventSummary,
    ]);
    renderScreen({
      snapshot: snapshotWithGoogleCalendar(),
      googleAuthConnected: true,
      onDisconnectGoogleCalendar,
      onRefreshGoogleCalendars,
    });
    openSection('Calendar');

    const fetchCalls = googleState.fetchEvents.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: 'Fetch next 14 days' }));
    // The fetch is the read the list waits for; the row is read after it has been called.
    await waitFor(() => expect(googleState.fetchEvents.mock.calls.length).toBe(fetchCalls + 1));
    await waitFor(() => expect(screen.getByText('Palpation check')).toBeTruthy());
    expect(screen.getByText('2026-12-04 09:30')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => expect(onRefreshGoogleCalendars).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(onDisconnectGoogleCalendar).toHaveBeenCalledTimes(1));
  });

  it('reviews the fetched Google entries in the calendar-import dialog', async () => {
    googleState.token = 'ya29.live';
    googleState.fetchEvents.mockResolvedValue([
      {
        id: 'evt-1',
        summary: 'Palpation check',
        startIso: '2026-12-04T09:30:00Z',
        allDay: false,
      } as GoogleCalendarEventSummary,
    ]);
    renderScreen({
      snapshot: snapshotWithGoogleCalendar(),
      googleAuthConnected: true,
    });
    openSection('Calendar');

    fireEvent.click(screen.getByRole('button', { name: 'Fetch next 14 days' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Review these entries/ })).toBeTruthy()
    );
    fireEvent.click(screen.getByRole('button', { name: /Review these entries/ }));
    const dialog = screen.getByRole('dialog', { name: 'Import from a calendar file' });
    // The fetched entry arrives as a review row; with no pairing rows the plain summary says what
    // was read and why the title stayed skipped.
    expect(dialog.textContent).toContain('Read 1 entry in Google Calendar — no breeding pairings ready.');
    expect(dialog.textContent).toContain('1 title is not a pairing');
    fireEvent.click(screen.getByLabelText(/Show every calendar entry/));
    expect(dialog.textContent).toContain('Palpation check');
  });

  it('downloads every Google Calendar event as an .ics and opens the import review without a file', async () => {
    googleState.token = 'ya29.live';
    googleState.fetchAllData.mockResolvedValue({
      calendars: [{ id: 'primary', summary: 'Personal', primary: true }],
      events: [
        {
          id: 'evt-1',
          calendarId: 'primary',
          calendarSummary: 'Personal',
          summary: 'Palpation check',
          allDay: false,
          startDateTime: '2026-12-04T09:30:00Z',
          endDateTime: '2026-12-04T10:00:00Z',
        },
      ],
    });
    renderScreen({
      snapshot: snapshotWithGoogleCalendar(),
      googleAuthConnected: true,
    });
    openSection('Calendar');

    const shareCalls = googleState.shareFile.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: 'Download my Google Calendar (.ics)' }));
    await waitForPortSettled(googleState.shareFile, shareCalls);
    const call = googleState.shareFile.mock.calls[shareCalls][0] as {
      filename: string;
      content: string;
    };
    expect(call.filename).toBe('google-calendar.ics');
    expect(call.content).toContain('BEGIN:VCALENDAR');
    expect(call.content).toContain('UID:evt-1@primary');
    expect(call.content).toContain('DTSTART:20261204T093000Z');
    expect(screen.getByText('Saved 1 Google Calendar event as an .ics file.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Import from Google Calendar…' }));
    await waitFor(() =>
      expect(screen.getByRole('dialog', { name: 'Import from a calendar file' })).toBeTruthy()
    );
    expect(googleState.fetchAllData).toHaveBeenCalledTimes(2);
  });

  it('writes the picked Google calendar id and name', () => {
    const { onUpdateSettings } = renderScreen({
      googleAuthConnected: true,
      googleCalendars: [
        { id: 'primary', summary: 'Personal', primary: true },
        { id: 'chores', summary: 'Chores', primary: false },
      ],
      snapshot: snapshotWithGoogleCalendar(),
    });
    openSection('Calendar');

    fireEvent.change(screen.getByLabelText('Target Google Calendar'), {
      target: { value: 'chores' },
    });
    expect(onUpdateSettings.mock.calls.at(-1)?.[0]).toMatchObject({
      calendarSync: { googleCalendarId: 'chores', googleCalendarName: 'Chores' },
    });
  });

  it('opens the custom species editor from the species section', () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Jump to Species & Defaults' }));

    fireEvent.click(screen.getByRole('button', { name: 'Add Livestock' }));
    expect(screen.getByRole('dialog', { name: 'Add Livestock Species' })).toBeTruthy();
  });

  it('opens the built-in About dialog when the shell offers no route', () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'About' }));

    expect(screen.getByRole('dialog', { name: 'The Free Pedigree Project' })).toBeTruthy();
  });
});
