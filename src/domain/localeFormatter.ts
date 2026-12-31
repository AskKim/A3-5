/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One shared formatter for dates, times, weekdays and month names. Anything a
 * person reads follows the device locale; machine file names stay in UTC (see backupTimestampSlug.ts).
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Every function takes an optional `locale`; with no locale it passes `undefined` to
 * `Intl.DateTimeFormat`, which means the device locale. Callers must not pass `'en-US'` or another
 * fixed locale for keeper-visible text. Tests with an explicit locale pin the rule in one place.
 */

export type DateInput = Date | number | string;

type FormatterOptions = Intl.DateTimeFormatOptions;
type DateFormatter = (value: DateInput, locale?: string) => string;

const DATE_READABLE: FormatterOptions = { month: 'short', day: 'numeric', year: 'numeric' };
const DATE_READABLE_UTC: FormatterOptions = { ...DATE_READABLE, timeZone: 'UTC' };
const TIME_HMS: FormatterOptions = { hour: 'numeric', minute: '2-digit', second: '2-digit' };

function formatDate(value: DateInput, locale: string | undefined, options: FormatterOptions): string {
  const date = value instanceof Date ? value : new Date(value);
  if (isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale ?? undefined, options).format(date);
}

function dateFormatter(options: FormatterOptions): DateFormatter {
  return (value, locale) => formatDate(value, locale, options);
}

/** Short local date and time with seconds, e.g. backup vault stamps. */
export const formatLocalDateTime = dateFormatter({
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  second: '2-digit',
});

/** Readable local date and time, month name first in en-US but in device order elsewhere. */
export const formatLocalDateTimeReadable = dateFormatter({
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

/** Readable local date without a time, e.g. a drill stamp made from an instant. */
export const formatLocalDateReadable = dateFormatter(DATE_READABLE);

/** Local time with seconds in device order and 12- or 24-hour clock. */
export const formatLocalTime = dateFormatter(TIME_HMS);

/** Local time with seconds and a short zone label, for diagnostics and logs. */
export const formatLocalTimeWithZone = dateFormatter({
  hour: 'numeric',
  minute: '2-digit',
  second: '2-digit',
  timeZoneName: 'short',
});

/** A calendar date (`YYYY-MM-DD`) read as UTC so its day never slides. */
export const formatReadableDateUtc = dateFormatter(DATE_READABLE_UTC);

/** Short weekday name for a UTC date. */
export const formatShortWeekday = dateFormatter({ weekday: 'short', timeZone: 'UTC' });

/** Short month name for a UTC date. */
export const formatShortMonth = dateFormatter({ month: 'short', timeZone: 'UTC' });

/** Long month and year for a UTC date, e.g. a calendar heading. */
export const formatMonthYear = dateFormatter({ month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Long date for a local date, e.g. a day cell's screen-reader name. */
export const formatLongDate = dateFormatter({
  weekday: 'short',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/** Numeric local date in device order; an optional time zone pins an instant to that zone. */
export function formatLocalDate(value: DateInput, locale?: string, timeZone?: string): string {
  return formatDate(value, locale, timeZone ? { timeZone } : {});
}

/** First day of the week for the device locale: 0 Sunday, 1 Monday, ... 6 Saturday. */
export function firstDayOfWeek(locale?: string): number {
  const resolved = locale ?? Intl.DateTimeFormat().resolvedOptions().locale;
  const localeInfo = new Intl.Locale(resolved) as Intl.Locale & {
    weekInfo?: { firstDay?: number };
    getWeekInfo?: () => { firstDay?: number };
  };
  const firstDay =
    typeof localeInfo.getWeekInfo === 'function'
      ? localeInfo.getWeekInfo().firstDay
      : localeInfo.weekInfo?.firstDay;
  return typeof firstDay === 'number' && firstDay >= 1 && firstDay <= 7 ? firstDay % 7 : 0;
}

/** Seven short weekday headers in the device locale, starting on its first day of the week. */
export function weekdayHeaders(locale?: string): string[] {
  const start = firstDayOfWeek(locale);
  const dayMs = 86400000;
  return Array.from({ length: 7 }, (_, index) =>
    formatShortWeekday(new Date(Date.UTC(2024, 0, 7) + ((start + index) % 7) * dayMs), locale)
  );
}
