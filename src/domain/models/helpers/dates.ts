/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Calendar-date parsing, validation, shifting, day differences, date windows and pre-birth date warnings.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/domain/models/helpers.ts` (R10(a)); the barrel re-exports them.
 */

import { localDateIsoFromDate } from '@engine/primitives/localDate';
import { YMD_DATE } from '../primitives';
import type { WorkspaceSnapshot } from '../ledgerAndModules';
import { nowEpochMs } from './clockAndIds';

/** The recent default (4 back, 3 ahead) and wider preset (12 back, 3 ahead). */
export function calendarDateWindowPreset(
  preset: 'recent' | 'wider',
  referenceIso: string = todayDateIso()
): { fromIso: string; toIso: string } {
  const monthsBack = preset === 'wider' ? 12 : 4;
  return {
    fromIso: shiftIsoDateByMonths(referenceIso, -monthsBack),
    toIso: shiftIsoDateByMonths(referenceIso, 3),
  };
}

/**
 * Returns today's local calendar date as `YYYY-MM-DD` using the clock-skew-adjusted time.
 */
/**
 * Formats a `Date` as `YYYY-MM-DD` in UTC, shared by the two functions that answer from a UTC date.
 * The local-time `todayDateIso` below is deliberately not one of them: it asks for the keeper's own
 * calendar day, and reading its getters in UTC would answer yesterday before the UTC midnight.
 */
function utcDateIsoFromDate(dt: Date): string {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Local calendar date of an ISO timestamp ('' when unreadable). */
export function localDateOfTimestamp(iso: string | undefined): string {
  if (!iso) return '';
  const dt = new Date(iso);
  return Number.isNaN(dt.getTime()) ? iso.slice(0, 10) : localDateIsoFromDate(dt);
}

export function todayDateIso(): string {
  return localDateIsoFromDate(new Date(nowEpochMs()));
}

/**
 * Returns the local calendar date (`YYYY-MM-DD`) of an ISO instant in the device's zone,
 * using the same local-date route as `todayDateIso()`.
 */
export function localDayIso(instantIso: string): string {
  return localDateIsoFromDate(new Date(instantIso));
}

/** The latest care date allowed: the keeper's own device day, or the adjusted today when later. */
export function recordDateUpperBoundIso(): string {
  const adjustedTodayIso = todayDateIso();
  const deviceTodayIso = localDateIsoFromDate(new Date());
  return deviceTodayIso > adjustedTodayIso ? deviceTodayIso : adjustedTodayIso;
}

/**
 * A care log or Bench entry cannot predate the animal or happen after today. Returns the plain
 * sentence to show beside the action, or null when the date is fine. Blank or malformed dates
 * fall back to today, matching the Bench plan's own date fallback. A date the keeper picked on
 * their own device calendar is never ahead of today from where they stand.
 */
export function recordDateRefusalMessage(
  recordDateIso: string | undefined,
  birthDateIso: string,
  todayIso?: string,
  withdrawalDays = 0
): string | null {
  const boundTodayIso = todayIso ?? recordDateUpperBoundIso();
  const safeRecordDateIso = recordDateIso ?? '';
  const record = isValidYmdIso(safeRecordDateIso) ? safeRecordDateIso : boundTodayIso;
  if (isValidYmdIso(birthDateIso) && record < birthDateIso) {
    return `That date is before this animal's birth date of ${birthDateIso}. Pick a later date.`;
  }
  if (withdrawalDays > 0 && !addDaysIso(record, withdrawalDays)) {
    return `Too late: ${withdrawalDays}-day withdrawal.`;
  }
  if (record > boundTodayIso) {
    return 'That date is after today. Pick today or earlier.';
  }
  return null;
}

/** The refusal sentence for a kindling dated before its dam or sire was born, or `null` when possible. */
/** Plain sentences for saved dates before a birth date; the rows stay as written. */
export function collectPreBirthDateWarnings(
  snapshot: Pick<WorkspaceSnapshot, 'animals' | 'breedings' | 'careLogs'>
): string[] {
  const out: string[] = [];
  const animals = snapshot.animals || [];
  const birth = (id?: string) => animals.find((a) => a.id === id)?.birthDateIso;
  const addDateOrderIssue = (label: string, early?: string, late?: string) => {
    if (early && late && early < late) out.push(`${label}${early} before birth ${late}.`);
  };
  for (const l of snapshot.careLogs || []) addDateOrderIssue('', l.dateIso, birth(l.animalId));
  for (const b of snapshot.breedings || [])
    for (const id of [b.damId, b.sireId]) addDateOrderIssue('Kindling ', b.actualBirthDateIso, birth(id));
  for (const a of animals) {
    for (const id of [a.damId, a.sireId])
      addDateOrderIssue(`${a.name || a.id} `, a.birthDateIso, birth(id));
    for (const [kind, date] of [
      ['deceased', a.deceasedDateIso],
      ['sold', a.soldDateIso],
      ['cull', a.cullDateIso],
      ['weaned', a.weanedDateIso],
    ] as const)
      addDateOrderIssue(`${a.name || a.id} ${kind} date `, date, a.birthDateIso);
  }
  return out;
}

