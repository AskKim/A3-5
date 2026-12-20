// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The full Google Calendar read — every calendar, every page, repeating entries expanded — checked with mocked Google answers and no sign-in.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Covers `listGoogleCalendars` and `fetchAllGoogleCalendarData` in `googleCalendarClient`:
 * nextPageToken loops on both endpoints, singleEvents expansion, timed/all-day mapping, time zones,
 * cancelled and malformed rows, optional time bounds, and auth/API errors.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fetchAllGoogleCalendarData,
  fetchUpcomingGoogleCalendarEvents,
  getGoogleCalendarAccessToken,
  listGoogleCalendars,
  resetGoogleCalendarClientConfiguration,
  setGoogleCalendarAccessToken,
  startGoogleCalendarOAuthRedirect,
} from '../googleCalendarClient';

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => null },
    json: async () => body,
  } as unknown as Response;
}

beforeEach(() => {
  resetGoogleCalendarClientConfiguration();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('listGoogleCalendars', () => {
  it('follows nextPageToken and maps every calendar field', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          items: [
            {
              id: 'primary',
              summary: 'Personal',
              primary: true,
              timeZone: 'America/Chicago',
              accessRole: 'owner',
            },
          ],
          nextPageToken: 'cal-page-2',
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          items: [{ id: 'holidays', summary: 'Holidays', accessRole: 'reader' }],
        })
      );
    vi.stubGlobal('fetch', fetchMock);

    const calendars = await listGoogleCalendars('tok-1');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(calendars).toEqual([
      {
        id: 'primary',
        summary: 'Personal',
        primary: true,
        timeZone: 'America/Chicago',
        accessRole: 'owner',
      },
      { id: 'holidays', summary: 'Holidays', primary: false, accessRole: 'reader' },
    ]);

    const first = new URL(String(fetchMock.mock.calls[0][0]));
    expect(first.pathname).toBe('/calendar/v3/users/me/calendarList');
    expect(first.searchParams.get('maxResults')).toBe('250');
    expect(first.searchParams.get('pageToken')).toBeNull();
    expect(first.searchParams.get('minAccessRole')).toBeNull();

    const second = new URL(String(fetchMock.mock.calls[1][0]));
    expect(second.searchParams.get('pageToken')).toBe('cal-page-2');
  });

  it('reports an expired session and a disabled Calendar API', async () => {
    setGoogleCalendarAccessToken('tok-1');
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({}, 401)));
    await expect(listGoogleCalendars('tok-1')).rejects.toThrow('GOOGLE_AUTH_EXPIRED');
    expect(getGoogleCalendarAccessToken()).toBeNull();

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse(
          {
            error: {
              message: 'Google Calendar API has not been used in project 1 before or it is disabled.',
              errors: [{ reason: 'accessNotConfigured' }],
            },
          },
          403
        )
      )
    );
    await expect(listGoogleCalendars('tok-1')).rejects.toThrow(/Google Calendar API is not enabled/);

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse(
          {
            error: {
              message: 'Request had insufficient authentication scopes.',
              errors: [{ reason: 'insufficientPermissions' }],
            },
          },
          403
        )
      )
    );
    await expect(listGoogleCalendars('tok-1')).rejects.toThrow(/did not grant permission/);

    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({}, 500)));
    await expect(listGoogleCalendars('tok-1')).rejects.toThrow(
      'Could not load Google calendars (500).'
    );
  });
});

