/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Compares the kits of one litter at 4, 6 and 8 weeks and names the fastest
 * gainer, the runt, and the weight spread between them.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure domain helper (WO-105). No DOM and no React imports. Dates are plain `YYYY-MM-DD` strings
 * read as UTC calendar days. A kit counts at a week only when it has a real weigh-in within three
 * days of that age; no weight is ever invented, carried forward or interpolated. Invalid or future
 * dates are ignored. The result always holds the 4, 6 and 8 week rows in that order.
 */

export type LitterGrowthRaceWeekNumber = 4 | 6 | 8;

export interface LitterWeighIn {
  /** Plain YYYY-MM-DD weigh-in date. */
  dateIso: string;
  /** Recorded weight in grams. Zero or negative values are ignored. */
  weightGrams: number;
}

export interface LitterRaceKit {
  id: string;
  name: string;
  /** Plain YYYY-MM-DD birth date. */
  birthDateIso: string;
  weighIns: ReadonlyArray<LitterWeighIn>;
}

export interface LitterGrowthRaceEntry {
  kitId: string;
  kitName: string;
  weightGrams: number;
  dateIso: string;
}

export interface LitterGrowthRaceWeek {
  week: LitterGrowthRaceWeekNumber;
  /** 28, 42 or 56 days. */
  ageDays: number;
  fastest: LitterGrowthRaceEntry | null;
  runt: LitterGrowthRaceEntry | null;
  /** Fastest weight minus runt weight in grams, or null when no kit has a weigh-in. */
  spreadGrams: number | null;
}

export interface LitterGrowthRaceResult {
  weeks: readonly LitterGrowthRaceWeek[];
  kitCount: number;
  /** True when at least one kit has a valid weigh-in near 4, 6 or 8 weeks. */
  hasUsefulWeights: boolean;
}

export interface LitterGrowthRaceOptions {
  /** Plain YYYY-MM-DD "today" used to reject future dates. Defaults to the current UTC day. */
  todayIso?: string;
}

const DAY_MS = 86_400_000;
const MAX_OFFSET_DAYS = 3;

const RACE_WEEKS: ReadonlyArray<{ week: LitterGrowthRaceWeekNumber; ageDays: number }> = [
  { week: 4, ageDays: 28 },
  { week: 6, ageDays: 42 },
  { week: 8, ageDays: 56 },
];

/** Reads a plain YYYY-MM-DD date as a UTC midnight timestamp, or null when it is not a real day. */
function parseUtcDay(value: string): number | null {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1000) return null;
  const ms = Date.UTC(year, month - 1, day);
  const date = new Date(ms);
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return ms;
}

function currentUtcDayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function emptyResult(kitCount = 0): LitterGrowthRaceResult {
  return {
    weeks: RACE_WEEKS.map(({ week, ageDays }) => ({
      week,
      ageDays,
      fastest: null,
      runt: null,
      spreadGrams: null,
    })),
    kitCount,
    hasUsefulWeights: false,
  };
}

interface ValidKit {
  id: string;
  name: string;
  birthMs: number;
  weighIns: ReadonlyArray<LitterWeighIn>;
}

interface Candidate extends LitterGrowthRaceEntry {
  offsetDays: number;
  weighMs: number;
}

/**
 * Builds the 4, 6 and 8 week growth race for one litter.
 *
 * For each week, a kit's weigh-in is the closest valid weigh-in to that age within three days
 * (inclusive). Ties prefer the later date. A kit with no weigh-in in that window sits the week
 * out; it is never given a made-up weight. A week with one qualifying kit names that kit as both
 * fastest and runt with a zero spread.
 */
export function buildLitterGrowthRace(
  kits: ReadonlyArray<LitterRaceKit>,
  options: LitterGrowthRaceOptions = {}
): LitterGrowthRaceResult {
  const todayMs = parseUtcDay(options.todayIso ?? currentUtcDayIso());
  if (todayMs === null) return emptyResult(Array.isArray(kits) ? kits.length : 0);
  if (!Array.isArray(kits) || kits.length === 0) return emptyResult(0);

  const validKits: ValidKit[] = [];
  for (const kit of kits) {
    if (!kit || typeof kit.id !== 'string' || kit.id === '') continue;
    const birthMs = parseUtcDay(kit.birthDateIso);
    if (birthMs === null || birthMs > todayMs) continue;
    validKits.push({
      id: kit.id,
      name: typeof kit.name === 'string' ? kit.name : '',
      birthMs,
      weighIns: Array.isArray(kit.weighIns) ? kit.weighIns : [],
    });
  }

  const weeks: LitterGrowthRaceWeek[] = RACE_WEEKS.map(({ week, ageDays }) => {
    const targetAgeMs = ageDays * DAY_MS;
    const candidates: Candidate[] = [];

    for (const kit of validKits) {
      let best: Candidate | null = null;
      for (const weighIn of kit.weighIns) {
        if (!weighIn) continue;
        const weightGrams = Number(weighIn.weightGrams);
        if (!Number.isFinite(weightGrams) || weightGrams <= 0) continue;
        const weighMs = parseUtcDay(weighIn.dateIso);
        if (weighMs === null || weighMs > todayMs) continue;
        const ageMs = weighMs - kit.birthMs;
        if (ageMs < 0) continue;
        const offsetDays = Math.abs(ageMs - targetAgeMs) / DAY_MS;
        if (offsetDays > MAX_OFFSET_DAYS) continue;
        const candidate: Candidate = {
          kitId: kit.id,
          kitName: kit.name,
          weightGrams,
          dateIso: weighIn.dateIso.trim(),
          offsetDays,
          weighMs,
        };
        if (
          best === null ||
          candidate.offsetDays < best.offsetDays ||
          (candidate.offsetDays === best.offsetDays && candidate.weighMs > best.weighMs)
        ) {
          best = candidate;
        }
      }
      if (best) candidates.push(best);
    }

    if (candidates.length === 0) {
      return { week, ageDays, fastest: null, runt: null, spreadGrams: null };
    }

    const strip = (candidate: Candidate): LitterGrowthRaceEntry => ({
      kitId: candidate.kitId,
      kitName: candidate.kitName,
      weightGrams: candidate.weightGrams,
      dateIso: candidate.dateIso,
    });

    // Candidates keep kit order on ties: the first kit keeps the title.
    let fastest = candidates[0];
    let runt = candidates[0];
    for (const candidate of candidates) {
      if (candidate.weightGrams > fastest.weightGrams) fastest = candidate;
      if (candidate.weightGrams < runt.weightGrams) runt = candidate;
    }

    return {
      week,
      ageDays,
      fastest: strip(fastest),
      runt: strip(runt),
      spreadGrams: fastest.weightGrams - runt.weightGrams,
    };
  });

  return {
    weeks,
    kitCount: validKits.length,
    hasUsefulWeights: weeks.some((row) => row.fastest !== null),
  };
}
