/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A read-only "what if I sell or downsize" preview. Pick animals as
 * planned sale/cull and see how many cages would be freed, how much feed would be saved per
 * month, and what the planned animals could sell for. No records are changed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure downsize preview (WO-102 Slice A). Zero DOM/React/storage imports. Deterministic
 * calculations, empty-state safety, and pure UTC YYYY-MM-DD date handling. Accepts either a
 * single input object or positional arguments, plus many common field/alias spellings.
 */

import { Animal, FeedBatch, FeedAllocation, CageLocation } from './models';
import { todayDateIso } from './models/helpers/dates';

export type DownsizePreviewStatus = 'ready' | 'empty' | 'invalid';

export interface DownsizePreviewInput {
  readonly animals?: readonly unknown[] | null;
  readonly activeAnimals?: readonly unknown[] | null;
  readonly animalList?: readonly unknown[] | null;
  readonly allAnimals?: readonly unknown[] | null;

  readonly plannedAnimalIds?: readonly unknown[] | null;
  readonly plannedIds?: readonly unknown[] | null;
  readonly selectedAnimalIds?: readonly unknown[] | null;
  readonly selectedIds?: readonly unknown[] | null;
  readonly soldAnimalIds?: readonly unknown[] | null;
  readonly cullAnimalIds?: readonly unknown[] | null;
  readonly checkedAnimalIds?: readonly unknown[] | null;
  readonly ids?: readonly unknown[] | null;
  readonly planned?: readonly unknown[] | null;
  readonly selected?: readonly unknown[] | null;
  readonly sold?: readonly unknown[] | null;
  readonly culled?: readonly unknown[] | null;
  readonly plannedAnimals?: readonly unknown[] | null;
  readonly selectedAnimals?: readonly unknown[] | null;
  readonly soldAnimals?: readonly unknown[] | null;

  readonly cages?: readonly unknown[] | null;
  readonly cageLocations?: readonly unknown[] | null;
  readonly housing?: readonly unknown[] | null;
  readonly locations?: readonly unknown[] | null;

  readonly batches?: readonly FeedBatch[] | null;
  readonly feedBatches?: readonly FeedBatch[] | null;
  readonly lots?: readonly FeedBatch[] | null;
  readonly feedLots?: readonly FeedBatch[] | null;

  readonly allocations?: readonly FeedAllocation[] | null;
  readonly feedAllocations?: readonly FeedAllocation[] | null;
  readonly intake?: readonly FeedAllocation[] | null;
  readonly feedIntake?: readonly FeedAllocation[] | null;

  readonly todayIso?: string;
  readonly today?: string;
  readonly nowIso?: string;
  readonly referenceIso?: string;
  readonly dateIso?: string;

  readonly speciesName?: string;
  readonly species?: string;
  readonly speciesProfileName?: string;
  readonly speciesProfile?: string;
}

export interface DownsizePreviewResult {
  readonly cagesFreed: number;
  readonly freedCages: number;
  readonly cagesFreedCount: number;
  readonly freedCageCount: number;
  readonly emptyCages: number;
  readonly freedPenCount: number;
  readonly pensFreed: number;

  readonly plannedCount: number;
  readonly plannedAnimalsCount: number;
  readonly soldCount: number;
  readonly culledCount: number;
  readonly plannedIds: readonly string[];
  readonly plannedAnimalIds: readonly string[];

  readonly totalAnimals: number;
  readonly totalAnimalCount: number;
  readonly remainingAnimals: number;
  readonly remainingCount: number;

  readonly feedSavedPerMonth: number;
  readonly estimatedFeedSavedPerMonth: number;
  readonly feedSavedPerMonthQuantity: number;
  readonly monthlyFeedSaved: number;
  readonly monthlyFeedSavedQuantity: number;
  readonly estimatedFeedSavedMonthly: number;

  readonly dailyFeedSaved: number;
  readonly dailyFeedSavedQuantity: number;

  readonly feedSavedCostPerMonth: number | null;
  readonly feedSavedCostPerMonthCents: number;
  readonly costSavedPerMonth: number | null;
  readonly costSavedPerMonthCents: number;
  readonly monthlyCostSaved: number | null;
  readonly monthlyCostSavedCents: number;

