/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared props and helper types for the calendar section split.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defines `CalendarSectionProps` and `H` from the Settings sync bindings and the quiet-hours state.
 */

import type { SettingsSyncBindings } from '../useSettingsSyncBindings';
import type { QuietHoursPrefs } from '../../../domain/quietHours';

export type CalendarSectionProps = Pick<
  SettingsSyncBindings,
  | 'activeSpeciesName'
  | 'applyGoogleTokenDraft'
  | 'baseId'
  | 'calendarImport'
  | 'calendarImportEvents'
  | 'calendarImportNotice'
  | 'calendarImportOpen'
  | 'calendarImportSample'
  | 'calendarSync'
  | 'connectGoogleCalendarNow'
  | 'deleteCalendarTask'
  | 'deleteCalendarTasks'
  | 'downloadGoogleCalendarIcs'
  | 'googleAuthConnected'
  | 'googleCalendarNotice'
  | 'googleCalendars'
  | 'googleEvents'
  | 'googleEventsBusy'
  | 'googleEventsError'
  | 'googleSyncBusy'
  | 'googleTokenDraft'
  | 'googleUserEmail'
  | 'importGoogleCalendarEvents'
  | 'onDisconnectGoogleCalendar'
  | 'onCreateCalendarBreedings'
  | 'onCreateCalendarTasks'
  | 'onExportTasksToCalendar'
  | 'onRefreshGoogleCalendars'
  | 'onUpdateSettings'
  | 'openCalendarImport'
  | 'openDatedTasks'
  | 'readUpcomingGoogleEvents'
  | 'reviewGoogleCalendarEvents'
  | 'selectedAlarmOffsets'
  | 'setCalendarImportEvents'
  | 'setCalendarImportOpen'
  | 'setCalendarImportSample'
  | 'setGoogleTokenDraft'
  | 'shippedGoogleClientId'
  | 'snapshot'
  | 'speciesProfiles'
  | 'startSampleCalendarImport'
  | 'subunitOpen'
  | 'toggleAlarmOffset'
  | 'toggleSubunit'
  | 'updateCalendarImport'
  | 'updateCalendarSync'
>;

export interface H {
  tasksEnabled: boolean;
  quietHours: QuietHoursPrefs;
  setQuietHours: (next: QuietHoursPrefs) => void;
  quietHoursAnnouncement: string;
  setQuietHoursAnnouncement: (value: string) => void;
  quietToggleId: string;
  quietStartId: string;
  quietEndId: string;
  digestToggleId: string;
  updateQuietHours: (patch: Partial<QuietHoursPrefs>, announcement?: string) => void;
  isAllDayReminder: boolean;
  hasValidReminderTime: boolean;
  effectiveReminderTime: string;
  quietWindowPaused: boolean;
  reminderAdjustedByQuietHours: boolean;
  quietPreviewText: string;
  speciesChoices: string[];
}
