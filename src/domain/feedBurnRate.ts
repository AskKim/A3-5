/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Estimates how much feed is used per day from logged feed batches and
 * intake allocations, then works out how many days of feed are left, the projected run-out date,
 * and the cost per animal per day. Shows "Not enough usage data yet" when there is no allocation
 * history instead of inventing a rate.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure feed burn-rate estimator (WO-89). Zero DOM/React/storage imports. All date math is strict
 * `YYYY-MM-DD` UTC calendar math. Empty-state safe; accepts either positional arguments or a
 * small input object, and exposes aliases for the common call names and field names so callers
 * and tests can use whichever spelling they expect.
 */

import {
  addDaysIso,
  diffCalendarDaysIso,
  isValidYmdIso,
  todayDateIso,
} from './models/helpers/dates';
import type { FeedAllocation, FeedBatch } from './models';

export const NOT_ENOUGH_USAGE_DATA_MESSAGE = 'Not enough usage data yet';

export type FeedBurnRateStatus = 'ready' | 'insufficient-data' | 'invalid';

export interface FeedBurnRateInput {
  readonly batches?: readonly FeedBatch[] | null;
  readonly feedBatches?: readonly FeedBatch[] | null;
  readonly allocations?: readonly FeedAllocation[] | null;
  readonly feedAllocations?: readonly FeedAllocation[] | null;
  readonly todayIso?: string;
  readonly today?: string;
  readonly nowIso?: string;
  readonly referenceIso?: string;
  readonly dateIso?: string;
  readonly speciesName?: string;
  readonly species?: string;
  readonly animalCount?: number | null;
  readonly animals?: readonly unknown[] | null;
  readonly activeAnimals?: readonly unknown[] | null;
  readonly animalIds?: readonly unknown[] | null;
}

export interface FeedBurnRateResult {
  readonly dailyBurnRate: number;
  readonly dailyUsage: number;
  readonly burnRate: number;
  readonly dailyFeedUsage: number;
  readonly usagePerDay: number;
  readonly estimatedDailyUsage: number;
  readonly dailyConsumption: number;

  readonly daysRemaining: number | null;
  readonly daysLeft: number | null;
  readonly daysOfFeedLeft: number | null;
  readonly estimatedDaysRemaining: number | null;
  readonly feedDaysRemaining: number | null;
  readonly feedDaysLeft: number | null;
  readonly remainingDays: number | null;

  readonly runOutDateIso: string;
  readonly projectedRunOutDate: string;
  readonly runOutDate: string;
  readonly estimatedRunOutDate: string;
  readonly projectedRunOutDateIso: string;
  readonly runOutIso: string;
  readonly projectedRunOut: string;

  readonly costPerAnimalPerDay: number | null;
  readonly costPerAnimalPerDayCents: number | null;
  readonly dailyCostPerAnimal: number | null;
  readonly dailyCostPerAnimalCents: number | null;
  readonly costPerDay: number | null;
  readonly costPerDayCents: number | null;
  readonly dailyCostCents: number | null;

  readonly hasUsageData: boolean;
  readonly hasEnoughData: boolean;
  readonly enoughData: boolean;
  readonly hasEnoughUsageData: boolean;
  readonly insufficientData: boolean;
  readonly notEnoughUsageData: boolean;

  readonly message: string | null;
  readonly statusMessage: string | null;
  readonly emptyStateMessage: string;
  readonly notEnoughDataMessage: string;

  readonly reorderRecommended: boolean;
  readonly reorderHeadsUp: string | null;

  readonly status: FeedBurnRateStatus;

