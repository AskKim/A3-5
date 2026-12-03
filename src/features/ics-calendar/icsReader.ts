/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads events back out of an .ics calendar file, so a calendar the keeper already
 * keeps can be brought in instead of retyped.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Minimal iCalendar reader: `parseIcsEvents(text)` returns one record per `VEVENT` it can title.
 *
 * The writer beside this file (`icsBuilder.ts`) emits what this reads, but the reader is deliberately
 * tolerant, because the input is usually a calendar export from another program:
 *
 * - CRLF, LF and lone CR all split lines; a continuation line (one starting with a space or tab) is
 *   folded back onto the previous one, as RFC 5545 requires.
 * - `SUMMARY` is unescaped (`\\n`, `\\,`, `\\;` and `\\\\`), because a title is the only thing the
 *   importer reads and an escaped comma would otherwise break the animal names inside it.
 * - `DTSTART;VALUE=DATE:20261203` becomes an all-day `2026-12-03`; a date-time is kept as its ISO
 *   instant when it carries `Z`, otherwise as the local wall-clock string it states.
 * - Anything outside a `VEVENT`, and any event without a summary, is skipped rather than reported:
 *   a calendar file legitimately carries alarms, time zones and VTODOs this app has no use for.
 *
 * No livestock vocabulary lives here — the caller decides what a title means.
 */

export interface ParsedCalendarEvent {
  /** `UID` when the file has one, otherwise `''`; callers must not rely on it being unique. */
  uid: string;
  summary: string;
  /** `YYYY-MM-DD` for an all-day event, otherwise the date-time the file states. */
  startIso: string;
  allDay: boolean;
}

/** Undoes RFC 5545 text escaping for the property values this reader uses. */
function unescapeIcsText(value: string): string {
  return value.replace(/\\([\\;,nN])/g, (_match, ch: string) => {
    if (ch === 'n' || ch === 'N') return '\n';
    return ch;
  });
}

/** Turns an iCalendar DATE or DATE-TIME value into what the importer compares against. */
function normalizeIcsDate(raw: string): { startIso: string; allDay: boolean } {
  const value = raw.trim();
  const dateOnly = /^(\d{4})(\d{2})(\d{2})$/.exec(value);
  if (dateOnly) {
    return { startIso: `${dateOnly[1]}-${dateOnly[2]}-${dateOnly[3]}`, allDay: true };
  }
  const dateTime = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/.exec(value);
  if (dateTime) {
    const [, y, mo, d, h, mi, s, z] = dateTime;
    const day = `${y}-${mo}-${d}`;
    return { startIso: z ? `${day}T${h}:${mi}:${s}Z` : `${day}T${h}:${mi}:${s}`, allDay: false };
  }
  return { startIso: '', allDay: false };
}

/** Splits a content line into its property name (without parameters) and its value. */
function splitContentLine(line: string): { name: string; value: string } | null {
  const colon = line.indexOf(':');
  if (colon <= 0) return null;
  const head = line.slice(0, colon);
  const name = head.split(';')[0].trim().toUpperCase();
  return { name, value: line.slice(colon + 1) };
}

/**
 * Reads every titled event out of an .ics document. The order is the file's order, which is the order
 * a keeper expects to see their calendar in.
 */
export function parseIcsEvents(text: string): ParsedCalendarEvent[] {
  if (!text) return [];

  const rawLines = text.replace(/\r\n?/g, '\n').split('\n');
  const lines: string[] = [];
  for (const line of rawLines) {
    if (/^[ \t]/.test(line) && lines.length > 0) {
      lines[lines.length - 1] += line.slice(1);
      continue;
    }
    lines.push(line);
  }

  const events: ParsedCalendarEvent[] = [];
  let inEvent = false;
  let uid = '';
  let summary = '';
  let startRaw = '';
  let hasStart = false;

  const flush = () => {
    const title = summary.trim();
    if (title) {
      const { startIso, allDay } = hasStart
        ? normalizeIcsDate(startRaw)
        : { startIso: '', allDay: false };
      events.push({ uid, summary: title, startIso, allDay });
    }
    uid = '';
    summary = '';
    startRaw = '';
    hasStart = false;
  };

  for (const line of lines) {
    const upper = line.trim().toUpperCase();
    if (upper === 'BEGIN:VEVENT') {
      inEvent = true;
      uid = '';
      summary = '';
      startRaw = '';
      hasStart = false;
      continue;
    }
    if (upper === 'END:VEVENT') {
      if (inEvent) flush();
      inEvent = false;
      continue;
    }
    if (!inEvent) continue;

    const parsed = splitContentLine(line);
    if (!parsed) continue;
    if (parsed.name === 'UID') uid = parsed.value.trim();
    else if (parsed.name === 'SUMMARY') summary = unescapeIcsText(parsed.value);
    else if (parsed.name === 'DTSTART') {
      startRaw = parsed.value;
      hasStart = true;
    }
  }

  return events;
}
