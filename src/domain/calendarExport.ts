/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Exports tasks, breedings and shows to calendar files and Google Calendar.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Facade re-exporting task ICS builders, generic ICS events, multi-species agenda and Google Calendar payload helpers from `calendarExport/`.
 */

export {
  CALENDAR_ALARM_LEAD_OPTIONS,
  formatIcsAlarmTrigger,
  formatCalendarAlarmSummary,
  buildTaskAppDeepLink,
  formatSystemTaskTitle,
  formatExternalCalendarTaskSummary,
} from './calendarExport/taskTitlesAndDeepLinks';
export type { CalendarExportContext, PendingGoogleCalendarSync } from './calendarExport/taskTitlesAndDeepLinks';

export { buildIcsCalendarForTasks } from './calendarExport/taskIcsBuilder';

export {
  buildDeterministicGoogleCalendarEventId,
  buildGoogleCalendarEventPayload,
  buildExternalCalendarWebUrls,
} from './calendarExport/googleCalendar';

export { buildMultiSpeciesAgenda } from './calendarExport/multiSpeciesAgenda';

export { buildGenericIcsCalendarFromEvents } from './calendarExport/genericIcs';
export type { GenericIcsEventExportOutput } from './calendarExport/genericIcs';
