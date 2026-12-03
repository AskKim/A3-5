// @vitest-environment node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads back what another calendar wrote — folded lines, escaped commas, all-day
 * dates and date-times — and ignores everything that is not a titled event.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Guards for `parseIcsEvents`. Each case is a real calendar-export shape the importer meets.
 */
import { describe, expect, it } from 'vitest';
import { parseIcsEvents } from '../icsReader';

const wrap = (body: string) =>
  ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Test//EN', body, 'END:VCALENDAR'].join('\r\n');

describe('parseIcsEvents', () => {
  it('reads a titled all-day event with its UID and date', () => {
    const events = parseIcsEvents(
      wrap(
        [
          'BEGIN:VEVENT',
          'UID:event-1',
          'SUMMARY:SES - review with Ada x Bo',
          'DTSTART;VALUE=DATE:20261203',
          'END:VEVENT',
        ].join('\r\n')
      )
    );
    expect(events).toEqual([
      { uid: 'event-1', summary: 'SES - review with Ada x Bo', startIso: '2026-12-03', allDay: true },
    ]);
  });

  it('joins a folded summary and unescapes its commas', () => {
    const events = parseIcsEvents(
      wrap(
        [
          'BEGIN:VEVENT',
          'SUMMARY:SES - review with Ada\\, the',
          '  and Bo',
          'DTSTART:20261203T090000Z',
          'END:VEVENT',
        ].join('\n')
      )
    );
    expect(events).toHaveLength(1);
    expect(events[0].summary).toBe('SES - review with Ada, the and Bo');
    expect(events[0].startIso).toBe('2026-12-03T09:00:00Z');
    expect(events[0].allDay).toBe(false);
  });

  it('keeps a local date-time as the wall clock it states', () => {
    const events = parseIcsEvents(
      wrap(['BEGIN:VEVENT', 'SUMMARY:Session check', 'DTSTART:20261203T090000', 'END:VEVENT'].join('\n'))
    );
    expect(events[0].startIso).toBe('2026-12-03T09:00:00');
  });

  it('skips untitled events and non-event components', () => {
    const events = parseIcsEvents(
      wrap(
        [
          'BEGIN:VTODO',
          'SUMMARY:Not an event',
          'END:VTODO',
          'BEGIN:VEVENT',
          'DTSTART;VALUE=DATE:20261204',
          'END:VEVENT',
          'BEGIN:VEVENT',
          'SUMMARY:SES - review with A x B',
          'DTSTART;VALUE=DATE:20261205',
          'END:VEVENT',
        ].join('\n')
      )
    );
    expect(events.map((event) => event.summary)).toEqual(['SES - review with A x B']);
  });

  it('reports no start rather than inventing one', () => {
    const events = parseIcsEvents(
      wrap(['BEGIN:VEVENT', 'SUMMARY:SES - review with A x B', 'END:VEVENT'].join('\n'))
    );
    expect(events[0].startIso).toBe('');
    expect(events[0].allDay).toBe(false);
  });

  it('returns nothing for empty or non-calendar text', () => {
    expect(parseIcsEvents('')).toEqual([]);
    expect(parseIcsEvents('just some notes')).toEqual([]);
  });
});
