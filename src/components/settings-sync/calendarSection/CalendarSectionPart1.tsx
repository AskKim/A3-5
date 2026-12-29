import { CLASSES } from '../settingsClasses';
import { Download } from 'lucide-react';

import { CalendarDeliveryMode } from '../../../domain/models';

import type { CalendarSectionProps, H } from '../CalendarSection';

export function CalendarSectionPart1(props: CalendarSectionProps & H) {
  const { calendarSync, updateCalendarSync } = props;

  return (
    <>
      {/* Delivery Modes */}
      <div className={`p-3.5 ${CLASSES.j} border ${CLASSES.J} text-xs`}>
        <div className={CLASSES.c}>
          Calendar Destination Mode
        </div>

        <div className="space-y-2">
          {(
            [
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
            ] as const
          ).map((mode) => (
            <label
              key={mode.id}
              className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                calendarSync.deliveryMode === mode.id
                  ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)]/45'
                  : 'border-[var(--workspace-border)] bg-[var(--workspace-surface)]'
              }`}
            >
              <input
                type="radio"
                name="calendar-delivery-mode"
                checked={calendarSync.deliveryMode === mode.id}
                onChange={() => updateCalendarSync({ deliveryMode: mode.id })}
              />
              <span>
                <span className={`${CLASSES.c} block`}>
                  {mode.title}
                </span>
                <span className={`${CLASSES.b} block mt-0.5`}>
                  {mode.desc}
                </span>
              </span>
            </label>
          ))}
        </div>
      </div>

    </>
  );
}