describe('fetchAllGoogleCalendarData', () => {
  it('paginates every calendar, expands recurrences and maps timed and all-day events', async () => {
    const calendars = [
      { id: 'primary', summary: 'Personal', primary: true, timeZone: 'America/Chicago' },
      {
        id: 'en.usa#holiday@group.v.calendar.google.com',
        summary: 'Holidays',
        primary: false,
      },
    ];
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          items: [
            {
              id: 'e1',
              summary: 'Vet visit',
              description: 'Bring records',
              location: 'Clinic',
              htmlLink: 'https://calendar.google.com/e/1',
              start: { dateTime: '2026-12-03T09:00:00-06:00', timeZone: 'America/Chicago' },
              end: { dateTime: '2026-12-03T10:00:00-06:00', timeZone: 'America/Chicago' },
            },
            {
              id: 'e2',
              summary: 'Show weekend',
              start: { date: '2026-12-04' },
              end: { date: '2026-12-06' },
            },
            {
              id: 'e3',
              status: 'cancelled',
              start: { dateTime: '2026-12-01T09:00:00Z' },
              end: { dateTime: '2026-12-01T10:00:00Z' },
            },
            {
              id: '',
              summary: 'Missing id',
              start: { date: '2026-12-01' },
              end: { date: '2026-12-02' },
            },
          ],
          nextPageToken: 'events-page-2',
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          items: [
            {
              id: 'e4',
              summary: 'Recurring instance',
              start: { dateTime: '2026-12-10T08:00:00Z', timeZone: 'UTC' },
              end: { dateTime: '2026-12-10T08:30:00Z', timeZone: 'UTC' },
            },
          ],
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          items: [
            {
              id: 'h1',
              summary: 'Holiday',
              start: { date: '2026-12-25' },
              end: { date: '2026-12-26' },
            },
          ],
        })
      );
    vi.stubGlobal('fetch', fetchMock);

    const data = await fetchAllGoogleCalendarData({
      accessToken: 'tok-1',
      calendars,
    });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(data.calendars).toBe(calendars);
    expect(data.events).toEqual([
      {
        id: 'e1',
        calendarId: 'primary',
        calendarSummary: 'Personal',
        summary: 'Vet visit',
        description: 'Bring records',
        location: 'Clinic',
        allDay: false,
        startDate: undefined,
        endDate: undefined,
        startDateTime: '2026-12-03T09:00:00-06:00',
        endDateTime: '2026-12-03T10:00:00-06:00',
        startTimeZone: 'America/Chicago',
        endTimeZone: 'America/Chicago',
        htmlLink: 'https://calendar.google.com/e/1',
      },
      {
        id: 'e2',
        calendarId: 'primary',
        calendarSummary: 'Personal',
        summary: 'Show weekend',
        allDay: true,
        startDate: '2026-12-04',
        endDate: '2026-12-06',
        startTimeZone: 'America/Chicago',
        endTimeZone: 'America/Chicago',
      },
      {
        id: 'e4',
        calendarId: 'primary',
        calendarSummary: 'Personal',
        summary: 'Recurring instance',
        allDay: false,
        startDateTime: '2026-12-10T08:00:00Z',
        endDateTime: '2026-12-10T08:30:00Z',
        startTimeZone: 'UTC',
        endTimeZone: 'UTC',
      },
      {
        id: 'h1',
        calendarId: 'en.usa#holiday@group.v.calendar.google.com',
        calendarSummary: 'Holidays',
        summary: 'Holiday',
        allDay: true,
        startDate: '2026-12-25',
        endDate: '2026-12-26',
      },
    ]);

    const first = new URL(String(fetchMock.mock.calls[0][0]));
    expect(first.pathname).toBe('/calendar/v3/calendars/primary/events');
    expect(first.searchParams.get('singleEvents')).toBe('true');
    expect(first.searchParams.get('orderBy')).toBe('startTime');
    expect(first.searchParams.get('maxResults')).toBe('2500');
    expect(first.searchParams.get('pageToken')).toBeNull();
    expect(first.searchParams.get('timeMin')).toBeNull();
    expect(first.searchParams.get('timeMax')).toBeNull();

    const second = new URL(String(fetchMock.mock.calls[1][0]));
    expect(second.searchParams.get('pageToken')).toBe('events-page-2');

    const thirdUrl = String(fetchMock.mock.calls[2][0]);
    expect(thirdUrl).toContain(
      `/calendar/v3/calendars/${encodeURIComponent('en.usa#holiday@group.v.calendar.google.com')}/events`
    );
    expect(thirdUrl).not.toContain('pageToken=');
  });

  it('lists calendars first when none are supplied and forwards optional time bounds', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          items: [{ id: 'primary', summary: 'Personal', primary: true }],
        })
      )
      .mockResolvedValueOnce(jsonResponse({ items: [] }));
    vi.stubGlobal('fetch', fetchMock);

    const data = await fetchAllGoogleCalendarData({
      accessToken: 'tok-1',
      timeMinIso: '2026-01-01T00:00:00.000Z',
      timeMaxIso: '2027-01-01T00:00:00.000Z',
    });

    expect(data).toEqual({
      calendars: [{ id: 'primary', summary: 'Personal', primary: true }],
      events: [],
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(new URL(String(fetchMock.mock.calls[0][0])).pathname).toBe(
      '/calendar/v3/users/me/calendarList'
    );
    const eventsUrl = new URL(String(fetchMock.mock.calls[1][0]));
    expect(eventsUrl.searchParams.get('timeMin')).toBe('2026-01-01T00:00:00.000Z');
    expect(eventsUrl.searchParams.get('timeMax')).toBe('2027-01-01T00:00:00.000Z');
  });

  it('reports a failed calendar read with the calendar name and status', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({}, 500)));
    await expect(
      fetchAllGoogleCalendarData({
        accessToken: 'tok-1',
        calendars: [{ id: 'primary', summary: 'Personal', primary: true }],
      })
    ).rejects.toThrow('Could not read events from Personal (500).');
  });
});

