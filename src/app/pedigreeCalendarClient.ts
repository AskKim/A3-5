/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turns the generic calendar code into the calendar this app uses, with its own animals and breeding dates.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Domain Google Calendar Client Binding (`@app/pedigreeCalendarClient.ts`).
 *
 * Layer 3 wrapper binding `WorkspaceTask` and `CalendarSyncSettings` to the
 * content-agnostic `src/utils/googleCalendarClient.ts` transport.
 */

import {
  buildGenericIcsCalendarFromEvents,
  type GenericIcsOutput,
} from '@features/ics-calendar/icsBuilder';
import {
  buildGoogleCalendarEventPayload,
  type CalendarExportContext,
} from '../domain/calendarExport';
import type { WorkspaceTask, CalendarSyncSettings } from '../domain/models';
import {
  consumeGoogleCalendarOAuthCallback,
  fetchAllGoogleCalendarData,
  fetchUpcomingGoogleCalendarEvents,
  getCurrentGoogleCalendarUser,
  getGoogleCalendarAccessToken,
  getShippedGoogleCalendarClientId,
  GOOGLE_CALENDAR_SCOPES,
  hasShippedGoogleCalendarClientId,
  resolveGoogleCalendarClientId,
  shouldTrySilentGoogleCalendarAuth,
  initGoogleCalendarAuth,
  listGoogleCalendars,
  listWritableGoogleCalendars,
  pushGenericTasksToGoogleCalendar,
  setGoogleCalendarAccessToken,
  signInGoogleCalendar,
  signOutGoogleCalendar,
  startGoogleCalendarOAuthRedirect,
  type GoogleCalendarDataSnapshot,
  type GoogleCalendarEventRecord,
  type GoogleCalendarEventSummary,
  type GoogleCalendarOAuthCallbackResult,
  type GoogleCalendarOption,
  type GoogleCalendarPushResult,
  type GoogleCalendarUser,
} from '../utils/googleCalendarClient';

export {
  consumeGoogleCalendarOAuthCallback,
  fetchAllGoogleCalendarData,
  fetchUpcomingGoogleCalendarEvents,
  getCurrentGoogleCalendarUser,
  getGoogleCalendarAccessToken,
  getShippedGoogleCalendarClientId,
  GOOGLE_CALENDAR_SCOPES,
  hasShippedGoogleCalendarClientId,
  resolveGoogleCalendarClientId,
  shouldTrySilentGoogleCalendarAuth,
  initGoogleCalendarAuth,
  listGoogleCalendars,
  listWritableGoogleCalendars,
  setGoogleCalendarAccessToken,
  signInGoogleCalendar,
  signOutGoogleCalendar,
  startGoogleCalendarOAuthRedirect,
  type GoogleCalendarDataSnapshot,
  type GoogleCalendarEventRecord,
  type GoogleCalendarEventSummary,
  type GoogleCalendarOAuthCallbackResult,
  type GoogleCalendarOption,
  type GoogleCalendarPushResult,
  type GoogleCalendarUser,
};

/** Builds one standard `.ics` file from the events the connected account fetched. */
export function buildGoogleCalendarIcsExport(params: {
  events: GoogleCalendarEventRecord[];
  calendarName?: string;
  dtStampIso?: string;
}): GenericIcsOutput {
  return buildGenericIcsCalendarFromEvents(
    params.events.map((event) => ({
      uid: `${event.id}@${event.calendarId}`,
      title: event.summary,
      description: event.description,
      location: event.location,
      url: event.htmlLink,
      allDay: event.allDay,
      startDateIso: event.startDate,
      endDateIso: event.endDate,
      startDateTime: event.startDateTime,
      endDateTime: event.endDateTime,
    })),
    {
      calendarName: params.calendarName || 'Google Calendar',
      prodId: '-//Pedigree//Google Calendar Export//EN',
      uidDomain: 'google.calendar',
      dtStampIso: params.dtStampIso,
    }
  );
}

import { getDefaultPedigreeBridge } from './pedigreeAppWiring';

export async function pushTasksToGoogleCalendar(params: {
  accessToken: string;
  calendarId: string;
  tasks: WorkspaceTask[];
  config: Partial<CalendarSyncSettings>;
  workspaceName: string;
  context?: CalendarExportContext;
}): Promise<GoogleCalendarPushResult> {
  getDefaultPedigreeBridge();
  return pushGenericTasksToGoogleCalendar({
    accessToken: params.accessToken,
    calendarId: params.calendarId,
    tasks: params.tasks,
    config: params.config,
    calendarLabel: params.workspaceName,
    buildPayload: (task, config, calendarLabel, timeZone) =>
      buildGoogleCalendarEventPayload(task, config, calendarLabel, timeZone, params.context),
  });
}
