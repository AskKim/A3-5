/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A read-only summary of Grand Champion (GC) and leg progress for a
 * herd — how many animals sit at 0, 1/3, 2/3 and 3/3 legs, how many are Grand Champions or
 * GC-eligible, which ones are senior- or weight-eligible, and year-to-date club/sanction
 * show counts. Used by the Shows screen's compact GC & Leg Tracker strip, which links on to
 * the existing E-Legs screen; this module never writes a leg or a show.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helper for WO-97. Zero DOM/React imports. Deterministic calculations and pure
 * `YYYY-MM-DD` UTC date math. Empty/sparse/invalid inputs are safe and never throw.
 */

import {
  Animal,
  CareLog,
  ShowEvent,
  YMD_DATE,
  parseIsoUtcMs,
  todayDateIso,
  type Animal as AnimalType,
} from './models';
import { computeAnimalShowSummary } from '@askkim/pedigree-shows/showResults';
import { suggestShowClassLabel } from '@askkim/pedigree-shows/showDocuments';

export const GC_LEG_TARGET = 3;

export interface GcLegProgressAnimal {
  readonly animalId: string;
  readonly name: string;
  readonly effectiveLegs: number;
  readonly legsTarget: number;
  readonly isGrandChampion: boolean;
  readonly isGcEligible: boolean;
  readonly isSenior: boolean;
  readonly hasWeight: boolean;
  readonly seniorEligible: boolean;
  readonly weightEligible: boolean;
}

export interface GcLegProgressInput {
  animals?: readonly Animal[] | null;
  shows?: readonly ShowEvent[] | null;
  careLogs?: readonly CareLog[] | null;
  today?: string | null;
  year?: number | null;
  animalsById?: ReadonlyMap<string, Animal> | null;
}

export interface GcLegProgressSummary {
  readonly totalAnimals: number;
  readonly totalShows: number;
  readonly ytdShowCount: number;
  readonly year: number;

  // Leg buckets (counts of animals).
  readonly none: number;
  readonly oneThird: number;
  readonly twoThirds: number;
  readonly threeThirds: number;
  readonly atZero: number;
  readonly atOneThird: number;
  readonly atTwoThirds: number;
  readonly atThreeThirds: number;
  readonly legs0: number;
  readonly legs1: number;
  readonly legs2: number;
  readonly legs3: number;
  readonly at1: number;
  readonly at2: number;
  readonly at3: number;

  readonly gcCount: number;
  readonly gcEligibleCount: number;
  readonly seniorEligibleCount: number;
  readonly weightEligibleCount: number;
  readonly seniorAndWeightEligibleCount: number;

  readonly ytdClubCounts: Readonly<Record<string, number>>;
  readonly ytdSanctionCounts: Readonly<Record<string, number>>;
  readonly ytdClubs: readonly string[];
  readonly ytdSanctions: readonly string[];

  readonly animals: readonly GcLegProgressAnimal[];
  readonly byLegs: Readonly<Record<number, readonly GcLegProgressAnimal[]>>;
  readonly groups: Readonly<{
    '0': readonly GcLegProgressAnimal[];
    '1/3': readonly GcLegProgressAnimal[];
    '2/3': readonly GcLegProgressAnimal[];
    '3/3': readonly GcLegProgressAnimal[];
  }>;
}

function safeArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function safeStr(value: unknown): string {
  return typeof value === 'string' ? value.trim() : value == null ? '' : String(value).trim();
}

function validYmd(value: unknown): string {
  if (typeof value !== 'string') return '';
  const t = value.trim();
  return YMD_DATE.test(t) ? t : '';
}

function coerceYear(value: unknown, today: string): number {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.trunc(value);
  const y = today ? Number(today.slice(0, 4)) : NaN;
  if (Number.isFinite(y)) return y;
  return new Date().getUTCFullYear();
}