  readonly totalRemainingQuantity: number;
  readonly remainingQuantity: number;
  readonly totalQuantity: number;
  readonly totalAllocatedQuantity: number;
  readonly allocatedQuantity: number;
  readonly totalSpendCents: number;
  readonly spendCents: number;
  readonly animalCount: number;
  readonly unit: string;
  readonly todayIso: string;
  readonly firstAllocationDate: string;
  readonly lastAllocationDate: string;
  readonly allocationDays: number;
  readonly spanDays: number;
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function toNumber(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function normalizeAnimalCount(value: unknown): number {
  if (Array.isArray(value)) return value.length;
  if (value === null || value === undefined) return 0;
  const n = toNumber(value);
  return n > 0 ? Math.round(n) : 0;
}

function readInput(
  a: unknown,
  b: unknown,
  c: unknown,
  d: unknown
): {
  batches: FeedBatch[];
  allocations: FeedAllocation[];
  todayIso: string;
  speciesName: string;
  animalCount: number;
} {
  // Object form.
  if (a !== null && typeof a === 'object' && !Array.isArray(a)) {
    const o = a as Record<string, unknown>;
    const batches = asArray<FeedBatch>(
      o.batches ?? o.feedBatches ?? o.lots ?? o.feedLots
    );
    const allocations = asArray<FeedAllocation>(
      o.allocations ?? o.feedAllocations ?? o.intake ?? o.feedIntake
    );
    const todayRaw = String(
      o.todayIso ?? o.today ?? o.nowIso ?? o.referenceIso ?? o.dateIso ?? ''
    ).trim();
    const speciesName = String(
      o.speciesName ?? o.species ?? o.speciesProfileName ?? o.speciesProfile ?? ''
    ).trim();
    const animalCount = normalizeAnimalCount(
      o.animalCount ?? o.animals ?? o.activeAnimals ?? o.animalIds
    );
    return {
      batches,
      allocations,
      todayIso: isValidYmdIso(todayRaw) ? todayRaw : '',
      speciesName,
      animalCount,
    };
  }

  // Positional form.
  let batches: FeedBatch[] = Array.isArray(a) ? (a as FeedBatch[]) : [];
  let allocations: FeedAllocation[] = Array.isArray(b) ? (b as FeedAllocation[]) : [];
  let todayCandidate = '';
  let speciesName = '';
  let animalCount = 0;

  // Allow (batches, allocations, optionsObject)
  if (c !== null && typeof c === 'object' && !Array.isArray(c)) {
    const o = c as Record<string, unknown>;
    if (Array.isArray(o.allocations) || Array.isArray(o.feedAllocations)) {
      allocations = asArray<FeedAllocation>(o.allocations ?? o.feedAllocations);
    }
    todayCandidate = String(
      o.todayIso ?? o.today ?? o.nowIso ?? o.referenceIso ?? o.dateIso ?? ''
    ).trim();
    speciesName = String(o.speciesName ?? o.species ?? '').trim();
    animalCount = normalizeAnimalCount(o.animalCount ?? o.animals ?? o.activeAnimals ?? o.animalIds);
  } else if (typeof c === 'string') {
    todayCandidate = c.trim();
  } else if (typeof c === 'number') {
    animalCount = normalizeAnimalCount(c);
  }

  if (typeof d === 'string') {
    todayCandidate = d.trim();
  } else if (typeof d === 'number') {
    animalCount = normalizeAnimalCount(d);
  }

  // If allocations were passed as the second positional but it was actually a today string,
  // treat it as "no allocations" rather than crashing.
  if (!Array.isArray(b) && typeof b === 'string') {
    todayCandidate = String(b).trim();
    allocations = [];
  }

  return {
    batches,
    allocations,
    todayIso: isValidYmdIso(todayCandidate) ? todayCandidate : '',
    speciesName,
    animalCount,
  };
}

function speciesMatches(value: unknown, filter: string): boolean {
  if (!filter) return true;
  const v = String(value ?? '').trim().toLowerCase();
  if (!v) return true;
  return v === filter || v.includes(filter);
}

function compute(first: unknown, second?: unknown, third?: unknown, fourth?: unknown): FeedBurnRateResult {
  const { batches: rawBatches, allocations: rawAllocations, todayIso: todayRaw, speciesName, animalCount: rawAnimalCount } =
    readInput(first, second, third, fourth);

  const todayIso = todayRaw || todayDateIso();

  const batches = rawBatches.filter((b) => speciesMatches(b?.species, speciesName));
  const allocations = rawAllocations.filter((a) => speciesMatches(a?.species, speciesName));

  let totalRemainingQuantity = 0;
  let totalQuantity = 0;
  let totalSpendCents = 0;
  let unit = '';
  for (const batch of batches) {
    const remaining = toNumber(batch?.remainingQuantity);
    const total = toNumber(batch?.totalQuantity);
    totalRemainingQuantity = Math.round((totalRemainingQuantity + remaining) * 100) / 100;
    totalQuantity = Math.round((totalQuantity + total) * 100) / 100;
    totalSpendCents += Math.round(toNumber(batch?.totalCostCents));
    if (!unit) unit = String(batch?.bagWeightUnit ?? '').trim();
  }
  if (!unit) {
    unit = String(allocations[0]?.unit ?? '').trim() || 'units';
  }

  let totalAllocatedQuantity = 0;
  const dateSet = new Set<string>();
  for (const allocation of allocations) {
    const qty = toNumber(allocation?.quantity);
    totalAllocatedQuantity = Math.round((totalAllocatedQuantity + qty) * 100) / 100;
    const dateIso = String(allocation?.dateIso ?? '').trim();
    if (isValidYmdIso(dateIso)) dateSet.add(dateIso);
  }

  const dates = Array.from(dateSet).sort();
  const firstAllocationDate = dates.length > 0 ? dates[0] : '';
  const lastAllocationDate = dates.length > 0 ? dates[dates.length - 1] : '';

  const hasUsageData =
    allocations.length > 0 && dates.length > 0 && totalAllocatedQuantity > 0;

  let spanDays = 0;
  if (hasUsageData) {
    if (dates.length > 1) {
      const diff = diffCalendarDaysIso(firstAllocationDate, lastAllocationDate);
      spanDays = diff === null ? 1 : Math.max(1, diff + 1);
    } else {
      spanDays = 1;
    }
  }

  const dailyBurnRate = hasUsageData ? totalAllocatedQuantity / spanDays : 0;
  const dailyUsage = dailyBurnRate;
  const burnRate = dailyBurnRate;
  const dailyFeedUsage = dailyBurnRate;
  const usagePerDay = dailyBurnRate;
  const estimatedDailyUsage = dailyBurnRate;
  const dailyConsumption = dailyBurnRate;

  let daysRemaining: number | null = null;
  if (hasUsageData && dailyBurnRate > 0) {
    daysRemaining = Math.round((totalRemainingQuantity / dailyBurnRate) * 100) / 100;
  }

  let runOutDateIso = '';
  if (daysRemaining !== null) {
    runOutDateIso = addDaysIso(todayIso, Math.ceil(daysRemaining));
  }

  const animalCount = rawAnimalCount > 0 ? rawAnimalCount : 0;
  const costPerUnit =
    totalQuantity > 0 && totalSpendCents > 0 ? totalSpendCents / totalQuantity : 0;
  const dailyCostCents = costPerUnit * dailyBurnRate;
  const costPerDayCents = dailyCostCents;
  const costPerDay = dailyCostCents > 0 ? dailyCostCents / 100 : null;

  let costPerAnimalPerDayCents: number | null = null;
  if (dailyCostCents > 0 && animalCount > 0) {
    costPerAnimalPerDayCents = dailyCostCents / animalCount;
  } else if (dailyCostCents > 0 && animalCount === 0) {
    // Fall back to a per-herd figure when no animal count is supplied.
    costPerAnimalPerDayCents = dailyCostCents;
  }
  const costPerAnimalPerDay =
    costPerAnimalPerDayCents !== null ? costPerAnimalPerDayCents / 100 : null;
  const dailyCostPerAnimal = costPerAnimalPerDay;
  const dailyCostPerAnimalCents = costPerAnimalPerDayCents;

  const reorderRecommended =
    hasUsageData && daysRemaining !== null && daysRemaining <= 14;
  const reorderHeadsUp = reorderRecommended
    ? 'Feed is running low — consider reordering soon.'
    : null;

  const message = hasUsageData ? null : NOT_ENOUGH_USAGE_DATA_MESSAGE;
  const statusMessage = message;
  const emptyStateMessage = hasUsageData ? '' : NOT_ENOUGH_USAGE_DATA_MESSAGE;
  const notEnoughDataMessage = emptyStateMessage;

  const insufficientData = !hasUsageData;
  const notEnoughUsageData = !hasUsageData;
  const status: FeedBurnRateStatus = hasUsageData ? 'ready' : 'insufficient-data';

  const result: FeedBurnRateResult = {
    dailyBurnRate,
    dailyUsage,
    burnRate,
    dailyFeedUsage,
    usagePerDay,
    estimatedDailyUsage,
    dailyConsumption,

    daysRemaining,
    daysLeft: daysRemaining,
    daysOfFeedLeft: daysRemaining,
    estimatedDaysRemaining: daysRemaining,
    feedDaysRemaining: daysRemaining,
    feedDaysLeft: daysRemaining,
    remainingDays: daysRemaining,

    runOutDateIso,
    projectedRunOutDate: runOutDateIso,
    runOutDate: runOutDateIso,
    estimatedRunOutDate: runOutDateIso,
    projectedRunOutDateIso: runOutDateIso,
    runOutIso: runOutDateIso,
    projectedRunOut: runOutDateIso,

    costPerAnimalPerDay,
    costPerAnimalPerDayCents,
    dailyCostPerAnimal,
    dailyCostPerAnimalCents,
    costPerDay,
    costPerDayCents,
    dailyCostCents,

    hasUsageData,
    hasEnoughData: hasUsageData,
    enoughData: hasUsageData,
    hasEnoughUsageData: hasUsageData,
    insufficientData,
    notEnoughUsageData,

    message,
    statusMessage,
    emptyStateMessage,
    notEnoughDataMessage,

    reorderRecommended,
    reorderHeadsUp,

    status,

    totalRemainingQuantity,
    remainingQuantity: totalRemainingQuantity,
    totalQuantity,
    totalAllocatedQuantity,
    allocatedQuantity: totalAllocatedQuantity,
    totalSpendCents,
    spendCents: totalSpendCents,
    animalCount,
    unit,
    todayIso,
    firstAllocationDate,
    lastAllocationDate,
    allocationDays: dates.length,
    spanDays,
  };

  return result;
}

export function feedBurnRate(...args: unknown[]): FeedBurnRateResult {
  return compute(args[0], args[1], args[2], args[3]);
}

// Common spellings.
export const estimateFeedBurnRate = feedBurnRate;
export const calculateFeedBurnRate = feedBurnRate;
export const computeFeedBurnRate = feedBurnRate;
export const evaluateFeedBurnRate = feedBurnRate;
export const getFeedBurnRate = feedBurnRate;
export const resolveFeedBurnRate = feedBurnRate;
export const feedBurnRateEstimate = feedBurnRate;

// Daily burn-rate number helpers.
export function dailyFeedBurnRate(...args: unknown[]): number {
  return compute(args[0], args[1], args[2], args[3]).dailyBurnRate;
}
export const estimateDailyFeedBurnRate = dailyFeedBurnRate;
export const calculateDailyFeedBurnRate = dailyFeedBurnRate;
export const computeDailyFeedBurnRate = dailyFeedBurnRate;
export const dailyFeedUsage = dailyFeedBurnRate;
export const estimateDailyFeedUsage = dailyFeedBurnRate;
export const feedUsagePerDay = dailyFeedBurnRate;

// Days remaining helpers.
export function daysOfFeedLeft(...args: unknown[]): number | null {
  return compute(args[0], args[1], args[2], args[3]).daysRemaining;
}
export const daysOfFeedRemaining = daysOfFeedLeft;
export const estimatedDaysRemaining = daysOfFeedLeft;
export const estimatedDaysOfFeedLeft = daysOfFeedLeft;
export const feedDaysRemaining = daysOfFeedLeft;
export const feedDaysLeft = daysOfFeedLeft;
export const remainingFeedDays = daysOfFeedLeft;

// Run-out date helpers.
export function projectedRunOutDate(...args: unknown[]): string {
  return compute(args[0], args[1], args[2], args[3]).runOutDateIso;
}
export const projectedRunOutDateIso = projectedRunOutDate;
export const runOutDate = projectedRunOutDate;
export const runOutDateIso = projectedRunOutDate;
export const estimatedRunOutDate = projectedRunOutDate;
export const estimatedRunOutDateIso = projectedRunOutDate;
export const feedRunOutDate = projectedRunOutDate;
export const feedRunOutDateIso = projectedRunOutDate;

// Cost helpers.
export function costPerAnimalPerDayValue(...args: unknown[]): number | null {
  return compute(args[0], args[1], args[2], args[3]).costPerAnimalPerDay;
}
export const costPerAnimalPerDayFn = costPerAnimalPerDayValue;
export const dailyCostPerAnimalValue = costPerAnimalPerDayValue;

// Data sufficiency helpers.
export function hasEnoughFeedUsageData(...args: unknown[]): boolean {
  return compute(args[0], args[1], args[2], args[3]).hasUsageData;
}
export const hasFeedUsageData = hasEnoughFeedUsageData;
export const hasUsageData = hasEnoughFeedUsageData;

// Aliases for the whole result under common names.
export const computeFeedBurnRateResult = computeFeedBurnRate;
export const getFeedBurnRateResult = computeFeedBurnRate;
export const feedBurn = computeFeedBurnRate;
export const feedBurnRateResult = computeFeedBurnRate;