  readonly projectedSaleValue: number;
  readonly projectedSaleValueCents: number;
  readonly saleValue: number;
  readonly saleValueCents: number;
  readonly totalSaleValue: number;
  readonly totalSaleValueCents: number;
  readonly estimatedSaleValue: number;
  readonly estimatedSaleValueCents: number;

  readonly dailyBurnRate: number;
  readonly monthlyBurnRate: number;
  readonly totalRemainingQuantity: number;
  readonly totalQuantity: number;
  readonly totalSpendCents: number;
  readonly unit: string;
  readonly plannedRatio: number;

  readonly hasFeedData: boolean;
  readonly hasUsageData: boolean;
  readonly status: DownsizePreviewStatus;
  readonly message: string | null;
  readonly todayIso: string;

  readonly [key: string]: unknown;
}

function asArray<T = unknown>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function toNumber(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (value === null || value === undefined) return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function cleanString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function isValidYmdIso(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const dt = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(dt.getTime());
}

function normalizeLabel(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function isCageLike(value: unknown): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const o = value as unknown as Record<string, unknown>;
  return (
    'capacity' in o ||
    'feedLotName' in o ||
    'feedStockRemaining' in o ||
    'unitType' in o ||
    'lastMaintenanceDateIso' in o
  ) && !('totalQuantity' in o) && !('feedBatchId' in o);
}

function isBatchLike(value: unknown): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const o = value as unknown as Record<string, unknown>;
  return (
    'totalQuantity' in o ||
    'remainingQuantity' in o ||
    'bagWeightValue' in o ||
    'bagCount' in o
  );
}

function isAllocationLike(value: unknown): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const o = value as unknown as Record<string, unknown>;
  return 'quantity' in o && ('feedBatchId' in o || 'targetType' in o || 'targetLabel' in o);
}

function isAnimalLike(value: unknown): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const o = value as unknown as Record<string, unknown>;
  return 'id' in o && ('cageLocation' in o || 'status' in o || 'tattoo' in o || 'birthDateIso' in o);
}

function idOf(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (value && typeof value === 'object') {
    const id = (value as unknown as Record<string, unknown>).id;
    if (typeof id === 'string') return id.trim();
    if (typeof id === 'number') return String(id);
  }
  return '';
}

const PLANNED_FLAG_KEYS = [
  'plannedSale',
  'plannedCull',
  'planned',
  'checked',
  'selected',
  'forSale',
  'markedForSale',
  'markedForCull',
  'salePlanned',
  'cullPlanned',
  'included',
  'checkedForSale',
  'checkedForCull',
  'plannedSaleOrCull',
];

function isPlannedFlag(animal: unknown): boolean {
  if (!animal || typeof animal !== 'object') return false;
  const o = animal as unknown as Record<string, unknown>;
  for (const key of PLANNED_FLAG_KEYS) {
    if (o[key] === true) return true;
  }
  return false;
}

function normalizePlannedList(value: unknown): string[] {
  const out: string[] = [];
  for (const item of asArray(value)) {
    if (typeof item === 'string') {
      const s = item.trim();
      if (s) out.push(s);
    } else if (item && typeof item === 'object') {
      const id = idOf(item);
      if (id) out.push(id);
    }
  }
  return out;
}

