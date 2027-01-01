/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pins the one locale rule: anything a person reads follows the device locale.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `localeFormatter.ts` must pass `undefined` as the locale when no locale is given, so
 * `Intl.DateTimeFormat` uses the device locale. Explicit locales below prove month names, date
 * order, 24-hour time and the first day of the week all follow the locale.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  firstDayOfWeek,
  formatLocalDate,
  formatLocalDateTime,
  formatLocalDateTimeReadable,
  formatLocalDateReadable,
  formatLocalTime,
  formatLocalTimeWithZone,
  formatLongDate,
  formatMonthYear,
  formatReadableDateUtc,
  formatShortMonth,
  formatShortWeekday,
  weekdayHeaders,
} from '../localeFormatter';

const DEC_10_UTC = new Date(Date.UTC(2026, 11, 10));
const DEC_INSTANT = new Date('2026-12-26T20:30:45.000Z');

afterEach(() => {
  vi.restoreAllMocks();
});

describe('localeFormatter — device locale by default', () => {
  it('passes undefined to Intl.DateTimeFormat so the device locale applies', () => {
    const spy = vi.spyOn(Intl, 'DateTimeFormat');
    formatReadableDateUtc(DEC_10_UTC);
    expect(spy).toHaveBeenCalledWith(undefined, expect.any(Object));
  });

  it('follows an explicit locale for readable dates, weekdays and month names', () => {
    expect(formatReadableDateUtc(DEC_10_UTC, 'en-US')).toBe('Dec 10, 2026');
    expect(formatReadableDateUtc(DEC_10_UTC, 'en-GB')).toBe('10 Dec 2026');
    expect(formatReadableDateUtc(DEC_10_UTC, 'de-DE')).toBe('10. Dez. 2026');
    expect(formatShortWeekday(DEC_10_UTC, 'en-US')).toBe('Thu');
    expect(formatShortWeekday(DEC_10_UTC, 'de-DE')).toBe('Do');
    expect(formatShortMonth(DEC_10_UTC, 'de-DE')).toBe('Dez');
    expect(formatMonthYear(DEC_10_UTC, 'de-DE')).toBe('Dezember 2026');
  });

  it('follows the locale for 12- or 24-hour time', () => {
    expect(formatLocalTime(DEC_INSTANT, 'en-US')).toMatch(/ (AM|PM)$/);
    expect(formatLocalTime(DEC_INSTANT, 'de-DE')).not.toMatch(/ (AM|PM)$/);
    expect(formatLocalTime(DEC_INSTANT, 'de-DE')).toMatch(/^\d{1,2}:\d{2}:\d{2}$/);
  });

  it('adds a zone label only in the diagnostics/log formatter', () => {
    const withoutZone = formatLocalTime(DEC_INSTANT, 'en-US');
    const withZone = formatLocalTimeWithZone(DEC_INSTANT, 'en-US');
    expect(withZone).not.toBe(withoutZone);
    expect(withZone).toMatch(/[A-Z]{2,}/);
  });

  it('formats full dates and readable local dates in device order', () => {
    expect(formatLocalDate(DEC_10_UTC, 'en-US', 'UTC')).toBe('12/10/2026');
    expect(formatLocalDate(DEC_10_UTC, 'en-GB', 'UTC')).toBe('10/12/2026');
    expect(formatLocalDateTimeReadable(DEC_INSTANT, 'en-US')).toMatch(/Dec 26, 2026/);
    expect(formatLocalDateReadable(DEC_INSTANT, 'en-US')).toMatch(/Dec 26, 2026/);
    expect(formatLocalDateTime(DEC_INSTANT, 'en-US')).toMatch(/\d{1,2}:\d{2}:\d{2}/);
    expect(formatLongDate(DEC_10_UTC, 'en-US')).toContain('December 10, 2026');
  });

  it('starts the calendar week on the locale first day', () => {
    expect(firstDayOfWeek('en-US')).toBe(0);
    expect(firstDayOfWeek('en-GB')).toBe(1);
    expect(weekdayHeaders('en-US')).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    expect(weekdayHeaders('en-GB')).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  });
});