export function kindlingBeforeParentBirthMessage(
  kindlingDateIso: string,
  animals: readonly { id: string; name?: string; birthDateIso?: string }[],
  breeding: { damId?: string; sireId?: string; damName?: string; sireName?: string }
): string | null {
  const kindling = kindlingDateIso.slice(0, 10);
  if (!isValidYmdIso(kindling)) return null;
  const late: string[] = [];
  for (const role of ['Dam', 'Sire'] as const) {
    const id = role === 'Dam' ? breeding.damId : breeding.sireId;
    const stored = role === 'Dam' ? breeding.damName : breeding.sireName;
    const a = animals.find((x) => x.id === id);
    const born = ((a && a.birthDateIso) || '').slice(0, 10);
    if (!isValidYmdIso(born) || kindling >= born) continue;
    const name = (stored || (a && a.name) || '').trim();
    late.push(`${role}${name ? ` ${name}` : ''} (born ${born})`);
  }
  return late.length
    ? `Kindling ${kindlingDateIso} before its ${late.join(' and ')}. Pick a later date.`
    : null;
}

/**
 * Adds a signed integer number of calendar days to an ISO `YYYY-MM-DD` date string.
 *
 * Returns `''` for a base date it cannot read and for an offset that is not a finite number: a
 * non-finite offset used to reach `Date.UTC(..., NaN)` and answer the literal `NaN-NaN-NaN`, which
 * callers stored as a real due date (IMP-588). The empty answer is what every caller already drops.
 */

export function addDaysIso(baseDateIso: string, daysOffset: number): string {
  // An impossible base date (2026-02-31) is refused, never rolled into March;
  // an offset that lands outside the representable calendar is refused too.
  if (!isValidYmdIso(baseDateIso)) return '';
  if (!Number.isFinite(daysOffset)) return '';
  const parts = baseDateIso.trim().split('-').map(Number);
  const utc = Date.UTC(parts[0], parts[1] - 1, parts[2] + Math.round(daysOffset));
  if (!Number.isFinite(utc)) return '';
  const result = utcDateIsoFromDate(new Date(utc));
  return isValidYmdIso(result) ? result : '';
}

/**
 * Parses a strict `YYYY-MM-DD` calendar date as UTC-midnight epoch milliseconds.
 *
 * Surrounding whitespace is ignored (the input shape the two analytics copies already accepted);
 * anything that is not one real calendar date — a wrong shape, a padded month, `2025-02-29` —
 * returns `null` instead of `NaN`, so callers can drop the record rather than compare against a
 * bogus timestamp. One copy lives here because growth analytics, pedigree analytics and the report
 * generators all already import this module; the three local copies had drifted (the report one
 * skipped `.trim()`).
 */
export function parseIsoUtcMs(iso: string | undefined): number | null {
  if (!iso) return null;
  const trimmed = iso.trim();
  if (!YMD_DATE.test(trimmed)) return null;
  const [yStr, mStr, dStr] = trimmed.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  const ms = Date.UTC(year, month - 1, day);
  const dt = new Date(ms);
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) {
    return null;
  }
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Pure calendar day difference (`targetIso - baseIso`) using `Date.UTC` (zero DST/timezone drift).
 */
export function diffCalendarDaysIso(baseIso: string, targetIso: string): number | null {
  const base = parseIsoUtcMs(baseIso);
  const target = parseIsoUtcMs(targetIso);
  if (base === null || target === null) return null;
  return Math.round((target - base) / 86_400_000);
}

/** Splits a strict, real `YYYY-MM-DD` calendar day into `[year, month, day]`; else `null`. */
export function parseIsoDateParts(dateIso: string): [number, number, number] | null {
  if (!YMD_DATE.test(dateIso) || parseIsoUtcMs(dateIso) === null) return null;
  return dateIso.split('-').map(Number) as [number, number, number];
}

/**
 * Whole calendar months between two `YYYY-MM-DD` dates, clamped at month ends (Jan 31 → Feb 28 is
 * one month, not zero). Returns `null` for a malformed date. Use this whenever a rule is written in
 * calendar months; dividing days by an average month length overshoots real month spans and turns an
 * exact six-month anniversary into "five and a bit".
 */
export function calendarMonthsBetweenIso(earlierIso: string, laterIso: string): number | null {
  if (!YMD_DATE.test(earlierIso) || !YMD_DATE.test(laterIso)) {
    return null;
  }
  const [y1, m1, d1] = earlierIso.split('-').map(Number);
  const [y2, m2, d2] = laterIso.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  if (!Number.isFinite(t1) || !Number.isFinite(t2)) return null;
  let months = (y2 - y1) * 12 + (m2 - m1);
  // Day-of-month clamping: the later date must have reached the same day, or the month's last day
  // when the birth date is the 29th-31st and the target month is shorter.
  const daysInTargetMonth = new Date(Date.UTC(y2, m2, 0)).getUTCDate();
  if (d2 < Math.min(d1, daysInTargetMonth)) months -= 1;
  return months;
}

/** Moves an ISO calendar day by whole months, clamping the day to the target month. */
export function shiftIsoDateByMonths(dateIso: string, months: number): string {
  const parts = parseIsoDateParts(dateIso);
  if (!parts) return '';
  const target = parts[0] * 12 + (parts[1] - 1) + months;
  const year = Math.floor(target / 12);
  const month = ((target % 12) + 12) % 12;
  const day = Math.min(parts[2], new Date(Date.UTC(year, month + 1, 0)).getUTCDate());
  return `${String(year).padStart(4, '0')}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Converts epoch milliseconds (from legacy v3/v4 JSON backups) to `YYYY-MM-DD`.
 */
export function millisToDateIso(millis: number): string {
  if (!millis || millis <= 0) return '';
  const dt = new Date(millis);
  if (Number.isNaN(dt.getTime())) return '';
  return utcDateIsoFromDate(dt);
}

/** True for a string that is a real calendar day in `YYYY-MM-DD` form (`2026-13-01` is not). */
export function isValidYmdIso(iso: string | undefined): iso is string {
  if (!iso || !YMD_DATE.test(iso.trim())) return false;
  const [y, m, d] = iso.trim().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