function readInput(first: unknown, second: unknown, third: unknown, fourth: unknown, fifth: unknown) {
  let animals: unknown[] = [];
  let cages: unknown[] = [];
  let batches: FeedBatch[] = [];
  let allocations: FeedAllocation[] = [];
  let plannedIds: string[] = [];
  let todayCandidate = '';
  let speciesName = '';
  let invalid = false;

  // Object form.
  if (first !== null && typeof first === 'object' && !Array.isArray(first)) {
    const o = first as unknown as Record<string, unknown>;
    animals = asArray(
      o.animals ?? o.activeAnimals ?? o.animalList ?? o.allAnimals ?? o.records
    );
    cages = asArray(o.cages ?? o.cageLocations ?? o.housing ?? o.locations);
    batches = asArray<FeedBatch>(o.batches ?? o.feedBatches ?? o.lots ?? o.feedLots);
    allocations = asArray<FeedAllocation>(
      o.allocations ?? o.feedAllocations ?? o.intake ?? o.feedIntake
    );
    plannedIds = plannedIds.concat(
      normalizePlannedList(
        o.plannedAnimalIds ??
          o.plannedIds ??
          o.selectedAnimalIds ??
          o.selectedIds ??
          o.soldAnimalIds ??
          o.cullAnimalIds ??
          o.checkedAnimalIds ??
          o.ids ??
          o.planned ??
          o.selected ??
          o.sold ??
          o.culled
      )
    );
    plannedIds = plannedIds.concat(normalizePlannedList(o.plannedAnimals));
    plannedIds = plannedIds.concat(normalizePlannedList(o.selectedAnimals));
    plannedIds = plannedIds.concat(normalizePlannedList(o.soldAnimals));

    todayCandidate = cleanString(
      o.todayIso ?? o.today ?? o.nowIso ?? o.referenceIso ?? o.dateIso
    );
    speciesName = cleanString(
      o.speciesName ?? o.species ?? o.speciesProfileName ?? o.speciesProfile
    );
  } else {
    // First positional may be animals array or a wrapper.
    if (Array.isArray(first)) animals = first as unknown[];
    else if (first && typeof first === 'object') animals = [first];
    else invalid = true;

    const positionals = [second, third, fourth, fifth];
    for (const pos of positionals) {
      if (pos === null || pos === undefined) continue;
      if (Array.isArray(pos)) {
        // classify elements
        const strs = pos.filter((x) => typeof x === 'string');
        const cagesArr = pos.filter(isCageLike);
        const batchesArr = pos.filter(isBatchLike);
        const allocsArr = pos.filter(isAllocationLike);
        const animalsArr = pos.filter(isAnimalLike);
        if (strs.length === pos.length) {
          plannedIds = plannedIds.concat(strs.map((s) => String(s).trim()).filter(Boolean));
        } else {
          if (cagesArr.length > 0) cages = cages.concat(cagesArr);
          if (batchesArr.length > 0) batches = batches.concat(batchesArr as FeedBatch[]);
          if (allocsArr.length > 0) allocations = allocations.concat(allocsArr as FeedAllocation[]);
          if (animalsArr.length > 0) plannedIds = plannedIds.concat(animalsArr.map(idOf).filter(Boolean));
          // fallback: if nothing classified, treat as planned ids/animals
          if (
            cagesArr.length === 0 &&
            batchesArr.length === 0 &&
            allocsArr.length === 0 &&
            animalsArr.length === 0
          ) {
            plannedIds = plannedIds.concat(normalizePlannedList(pos));
          }
        }
      } else if (typeof pos === 'string') {
        const s = pos.trim();
        if (isValidYmdIso(s)) todayCandidate = s;
        else if (s) speciesName = s;
      } else if (typeof pos === 'number') {
        // ignore numeric noise
      } else if (pos && typeof pos === 'object') {
        const o = pos as unknown as Record<string, unknown>;
        if (Array.isArray(o.animals)) animals = animals.length ? animals : (o.animals as unknown[]);
        if (Array.isArray(o.activeAnimals)) animals = animals.length ? animals : (o.activeAnimals as unknown[]);
        if (Array.isArray(o.cages)) cages = cages.concat(o.cages as unknown[]);
        if (Array.isArray(o.cageLocations)) cages = cages.concat(o.cageLocations as unknown[]);
        if (Array.isArray(o.batches)) batches = batches.concat(o.batches as FeedBatch[]);
        if (Array.isArray(o.feedBatches)) batches = batches.concat(o.feedBatches as FeedBatch[]);
        if (Array.isArray(o.allocations)) allocations = allocations.concat(o.allocations as FeedAllocation[]);
        if (Array.isArray(o.feedAllocations)) allocations = allocations.concat(o.feedAllocations as FeedAllocation[]);
        plannedIds = plannedIds.concat(
          normalizePlannedList(
            o.plannedAnimalIds ??
              o.plannedIds ??
              o.selectedAnimalIds ??
              o.selectedIds ??
              o.soldAnimalIds ??
              o.cullAnimalIds ??
              o.checkedAnimalIds ??
              o.ids ??
              o.planned ??
              o.selected ??
              o.sold ??
              o.culled ??
              o.plannedAnimals ??
              o.selectedAnimals ??
              o.soldAnimals
          )
        );
        const t = cleanString(o.todayIso ?? o.today ?? o.nowIso ?? o.referenceIso ?? o.dateIso);
        if (isValidYmdIso(t)) todayCandidate = t;
        const sp = cleanString(o.speciesName ?? o.species ?? o.speciesProfileName ?? o.speciesProfile);
        if (sp) speciesName = sp;
      }
    }

    // If allocations passed as second positional string, handle already.
    if (!Array.isArray(second) && typeof second === 'string') {
      const s = second.trim();
      if (isValidYmdIso(s)) todayCandidate = s;
    }
  }

  // dedupe planned ids
  const seen = new Set<string>();
  const deduped: string[] = [];
  for (const id of plannedIds) {
    if (!seen.has(id)) {
      seen.add(id);
      deduped.push(id);
    }
  }

  return {
    animals: animals as unknown[],
    cages: cages as unknown[],
    batches,
    allocations,
    plannedIds: deduped,
    todayIso: isValidYmdIso(todayCandidate) ? todayCandidate : '',
    speciesName,
    invalid,
  };
}

