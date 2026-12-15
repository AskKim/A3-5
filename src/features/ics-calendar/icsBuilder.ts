/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Writes calendar entries in the standard .ics format, so dates can be added to any calendar app.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Content-Agnostic RFC 5545 iCalendar (`.ics`) Builder (`@features/ics-calendar/icsBuilder.ts`).
 *
 * Zero domain terms, zero DOM dependencies, zero cross-feature imports.
 */

import { utf8StringToBytes } from '@engine/binaryEncoding';
import { escapeIcsText, foldIcsContentLines, formatIcsAlarmTrigger } from '@engine/codecs/textFormats';
import { sha256HexPure } from '@engine/primitives/crypto';
import {
  sanitizePlainText,
  sanitizeSingleLineText,
  slugifySegment,
} from '@engine/primitives/sanitization';
import type { IFeatureModule } from '../featureModule.interface';

export interface GenericCalendarEventInput {
  readonly id: string;
  readonly title: string;
  readonly dateIso: string;
  readonly allDay?: boolean;
  readonly startHour?: number;
  readonly startMinute?: number;
  readonly durationMinutes?: number;
  readonly description?: string;
  readonly location?: string;
  readonly url?: string;
  readonly categories?: readonly string[];
  readonly alarmMinutesList?: readonly number[];
}

export interface GenericIcsBuildOptions {
  readonly calendarName?: string;
  readonly prodId?: string;
  readonly uidDomain?: string;
  readonly defaultHour?: number;
  readonly defaultMinute?: number;
  readonly defaultDurationMinutes?: number;
  readonly dtStampIso?: string;
}

export interface GenericIcsOutput {
  readonly icsText: string;
  readonly bytes: Uint8Array;
  readonly eventCount: number;
  readonly suggestedFilename: string;
}

export { escapeIcsText, formatIcsAlarmTrigger };

function formatUtcStamp(isoUtc?: string): string {
  const source = isoUtc || new Date().toISOString();
  // A value carrying an offset (`…+02:00`) or a zone is a real instant: convert it to UTC before
  // stripping separators, otherwise the stamp claims UTC while keeping the caller's local hour.
  if (/(?:[+-]\d{2}:\d{2}|Z)$/.test(source)) {
    const parsed = new Date(source);
    if (Number.isFinite(parsed.getTime())) {
      return parsed.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    }
  }
  const clean = source.replace(/[-:]/g, '').replace(/\.\d+/, '');
  return clean.endsWith('Z') ? clean : `${clean}Z`;
}

function addMinutesToDateAndTime(
  dateIso: string,
  hour: number,
  minute: number,
  durationMinutes: number
): string {
  const [year, month, day] = dateIso.split('-').map((n) => Number(n));
  const dt = new Date(Date.UTC(year || 1970, (month || 1) - 1, day || 1, hour, minute, 0));
  dt.setUTCMinutes(dt.getUTCMinutes() + Math.max(1, durationMinutes));
  const y = String(dt.getUTCFullYear()).padStart(4, '0');
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  const hh = String(dt.getUTCHours()).padStart(2, '0');
  const mm = String(dt.getUTCMinutes()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}00`;
}

function nextIsoDay(dateIso: string): string {
  const [year, month, day] = dateIso.split('-').map((n) => Number(n));
  const dt = new Date(Date.UTC(year || 1970, (month || 1) - 1, day || 1));
  dt.setUTCDate(dt.getUTCDate() + 1);
  const y = String(dt.getUTCFullYear()).padStart(4, '0');
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

/**
 * Builds an RFC 5545 compliant `.ics` calendar string and byte payload from generic event inputs.
 *
 * @param events List of calendar event descriptors (all-day or timed, with optional alarms)
 * @param options Calendar name, prodId, domain, and default duration options
 * @returns GenericIcsOutput with icsText, binary bytes, eventCount, and suggestedFilename
 */
export function buildGenericIcsCalendar(
  events: readonly GenericCalendarEventInput[],
  options: GenericIcsBuildOptions = {}
): GenericIcsOutput {
  const calName = sanitizeSingleLineText(options.calendarName || 'Schedule Export', 120);
  const prodId = options.prodId || '-//CoreModules//CalendarFeed//EN';
  const uidDomain = options.uidDomain || 'local.calendar';
  const dtStamp = formatUtcStamp(options.dtStampIso);
  const defaultHour = options.defaultHour ?? 9;
  const defaultMinute = options.defaultMinute ?? 0;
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
    if (!/^\d{4}-\d{2}-\d{2}$/.test(event.dateIso)) {
      continue;
    }
    count += 1;
    const summary = sanitizeSingleLineText(event.title || 'Scheduled Event', 180);
    const uidHash = sha256HexPure(`${event.id}:${event.dateIso}:${summary}`).slice(0, 16);
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${event.id || uidHash}@${uidDomain}`);
    lines.push(`DTSTAMP:${dtStamp}`);

    if (event.allDay) {
      const compactStart = event.dateIso.replace(/-/g, '');
      const compactEnd = nextIsoDay(event.dateIso);
      lines.push(`DTSTART;VALUE=DATE:${compactStart}`);
      lines.push(`DTEND;VALUE=DATE:${compactEnd}`);
    } else {
      const h = event.startHour ?? defaultHour;
      const m = event.startMinute ?? defaultMinute;
      const hh = String(h).padStart(2, '0');
      const mm = String(m).padStart(2, '0');
      const compactStart = `${event.dateIso.replace(/-/g, '')}T${hh}${mm}00`;
      const compactEnd = addMinutesToDateAndTime(
        event.dateIso,
        h,
        m,
        event.durationMinutes ?? defaultDuration
      );
      lines.push(`DTSTART:${compactStart}`);
      lines.push(`DTEND:${compactEnd}`);
    }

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
    if (event.categories && event.categories.length > 0) {
      lines.push(
        `CATEGORIES:${event.categories.map((c) => escapeIcsText(c)).join(',')}`
      );
    }

    for (const mins of event.alarmMinutesList ?? []) {
      lines.push('BEGIN:VALARM');
      lines.push('ACTION:DISPLAY');
      lines.push(`DESCRIPTION:${escapeIcsText(summary)}`);
      lines.push(`TRIGGER:${formatIcsAlarmTrigger(mins)}`);
      lines.push('END:VALARM');
    }

    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  const icsText = `${foldIcsContentLines(lines).join('\r\n')}\r\n`;

  return {
    icsText,
    bytes: utf8StringToBytes(icsText),
    eventCount: count,
    suggestedFilename: `${slugifySegment(calName, 'schedule')}.ics`,
  };
}

