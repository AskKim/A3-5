/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Google Calendar token, event preview and import state and handlers.
 * PART 2 — FOR AI / DEVELOPERS: Sub-hook of `useSettingsSyncBindings` (Google Calendar bridge).
 */

import { useState } from 'react';
import type { CalendarSyncSettings } from '../../domain/models';
import {
  buildGoogleCalendarIcsExport,
  fetchAllGoogleCalendarData,
  fetchUpcomingGoogleCalendarEvents,
  getGoogleCalendarAccessToken,
  setGoogleCalendarAccessToken,
  shareGoogleCalendarIcsFile,
  type GoogleCalendarEventRecord,
  type GoogleCalendarEventSummary,
} from '@app/pedigreeCalendarClient';
import type { SettingsAndSyncScreenProps } from './settingsSyncTypes';
import type { useCalendarImportBindings } from './useCalendarImportBindings';

function toGoogleEventSummaries(events: GoogleCalendarEventRecord[]): GoogleCalendarEventSummary[] {
  return events.map((event) => ({
    id: `${event.calendarId}:${event.id}`,
    summary: event.summary,
    startIso: event.allDay ? event.startDate || '' : event.startDateTime || '',
    endIso: event.allDay ? event.endDate || '' : event.endDateTime || '',
    allDay: event.allDay,
    htmlLink: event.htmlLink,
  }));
}

function formatGoogleCalendarError(err: unknown, fallback: string): string {
  const message = err instanceof Error ? err.message : fallback;
  if (message === 'GOOGLE_AUTH_EXPIRED')
    return 'The Google session expired; reconnect or paste a fresh access token.';
  if (/Google Calendar/.test(message))
    return `${message} Check your connection; try again.`;
  return message;
}

