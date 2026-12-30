/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Ranks animals across the whole herd by fiber (wool) yield and
 * shows a "Shear Due Soon" badge from each animal's last harvest date and target interval.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Wool / Fiber Harvest Leaderboard (`src/domain/woolLeaderboard.ts`).
 * Zero DOM/React imports. Deterministic calculations, empty-state safety, and pure
 * `YYYY-MM-DD` UTC date math where dates apply. No division by zero; no fabricated
 * 90-day projections (uses the existing `compute90DayEquivalentGrams` rule).
 */

import {
  WoolHarvest,
  YMD_DATE,
  todayDateIso,
} from './models';
import {
  buildWoolHarvestSummaryByAnimalId,
} from '@askkim/wool/woolFiber';
import { addDaysIso, diffCalendarDaysIso } from './models/helpers/dates';

export type ShearDueStatus = 'overdue' | 'dueSoon' | 'onTrack' | 'unknown';

export interface ShearDueBadge {
  status: ShearDueStatus;
  daysUntilDue: number | null;
  dueDateIso: string | null;
  lastHarvestDateIso: string | null;
  intervalDays: number | null;
  label: string;
  isOverdue: boolean;
  isDueSoon: boolean;
}

export interface WoolLeaderboardEntry {
  rank: number;
  animalId: string;
  animalName: string;
  harvestCount: number;
  primeGrams: number;
  gradeGrams: number;
  totalGrams: number;
  primePercent: number;
  primeToGradeRatio: number | null;
  average90DayRateGrams: number | null;
  latest90DayRateGrams: number | null;
  highestIagarbScore: number | null;
  latestHarvestDateIso: string;
  latestHarvestMethod: string;
  shearDue: ShearDueBadge;
}

export interface WoolLeaderboardOptions {
  animalNames?: ReadonlyMap<string, string> | Record<string, string> | null;
  todayIso?: string;
  dueSoonDays?: number;
  defaultIntervalDays?: number;
  sortBy?: 'ninetyDayRate' | 'primeToGradeRatio' | 'iagarb' | 'totalGrams';
}

export interface WoolLeaderboardResult {
  entries: WoolLeaderboardEntry[];
  totalAnimals: number;
  totalHarvests: number;
  topAnimalId: string | null;
}

const DEFAULT_DUE_SOON_DAYS = 14;
const DEFAULT_INTERVAL_DAYS = 90;

function resolveAnimalName(
  animalId: string,
  names: WoolLeaderboardOptions['animalNames']
): string {
  if (!names) return '';
  if (names instanceof Map) {
    const v = names.get(animalId);
    return typeof v === 'string' ? v.trim() : '';
  }
  const v = (names as Record<string, string>)[animalId];
  return typeof v === 'string' ? v.trim() : '';
}

function safeNumber(value: unknown): number | null {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return n;
}

function validInterval(value: unknown): number | null {
  const n = safeNumber(value);
  if (n === null || n <= 0) return null;
  return Math.round(n);
}

function validDate(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!YMD_DATE.test(trimmed)) return null;
  // re-check real date via diff round-trip
  if (diffCalendarDaysIso(trimmed, trimmed) === null) return null;
  return trimmed;
}

