/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The automatic task dispatch, alarm lead times, Quiet Hours and morning digest controls.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the reminder and dispatch settings from the calendar section props.
 */
import { CLASSES } from '../settingsClasses';
import { Bell } from 'lucide-react';

import {
  CALENDAR_ALARM_LEAD_OPTIONS,
  formatCalendarAlarmSummary,
} from '@askkim/pedigree-calendar/calendarExport';

import type { CalendarSectionProps, H } from './shared';

export function CalendarSectionPart4(props: CalendarSectionProps & H) {
  const {
    calendarSync, selectedAlarmOffsets, toggleAlarmOffset, updateCalendarSync, tasksEnabled,
    quietHours, quietHoursAnnouncement, quietToggleId, quietStartId, quietEndId, digestToggleId,
    updateQuietHours, isAllDayReminder, quietPreviewText,
  } = props;

  return (
    <>
      {/* Automatic Task Dispatch Toggles (task records belong to the tasks module) */}
      {tasksEnabled && (
      <div className={`p-3.5 ${CLASSES.j} border ${CLASSES.S} text-xs`}>
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={calendarSync.autoAddNewTasks}
            onChange={(e) => updateCalendarSync({ autoAddNewTasks: e.target.checked })}
          />
          <span>
            <span className={`${CLASSES.c} block`}>
              Automatically send newly added tasks to calendar
            </span>
            <span className={`${CLASSES.b} block mt-0.5`}>
              New dated tasks use your selected calendar mode above.
            </span>
          </span>
        </label>

        <div className="pl-6 space-y-2 border-l-2 border-[var(--workspace-border)]">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={calendarSync.includeBreedingTasks}
              onChange={(e) =>
                updateCalendarSync({ includeBreedingTasks: e.target.checked })
              }
            />
            <span>Include tasks auto-generated from new breeding events</span>
          </label>

          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={calendarSync.includeManualTasks}
              onChange={(e) =>
                updateCalendarSync({ includeManualTasks: e.target.checked })
              }
            />
            <span>Include manually created tasks</span>
          </label>
        </div>
      </div>
      )}

      {/* Time & Multi-Alarm Lead Times */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className={`p-3.5 ${CLASSES.j} ${CLASSES.a} space-y-1.5`}>
          <label
            htmlFor="calendar-reminder-time"
            className={`${CLASSES.c} block`}
          >
            Scheduled local time on due date
          </label>
          <input
            id="calendar-reminder-time"
            type="time"
            value={isAllDayReminder ? '' : calendarSync.reminderTimeLocal}
            disabled={isAllDayReminder}
            onChange={(e) =>
              updateCalendarSync({
                reminderTimeLocal: e.target.value || '08:00',
              })
            }
            className={`w-full ${CLASSES.I} border ${CLASSES.k} text-sm font-mono disabled:opacity-55`}
          />
          <p className={CLASSES.b}>
            {isAllDayReminder
              ? 'All-day event reminder (no specific clock time).'
              : 'Uses your device clock (30-minute task block).'}
          </p>
        </div>

        <div className={`p-3.5 ${CLASSES.j} border ${CLASSES.J}`}>
          <label className={`flex items-center gap-2 cursor-pointer ${CLASSES.c}`}>
            <input
              type="checkbox"
              checked={calendarSync.alarmEnabled}
              onChange={(e) => updateCalendarSync({ alarmEnabled: e.target.checked })}
            />
            <Bell className="w-3.5 h-3.5 text-[var(--workspace-terracotta)]" aria-hidden="true" />
            <span>Calendar event with an alarm</span>
          </label>

          <div
            role="group"
            aria-label="Alarm lead times before scheduled task"
            className="grid grid-cols-2 gap-1.5"
          >
            {CALENDAR_ALARM_LEAD_OPTIONS.map((opt) => {
              const checked = selectedAlarmOffsets.includes(opt.minutes);
              return (
                <label
                  key={opt.minutes}
                  className={`flex ${CLASSES.v} px-2.5 ${CLASSES.G} text-[11px] transition-colors ${
                    !calendarSync.alarmEnabled
                      ? 'opacity-50 cursor-not-allowed bg-[var(--workspace-surface)] border-[var(--workspace-border)]'
                      : checked
                      ? 'cursor-pointer bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)] font-semibold text-[var(--workspace-ink)]'
                      : 'cursor-pointer bg-[var(--workspace-surface)] border-[var(--workspace-border)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!calendarSync.alarmEnabled}
                    onChange={() => toggleAlarmOffset(opt.minutes)}
                  />
                  <span className="break-words whitespace-normal">{opt.label}</span>
                </label>
              );
            })}
          </div>
          <p className={CLASSES.b}>
            {formatCalendarAlarmSummary(calendarSync)}
          </p>
        </div>

        <div className={`p-3.5 ${CLASSES.j} ${CLASSES.a} space-y-3 sm:col-span-2`}>
          {quietHoursAnnouncement && (
            <p role="status" aria-live="polite" className="sr-only">
              {quietHoursAnnouncement}
            </p>
          )}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <label
                htmlFor={quietToggleId}
                className={`block text-xs ${CLASSES.c} cursor-pointer`}
              >
                Quiet Hours for Reminder Times
              </label>
              <p className={CLASSES.b}>
                Shifts local and exported calendar reminder times out of your quiet window.
              </p>
            </div>
            <button
              id={quietToggleId}
              type="button"
              role="switch"
              aria-checked={quietHours.quietHoursEnabled}
              onClick={() => {
                const nextEnabled = !quietHours.quietHoursEnabled;
                updateQuietHours(
                  { quietHoursEnabled: nextEnabled },
                  nextEnabled ? 'Quiet hours turned on' : 'Quiet hours turned off'
                );
              }}
              className={`min-h-11 min-w-11 px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)] ${
                quietHours.quietHoursEnabled
                  ? 'border-2 border-[var(--workspace-sage)] bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] underline underline-offset-4'
                  : 'border border-[var(--workspace-control-border)] bg-[var(--workspace-surface)] text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
              }`}
            >
              {quietHours.quietHoursEnabled ? 'On' : 'Off'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor={quietStartId} className={`block text-xs ${CLASSES.c}`}>
                Quiet starts
              </label>
              <input
                id={quietStartId}
                type="time"
                value={quietHours.quietStartLocal}
                disabled={!quietHours.quietHoursEnabled}
                onChange={(e) => {
                  if (e.target.value) {
                    updateQuietHours({ quietStartLocal: e.target.value });
                  }
                }}
                className={`w-full min-h-11 ${CLASSES.I} border ${CLASSES.k} text-sm font-mono disabled:opacity-55`}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor={quietEndId} className={`block text-xs ${CLASSES.c}`}>
                Quiet ends
              </label>
              <input
                id={quietEndId}
                type="time"
                value={quietHours.quietEndLocal}
                disabled={!quietHours.quietHoursEnabled}
                onChange={(e) => {
                  if (e.target.value) {
                    updateQuietHours({ quietEndLocal: e.target.value });
                  }
                }}
                className={`w-full min-h-11 ${CLASSES.I} border ${CLASSES.k} text-sm font-mono disabled:opacity-55`}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-3 pt-1">
            <div className="min-w-0 flex-1 space-y-1">
              <label
                htmlFor={digestToggleId}
                className={`block text-xs ${CLASSES.c} cursor-pointer`}
              >
                Include in morning digest
              </label>
              <p className={CLASSES.b}>
                Marks local and exported calendar reminder times to group in the morning.
              </p>
            </div>
            <button
              id={digestToggleId}
              type="button"
              role="switch"
              aria-checked={quietHours.morningDigestOnly}
              onClick={() => {
                const nextDigest = !quietHours.morningDigestOnly;
                updateQuietHours(
                  { morningDigestOnly: nextDigest },
                  nextDigest
                    ? 'Morning digest turned on'
                    : 'Morning digest turned off'
                );
              }}
              className={`min-h-11 min-w-11 px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)] ${
                quietHours.morningDigestOnly
                  ? 'border-2 border-[var(--workspace-sage)] bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] underline underline-offset-4'
                  : 'border border-[var(--workspace-control-border)] bg-[var(--workspace-surface)] text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]'
              }`}
            >
              {quietHours.morningDigestOnly ? 'On' : 'Off'}
            </button>
          </div>

          <p className="text-sm font-medium text-[var(--workspace-ink)]">
            {quietPreviewText}
          </p>
        </div>
      </div>

    </>
  );
}