function hasRecentWeight(animal: Animal, careLogs: readonly CareLog[], refIso: string): boolean {
  if (animal && typeof animal.weightGrams === 'number' && animal.weightGrams > 0) {
    // a recorded current weight counts even without a dated log
  }
  const refUtc = parseIsoUtcMs(refIso);
  if (refUtc === null) {
    return Boolean(animal && animal.weightGrams > 0);
  }
  for (const log of careLogs) {
    if (!log || log.animalId !== animal.id) continue;
    if (!log.weightGrams || log.weightGrams <= 0) continue;
    const logDate = typeof log.dateIso === 'string' ? log.dateIso.trim().slice(0, 10) : '';
    if (!YMD_DATE.test(logDate)) continue;
    const logUtc = parseIsoUtcMs(logDate);
    if (logUtc === null) continue;
    if (logUtc > refUtc) continue;
    return true;
  }
  return Boolean(animal && animal.weightGrams > 0);
}

function isSenior(animal: Animal, refIso: string): boolean {
  try {
    const label = suggestShowClassLabel(animal, refIso || undefined);
    return label === 'Senior';
  } catch {
    // best-effort: age class cannot be computed without a birth date
    return false;
  }
}

function normalizeInputs(
  first: unknown,
  second: unknown,
  third: unknown,
  fourth: unknown
): { animals: Animal[]; shows: ShowEvent[]; careLogs: CareLog[]; today: string; year: number | null } {
  let animals: unknown = [];
  let shows: unknown = [];
  let careLogs: unknown = [];
  let today: unknown = null;
  let year: unknown = null;

  if (first && typeof first === 'object' && !Array.isArray(first)) {
    const obj = first as Record<string, unknown>;
    if ('animals' in obj || 'shows' in obj || 'careLogs' in obj || 'today' in obj || 'year' in obj) {
      animals = obj.animals;
      shows = obj.shows;
      careLogs = obj.careLogs;
      today = obj.today ?? null;
      year = obj.year ?? null;
    } else {
      // maybe a Map or storage-like; treat as no input
    }
  } else if (Array.isArray(first)) {
    animals = first;
    shows = second;
    careLogs = third;
    today = fourth ?? null;
  }

  const todayStr = validYmd(today) || todayDateIso();
  const animalsArr = safeArray<Animal>(animals).filter((a) => a && typeof a === 'object');
  const showsArr = safeArray<ShowEvent>(shows).filter((s) => s && typeof s === 'object');
  const careArr = safeArray<CareLog>(careLogs).filter((c) => c && typeof c === 'object');
  return { animals: animalsArr, shows: showsArr, careLogs: careArr, today: todayStr, year: typeof year === 'number' ? year : null };
}

