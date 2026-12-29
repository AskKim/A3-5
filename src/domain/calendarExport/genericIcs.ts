/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turns a list of events into one downloadable `.ics` calendar file.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Generic RFC 5545 ICS builder with escaped text, folded lines, deterministic UID and output metadata.
 */

import { utf8StringToBytes } from '@engine/binaryEncoding';
import { escapeIcsText, foldIcsContentLines } from '@engine/codecs/textFormats';
import { formatUtcStamp } from '@engine/codecs/icsStamp';
import { sha256HexPure } from '@engine/primitives/crypto';
import { sanitizePlainText, sanitizeSingleLineText, slugifySegment } from '@engine/primitives/sanitization';
import { addDaysIso } from '../models';
import { isRealIsoCalendarDate } from './taskTitlesAndDeepLinks';

interface GenericIcsEventInput {
  readonly uid?: string;
  readonly title: string;
  readonly description?: string;
  readonly location?: string;
  readonly url?: string;
  readonly allDay?: boolean;
  readonly startDateIso?: string;
  readonly endDateIso?: string;
  readonly startDateTime?: string;
  readonly endDateTime?: string;
}

interface GenericIcsEventExportOptions {
  readonly calendarName?: string;
  readonly prodId?: string;
  readonly uidDomain?: string;
  readonly defaultDurationMinutes?: number;
  readonly dtStampIso?: string;
}

export interface GenericIcsEventExportOutput {
  readonly icsText: string;
  readonly bytes: Uint8Array;
  readonly eventCount: number;
  readonly suggestedFilename: string;
}

interface FormattedExportIcsDateTime {
  readonly value: string;
  readonly hasZone: boolean;
}

/** Converts an RFC 3339 date-time to compact UTC (Z) or floating local iCalendar form. */
function formatExportIcsDateTime(raw: string | undefined): FormattedExportIcsDateTime | null {
  const value = (raw || '').trim();
  if (!value) return null;
  if (/(?:Z|[+-]\d{2}:?\d{2})$/.test(value)) {
    const parsed = new Date(value);
    if (!Number.isFinite(parsed.getTime())) return null;
    return { value: parsed.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), hasZone: true };
  }
  const match = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/.exec(value);
  if (!match) return null;
  return {
    value: `${match[1].replace(/-/g, '')}T${match[2]}${match[3]}${match[4] || '00'}`,
    hasZone: false,
  };
}

function addMinutesToExportIcsDateTime(
  formatted: FormattedExportIcsDateTime,
  minutes: number
): FormattedExportIcsDateTime {
  const compact = formatted.value;
  const year = Number(compact.slice(0, 4));
  const month = Number(compact.slice(4, 6));
  const day = Number(compact.slice(6, 8));
  const hour = Number(compact.slice(9, 11));
  const minute = Number(compact.slice(11, 13));
  const second = Number(compact.slice(13, 15));
  const dt = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  dt.setUTCMinutes(dt.getUTCMinutes() + Math.max(1, minutes));
  const next = `${String(dt.getUTCFullYear()).padStart(4, '0')}${String(dt.getUTCMonth() + 1).padStart(2, '0')}${String(dt.getUTCDate()).padStart(2, '0')}T${String(dt.getUTCHours()).padStart(2, '0')}${String(dt.getUTCMinutes()).padStart(2, '0')}${String(dt.getUTCSeconds()).padStart(2, '0')}`;
  return { value: formatted.hasZone ? `${next}Z` : next, hasZone: formatted.hasZone };
}

/**
 * Builds an `.ics` from events that already carry exact start and end values: all-day events as
 * RFC 5545 DATE values and timed events as UTC (or floating) DATE-TIME values, with explicit UIDs,
 * escaping, 75-octet folding and CRLF line endings.
 */
export function buildGenericIcsCalendarFromEvents(
  events: readonly GenericIcsEventInput[],
  options: GenericIcsEventExportOptions = {}
): GenericIcsEventExportOutput {
  const calName = sanitizeSingleLineText(options.calendarName || 'Calendar Export', 120);
  const prodId = options.prodId || '-//CoreModules//CalendarFeed//EN';
  const uidDomain = options.uidDomain || 'local.calendar';
  const dtStamp = formatUtcStamp(options.dtStampIso || new Date().toISOString());
  const defaultDuration = options.defaultDurationMinutes ?? 30;

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${prodId}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calName)}`,
  ];

  let count = 0;
  for (const event of events) {
    const allDayStart = isRealIsoCalendarDate(event.startDateIso) ? event.startDateIso : undefined;
    const timedStart = formatExportIcsDateTime(event.startDateTime);
    const useAllDay = Boolean(allDayStart && (!timedStart || event.allDay));
    if (!useAllDay && !timedStart) continue;

    let dtStartLine: string;
    let dtEndLine: string;
    let startKey: string;
    if (useAllDay) {
      const startIso = allDayStart as string;
      const nextDayIso = addDaysIso(startIso, 1);
      if (!nextDayIso) continue;
      const compactStart = startIso.replace(/-/g, '');
      const candidateEnd = isRealIsoCalendarDate(event.endDateIso)
        ? event.endDateIso
        : nextDayIso;
      const compactEnd =
        candidateEnd > startIso
          ? candidateEnd.replace(/-/g, '')
          : nextDayIso.replace(/-/g, '');
      dtStartLine = `DTSTART;VALUE=DATE:${compactStart}`;
      dtEndLine = `DTEND;VALUE=DATE:${compactEnd}`;
      startKey = `D${startIso}`;
    } else {
      const start = timedStart as FormattedExportIcsDateTime;
      const parsedEnd = formatExportIcsDateTime(event.endDateTime);
      const end =
        parsedEnd && parsedEnd.value > start.value
          ? parsedEnd
          : addMinutesToExportIcsDateTime(start, defaultDuration);
      dtStartLine = `DTSTART:${start.value}`;
      dtEndLine = `DTEND:${end.value}`;
      startKey = `T${start.value}`;
    }

    const summary = sanitizeSingleLineText(event.title || 'Calendar Event', 200) || 'Calendar Event';
    const suppliedUid = sanitizeSingleLineText(event.uid || '', 500);
    const uid =
      suppliedUid || `${sha256HexPure(`${event.title}:${startKey}`).slice(0, 16)}@${uidDomain}`;
    count += 1;
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${escapeIcsText(uid)}`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(dtStartLine);
    lines.push(dtEndLine);
    lines.push(`SUMMARY:${escapeIcsText(summary)}`);
    if (event.description) {
      lines.push(`DESCRIPTION:${escapeIcsText(sanitizePlainText(event.description, 4000))}`);
    }
    if (event.location) {
      lines.push(`LOCATION:${escapeIcsText(sanitizeSingleLineText(event.location, 200))}`);
    }
    if (event.url) {
      lines.push(`URL:${sanitizeSingleLineText(event.url, 500)}`);
    }
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  const icsText = `${foldIcsContentLines(lines).join('\r\n')}\r\n`;
  return {
    icsText,
    bytes: utf8StringToBytes(icsText),
    eventCount: count,
    suggestedFilename: `${slugifySegment(calName, 'calendar')}.ics`,
  };
}