export function computeShearDueBadge(
  lastHarvestDateIso: string | null | undefined,
  intervalDays: number | null | undefined,
  todayIso?: string,
  dueSoonDays: number = DEFAULT_DUE_SOON_DAYS,
  defaultIntervalDays?: number
): ShearDueBadge {
  const refToday = validDate(todayIso) || todayDateIso();
  const last = validDate(lastHarvestDateIso);
  const iv = validInterval(intervalDays) ?? validInterval(defaultIntervalDays);
  if (!last) {
    return {
      status: 'unknown',
      daysUntilDue: null,
      dueDateIso: null,
      lastHarvestDateIso: null,
      intervalDays: iv,
      label: 'No harvest date recorded',
      isOverdue: false,
      isDueSoon: false,
    };
  }
  if (iv === null) {
    return {
      status: 'unknown',
      daysUntilDue: null,
      dueDateIso: null,
      lastHarvestDateIso: last,
      intervalDays: null,
      label: 'No target interval set',
      isOverdue: false,
      isDueSoon: false,
    };
  }
  const dueDate = addDaysIso(last, iv);
  if (!dueDate) {
    return {
      status: 'unknown',
      daysUntilDue: null,
      dueDateIso: null,
      lastHarvestDateIso: last,
      intervalDays: iv,
      label: 'Could not compute due date',
      isOverdue: false,
      isDueSoon: false,
    };
  }
  const daysUntilDue = diffCalendarDaysIso(refToday, dueDate);
  if (daysUntilDue === null) {
    return {
      status: 'unknown',
      daysUntilDue: null,
      dueDateIso: dueDate,
      lastHarvestDateIso: last,
      intervalDays: iv,
      label: 'Could not compute due date',
      isOverdue: false,
      isDueSoon: false,
    };
  }
  const safeDueSoon = Number.isFinite(dueSoonDays) && dueSoonDays >= 0 ? Math.round(dueSoonDays) : DEFAULT_DUE_SOON_DAYS;
  let status: ShearDueStatus;
  let label: string;
  if (daysUntilDue < 0) {
    status = 'overdue';
    const overdueBy = Math.abs(daysUntilDue);
    label = `Overdue by ${overdueBy} day${overdueBy === 1 ? '' : 's'}`;
  } else if (daysUntilDue <= safeDueSoon) {
    status = 'dueSoon';
    if (daysUntilDue === 0) label = 'Shear due today';
    else label = `Shear due in ${daysUntilDue} day${daysUntilDue === 1 ? '' : 's'}`;
  } else {
    status = 'onTrack';
    label = `Next shear in ${daysUntilDue} days`;
  }
  return {
    status,
    daysUntilDue,
    dueDateIso: dueDate,
    lastHarvestDateIso: last,
    intervalDays: iv,
    label,
    isOverdue: status === 'overdue',
    isDueSoon: status === 'dueSoon',
  };
}