/** One event with full start/end values, as a fetched calendar supplies it. */
export interface GenericIcsEventInput {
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

function isRealIsoDate(iso: string | undefined): iso is string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [year, month, day] = iso.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

function addDaysToIsoDate(iso: string, days: number): string {
  const [year, month, day] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(year || 1970, (month || 1) - 1, day || 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  return `${String(dt.getUTCFullYear()).padStart(4, '0')}${String(dt.getUTCMonth() + 1).padStart(2, '0')}${String(dt.getUTCDate()).padStart(2, '0')}`;
}

interface FormattedIcsDateTime {
  readonly value: string;
  readonly hasZone: boolean;
}

/** Converts an RFC 3339 date-time to compact UTC (Z) or floating local iCalendar form. */
function formatIcsDateTime(raw: string | undefined): FormattedIcsDateTime | null {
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

function addMinutesToIcsDateTime(formatted: FormattedIcsDateTime, minutes: number): FormattedIcsDateTime {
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
  options: GenericIcsBuildOptions = {}
): GenericIcsOutput {
  const calName = sanitizeSingleLineText(options.calendarName || 'Calendar Export', 120);
  const prodId = options.prodId || '-//CoreModules//CalendarFeed//EN';
  const uidDomain = options.uidDomain || 'local.calendar';
  const dtStamp = formatUtcStamp(options.dtStampIso);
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
    const allDayStart = isRealIsoDate(event.startDateIso) ? event.startDateIso : undefined;
    const timedStart = formatIcsDateTime(event.startDateTime);
    const useAllDay = Boolean(allDayStart && (!timedStart || event.allDay));
    if (!useAllDay && !timedStart) continue;

    let dtStartLine: string;
    let dtEndLine: string;
    let startKey: string;
    if (useAllDay) {
      const startIso = allDayStart as string;
      const candidateEnd = isRealIsoDate(event.endDateIso)
        ? event.endDateIso
        : addDaysToIsoDate(startIso, 1);
      const endIso = candidateEnd > startIso ? candidateEnd : addDaysToIsoDate(startIso, 1);
      dtStartLine = `DTSTART;VALUE=DATE:${startIso.replace(/-/g, '')}`;
      dtEndLine = `DTEND;VALUE=DATE:${endIso.replace(/-/g, '')}`;
      startKey = `D${startIso}`;
    } else {
      const start = timedStart as FormattedIcsDateTime;
      const parsedEnd = formatIcsDateTime(event.endDateTime);
      const end =
        parsedEnd && parsedEnd.value > start.value
          ? parsedEnd
          : addMinutesToIcsDateTime(start, defaultDuration);
      dtStartLine = `DTSTART:${start.value}`;
      dtEndLine = `DTEND:${end.value}`;
      startKey = `T${start.value}`;
    }

    const summary = sanitizeSingleLineText(event.title || 'Calendar Event', 180) || 'Calendar Event';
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

export function createIcsCalendarFeatureModule(): IFeatureModule<
  { calendarName?: string },
  { ready: boolean; calendarName?: string }
> {
  let ready = false;
  let calendarName: string | undefined;

  return {
    metadata: {
      id: 'ics-calendar',
      name: 'RFC 5545 Calendar Feed Builder',
      version: '1.0.0',
      description: 'Content-agnostic VCALENDAR/VEVENT/VALARM generator.',
    },
    async initialize(context) {
      calendarName = context.config?.calendarName;
      ready = true;
    },
    async dispose() {
      ready = false;
    },
    getStateSnapshot() {
      return { ready, calendarName };
    },
  };
}