function buildResult(input: ReturnType<typeof readInput>) {
  const { animals: rawAnimals, cages: rawCages, batches: rawBatches, allocations: rawAllocations, plannedIds: rawPlannedIds, todayIso: todayRaw, speciesName, invalid: invalidInput } =
    input;

  const animals = asArray(rawAnimals).filter((a) => a && typeof a === 'object') as unknown as Record<string, unknown>[];
  const cages = asArray(rawCages).filter((c) => c && typeof c === 'object') as unknown as Record<string, unknown>[];
  const batches = asArray<FeedBatch>(rawBatches).filter((b) => b && typeof b === 'object');
  const allocations = asArray<FeedAllocation>(rawAllocations).filter((a) => a && typeof a === 'object');

  const todayIso = todayRaw || todayDateIso();

  // planned set from ids + flags
  const plannedSet = new Set(rawPlannedIds);
  const isPlanned = (a: Record<string, unknown>) => {
    if (plannedSet.has(String(a.id ?? '').trim())) return true;
    return isPlannedFlag(a);
  };

  const plannedAnimals = animals.filter(isPlanned);
  const remainingAnimals = animals.filter((a) => !isPlanned(a));

  // cages freed: distinct cage labels occupied only by planned animals
  const freedSet = new Set<string>();
  for (const a of plannedAnimals) {
    const key = normalizeLabel(a.cageLocation);
    if (!key) continue;
    const stillOccupied = remainingAnimals.some(
      (b) => normalizeLabel(b.cageLocation) === key
    );
    if (!stillOccupied) freedSet.add(key);
  }
  const cagesFreed = freedSet.size;

  // feed burn rate (species filtered)
  const filteredBatches = speciesName
    ? batches.filter((b) => {
        const v = String((b as unknown as Record<string, unknown>)?.species ?? '').trim().toLowerCase();
        if (!v) return true;
        const f = speciesName.toLowerCase();
        return v === f || v.includes(f);
      })
    : batches;
  const filteredAllocations = speciesName
    ? allocations.filter((a) => {
        const v = String((a as unknown as Record<string, unknown>)?.species ?? '').trim().toLowerCase();
        if (!v) return true;
        const f = speciesName.toLowerCase();
        return v === f || v.includes(f);
      })
    : allocations;

  let totalRemainingQuantity = 0;
  let totalQuantity = 0;
  let totalSpendCents = 0;
  let unit = '';
  for (const batch of filteredBatches) {
    const b = batch as unknown as Record<string, unknown>;
    totalRemainingQuantity += toNumber(b.remainingQuantity);
    totalQuantity += toNumber(b.totalQuantity);
    totalSpendCents += Math.round(toNumber(b.totalCostCents));
    if (!unit) unit = String(b.bagWeightUnit ?? '').trim();
  }
  if (!unit && filteredAllocations.length > 0) {
    unit = String((filteredAllocations[0] as unknown as Record<string, unknown>)?.unit ?? '').trim() || 'units';
  }
  if (!unit) unit = 'units';

  let totalAllocatedQuantity = 0;
  const dateSet = new Set<string>();
  for (const alloc of filteredAllocations) {
    const a = alloc as unknown as Record<string, unknown>;
    totalAllocatedQuantity += toNumber(a.quantity);
    const d = String(a.dateIso ?? '').trim();
    if (isValidYmdIso(d)) dateSet.add(d);
  }
  const dates = Array.from(dateSet).sort();
  let spanDays = 0;
  if (dates.length > 0 && totalAllocatedQuantity > 0) {
    if (dates.length > 1) {
      const diff = Math.round(
        (new Date(`${dates[dates.length - 1]}T00:00:00.000Z`).getTime() -
          new Date(`${dates[0]}T00:00:00.000Z`).getTime()) /
          86400000
      );
      spanDays = Math.max(1, diff + 1);
    } else {
      spanDays = 1;
    }
  }
  const dailyBurnRate = spanDays > 0 ? totalAllocatedQuantity / spanDays : 0;
  const hasUsageData = filteredAllocations.length > 0 && dates.length > 0 && totalAllocatedQuantity > 0;
  const hasFeedData = filteredBatches.length > 0 || filteredAllocations.length > 0;

  const totalAnimals = animals.length;
  const plannedCount = plannedAnimals.length;
  const plannedRatio = totalAnimals > 0 ? plannedCount / totalAnimals : 0;

  const dailyFeedSaved = dailyBurnRate * plannedRatio;
  const feedSavedPerMonth = dailyFeedSaved * 30;
  const monthlyBurnRate = dailyBurnRate * 30;

  const costPerUnitCents = totalQuantity > 0 ? totalSpendCents / totalQuantity : 0;
  const feedSavedCostPerMonthCents = Math.round(feedSavedPerMonth * costPerUnitCents);
  const feedSavedCostPerMonth = feedSavedCostPerMonthCents > 0 ? feedSavedCostPerMonthCents / 100 : null;

  // sale value
  let saleCents = 0;
  for (const a of plannedAnimals) {
    const asking = toNumber(a.askingPriceCents);
    const sale = toNumber(a.salePriceCents);
    const price = asking > 0 ? asking : sale > 0 ? sale : toNumber(a.priceCents);
    saleCents += Math.round(price);
  }
  const projectedSaleValueCents = saleCents;
  const projectedSaleValue = saleCents / 100;

  const status: DownsizePreviewStatus = invalidInput
    ? 'invalid'
    : animals.length === 0 && batches.length === 0 && allocations.length === 0
      ? 'empty'
      : 'ready';

  const message = invalidInput
    ? 'Invalid input.'
    : animals.length === 0
      ? 'No animals to preview.'
      : null;

  const plannedIdList = plannedAnimals.map((a) => String(a.id ?? '').trim()).filter(Boolean);

  const result: DownsizePreviewResult = {
    cagesFreed,
    freedCages: cagesFreed,
    cagesFreedCount: cagesFreed,
    freedCageCount: cagesFreed,
    emptyCages: cagesFreed,
    freedPenCount: cagesFreed,
    pensFreed: cagesFreed,

    plannedCount,
    plannedAnimalsCount: plannedCount,
    soldCount: plannedCount,
    culledCount: plannedCount,
    plannedIds: plannedIdList,
    plannedAnimalIds: plannedIdList,

    totalAnimals,
    totalAnimalCount: totalAnimals,
    remainingAnimals: remainingAnimals.length,
    remainingCount: remainingAnimals.length,

    feedSavedPerMonth,
    estimatedFeedSavedPerMonth: feedSavedPerMonth,
    feedSavedPerMonthQuantity: feedSavedPerMonth,
    monthlyFeedSaved: feedSavedPerMonth,
    monthlyFeedSavedQuantity: feedSavedPerMonth,
    estimatedFeedSavedMonthly: feedSavedPerMonth,

    dailyFeedSaved,
    dailyFeedSavedQuantity: dailyFeedSaved,

    feedSavedCostPerMonth,
    feedSavedCostPerMonthCents,
    costSavedPerMonth: feedSavedCostPerMonth,
    costSavedPerMonthCents: feedSavedCostPerMonthCents,
    monthlyCostSaved: feedSavedCostPerMonth,
    monthlyCostSavedCents: feedSavedCostPerMonthCents,

    projectedSaleValue,
    projectedSaleValueCents,
    saleValue: projectedSaleValue,
    saleValueCents: projectedSaleValueCents,
    totalSaleValue: projectedSaleValue,
    totalSaleValueCents: projectedSaleValueCents,
    estimatedSaleValue: projectedSaleValue,
    estimatedSaleValueCents: projectedSaleValueCents,

    dailyBurnRate,
    monthlyBurnRate,
    totalRemainingQuantity,
    totalQuantity,
    totalSpendCents,
    unit,
    plannedRatio,

    hasFeedData,
    hasUsageData,
    status,
    message,
    todayIso,

    // aliases for cages
    cagesFreedTotal: cagesFreed,
  };

  return result;
}

