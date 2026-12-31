/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tells the keeper when a young animal will change show class, so the
 * Calendar can warn before an entry deadline passes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WO-110. Pure TypeScript, zero DOM/React imports, no network, no saved-schema change.
 *
 * Class boundaries come from the repo's existing rabbit rules (`suggestShowClassLabel` in
 * `@askkim/pedigree-shows/showDocuments`, asserted in
 * `src/domain/__tests__/breedingHelpers.test.ts`): a rabbit is Junior until 6 months and Senior
 * at 8 months for a six-class breed, with Intermediate between 6 and 8 months. A missing breed
 * falls back to six-class in that table, and this helper takes no breed, so it uses the same
 * 6-month and 8-month boundaries. Dates are pure `Date.UTC` calendar-month shifts, with day
 * clamping at month ends (Jan 31 + 1 month = Feb 28). Bad or missing dates return `[]` and
 * never throw.
 */

const YMD_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;

export type ShowClassLabel = 'Junior' | 'Intermediate' | 'Senior';

export interface ShowClassChange {
  /** The first day the animal is in the next class. */
  dateIso: string;
  fromClass: ShowClassLabel;
  toClass: ShowClassLabel;
  /** Plain sentence, e.g. "Buck ages out of Junior on 2026-07-12". */
  message: string;
}

export interface UpcomingShowClassTransition {
  animalId: string;
  /** The first day the animal is in the next class, YYYY-MM-DD. */
  dateIso: string;
  /** Plain sentence, e.g. "Buck ages out of Junior on 2026-07-12". */
  message: string;
}

/** Minimal animal shape this helper reads. */
export interface ShowClassAnimalLike {
  id?: unknown;
  sex?: unknown;
  birthDateIso?: unknown;
}

/** Whole-month boundaries used by the repo's rabbit show class table. */
const RABBIT_CLASS_BOUNDARIES: ReadonlyArray<{
  months: number;
  fromClass: ShowClassLabel;
  toClass: ShowClassLabel;
}> = [
  { months: 6, fromClass: 'Junior', toClass: 'Intermediate' },
  { months: 8, fromClass: 'Intermediate', toClass: 'Senior' },
];

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Parses a strict, real `YYYY-MM-DD` day into parts; `null` for any other value. */
function parseYmd(value: unknown): [number, number, number] | null {
  const text = cleanText(value);
  if (!YMD_DATE.test(text)) return null;
  const [y, m, d] = text.split('-').map(Number);
  const ms = Date.UTC(y, m - 1, d);
  const dt = new Date(ms);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    return null;
  }
  return [y, m, d];
}

function ymdToUtcMs(parts: [number, number, number]): number {
  return Date.UTC(parts[0], parts[1] - 1, parts[2]);
}

/** Shifts a YMD day by whole calendar months, clamping the day to the target month. */
function shiftMonths(parts: [number, number, number], months: number): string {
  const [y, m, d] = parts;
  const target = y * 12 + (m - 1) + months;
  const ty = Math.floor(target / 12);
  const tm = ((target % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
  const td = Math.min(d, lastDay);
  return `${String(ty).padStart(4, '0')}-${pad2(tm + 1)}-${pad2(td)}`;
}

/** The plain word the sentence starts with, by sex. */
function classSubjectLabel(sex: unknown): string {
  const value = cleanText(sex).toLowerCase();
  if (value === 'male') return 'Buck';
  if (value === 'female') return 'Doe';
  return 'Animal';
}

/**
 * Show class change dates for one rabbit, in date order: aging out of Junior at 6 months and
 * aging out of Intermediate at 8 months. Missing or bad birth dates return `[]`.
 */
export function showClassChangeDates(birthDateIso: unknown, sex?: unknown): ShowClassChange[] {
  const parts = parseYmd(birthDateIso);
  if (!parts) return [];
  const subject = classSubjectLabel(sex);
  return RABBIT_CLASS_BOUNDARIES.map((boundary) => {
    const dateIso = shiftMonths(parts, boundary.months);
    return {
      dateIso,
      fromClass: boundary.fromClass,
      toClass: boundary.toClass,
      message: `${subject} ages out of ${boundary.fromClass} on ${dateIso}`,
    };
  });
}

/**
 * Upcoming class changes for a list of animals within the next `horizonDays` days from
 * `todayIso` (today counts as upcoming). Sorted by date, then animal id. Any bad input returns
 * `[]` and never throws.
 */
export function listUpcomingShowClassTransitions(
  animals: readonly ShowClassAnimalLike[] | null | undefined,
  todayIso: unknown,
  horizonDays: number = 60
): UpcomingShowClassTransition[] {
  if (!Array.isArray(animals)) return [];
  const todayParts = parseYmd(todayIso);
  if (!todayParts) return [];
  if (!Number.isFinite(horizonDays) || horizonDays < 0) return [];
  const todayMs = ymdToUtcMs(todayParts);
  const untilMs = todayMs + Math.round(horizonDays) * MS_PER_DAY;
  const out: UpcomingShowClassTransition[] = [];
  for (const raw of animals) {
    if (!raw || typeof raw !== 'object') continue;
    const animalId = cleanText(raw.id);
    if (!animalId) continue;
    for (const change of showClassChangeDates(raw.birthDateIso, raw.sex)) {
      const changeParts = parseYmd(change.dateIso);
      if (!changeParts) continue;
      const ms = ymdToUtcMs(changeParts);
      if (ms < todayMs || ms > untilMs) continue;
      out.push({ animalId, dateIso: change.dateIso, message: change.message });
    }
  }
  out.sort((a, b) => {
    if (a.dateIso !== b.dateIso) return a.dateIso < b.dateIso ? -1 : 1;
    if (a.animalId !== b.animalId) return a.animalId < b.animalId ? -1 : 1;
    return a.message < b.message ? -1 : a.message > b.message ? 1 : 0;
  });
  return out;
}
