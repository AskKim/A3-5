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

import { parseIsoDateParts, shiftIsoDateByMonths, todayDateIso } from '../models';

/** The inclusive calendar-day window a CSV import keeps. Both edges are inclusive. */
export interface CsvDateWindow {
  fromIso: string;
  toIso: string;
}

export type CsvDateWindowChoice = 'all' | 'recent' | 'wider' | 'custom';

export type CsvDateWindowPreset = 'recent' | 'wider';

/** The recent preset (4 months back, 3 ahead) and the wider preset (12 months back, 3 ahead). */
export function csvDateWindowPreset(
  preset: CsvDateWindowPreset,
  referenceIso: string = todayDateIso()
): CsvDateWindow {
  const monthsBack = preset === 'wider' ? 12 : 4;
  return {
    fromIso: shiftIsoDateByMonths(referenceIso, -monthsBack),
    toIso: shiftIsoDateByMonths(referenceIso, 3),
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