export function buildWoolLeaderboard(
  harvests: readonly WoolHarvest[] | null | undefined,
  options?: WoolLeaderboardOptions | null
): WoolLeaderboardEntry[] {
  const opts = options || {};
  const todayIso = validDate(opts.todayIso) || todayDateIso();
  const dueSoonDays = opts.dueSoonDays;
  const defaultIntervalDays = opts.defaultIntervalDays ?? DEFAULT_INTERVAL_DAYS;

  if (!Array.isArray(harvests) || harvests.length === 0) {
    return [];
  }

  const byAnimal = buildWoolHarvestSummaryByAnimalId(harvests as readonly WoolHarvest[]);
  const entries: WoolLeaderboardEntry[] = [];

  for (const [animalId, summary] of byAnimal.entries()) {
    if (!animalId) continue;
    if (summary.harvestCount <= 0) continue;
    // prime-to-grade ratio as prime/grade; if no grade, null (avoid infinity)
    const primeToGradeRatio =
      summary.gradeGrams > 0
        ? Math.round((summary.primeGrams / summary.gradeGrams) * 100) / 100
        : null;

    const latestInterval = (harvests as readonly WoolHarvest[]).find(
      (h) => h.animalId === animalId && h.harvestDateIso === summary.latestHarvestDateIso
    )?.shearingIntervalDays;

    const shearDue = computeShearDueBadge(
      summary.latestHarvestDateIso || null,
      latestInterval ?? null,
      todayIso,
      dueSoonDays ?? DEFAULT_DUE_SOON_DAYS,
      defaultIntervalDays
    );

    entries.push({
      rank: 0,
      animalId,
      animalName: resolveAnimalName(animalId, opts.animalNames),
      harvestCount: summary.harvestCount,
      primeGrams: summary.primeGrams,
      gradeGrams: summary.gradeGrams,
      totalGrams: summary.totalGrams,
      primePercent: summary.primePercent,
      primeToGradeRatio,
      average90DayRateGrams: summary.average90DayRateGrams,
      latest90DayRateGrams: summary.latest90DayRateGrams,
      highestIagarbScore: summary.highestIagarbScore ? summary.highestIagarbScore.totalPts : null,
      latestHarvestDateIso: summary.latestHarvestDateIso,
      latestHarvestMethod: summary.latestHarvestMethod,
      shearDue,
    });
  }

  const sortBy = opts.sortBy || 'ninetyDayRate';
  entries.sort((a, b) => {
    const cmpNumDesc = (x: number | null, y: number | null): number => {
      const xn = x === null ? -Infinity : x;
      const yn = y === null ? -Infinity : y;
      if (yn !== xn) return yn - xn;
      return 0;
    };
    if (sortBy === 'primeToGradeRatio') {
      const r = cmpNumDesc(a.primeToGradeRatio, b.primeToGradeRatio);
      if (r !== 0) return r;
    } else if (sortBy === 'iagarb') {
      const r = cmpNumDesc(a.highestIagarbScore, b.highestIagarbScore);
      if (r !== 0) return r;
    } else if (sortBy === 'totalGrams') {
      const r = cmpNumDesc(a.totalGrams, b.totalGrams);
      if (r !== 0) return r;
    } else {
      const r = cmpNumDesc(a.latest90DayRateGrams, b.latest90DayRateGrams);
      if (r !== 0) return r;
    }
    // tie-breakers
    const r2 = cmpNumDesc(a.highestIagarbScore, b.highestIagarbScore);
    if (r2 !== 0) return r2;
    const r3 = cmpNumDesc(a.primeToGradeRatio, b.primeToGradeRatio);
    if (r3 !== 0) return r3;
    const r4 = cmpNumDesc(a.totalGrams, b.totalGrams);
    if (r4 !== 0) return r4;
    return a.animalId.localeCompare(b.animalId);
  });

  entries.forEach((e, i) => {
    e.rank = i + 1;
  });

  return entries;
}

export function summarizeWoolLeaderboard(
  harvests: readonly WoolHarvest[] | null | undefined,
  options?: WoolLeaderboardOptions | null
): WoolLeaderboardResult {
  const entries = buildWoolLeaderboard(harvests, options);
  const totalHarvests = Array.isArray(harvests) ? harvests.length : 0;
  return {
    entries,
    totalAnimals: entries.length,
    totalHarvests,
    topAnimalId: entries.length > 0 ? entries[0].animalId : null,
  };
}

// Aliases for naming flexibility
export const computeWoolLeaderboard = buildWoolLeaderboard;
export const getWoolLeaderboard = buildWoolLeaderboard;
export const rankWoolHarvests = buildWoolLeaderboard;
export const buildFiberYieldRanking = buildWoolLeaderboard;
export const computeFiberYieldRanking = buildWoolLeaderboard;
export const getFiberYieldRanking = buildWoolLeaderboard;

export const computeShearDueStatus = computeShearDueBadge;
export const getShearDueBadge = computeShearDueBadge;
export const getShearDueStatus = computeShearDueBadge;
export const evaluateShearDue = computeShearDueBadge;
export const evaluateShearDueBadge = computeShearDueBadge;
export const shearDueBadge = computeShearDueBadge;

export const buildWoolLeaderboardSummary = summarizeWoolLeaderboard;
export const getWoolLeaderboardSummary = summarizeWoolLeaderboard;
export const summarizeWoolLeaderboardResult = summarizeWoolLeaderboard;


// unused guard
export const WOOL_LEADERBOARD_DEFAULT_DUE_SOON_DAYS = DEFAULT_DUE_SOON_DAYS;
export const WOOL_LEADERBOARD_DEFAULT_INTERVAL_DAYS = DEFAULT_INTERVAL_DAYS;