export function useGoogleCalendarBindings(input: {
  calendarSync: CalendarSyncSettings;
  onConnectGoogleCalendar: SettingsAndSyncScreenProps['onConnectGoogleCalendar'];
  setCalendarImportNotice: ReturnType<typeof useCalendarImportBindings>['setCalendarImportNotice'];
  setCalendarImportSample: ReturnType<typeof useCalendarImportBindings>['setCalendarImportSample'];
  setCalendarImportEvents: ReturnType<typeof useCalendarImportBindings>['setCalendarImportEvents'];
  setCalendarImportOpen: ReturnType<typeof useCalendarImportBindings>['setCalendarImportOpen'];
}) {
  const {
    calendarSync,
    onConnectGoogleCalendar,
    setCalendarImportNotice,
    setCalendarImportSample,
    setCalendarImportEvents,
    setCalendarImportOpen,
  } = input;
  // Google Calendar connection without Firebase: a PKCE redirect for the owner's own OAuth Client
  // ID, a pasted short-lived token for a build that cannot redirect, and a read-only event preview.
  const [googleTokenDraft, setGoogleTokenDraft] = useState('');
  // Code drafts are kept as typed so a single character is visible while it is being entered; the
  // settings update normalises (upper-case, 2–3 alphanumerics) when the field is left.
  const [googleEvents, setGoogleEvents] = useState<GoogleCalendarEventSummary[]>([]);
  const [googleEventsBusy, setGoogleEventsBusy] = useState(false);
  const [googleEventsError, setGoogleEventsError] = useState<string | null>(null);
  const [googleCalendarNotice, setGoogleCalendarNotice] = useState<string | null>(null);

  const connectGoogleCalendarNow = async (clientId?: string) => {
    if (!onConnectGoogleCalendar) return;
    await onConnectGoogleCalendar(clientId);
  };

  const applyGoogleTokenDraft = async () => {
    const clean = googleTokenDraft.trim();
    if (!clean) return;
    try {
      setGoogleCalendarAccessToken(clean);
    } catch (err) {
      // Reported, not swallowed: the failure reaches the owner and the draft is kept.
      setGoogleEventsError(err instanceof Error ? err.message : 'That token could not be used. Paste a fresh token or reconnect.');
      return;
    }
    setGoogleTokenDraft('');
    setGoogleEventsError(null);
    await connectGoogleCalendarNow();
  };

  const readUpcomingGoogleEvents = async () => {
    const token = getGoogleCalendarAccessToken();
    if (!token) {
      setGoogleEventsError('Connect Google Calendar first.');
      return;
    }
    setGoogleEventsBusy(true);
    setGoogleEventsError(null);
    try {
      const events = await fetchUpcomingGoogleCalendarEvents({
        accessToken: token,
        calendarId: calendarSync.googleCalendarId,
        days: 14,
      });
      setGoogleEvents(events);
    } catch (err) {
      // Reported in the panel below the button, which is the only place the owner reads it.
      setGoogleEventsError(formatGoogleCalendarError(err, 'Could not read Google Calendar.'));
    } finally {
      setGoogleEventsBusy(false);
    }
  };

  // Reviewing the fetched entries is click-only and offline: the events already in memory become
  // review rows through the same matcher an `.ics` file uses, and no request is made here.
  const reviewGoogleCalendarEventsFrom = (events: GoogleCalendarEventSummary[]) => {
    if (events.length === 0) return;
    setCalendarImportNotice('');
    setCalendarImportSample(undefined);
    setCalendarImportEvents(
      events.map((event) => ({
        id: event.id,
        summary: event.summary,
        dateIso: event.startIso,
        allDay: event.allDay,
      }))
    );
    setCalendarImportOpen(true);
  };

  const reviewGoogleCalendarEvents = () => reviewGoogleCalendarEventsFrom(googleEvents);

  const downloadGoogleCalendarIcs = async () => {
    const token = getGoogleCalendarAccessToken();
    if (!token) {
      setGoogleEventsError('Connect Google Calendar first.');
      return;
    }
    setGoogleEventsBusy(true);
    setGoogleEventsError(null);
    setGoogleCalendarNotice(null);
    try {
      const data = await fetchAllGoogleCalendarData({ accessToken: token });
      setGoogleEvents(toGoogleEventSummaries(data.events));
      const ics = buildGoogleCalendarIcsExport({ events: data.events });
      const outcome = await shareGoogleCalendarIcsFile({
        filename: ics.suggestedFilename,
        content: ics.icsText,
      });
      if (outcome === 'cancelled') {
        setGoogleCalendarNotice('Google Calendar download cancelled.');
        return;
      }
      setGoogleCalendarNotice(
        `${outcome === 'shared' ? 'Shared' : 'Saved'} ${data.events.length} Google Calendar event${
          data.events.length === 1 ? '' : 's'
        } as an .ics file.`
      );
    } catch (err) {
      // Reported in the panel below the button, which is the only place the owner reads it.
      setGoogleEventsError(formatGoogleCalendarError(err, 'Could not download Google Calendar.'));
    } finally {
      setGoogleEventsBusy(false);
    }
  };

  const importGoogleCalendarEvents = async () => {
    const token = getGoogleCalendarAccessToken();
    if (!token) {
      setGoogleEventsError('Connect Google Calendar first.');
      return;
    }
    setGoogleEventsBusy(true);
    setGoogleEventsError(null);
    setGoogleCalendarNotice(null);
    try {
      const data = await fetchAllGoogleCalendarData({ accessToken: token });
      const summaries = toGoogleEventSummaries(data.events);
      setGoogleEvents(summaries);
      reviewGoogleCalendarEventsFrom(summaries);
    } catch (err) {
      // Reported in the panel below the button, which is the only place the owner reads it.
      setGoogleEventsError(formatGoogleCalendarError(err, 'Could not read Google Calendar.'));
    } finally {
      setGoogleEventsBusy(false);
    }
  };

  return {
    googleTokenDraft,
    setGoogleTokenDraft,
    reviewGoogleCalendarEvents,
    googleEvents,
    setGoogleEvents,
    googleEventsBusy,
    setGoogleEventsBusy,
    googleEventsError,
    setGoogleEventsError,
    googleCalendarNotice,
    connectGoogleCalendarNow,
    applyGoogleTokenDraft,
    readUpcomingGoogleEvents,
    downloadGoogleCalendarIcs,
    importGoogleCalendarEvents,
  };
}