describe('OAuth scope and redirect fixes', () => {
  it('requests the read-only whole-calendar scope beside the existing scopes', async () => {
    vi.stubEnv('BASE_URL', '/A3-5/');
    const assign = vi.fn();
    const realLocation = window.location;
    Object.defineProperty(window, 'location', {
      value: {
        href: 'https://askkim.github.io/A3-5/',
        origin: 'https://askkim.github.io',
        pathname: '/A3-5/',
        search: '',
        hash: '',
        assign,
      },
      configurable: true,
      writable: true,
    });
    try {
      await startGoogleCalendarOAuthRedirect('client-1.apps.googleusercontent.com');
      const target = new URL(String(assign.mock.calls[0][0]));
      const scopes = (target.searchParams.get('scope') || '').split(' ');
      expect(scopes).toContain('https://www.googleapis.com/auth/calendar.events');
      expect(scopes).toContain('https://www.googleapis.com/auth/calendar.events.readonly');
      expect(scopes).toContain('https://www.googleapis.com/auth/calendar.calendarlist.readonly');
      expect(target.searchParams.get('redirect_uri')).toBe('https://askkim.github.io/A3-5/');
    } finally {
      Object.defineProperty(window, 'location', {
        value: realLocation,
        configurable: true,
        writable: true,
      });
      window.sessionStorage.clear();
    }
  });

  it('normalises an index.html page to the registered directory redirect URI', async () => {
    vi.stubEnv('BASE_URL', '/A3-5/');
    const assign = vi.fn();
    const realLocation = window.location;
    Object.defineProperty(window, 'location', {
      value: {
        href: 'https://askkim.github.io/A3-5/index.html',
        origin: 'https://askkim.github.io',
        pathname: '/A3-5/index.html',
        search: '',
        hash: '',
        assign,
      },
      configurable: true,
      writable: true,
    });
    try {
      await startGoogleCalendarOAuthRedirect('client-1.apps.googleusercontent.com');
      const target = new URL(String(assign.mock.calls[0][0]));
      expect(target.searchParams.get('redirect_uri')).toBe('https://askkim.github.io/A3-5/');
    } finally {
      Object.defineProperty(window, 'location', {
        value: realLocation,
        configurable: true,
        writable: true,
      });
      window.sessionStorage.clear();
    }
  });

  it('keeps the existing upcoming-events window reader working', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ items: [] })));
    await expect(
      fetchUpcomingGoogleCalendarEvents({ accessToken: 'tok-1', calendarId: 'primary' })
    ).resolves.toEqual([]);
  });
});
