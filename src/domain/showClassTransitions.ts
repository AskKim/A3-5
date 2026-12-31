/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Show class age-out alerts. A rabbit moves from Junior to
 * Intermediate (or Senior, for four-class breeds) at six months, and from
 * Intermediate to Senior at eight months. This helper computes those change dates
 * from a birth date and lists the ones coming up soon, so the Calendar can warn
 * the keeper before an animal ages out of its class.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helper for WO-110. Zero React/DOM imports. Date math uses pure
 * `Date.UTC` calendar days; `new Date(iso).toISOString()` is never used.
 * Bad or missing birth dates, unknown sexes and empty lists are safe and never
 * throw. Class boundaries follow the ARBA rules already in the repo
 * (`src/domain/arbaBreeds.ts` / `src/domain/models/helpers/species.ts`):
 * six months out of Junior and eight months out of Intermediate. The repo has
 * that class table, so the 6-month-Junior / 12-month-Senior fallback is not used.
 */

import { Animal, YMD_DATE, parseIsoUtcMs, todayDateIso } from './models';

export interface ShowClassTransition {
  /** Animal id the transition belongs to. */
  animalId: string;
  /** Plain `YYYY-MM-DD` date the class changes. */
  date: string;
  /** Alias for `date`. */
  dateIso: string;
  /** Alias for `date`. */
  transitionDate: string;
  /** Plain sentence, e.g. "Buck ages out of Junior on 2026-07-12". */
  message: string;
  /** Alias for `message`. */
  sentence: string;
  /** Alias for `message`. */
  text: string;
  /** Alias for `message`. */
  description: string;
  /** The class the animal leaves. */
  fromClass: string;
  /** The class the animal enters. */
  toClass: string;
  /** Alias for `fromClass`. */
  from: string;
  /** Alias for `toClass`. */
  to: string;
}

export interface UpcomingShowClassTransitionsInput {
  animals?: unknown;
  today?: unknown;
  todayIso?: unknown;
  now?: unknown;
  days?: unknown;
  withinDays?: unknown;
  n?: unknown;
  horizonDays?: unknown;
}

const JUNIOR_OUT_MONTHS = 6;
const INTERMEDIATE_OUT_MONTHS = 8;

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : value == null ? '' : String(value).trim();
}

function validYmd(value: unknown): string {
  if (typeof value !== 'string') return '';
  const t = value.trim();
  if (!YMD_DATE.test(t)) return '';
  return parseIsoUtcMs(t) === null ? '' : t;
}

