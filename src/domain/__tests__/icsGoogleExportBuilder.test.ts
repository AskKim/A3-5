import { describe, expect, it } from 'vitest';
import { utf8StringToBytes } from '@engine/binaryEncoding';
import { buildGenericIcsCalendarFromEvents } from '@askkim/pedigree-calendar/calendarExport';

const unfold = (icsText: string) => icsText.replace(/\r\n[ ]/g, '');
const linesOf = (icsText: string) => icsText.split('\r\n').filter((line) => line.length > 0);

describe('buildGenericIcsCalendarFromEvents', () => {
  it('builds a timed event in UTC with UID, escaped text, CRLF and 75-octet folding', () => {
    const { icsText, eventCount } = buildGenericIcsCalendarFromEvents(
      [
        {
          uid: 'evt-1@primary',
          title: 'Vet, visit; check\\done',
          description: 'Bring: meds, records;\nsecond line\\path',
          location: 'Clinic, Room 2; north',
          startDateTime: '2026-12-03T09:00:00-05:00',
          endDateTime: '2026-12-03T10:30:00-05:00',
        },
      ],
      { dtStampIso: '2026-12-01T10:00:00Z', calendarName: 'Google Calendar' }
    );

    expect(eventCount).toBe(1);
    expect(icsText.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(icsText.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(icsText.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
    for (const line of linesOf(icsText)) {
      expect(utf8StringToBytes(line).length).toBeLessThanOrEqual(75);
    }

    const text = unfold(icsText);
    expect(text).toContain('VERSION:2.0');
    expect(text).toContain('BEGIN:VEVENT');
    expect(text).toContain('UID:evt-1@primary');
    expect(text).toContain('DTSTAMP:20261201T100000Z');
    expect(text).toContain('DTSTART:20261203T140000Z');
    expect(text).toContain('DTEND:20261203T153000Z');
    expect(text).toContain('SUMMARY:Vet\\, visit\\; check\\\\done');
    expect(text).toContain('DESCRIPTION:Bring: meds\\, records\\;\\nsecond line\\\\path');
    expect(text).toContain('LOCATION:Clinic\\, Room 2\\; north');
    expect(text).toContain('END:VEVENT');
  });

  it('writes all-day events as DATE values and keeps a multi-day end date', () => {
    const { icsText } = buildGenericIcsCalendarFromEvents(
      [
        {
          uid: 'all-day-1@primary',
          title: 'Show weekend',
          allDay: true,
          startDateIso: '2026-12-04',
          endDateIso: '2026-12-06',
        },
        {
          uid: 'all-day-2@primary',
          title: 'Single day',
          allDay: true,
          startDateIso: '2026-12-10',
        },
      ],
      { dtStampIso: '2026-12-01T10:00:00Z' }
    );

    expect(icsText).toContain('DTSTART;VALUE=DATE:20261204\r\nDTEND;VALUE=DATE:20261206');
    expect(icsText).toContain('DTSTART;VALUE=DATE:20261210\r\nDTEND;VALUE=DATE:20261211');
    expect(icsText).not.toContain('T140000');
  });

  it('folds long multi-byte text on whole code points and defaults a missing timed end', () => {
    const description = 'Naïve ünïcode '.repeat(12) + '🏇🐇 ' + 'x'.repeat(120);
    const { icsText } = buildGenericIcsCalendarFromEvents(
      [
        {
          uid: 'evt-long@primary',
          title: 'Long entry ' + 'é'.repeat(90),
          description,
          startDateTime: '2026-12-03T09:00:00Z',
        },
      ],
      { dtStampIso: '2026-12-01T10:00:00Z' }
    );

    for (const line of linesOf(icsText)) {
      expect(utf8StringToBytes(line).length).toBeLessThanOrEqual(75);
      expect(line.includes('\uFFFD')).toBe(false);
    }
    expect(unfold(icsText)).toContain(description.replace(/\n/g, '\\n'));
    expect(icsText).toContain('DTSTART:20261203T090000Z');
    expect(icsText).toContain('DTEND:20261203T093000Z');
  });

  it('keeps a floating date-time without a zone suffix', () => {
    const { icsText } = buildGenericIcsCalendarFromEvents([
      {
        uid: 'floating@primary',
        title: 'Local reminder',
        startDateTime: '2026-12-03T09:00:00',
        endDateTime: '2026-12-03T09:45:00',
      },
    ]);

    expect(icsText).toContain('DTSTART:20261203T090000\r\nDTEND:20261203T094500');
  });

  it('skips an all-day event whose next day cannot be represented', () => {
    const { icsText, eventCount } = buildGenericIcsCalendarFromEvents([
      { uid: 'too-far@x', title: 'Too far', allDay: true, startDateIso: '9999-12-31' },
      { uid: 'real@x', title: 'Real day', allDay: true, startDateIso: '2026-12-04' },
    ]);

    expect(eventCount).toBe(1);
    expect(icsText).toContain('Real day');
    expect(icsText).not.toContain('Too far');
    expect(icsText).not.toContain('DTEND;VALUE=DATE:\r\n');
  });

  it('skips an event with no usable start and generates a UID when none is supplied', () => {
    const { icsText, eventCount } = buildGenericIcsCalendarFromEvents([
      { title: 'No date' },
      { title: 'Derived', startDateIso: '2026-12-04', allDay: true },
    ]);

    expect(eventCount).toBe(1);
    expect(icsText).not.toContain('No date');
    expect(icsText).toMatch(/UID:[^@\r\n]+@local\.calendar/);
  });
});