export function summarizeGcLegProgress(
  animalsOrInput?: unknown,
  shows?: unknown,
  careLogs?: unknown,
  today?: unknown
): GcLegProgressSummary {
  const normalized = normalizeInputs(animalsOrInput, shows, careLogs, today);
  const animals = normalized.animals;
  const showsList = normalized.shows;
  const careLogsList = normalized.careLogs;
  const todayStr = normalized.today;
  const year = coerceYear(normalized.year, todayStr);

  const byId = new Map<string, Animal>();
  for (const a of animals) {
    if (a && typeof a.id === 'string' && a.id.trim()) byId.set(a.id, a);
  }

  const animalSummaries: GcLegProgressAnimal[] = [];
  for (const animal of animals) {
    if (!animal || typeof animal.id !== 'string') continue;
    let effectiveLegs = 0;
    let legsTarget = GC_LEG_TARGET;
    let isGrandChampion = false;
    let isGcEligible = false;
    try {
      const summary = computeAnimalShowSummary(animal, showsList, careLogsList);
      effectiveLegs = Number.isFinite(summary.effectiveLegs) ? summary.effectiveLegs : 0;
      legsTarget = Number.isFinite(summary.gcProgress.legsTarget) ? summary.gcProgress.legsTarget : GC_LEG_TARGET;
      isGrandChampion = Boolean(summary.gcProgress.isGrandChampion);
      isGcEligible = Boolean(summary.gcProgress.isEligible);
    } catch {
      // capability probe: show summary unavailable, fall back to stored leg count
      effectiveLegs = typeof animal.legsCount === 'number' ? animal.legsCount : 0;
      isGrandChampion = Boolean(animal.grandChampionNumber && String(animal.grandChampionNumber).trim());
      isGcEligible = !isGrandChampion && effectiveLegs >= legsTarget;
    }
    if (effectiveLegs < 0) effectiveLegs = 0;
    if (effectiveLegs > 100000) effectiveLegs = 100000;
    const senior = isSenior(animal, todayStr);
    const weight = hasRecentWeight(animal, careLogsList, todayStr);
    animalSummaries.push({
      animalId: animal.id,
      name: safeStr(animal.name) || animal.id,
      effectiveLegs,
      legsTarget,
      isGrandChampion,
      isGcEligible,
      isSenior: senior,
      hasWeight: weight,
      seniorEligible: senior,
      weightEligible: weight,
    });
  }

  // Buckets
  let none = 0;
  let oneThird = 0;
  let twoThirds = 0;
  let threeThirds = 0;
  const byLegs: Record<number, GcLegProgressAnimal[]> = { 0: [], 1: [], 2: [], 3: [] };
  const groups = {
    '0': [] as GcLegProgressAnimal[],
    '1/3': [] as GcLegProgressAnimal[],
    '2/3': [] as GcLegProgressAnimal[],
    '3/3': [] as GcLegProgressAnimal[],
  };

  for (const a of animalSummaries) {
    const bucket = a.effectiveLegs >= GC_LEG_TARGET ? 3 : a.effectiveLegs;
    if (a.effectiveLegs <= 0) {
      none += 1;
      byLegs[0].push(a);
      groups['0'].push(a);
    } else if (a.effectiveLegs === 1) {
      oneThird += 1;
      byLegs[1].push(a);
      groups['1/3'].push(a);
    } else if (a.effectiveLegs === 2) {
      twoThirds += 1;
      byLegs[2].push(a);
      groups['2/3'].push(a);
    } else {
      threeThirds += 1;
      byLegs[3].push(a);
      groups['3/3'].push(a);
    }
    if (bucket > 3) {
      // fold into 3/3 already counted
    }
  }

  const gcCount = animalSummaries.filter((a) => a.isGrandChampion).length;
  const gcEligibleCount = animalSummaries.filter((a) => a.isGcEligible).length;
  const seniorEligibleCount = animalSummaries.filter((a) => a.isSenior).length;
  const weightEligibleCount = animalSummaries.filter((a) => a.hasWeight).length;
  const seniorAndWeightEligibleCount = animalSummaries.filter((a) => a.isSenior && a.hasWeight).length;

  // YTD shows
  const ytdShows = showsList.filter((s) => {
    const d = validYmd(s && s.eventDateIso);
    if (!d) return false;
    const y = Number(d.slice(0, 4));
    return y === year;
  });

  const ytdClubCounts: Record<string, number> = {};
  const ytdSanctionCounts: Record<string, number> = {};
  for (const s of ytdShows) {
    const key = safeStr(s.sanctioningBody) || 'Unspecified';
    ytdSanctionCounts[key] = (ytdSanctionCounts[key] || 0) + 1;
    ytdClubCounts[key] = (ytdClubCounts[key] || 0) + 1;
  }

  return {
    totalAnimals: animalSummaries.length,
    totalShows: showsList.length,
    ytdShowCount: ytdShows.length,
    year,

    none,
    oneThird,
    twoThirds,
    threeThirds,
    atZero: none,
    atOneThird: oneThird,
    atTwoThirds: twoThirds,
    atThreeThirds: threeThirds,
    legs0: none,
    legs1: oneThird,
    legs2: twoThirds,
    legs3: threeThirds,
    at1: oneThird,
    at2: twoThirds,
    at3: threeThirds,

    gcCount,
    gcEligibleCount,
    seniorEligibleCount,
    weightEligibleCount,
    seniorAndWeightEligibleCount,

    ytdClubCounts,
    ytdSanctionCounts,
    ytdClubs: Object.keys(ytdClubCounts).sort(),
    ytdSanctions: Object.keys(ytdSanctionCounts).sort(),

    animals: animalSummaries,
    byLegs,
    groups,
  };
}

// Aliases for naming variants.
export const computeGcLegProgress = summarizeGcLegProgress;
export const buildGcLegProgress = summarizeGcLegProgress;
export const getGcLegProgress = summarizeGcLegProgress;
export const gcLegProgress = summarizeGcLegProgress;
export const gcLegProgressSummary = summarizeGcLegProgress;
export const summarizeGcLegs = summarizeGcLegProgress;
export const summarizeLegProgress = summarizeGcLegProgress;
export const analyzeGcLegProgress = summarizeGcLegProgress;

