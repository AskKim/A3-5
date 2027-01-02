/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The calendar destination mode choice: Google Calendar links with ICS fallback, external calendar app or offline ICS only.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the delivery-mode cards from the calendar section props.
 */
import { CLASSES } from '../settingsClasses';
import { Download } from 'lucide-react';

import { CalendarDeliveryMode } from '../../../domain/models';

import type { CalendarSectionProps, H } from './shared';

export function CalendarSectionPart1(props: CalendarSectionProps & H) {
  const { calendarSync, updateCalendarSync } = props;

  const modes = [
    {
      id: 'google_calendar' as CalendarDeliveryMode,
      title: 'Google Calendar Web Links + .ICS Fallback',
      desc: 'Preview tasks with links and offline .ICS fallback.',
    },
    {
      id: 'external_app_or_ics' as CalendarDeliveryMode,
      title: 'External / Desktop Calendar App',
      desc: 'Open .ICS in your device calendar app.',
    },
    {
      id: 'offline_ics' as CalendarDeliveryMode,
      title: 'Offline .ICS File Download Only',
      desc: 'Download .ICS files locally.',
    },
  ] as const;
  const activeMode = modes.find((m) => m.id === calendarSync.deliveryMode) ?? modes[0];

  return (
    <>
      {/* Delivery Modes */}
      <div className={`p-3.5 ${CLASSES.j} border ${CLASSES.J} text-xs`}>
        <label htmlFor="calendar-delivery-mode" className={`block ${CLASSES.c}`}>
          Calendar Destination Mode
        </label>
        <select
          id="calendar-delivery-mode"
          value={calendarSync.deliveryMode}
          onChange={(e) =>
            updateCalendarSync({ deliveryMode: e.target.value as CalendarDeliveryMode })
          }
          className={`w-full min-h-[44px] px-3 py-2 rounded-lg border ${CLASSES.e} text-xs font-medium`}
        >
          {modes.map((mode) => (
            <option key={mode.id} value={mode.id}>
              {mode.title}
            </option>
          ))}
        </select>
        <p className={CLASSES.b}>{activeMode.desc}</p>
      </div>

    </>
  );
}
