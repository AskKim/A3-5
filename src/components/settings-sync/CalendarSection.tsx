/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { CLASSES } from './settingsClasses';
import type { SettingsSyncBindings } from './useSettingsSyncBindings';
import { CalendarPlus, ChevronDown, ChevronUp } from 'lucide-react';

import { useRef, useState } from 'react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import {
  isWithinQuietHours,
  loadQuietHoursPrefs,
  parseTimeMinutes,
  resolveEffectiveReminderTime,
  saveQuietHoursPrefs,
  type QuietHoursPrefs,
} from '../../domain/quietHours';


import { CalendarSectionPart1 } from './calendarSection/CalendarSectionPart1';
import { CalendarSectionPart2 } from './calendarSection/CalendarSectionPart2';
import { CalendarSectionPart3 } from './calendarSection/CalendarSectionPart3';
import { CalendarSectionPart4 } from './calendarSection/CalendarSectionPart4';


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

function useCalendarSection(props: CalendarSectionProps): H {
  const { baseId, calendarSync, snapshot, speciesProfiles } = props;

  const tasksEnabled = isAppRouteEnabled('tasks');
  const [quietHours, setQuietHoursState] = useState<QuietHoursPrefs>(() => loadQuietHoursPrefs());
  const [quietHoursAnnouncement, setQuietHoursAnnouncement] = useState('');

  const quietToggleId = `${baseId}-quiet-hours-toggle`;
  const quietStartId = `${baseId}-quiet-hours-start`;
  const quietEndId = `${baseId}-quiet-hours-end`;
  const digestToggleId = `${baseId}-morning-digest-toggle`;

  const quietHoursRef = useRef(quietHours);
  quietHoursRef.current = quietHours;

  const updateQuietHours = (patch: Partial<QuietHoursPrefs>, announcement?: string) => {
    const next = saveQuietHoursPrefs({ ...quietHoursRef.current, ...patch });
    quietHoursRef.current = next;
    setQuietHoursState(next);
    if (announcement) {
      setQuietHoursAnnouncement(announcement);
    }
  };

  const isAllDayReminder = calendarSync.reminderTimeLocal === 'VALUE=DATE';
  const hasValidReminderTime = parseTimeMinutes(calendarSync.reminderTimeLocal) !== null;
  const effectiveReminderTime = resolveEffectiveReminderTime(
    calendarSync.reminderTimeLocal,
    quietHours
  );
  const quietWindowPaused =
    quietHours.quietHoursEnabled && quietHours.quietStartLocal === quietHours.quietEndLocal;
  const reminderAdjustedByQuietHours =
    !isAllDayReminder &&
    hasValidReminderTime &&
    isWithinQuietHours(calendarSync.reminderTimeLocal, quietHours);
  const quietPreviewText = isAllDayReminder
    ? 'All-day reminder (unchanged by quiet hours)'
    : !hasValidReminderTime
    ? 'Reminder time not set'
    : !quietHours.quietHoursEnabled
    ? quietHours.morningDigestOnly
      ? `Reminder at ${calendarSync.reminderTimeLocal} · Morning digest on`
      : `Reminder at ${calendarSync.reminderTimeLocal} · Quiet hours off`
    : quietWindowPaused
    ? `Start and end match (${quietHours.quietStartLocal}) — quiet hours are paused`
    : reminderAdjustedByQuietHours
    ? `Quiet ${quietHours.quietStartLocal}–${quietHours.quietEndLocal} · Reminder adjusts to ${effectiveReminderTime}${
        quietHours.morningDigestOnly ? ' (morning digest)' : ''
      }`
    : `Quiet ${quietHours.quietStartLocal}–${quietHours.quietEndLocal} · Reminder stays at ${effectiveReminderTime}${
        quietHours.morningDigestOnly ? ' (morning digest)' : ''
      }`;

  const herdSpeciesNames = Array.from(
    new Set(
      snapshot.animals
        .filter((animal) => !animal.archived && animal.species)
        .map((animal) => animal.species)
    )
  );
  const speciesChoices =
    herdSpeciesNames.length > 0 ? herdSpeciesNames : speciesProfiles.map((profile) => profile.name);

  return {
    tasksEnabled,
    quietHours,
    setQuietHours: setQuietHoursState,
    quietHoursAnnouncement,
    setQuietHoursAnnouncement,
    quietToggleId,
    quietStartId,
    quietEndId,
    digestToggleId,
    updateQuietHours,
    isAllDayReminder,
    hasValidReminderTime,
    effectiveReminderTime,
    quietWindowPaused,
    reminderAdjustedByQuietHours,
    quietPreviewText,
    speciesChoices,
  };
}


export function CalendarSection(props: CalendarSectionProps) {
  const hook = useCalendarSection(props);
  const merged = { ...props, ...hook };

  return (
    <>
            <section
              id={`${props.baseId}-section-calendar`}
              aria-labelledby={`${props.baseId}-heading-calendar`}
              className={`scroll-mt-4 ${CLASSES.t} ${CLASSES.D}`}
            >
              <button
                type="button"
                aria-expanded={props.subunitOpen.calendar}
                aria-controls={`${props.baseId}-panel-calendar`}
                onClick={() => props.toggleSubunit('calendar')}
                className={CLASSES.O}
              >
                <div className="min-w-0 flex-1">
                  <div className={`flex ${CLASSES.C}`}>
                    <h2
                      id={`${props.baseId}-heading-calendar`}
                      className={CLASSES.y}
                    >
                      <CalendarPlus className={`w-4 h-4 ${CLASSES.q}`} aria-hidden="true" />
                      <span>Calendar Integration &amp; Task Alarms</span>
                    </h2>
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-md bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)]">
                      Two-way
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--workspace-muted)]">
                      {hook.isAllDayReminder
                        ? 'All day'
                        : hook.hasValidReminderTime
                        ? hook.effectiveReminderTime
                        : 'Time unset'}{' '}
                      ·{' '}
                      {props.calendarSync.alarmEnabled
                        ? `${props.selectedAlarmOffsets.length} alarm${props.selectedAlarmOffsets.length === 1 ? '' : 's'}`
                        : 'Alarms off'}
                    </span>
                  </div>
                  <p className={`${CLASSES.E} mt-0.5`}>
                    The app can read events from Google Calendar and send calendar events with alarms
                    out. The alarm rings only once you import the file or connect Google Calendar.
                  </p>
                </div>
                <span className={`inline-flex ${CLASSES.u}`}>
                  {props.subunitOpen.calendar ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              {props.subunitOpen.calendar && (
                <div
                  id={`${props.baseId}-panel-calendar`}
                  className={`space-y-5 pt-4 ${CLASSES.f}`}
                >
                  <CalendarSectionPart1 {...merged} />
                  <CalendarSectionPart2 {...merged} />
                  <CalendarSectionPart3 {...merged} />
                  <CalendarSectionPart4 {...merged} />
                </div>
              )}
            </section>
    </>
  );
}
