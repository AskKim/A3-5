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

function toValidDate(value: DateInput): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatter(locale: string | undefined, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(locale ?? undefined, options);
}

/** Short local date and time with seconds, e.g. backup vault stamps. */
export function formatLocalDateTime(value: DateInput, locale?: string): string {
  const date = toValidDate(value);
  if (!date) return '';
  return formatter(locale, {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}

/** Readable local date and time, month name first in en-US but in device order elsewhere. */
export function formatLocalDateTimeReadable(value: DateInput, locale?: string): string {
  const date = toValidDate(value);
  if (!date) return '';
  return formatter(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

/** Readable local date without a time, e.g. a drill stamp made from an instant. */
export function formatLocalDateReadable(value: DateInput, locale?: string): string {
  const date = toValidDate(value);
  if (!date) return '';
  return formatter(locale, { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
}

/** Numeric local date in device order; an optional time zone pins an instant to that zone. */
export function formatLocalDate(value: DateInput, locale?: string, timeZone?: string): string {
  const date = toValidDate(value);
  if (!date) return '';
  return formatter(locale, timeZone ? { timeZone } : {}).format(date);
}

/** Local time with seconds in device order and 12- or 24-hour clock. */
export function formatLocalTime(value: DateInput, locale?: string): string {
  const date = toValidDate(value);
  if (!date) return '';
  return formatter(locale, {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}

/** Local time with seconds and a short zone label, for diagnostics and logs. */
export function formatLocalTimeWithZone(value: DateInput, locale?: string): string {
  const date = toValidDate(value);
  if (!date) return '';
  return formatter(locale, {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short',
  }).format(date);
}

/** A calendar date (`YYYY-MM-DD`) read as UTC so its day never slides. */
export function formatReadableDateUtc(date: Date, locale?: string): string {
  return formatter(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/** Short weekday name for a UTC date. */
export function formatShortWeekday(date: Date, locale?: string): string {
  return formatter(locale, { weekday: 'short', timeZone: 'UTC' }).format(date);
}

/** Short month name for a UTC date. */
export function formatShortMonth(date: Date, locale?: string): string {
  return formatter(locale, { month: 'short', timeZone: 'UTC' }).format(date);
}

/** Long month and year for a UTC date, e.g. a calendar heading. */
export function formatMonthYear(date: Date, locale?: string): string {
  return formatter(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
}

/** Long date for a local date, e.g. a day cell's screen-reader name. */
export function formatLongDate(date: Date, locale?: string): string {
  return formatter(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/** First day of the week for the device locale: 0 Sunday, 1 Monday, ... 6 Saturday. */
export function firstDayOfWeek(locale?: string): number {
  const resolved = locale ?? Intl.DateTimeFormat().resolvedOptions().locale;
  const localeInfo = new Intl.Locale(resolved) as Intl.Locale & {
    weekInfo?: { firstDay?: number };
    getWeekInfo?: () => { firstDay?: number };
  };
  const info =
    typeof localeInfo.getWeekInfo === 'function'
      ? localeInfo.getWeekInfo()
      : localeInfo.weekInfo;
  const firstDay = info?.firstDay;
  if (typeof firstDay !== 'number' || !Number.isFinite(firstDay) || firstDay < 1 || firstDay > 7) {
    return 0;
  }
  return firstDay % 7;
}

/** Seven short weekday headers in the device locale, starting on its first day of the week. */
export function weekdayHeaders(locale?: string): string[] {
  const start = firstDayOfWeek(locale);
  const sundayMs = Date.UTC(2024, 0, 7);
  const dayMs = 24 * 60 * 60 * 1000;
  return Array.from({ length: 7 }, (_, index) =>
    formatShortWeekday(new Date(sundayMs + ((start + index) % 7) * dayMs), locale)
  );
}
