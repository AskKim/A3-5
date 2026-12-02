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
  buildGoogleCalendarEventPayload,
  type CalendarExportContext,
} from '../domain/calendarExport';
import type { WorkspaceTask, CalendarSyncSettings } from '../domain/models';
import {
  consumeGoogleCalendarOAuthCallback,
  fetchUpcomingGoogleCalendarEvents,
  getCurrentGoogleCalendarUser,
  getGoogleCalendarAccessToken,
  getShippedGoogleCalendarClientId,
  GOOGLE_CALENDAR_SCOPES,
  hasShippedGoogleCalendarClientId,
  resolveGoogleCalendarClientId,
  shouldTrySilentGoogleCalendarAuth,
  initGoogleCalendarAuth,
  listWritableGoogleCalendars,
  pushGenericTasksToGoogleCalendar,
  setGoogleCalendarAccessToken,
  signInGoogleCalendar,
  signOutGoogleCalendar,
  startGoogleCalendarOAuthRedirect,
  type GoogleCalendarEventSummary,
  type GoogleCalendarOAuthCallbackResult,
  type GoogleCalendarOption,
  type GoogleCalendarPushResult,
  type GoogleCalendarUser,
} from '../utils/googleCalendarClient';

export {
  consumeGoogleCalendarOAuthCallback,
  fetchUpcomingGoogleCalendarEvents,
  getCurrentGoogleCalendarUser,
  getGoogleCalendarAccessToken,
  getShippedGoogleCalendarClientId,
  GOOGLE_CALENDAR_SCOPES,
  hasShippedGoogleCalendarClientId,
  resolveGoogleCalendarClientId,
  shouldTrySilentGoogleCalendarAuth,
  initGoogleCalendarAuth,
  listWritableGoogleCalendars,
  setGoogleCalendarAccessToken,
  signInGoogleCalendar,
  signOutGoogleCalendar,
  startGoogleCalendarOAuthRedirect,
  type GoogleCalendarEventSummary,
  type GoogleCalendarOAuthCallbackResult,
  type GoogleCalendarOption,
  type GoogleCalendarPushResult,
  type GoogleCalendarUser,
};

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
