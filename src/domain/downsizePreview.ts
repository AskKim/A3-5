/**
 * PART 1 — FOR HUMANS: Read-only downsize preview.
 * PART 2 — FOR AI / DEVELOPERS: Read-only downsize preview.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Pure helper for a read-only "what if I sell or downsize" preview.
 */

export interface DownsizeAnimal {
  readonly id?: unknown;
  readonly cageId?: unknown;
  readonly cageLocation?: unknown;
  readonly cage?: unknown;
  readonly plannedSaleDownsize?: unknown;
  readonly salePrice?: unknown;
  readonly [key: string]: unknown;
}

export interface DownsizeFeedLog {
  readonly date?: unknown;
  readonly dateIso?: unknown;
  readonly quantity?: unknown;
  readonly amount?: unknown;
  readonly value?: unknown;
  readonly [key: string]: unknown;
}

export interface DownsizePreviewInput {
  readonly animals?: readonly unknown[] | null;
  readonly feedLogs?: readonly unknown[] | null;
  readonly asOfDate?: unknown;
}

export interface DownsizePreviewResult {
  readonly cagesFreed: number;
  readonly feedSavedPerMonth: number;
  readonly projectedSaleValue: number;
  readonly plannedAnimalIds: readonly string[];
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function toNumber(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function cleanString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function isValidYmd(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const s = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const dt = new Date(`${s}T00:00:00.000Z`);
  return !Number.isNaN(dt.getTime());
}

function addDaysUtcIso(dateIso: string, days: number): string {
  const dt = new Date(`${dateIso}T00:00:00.000Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function cageIdOf(animal: unknown): string {
  if (!animal || typeof animal !== 'object') return '';
  const o = animal as Record<string, unknown>;
  const raw = o.cageId ?? o.cageLocation ?? o.cage ?? o.penId ?? o.pen;
  return typeof raw === 'string' ? raw.trim() : raw == null ? '' : String(raw).trim();
}

function idOf(animal: unknown): string {
  if (!animal || typeof animal !== 'object') return '';
  const o = animal as Record<string, unknown>;
  const raw = o.id ?? o.animalId ?? o.key;
  if (typeof raw === 'string') return raw.trim();
  if (typeof raw === 'number') return String(raw);
  return '';
}

function feedDateOf(log: unknown): string {
  if (!log || typeof log !== 'object') return '';
  const o = log as Record<string, unknown>;
  const raw = o.dateIso ?? o.date ?? o.day ?? o.asOfDate;
  return typeof raw === 'string' ? raw.trim() : '';
}

function feedQuantityOf(log: unknown): number {
  if (!log || typeof log !== 'object') return 0;
  const o = log as Record<string, unknown>;
  return toNumber(o.quantity ?? o.amount ?? o.value ?? o.feed ?? o.lbs);
}

export function previewDownsize(input: unknown): DownsizePreviewResult {
  const result: DownsizePreviewResult = {
    cagesFreed: 0,
    feedSavedPerMonth: 0,
    projectedSaleValue: 0,
    plannedAnimalIds: [],
  };

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return result;
  }

  const o = input as Record<string, unknown>;
  const animals = asArray(o.animals);
  const feedLogs = asArray(o.feedLogs);
  const asOfDate = cleanString(o.asOfDate);

  const plannedAnimals = animals.filter((a) => {
    if (!a || typeof a !== 'object') return false;
    return (a as Record<string, unknown>).plannedSaleDownsize === true;
  });

  const plannedIds = plannedAnimals
    .map(idOf)
    .filter((id) => id.length > 0);

  // cages freed: distinct cage ids used by planned animals
  const cageSet = new Set<string>();
  for (const a of plannedAnimals) {
    const cid = cageIdOf(a);
    if (cid) cageSet.add(cid);
  }
  const cagesFreed = cageSet.size;

  // projected sale value
  let projectedSaleValue = 0;
  for (const a of plannedAnimals) {
    const sp = (a as Record<string, unknown>).salePrice;
    if (typeof sp === 'number' && Number.isFinite(sp)) {
      projectedSaleValue += sp;
    }
  }

  // feed saved per month: planned animals' share of feed logs in last 30 days
  let feedSavedPerMonth = 0;
  if (isValidYmd(asOfDate)) {
    const startDate = addDaysUtcIso(asOfDate, -29);
    let totalFeed = 0;
    for (const log of feedLogs) {
      const d = feedDateOf(log);
      if (!isValidYmd(d)) continue;
      if (d < startDate || d > asOfDate) continue;
      totalFeed += feedQuantityOf(log);
    }
    const totalAnimals = animals.length;
    const plannedCount = plannedAnimals.length;
    if (totalAnimals > 0 && plannedCount > 0) {
      feedSavedPerMonth = totalFeed * (plannedCount / totalAnimals);
    }
  }

  return {
    cagesFreed,
    feedSavedPerMonth,
    projectedSaleValue,
    plannedAnimalIds: plannedIds,
  };
}