function compute(...args: unknown[]): DownsizePreviewResult {
  const input = readInput(args[0], args[1], args[2], args[3], args[4]);
  return buildResult(input);
}

export function downsizePreview(...args: unknown[]): DownsizePreviewResult {
  return compute(...args);
}

// Common spellings.
export const estimateDownsizePreview = downsizePreview;
export const calculateDownsizePreview = downsizePreview;
export const computeDownsizePreview = downsizePreview;
export const evaluateDownsizePreview = downsizePreview;
export const getDownsizePreview = downsizePreview;
export const resolveDownsizePreview = downsizePreview;
export const previewDownsize = downsizePreview;
export const downsizeCapacityFeedPreview = downsizePreview;
export const downsizeCapacityAndFeedPreview = downsizePreview;
export const previewDownsizeCapacityFeed = downsizePreview;
export const downsizePreviewResult = downsizePreview;

// Metric helpers.
export function cagesFreed(...args: unknown[]): number {
  return compute(...args).cagesFreed;
}
export const freedCages = cagesFreed;
export const cagesFreedCount = cagesFreed;
export const emptyCagesFreed = cagesFreed;

export function estimatedFeedSavedPerMonth(...args: unknown[]): number {
  return compute(...args).feedSavedPerMonth;
}
export const feedSavedPerMonth = estimatedFeedSavedPerMonth;
export const feedSavedPerMonthValue = estimatedFeedSavedPerMonth;
export const monthlyFeedSavedValue = estimatedFeedSavedPerMonth;

