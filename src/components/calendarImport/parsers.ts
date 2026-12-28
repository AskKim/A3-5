/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turns a calendar file or fetched account entries into the event rows the matcher reads.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure calendar-import parsers and seed checks.
 *
 * Moved verbatim from `src/components/CalendarImportModal.tsx`.
 */
import type { CalendarImportEventInput } from '../../domain/calendarImportMatching';
import { parseIcsEntries } from '@features/ics-calendar/icsReader';
import {
  MAX_ICS_EVENTS,
  MAX_ICS_FILE_BYTES,
  icsRefusal,
  icsTextCapRefusal,
  type CalendarImportSourceEvent,
} from './shared';

// One parser for both sources: a VEVENT and a fetched account entry become the same review row,
// so a spelling the `.ics` path understands is understood here too.
export function mapSourceEvents(events: CalendarImportSourceEvent[]): CalendarImportEventInput[] {
  return events.map((event, index) => ({
    eventId: event.id || `event-${index}`,
    summary: event.summary,
    dateIso: event.dateIso,
    allDay: event.allDay ?? false,
  }));
}

export function mapIcsEvents(text: string): CalendarImportEventInput[] {
  return parseIcsEntries(text).map((entry, index) =>
    entry.kind === 'event'
      ? {
          eventId: entry.uid || `event-${index}`,
          summary: entry.summary,
          dateIso: entry.startIso,
          allDay: entry.allDay,
        }
      : {
          eventId: entry.uid || `event-${index}`,
          summary: '',
          dateIso: entry.startIso,
          allDay: entry.allDay,
          skipReason: 'This calendar entry has no title, so there is nothing to save.',
        }
  );
}

export function seedRefusalFor(
  seedLabel: string,
  initialIcsText: string | undefined,
  initialEvents: CalendarImportSourceEvent[] | undefined
): string | null {
  if (!seedLabel) return null;
  if (initialIcsText) {
    if (initialIcsText.length > MAX_ICS_FILE_BYTES) return icsRefusal(seedLabel, 'is over the 2 MB calendar file limit.');
    return icsTextCapRefusal(initialIcsText, seedLabel);
  }
  if (initialEvents && initialEvents.length > MAX_ICS_EVENTS) return icsRefusal(seedLabel, 'has over 1,000 events, so it was not opened.');
  return null;
}