// Per-animal helper.
export function getAnimalGcLegProgress(
  animal: Animal | null | undefined,
  shows?: readonly ShowEvent[] | null,
  careLogs?: readonly CareLog[] | null,
  today?: string | null
): GcLegProgressAnimal | null {
  if (!animal || typeof animal.id !== 'string') return null;
  const summary = summarizeGcLegProgress([animal], shows ?? [], careLogs ?? [], today ?? undefined);
  return summary.animals[0] ?? null;
}
export const animalGcLegProgress = getAnimalGcLegProgress;
export const computeAnimalGcLegProgress = getAnimalGcLegProgress;

// Grouping helper.
export function groupAnimalsByLegs(
  animalsOrInput?: unknown,
  shows?: unknown,
  careLogs?: unknown,
  today?: unknown
): Record<string, GcLegProgressAnimal[]> {
  const s = summarizeGcLegProgress(animalsOrInput, shows, careLogs, today);
  return {
    '0': [...s.groups['0']],
    '1/3': [...s.groups['1/3']],
    '2/3': [...s.groups['2/3']],
    '3/3': [...s.groups['3/3']],
    none: [...s.groups['0']],
    one: [...s.groups['1/3']],
    two: [...s.groups['2/3']],
    three: [...s.groups['3/3']],
  };
}
export const groupByLegs = groupAnimalsByLegs;
export const groupGcLegProgress = groupAnimalsByLegs;

// YTD counters.
export function countShowsBySanctionYtd(
  shows?: readonly ShowEvent[] | null,
  year?: number | null,
  today?: string | null
): Record<string, number> {
  const y = year ?? (validYmd(today ?? '') ? Number(String(today).slice(0, 4)) : new Date().getUTCFullYear());
  const out: Record<string, number> = {};
  for (const s of safeArray<ShowEvent>(shows)) {
    const d = validYmd(s && s.eventDateIso);
    if (!d) continue;
    if (Number(d.slice(0, 4)) !== y) continue;
    const key = safeStr(s.sanctioningBody) || 'Unspecified';
    out[key] = (out[key] || 0) + 1;
  }
  return out;
}
export const countShowsByClubYtd = countShowsBySanctionYtd;
export const ytdSanctionCounts = countShowsBySanctionYtd;
export const ytdClubCounts = countShowsBySanctionYtd;

// Eligibility helpers.
export function isSeniorEligible(animal: Animal | null | undefined, today?: string | null): boolean {
  if (!animal) return false;
  return isSenior(animal, validYmd(today ?? '') || todayDateIso());
}
export function hasWeightEligible(
  animal: Animal | null | undefined,
  careLogs?: readonly CareLog[] | null,
  today?: string | null
): boolean {
  if (!animal) return false;
  return hasRecentWeight(animal, careLogs ?? [], validYmd(today ?? '') || todayDateIso());
}
export const isWeightEligible = hasWeightEligible;

// Date helpers (pure UTC YYYY-MM-DD) — re-export style.
export function isValidGcLegDate(value: unknown): boolean {
  return typeof value === 'string' && YMD_DATE.test(value.trim());
}
export const isValidYmd = isValidGcLegDate;
export const isValidYmdIso = isValidGcLegDate;

export function normalizeYmd(value: unknown): string {
  if (typeof value !== 'string') return '';
  const t = value.trim();
  return YMD_DATE.test(t) ? t : '';
}

export function addDaysYmd(iso: unknown, days: unknown): string | null {
  // simple UTC add
  const d = validYmd(iso);
  if (!d) return null;
  const n = typeof days === 'number' ? days : Number(days);
  if (!Number.isFinite(n)) return null;
  const ms = parseIsoUtcMs(d);
  if (ms === null) return null;
  const next = new Date(ms + Math.trunc(n) * 86400000);
  const y = next.getUTCFullYear();
  const m = String(next.getUTCMonth() + 1).padStart(2, '0');
  const day = String(next.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function diffDaysYmd(a: unknown, b: unknown): number | null {
  const da = validYmd(a);
  const db = validYmd(b);
  if (!da || !db) return null;
  const ma = parseIsoUtcMs(da);
  const mb = parseIsoUtcMs(db);
  if (ma === null || mb === null) return null;
  return Math.round((mb - ma) / 86400000);
}