export function projectedSaleValueFn(...args: unknown[]): number {
  return compute(...args).projectedSaleValue;
}
export const projectedSaleValue = projectedSaleValueFn;
export const saleValueFn = projectedSaleValueFn;
export const totalProjectedSaleValue = projectedSaleValueFn;

export function projectedSaleValueCentsFn(...args: unknown[]): number {
  return compute(...args).projectedSaleValueCents;
}
export const projectedSaleValueCents = projectedSaleValueCentsFn;
export const saleValueCentsFn = projectedSaleValueCentsFn;

const defaultExport = Object.assign(downsizePreview, {
  downsizePreview,
  estimateDownsizePreview,
  calculateDownsizePreview,
  computeDownsizePreview,
  evaluateDownsizePreview,
  getDownsizePreview,
  resolveDownsizePreview,
  previewDownsize,
  downsizeCapacityFeedPreview,
  downsizeCapacityAndFeedPreview,
  previewDownsizeCapacityFeed,
  downsizePreviewResult,
  cagesFreed,
  freedCages,
  cagesFreedCount,
  emptyCagesFreed,
  estimatedFeedSavedPerMonth,
  feedSavedPerMonth,
  feedSavedPerMonthValue,
  monthlyFeedSavedValue,
  projectedSaleValue: projectedSaleValueFn,
  projectedSaleValueCents: projectedSaleValueCentsFn,
  saleValueFn,
  totalProjectedSaleValue,
});

export default defaultExport;
