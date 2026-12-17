/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The inclusive past-to-future date window a spreadsheet import can use, with the same presets as the calendar import.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * CSV import date window (`src/domain/importers/csvDateWindow.ts`).
 *
 * Pure TypeScript, zero DOM dependencies. Rows are dated by their birth date, and a row with no
 * birth date is left out when a window is set, the same way the calendar dialog leaves out an
 * entry with no date.
 */

import { todayDateIso } from '../models';

/** The inclusive calendar-day window a CSV import keeps. Both edges are inclusive. */
export interface CsvDateWindow {
  fromIso: string;
  toIso: string;
}

export type CsvDateWindowChoice = 'all' | 'recent' | 'wider' | 'custom';

export type CsvDateWindowPreset = 'recent' | 'wider';

function padIsoPart(value: number, length: number): string {
  return String(value).padStart(length, '0');
}

function parseIsoDateParts(dateIso: string): [number, number, number] | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return [year, month, day];
}

/** Moves an ISO calendar day by whole months, clamping the day to the target month. */
export function shiftCsvDateByMonths(dateIso: string, months: number): string {
  const parts = parseIsoDateParts(dateIso);
  if (!parts) return '';
  const [year, month, day] = parts;
  const targetIndex = year * 12 + (month - 1) + months;
  const targetYear = Math.floor(targetIndex / 12);
  const targetMonth = ((targetIndex % 12) + 12) % 12;
  const daysInTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  return `${padIsoPart(targetYear, 4)}-${padIsoPart(targetMonth + 1, 2)}-${padIsoPart(
    Math.min(day, daysInTargetMonth),
    2
  )}`;
}

/** The recent preset (4 months back, 3 ahead) and the wider preset (12 months back, 3 ahead). */
export function csvDateWindowPreset(
  preset: CsvDateWindowPreset,
  referenceIso: string = todayDateIso()
): CsvDateWindow {
  const monthsBack = preset === 'wider' ? 12 : 4;
  return {
    fromIso: shiftCsvDateByMonths(referenceIso, -monthsBack),
    toIso: shiftCsvDateByMonths(referenceIso, 3),
  };
}

/**
 * True only for a real birth date inside both inclusive window edges. A row with no birth date, or
 * a date that could not be read, is left out of a windowed import.
 */
export function isCsvBirthDateInWindow(
  birthDateIso: string,
  dateWindow: CsvDateWindow
): boolean {
  const dayIso = (birthDateIso || '').trim();
  if (!parseIsoDateParts(dayIso)) return false;
  if (dateWindow.fromIso && dayIso < dateWindow.fromIso) return false;
  if (dateWindow.toIso && dayIso > dateWindow.toIso) return false;
  return true;
}