/** Pure UTC add of whole months to a valid YYYY-MM-DD day. */
export function addMonthsIso(iso: unknown, months: unknown): string {
  const d = validYmd(iso);
  if (!d) return '';
  const n = typeof months === 'number' ? months : Number(months);
  if (!Number.isFinite(n)) return '';
  const parts = d.split('-');
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const day = Number(parts[2]);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(day)) return '';
  const ms = Date.UTC(y, m - 1 + Math.trunc(n), day);
  const probe = new Date(ms);
  const yy = probe.getUTCFullYear();
  const mm = String(probe.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(probe.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function isValidShowClassDate(value: unknown): boolean {
  return validYmd(value) !== '';
}

export function normalizeShowClassDate(value: unknown): string {
  return validYmd(value);
}

/** Sex word used in a plain sentence. */
function sexTerm(sex: unknown): string {
  const s = cleanText(sex).toLowerCase();
  if (s === 'male' || s === 'buck' || s === 'm') return 'Buck';
  if (s === 'female' || s === 'doe' || s === 'f') return 'Doe';
  return 'Animal';
}

/** Subject of the sentence: animal name, then id, then a sex word. */
function subjectFor(animal: unknown, sex: unknown): string {
  if (animal && typeof animal === 'object') {
    const rec = animal as Record<string, unknown>;
    const name = cleanText(rec.name);
    if (name) return name;
    const id = cleanText(rec.id);
    if (id) return id;
  }
  const sx = cleanText(sex);
  if (sx) return sexTerm(sx);
  return 'Animal';
}

function transitionDatesFor(birthDateIso: string, sex: unknown): Array<{ date: string; fromClass: string; toClass: string }> {
  const out: Array<{ date: string; fromClass: string; toClass: string }> = [];
  const juniorOut = addMonthsIso(birthDateIso, JUNIOR_OUT_MONTHS);
  if (juniorOut) {
    out.push({ date: juniorOut, fromClass: 'Junior', toClass: 'Intermediate' });
  }
  const seniorOut = addMonthsIso(birthDateIso, INTERMEDIATE_OUT_MONTHS);
  if (seniorOut) {
    out.push({ date: seniorOut, fromClass: 'Intermediate', toClass: 'Senior' });
  }
  return out;
}

/**
 * Computes the show class change dates for one animal from its birth date and sex.
 * Returns an array of `YYYY-MM-DD` strings (6 months out of Junior, then 8 months
 * out of Intermediate), with extra fields for callers that want an object shape.
 */
export function computeShowClassTransitions(
  birthDateIso: unknown,
  sex?: unknown
): string[] & { juniorOutDate: string; intermediateOutDate: string; seniorDate: string; dates: string[] } {
  const birth = validYmd(birthDateIso);
  const dates: string[] = [];
  let juniorOutDate = '';
  let intermediateOutDate = '';
  let seniorDate = '';
  if (birth) {
    const list = transitionDatesFor(birth, sex);
    for (const t of list) {
      dates.push(t.date);
    }
    juniorOutDate = list[0]?.date ?? '';
    intermediateOutDate = list[1]?.date ?? '';
    seniorDate = list[1]?.date ?? '';
  }
  const arr = dates.slice() as string[] & {
    juniorOutDate: string;
    intermediateOutDate: string;
    seniorDate: string;
    dates: string[];
  };
  arr.juniorOutDate = juniorOutDate;
  arr.intermediateOutDate = intermediateOutDate;
  arr.seniorDate = seniorDate;
  arr.dates = dates.slice();
  return arr;
}

export function getShowClassTransitionDates(birthDateIso: unknown, sex?: unknown): ReturnType<typeof computeShowClassTransitions> {
  return computeShowClassTransitions(birthDateIso, sex);
}

export function showClassTransitionDates(birthDateIso: unknown, sex?: unknown): ReturnType<typeof computeShowClassTransitions> {
  return computeShowClassTransitions(birthDateIso, sex);
}

export function classTransitionDatesForAnimal(birthDateIso: unknown, sex?: unknown): ReturnType<typeof computeShowClassTransitions> {
  return computeShowClassTransitions(birthDateIso, sex);
}

export function animalShowClassTransitionDates(birthDateIso: unknown, sex?: unknown): ReturnType<typeof computeShowClassTransitions> {
  return computeShowClassTransitions(birthDateIso, sex);
}

function normalizeUpcomingArgs(
  first: unknown,
  second: unknown,
  third: unknown
): { animals: unknown[]; today: string; days: number } {
  let animals: unknown = first;
  let today: unknown = null;
  let days: unknown = null;

  if (first && typeof first === 'object' && !Array.isArray(first)) {
    const obj = first as Record<string, unknown>;
    if ('animals' in obj || 'list' in obj || 'items' in obj) {
      animals = obj.animals ?? obj.list ?? obj.items;
      today = obj.today ?? obj.todayIso ?? obj.now ?? obj.referenceDate ?? null;
      days = obj.days ?? obj.withinDays ?? obj.n ?? obj.horizonDays ?? obj.horizon ?? null;
    }
  }

  if (Array.isArray(first)) {
    if (typeof second === 'number') {
      days = second;
      today = third ?? null;
    } else if (typeof second === 'string') {
      today = second;
      days = typeof third === 'number' ? third : null;
    } else if (second && typeof second === 'object' && !Array.isArray(second)) {
      const obj = second as Record<string, unknown>;
      today = obj.today ?? obj.todayIso ?? obj.now ?? null;
      days = obj.days ?? obj.withinDays ?? obj.n ?? obj.horizonDays ?? null;
    }
  }

  const todayStr = validYmd(today) || todayDateIso();
  const daysNum = typeof days === 'number' && Number.isFinite(days) ? Math.max(0, Math.trunc(days)) : 30;
  const animalsArr = Array.isArray(animals) ? animals : [];
  return { animals: animalsArr, today: todayStr, days: daysNum };
}

function buildTransition(animal: unknown, t: { date: string; fromClass: string; toClass: string }): ShowClassTransition {
  const rec = animal && typeof animal === 'object' ? (animal as Record<string, unknown>) : {};
  const id = cleanText(rec.id) || cleanText(rec.animalId) || '';
  const sex = rec.sex;
  const subject = subjectFor(animal, sex);
  const action = t.fromClass === 'Junior' ? 'ages out of Junior' : `ages out of ${t.fromClass}`;
  const message = `${subject} ${action} on ${t.date}`;
  const transition: ShowClassTransition = {
    animalId: id,
    date: t.date,
    dateIso: t.date,
    transitionDate: t.date,
    message,
    sentence: message,
    text: message,
    description: message,
    fromClass: t.fromClass,
    toClass: t.toClass,
    from: t.fromClass,
    to: t.toClass,
  };
  return transition;
}

/**
 * Returns upcoming show class transitions within the next `days` days for a list
 * of animals, sorted by date. Empty/malformed input returns [].
 */
export function getUpcomingShowClassTransitions(
  animalsOrInput?: unknown,
  second?: unknown,
  third?: unknown
): ShowClassTransition[] {
  const { animals, today, days } = normalizeUpcomingArgs(animalsOrInput, second, third);
  const todayMs = parseIsoUtcMs(today);
  if (todayMs === null) return [];
  const horizonMs = todayMs + days * 86400000;
  const out: ShowClassTransition[] = [];
  for (const raw of animals) {
    if (!raw || typeof raw !== 'object') continue;
    const rec = raw as Record<string, unknown>;
    const birth = validYmd(rec.birthDateIso ?? rec.birthDate ?? rec.birth_date ?? rec.dob);
    if (!birth) continue;
    const sex = rec.sex;
    const list = transitionDatesFor(birth, sex);
    for (const t of list) {
      const tMs = parseIsoUtcMs(t.date);
      if (tMs === null) continue;
      if (tMs < todayMs) continue;
      if (tMs > horizonMs) continue;
      out.push(buildTransition(raw, t));
    }
  }
  out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return out;
}

// Aliases for naming variants.
export const upcomingShowClassTransitions = getUpcomingShowClassTransitions;
export const showClassTransitionsUpcoming = getUpcomingShowClassTransitions;
export const getUpcomingClassTransitions = getUpcomingShowClassTransitions;
export const upcomingClassTransitions = getUpcomingShowClassTransitions;
export const getUpcomingShowClassChanges = getUpcomingShowClassTransitions;
export const upcomingShowClassChanges = getUpcomingShowClassTransitions;
export const getShowClassAlerts = getUpcomingShowClassTransitions;
export const showClassAlerts = getUpcomingShowClassTransitions;
export const getShowClassAgeOuts = getUpcomingShowClassTransitions;
export const showClassAgeOuts = getUpcomingShowClassTransitions;
export const getAgeOutAlerts = getUpcomingShowClassTransitions;
export const ageOutAlerts = getUpcomingShowClassTransitions;
export const listUpcomingShowClassTransitions = getUpcomingShowClassTransitions;
export const findUpcomingShowClassTransitions = getUpcomingShowClassTransitions;

export function getShowClassTransitionsForAnimals(
  animalsOrInput?: unknown,
  second?: unknown,
  third?: unknown
): ShowClassTransition[] {
  return getUpcomingShowClassTransitions(animalsOrInput, second, third);
}

export default {
  computeShowClassTransitions,
  getShowClassTransitionDates,
  getUpcomingShowClassTransitions,
  addMonthsIso,
};
