// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behavioural paths for CalendarSection: OAuth/API inputs, calendar import settings and modal
 * close, task naming toggles, alarm settings, connected calendar controls and export actions.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CalendarSection } from '../settings-sync/CalendarSection';
import { DEFAULT_CALENDAR_IMPORT_SETTINGS } from '../../domain/calendarImportSettings';
import { DEFAULT_CALENDAR_SYNC_SETTINGS } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const snapshot = makeEmptySnapshot({
  speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
  animals: [makeAnimal('a1', { name: 'Maple', species: 'Rabbit' })],
});

function baseProps(
  overrides: Partial<ComponentProps<typeof CalendarSection>> = {}
): ComponentProps<typeof CalendarSection> {
  return {
    activeSpeciesName: 'Rabbit',
    applyGoogleTokenDraft: vi.fn(),
    baseId: 'settings',
    calendarImport: { ...DEFAULT_CALENDAR_IMPORT_SETTINGS, titlesHaveNoSpeciesCode: true },
    calendarImportEvents: undefined,
    calendarImportNotice: '',
    calendarImportOpen: false,
    calendarImportSample: undefined,
    calendarSync: { ...DEFAULT_CALENDAR_SYNC_SETTINGS },
    connectGoogleCalendarNow: vi.fn(),
    deleteCalendarTask: vi.fn(),
    deleteCalendarTasks: vi.fn(),
    downloadGoogleCalendarIcs: vi.fn(),
    googleAuthConnected: false,
    googleCalendarNotice: null,
    googleCalendars: [],
    googleEvents: [],
    googleEventsBusy: false,
    googleEventsError: null,
    googleSyncBusy: false,
    googleTokenDraft: '',
    googleUserEmail: null,
    importGoogleCalendarEvents: vi.fn(),
    onDisconnectGoogleCalendar: vi.fn(),
    onCreateCalendarBreedings: vi.fn(),
    onCreateCalendarTasks: vi.fn(),
    onExportTasksToCalendar: vi.fn(),
    onRefreshGoogleCalendars: vi.fn(),
    onUpdateSettings: vi.fn(),
    openCalendarImport: vi.fn(),
    openDatedTasks: [],
    readUpcomingGoogleEvents: vi.fn(),
    reviewGoogleCalendarEvents: vi.fn(),
    selectedAlarmOffsets: [15],
    setCalendarImportEvents: vi.fn(),
    setCalendarImportOpen: vi.fn(),
    setCalendarImportSample: vi.fn(),
    setGoogleTokenDraft: vi.fn(),
    shippedGoogleClientId: false,
    snapshot,
    speciesProfiles: snapshot.speciesProfiles,
    startSampleCalendarImport: vi.fn(),
    subunitOpen: {
      top_overview: false,
      identity: false,
      species_standards: false,
      appearance: false,
      calendar: true,
      storage_memory: false,
      backup_install_shortcuts: false,
    },
    toggleAlarmOffset: vi.fn(),
    toggleSubunit: vi.fn(),
    updateCalendarImport: vi.fn(),
    updateCalendarSync: vi.fn(),
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('CalendarSection paths', () => {
  it('toggles the section and wires OAuth, import settings, sample and file open callbacks', () => {
    const props = baseProps({ googleTokenDraft: 'ya29.test' });
    render(<CalendarSection {...props} />);

    fireEvent.click(screen.getByRole('button', { name: /Calendar Integration & Task Alarms/ }));
    expect(props.toggleSubunit).toHaveBeenCalledWith('calendar');

    fireEvent.change(screen.getByLabelText('Google OAuth Client ID (Web application)'), {
      target: { value: 'client-id' },
    });
    expect(props.updateCalendarSync).toHaveBeenCalledWith({
      googleCalendarOAuthClientId: 'client-id',
    });

    fireEvent.change(screen.getByLabelText('Entries name animals by'), {
      target: { value: 'tattoo' },
    });
    expect(props.updateCalendarImport).toHaveBeenCalledWith({ identifierField: 'tattoo' });

    fireEvent.change(screen.getByLabelText('Pairing order'), { target: { value: 'sire-first' } });
    expect(props.updateCalendarImport).toHaveBeenCalledWith({ pairOrder: 'sire-first' });

    fireEvent.click(screen.getByLabelText(/My calendar titles have no species code/));
    expect(props.updateCalendarImport).toHaveBeenCalledWith({ titlesHaveNoSpeciesCode: false });

    fireEvent.change(screen.getByLabelText('Species for titles without a code'), {
      target: { value: 'Rabbit' },
    });
    expect(props.updateCalendarImport).toHaveBeenCalledWith({ defaultSpeciesName: 'Rabbit' });

    fireEvent.click(screen.getByRole('button', { name: /Review a calendar file/ }));
    expect(props.openCalendarImport).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Load the sample calendar' }));
    expect(props.startSampleCalendarImport).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText('Google access token'), {
      target: { value: 'ya29.changed' },
    });
    expect(props.setGoogleTokenDraft).toHaveBeenCalledWith('ya29.changed');
    fireEvent.click(screen.getByRole('button', { name: 'Use access token' }));
    expect(props.applyGoogleTokenDraft).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByPlaceholderText('apps.googleusercontent.com'), {
      target: { value: 'abc' },
    });
    expect(props.updateCalendarSync).toHaveBeenCalledWith({
      googleCalendarOAuthClientId: 'abc',
    });
  });

  it('shows the shipped-client message and lets Connect run without a typed client id', () => {
    const props = baseProps({ shippedGoogleClientId: true });
    render(<CalendarSection {...props} />);
    expect(screen.getByText('This build ships its own Google client — press Connect.')).toBeTruthy();
    const connect = screen.getByRole('button', { name: 'Connect Google Calendar' });
    expect(connect).toHaveProperty('disabled', false);
    fireEvent.click(connect);
    expect(props.connectGoogleCalendarNow).toHaveBeenCalledWith(undefined);
  });

  it('wires connected account, calendar picker, event preview and Google actions', () => {
    const props = baseProps({
      googleAuthConnected: true,
      googleUserEmail: null,
      googleCalendars: [
        { id: 'primary', summary: 'Primary', primary: true },
        { id: 'cal-2', summary: 'Farm', primary: false },
      ],
      googleEvents: [
        {
          id: 'ev-1',
          summary: 'All day event',
          startIso: '2026-12-01',
          endIso: '2026-12-02',
          allDay: true,
        },
        {
          id: 'ev-2',
          summary: 'Timed event',
          startIso: '2026-12-01T09:30:00Z',
          endIso: '2026-12-01T10:00:00Z',
          allDay: false,
        },
      ],
      googleCalendarNotice: 'Saved 2 Google Calendar events as an .ics file.',
      googleEventsError: 'Could not read Google Calendar.',
    });
    render(<CalendarSection {...props} />);

    expect(screen.getByText('Connected to Google Calendar')).toBeTruthy();
    expect(screen.getByText('All day event')).toBeTruthy();
    expect(screen.getByText('2026-12-01')).toBeTruthy();
    expect(screen.getByText('2026-12-01 09:30')).toBeTruthy();
    expect(screen.getByText('Saved 2 Google Calendar events as an .ics file.')).toBeTruthy();
    expect(screen.getByText('Could not read Google Calendar.')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Target Google Calendar'), {
      target: { value: 'cal-2' },
    });
    expect(props.updateCalendarSync).toHaveBeenCalledWith({
      googleCalendarId: 'cal-2',
      googleCalendarName: 'Farm',
    });

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(props.onRefreshGoogleCalendars).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(props.onDisconnectGoogleCalendar).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Download my Google Calendar/ }));
    expect(props.downloadGoogleCalendarIcs).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Import from Google Calendar/ }));
    expect(props.importGoogleCalendarEvents).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Fetch next 14 days' }));
    expect(props.readUpcomingGoogleEvents).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Review these entries/ }));
    expect(props.reviewGoogleCalendarEvents).toHaveBeenCalled();
  });

  it('wires task dispatch, naming, reminder and alarm controls and export tasks', () => {
    const props = baseProps({
      openDatedTasks: [
        {
          id: 't1',
          species: 'Rabbit',
          title: 'Clean',
          category: 'Nestbox',
          priority: 'Normal',
          startDateIso: '',
          dueDateIso: '2026-12-01',
          linkedAnimalId: '',
          linkedAnimalName: '',
          linkedBreedingId: '',
          completed: false,
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    });
    render(<CalendarSection {...props} />);

    fireEvent.click(screen.getByLabelText(/Automatically send newly added tasks to calendar/));
    expect(props.updateCalendarSync).toHaveBeenCalledWith({ autoAddNewTasks: true });
    fireEvent.click(
      screen.getByLabelText('Include tasks auto-generated from new breeding events')
    );
    expect(props.updateCalendarSync).toHaveBeenCalledWith({ includeBreedingTasks: false });
    fireEvent.click(screen.getByLabelText('Include manually created tasks'));
    expect(props.updateCalendarSync).toHaveBeenCalledWith({ includeManualTasks: false });

    fireEvent.change(screen.getByLabelText('Scheduled local time on due date'), {
      target: { value: '07:30' },
    });
    expect(props.updateCalendarSync).toHaveBeenCalledWith({ reminderTimeLocal: '07:30' });
    fireEvent.change(screen.getByLabelText('Scheduled local time on due date'), {
      target: { value: '' },
    });
    expect(props.updateCalendarSync).toHaveBeenCalledWith({ reminderTimeLocal: '08:00' });
    fireEvent.click(screen.getByLabelText('Calendar event with an alarm'));
    expect(props.updateCalendarSync).toHaveBeenCalledWith({ alarmEnabled: false });

    const leadGroup = screen.getByRole('group', {
      name: 'Alarm lead times before scheduled task',
    });
    const leadCheckboxes = within(leadGroup).getAllByRole('checkbox');
    fireEvent.click(leadCheckboxes[0]);
    expect(props.toggleAlarmOffset).toHaveBeenCalled();

    fireEvent.click(
      screen.getByLabelText('Include animal name in titles (uncheck to show ID only)')
    );
    expect(props.updateCalendarSync).toHaveBeenCalledWith({ includeAnimalName: false });
    fireEvent.click(screen.getByLabelText('Include configured species / herd prefix'));
    expect(props.updateCalendarSync).toHaveBeenCalledWith({ includeAnimalPrefix: false });

    fireEvent.click(screen.getByRole('button', { name: /Export 1 Open Tasks/ }));
    expect(props.onExportTasksToCalendar).toHaveBeenCalledWith(props.openDatedTasks, 'open-pedigree-tasks');
  });

  it('closes an open calendar import modal and clears its seed and events', () => {
    const props = baseProps({ calendarImportOpen: true });
    render(<CalendarSection {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(props.setCalendarImportOpen).toHaveBeenCalledWith(false);
    expect(props.setCalendarImportSample).toHaveBeenCalledWith(undefined);
    expect(props.setCalendarImportEvents).toHaveBeenCalledWith(undefined);
  });

  it('renders the preview fallbacks for missing species, no animal name and no prefix', () => {
    const noNameNoPrefix = baseProps({
      activeSpeciesName: '',
      calendarSync: {
        ...DEFAULT_CALENDAR_SYNC_SETTINGS,
        includeAnimalName: false,
        includeAnimalPrefix: false,
      },
    });
    render(<CalendarSection {...noNameNoPrefix} />);
    expect(document.body.textContent).toContain('NZR-102');
    expect(document.body.textContent).toContain('NZR-051');
    cleanup();

    render(
      <CalendarSection
        {...baseProps({
          activeSpeciesName: 'Rabbit',
          calendarSync: {
            ...DEFAULT_CALENDAR_SYNC_SETTINGS,
            includeAnimalName: true,
            includeAnimalPrefix: true,
          },
        })}
      />
    );
    expect(document.body.textContent).toContain('Rabbit');
  });
});
