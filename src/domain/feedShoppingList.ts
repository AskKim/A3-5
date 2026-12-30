/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds one feed-run checklist from low-stock feed batches and pinned Memo Pad
 * barn supply items. Feed lines say what to buy and how much, lowest stock first.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript helper for WO-119. Zero DOM/React/storage imports and no writes. It never clears,
 * removes or unpins a Memo item: each returned Memo item keeps `pinned: true` and the inputs are
 * not changed. Bad records are skipped, never thrown; empty input returns an empty checklist.
 */

import type { FeedBatch } from './models';

export const FEED_RUN_LIST_EMPTY_MESSAGE = 'No low-stock feed or pinned Memo items yet.';

export type FeedShoppingListKind = 'feed' | 'memo';

export interface FeedShoppingMemoItem {
  readonly id?: string;
  readonly text?: string;
  readonly label?: string;
  readonly name?: string;
  readonly quantity?: string | number;
  readonly pinned?: boolean;
}

export type FeedShoppingMemoInput = FeedShoppingMemoItem | string;

export interface FeedShoppingListInput {
  readonly speciesName?: string;
  readonly feedBatches?: readonly FeedBatch[] | null;
  readonly batches?: readonly FeedBatch[] | null;
  readonly lowStockBatches?: readonly FeedBatch[] | null;
  readonly memoItems?: readonly FeedShoppingMemoInput[] | null;
  readonly pinnedMemoItems?: readonly FeedShoppingMemoInput[] | null;
}

export interface FeedShoppingListItem {
  readonly id: string;
  readonly kind: FeedShoppingListKind;
  readonly text: string;
  readonly label: string;
  readonly quantity: string;
  readonly unit: string;
  readonly pinned: boolean;
  readonly remaining: number | null;
  readonly threshold: number | null;
}

export interface FeedShoppingList {
  readonly title: string;
  readonly speciesName: string;
  readonly items: readonly FeedShoppingListItem[];
  readonly feedItems: readonly FeedShoppingListItem[];
  readonly memoItems: readonly FeedShoppingListItem[];
  readonly feedCount: number;
  readonly memoCount: number;
  readonly totalCount: number;
  readonly isEmpty: boolean;
  readonly emptyMessage: string;
  readonly checklistText: string;
}

function readFinite(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
}

function cleanMemoLine(value: string): string {
  return value
    .trim()
    .replace(/^##\s+/, '')
    .replace(/^- \[[ xX]\]\s*/, '')
    .replace(/^[-*•]\s*/, '')
    .trim();
}

function formatAmount(value: number): string {
  return String(Math.round(value * 100) / 100);
}

function readBatches(input: FeedShoppingListInput | readonly FeedBatch[] | null | undefined): readonly FeedBatch[] {
  if (Array.isArray(input)) return input as readonly FeedBatch[];
  if (!input || typeof input !== 'object') return [];
  const object = input as FeedShoppingListInput;
  if (Array.isArray(object.lowStockBatches)) return object.lowStockBatches;
  if (Array.isArray(object.feedBatches)) return object.feedBatches;
  if (Array.isArray(object.batches)) return object.batches;
  return [];
}

function readMemoItems(
  input: FeedShoppingListInput | readonly FeedBatch[] | null | undefined,
  second: readonly FeedShoppingMemoInput[] | null | undefined
): readonly FeedShoppingMemoInput[] {
  if (Array.isArray(input)) return Array.isArray(second) ? second : [];
  if (!input || typeof input !== 'object') return [];
  const object = input as FeedShoppingListInput;
  if (Array.isArray(object.pinnedMemoItems)) return object.pinnedMemoItems;
  if (Array.isArray(object.memoItems)) return object.memoItems;
  return [];
}

/**
 * Builds one deterministic feed-run checklist. Accepts a single input object or positional
 * `(feedBatches, memoItems)` arguments. Low-stock feed items come first, by lowest stock ratio,
 * followed by pinned Memo items in their original order.
 */
export function buildFeedShoppingList(
  input: FeedShoppingListInput | readonly FeedBatch[] | null | undefined,
  second?: readonly FeedShoppingMemoInput[] | null
): FeedShoppingList {
  const speciesName =
    input && !Array.isArray(input) && typeof input === 'object'
      ? cleanText((input as FeedShoppingListInput).speciesName)
      : '';
  const feedItems: Array<{ item: FeedShoppingListItem; order: number; ratio: number; depleted: number }> = [];
  const batches = readBatches(input);

  for (let index = 0; index < batches.length; index++) {
    const batch = batches[index] as FeedBatch | null | undefined;
    if (!batch || typeof batch !== 'object' || Array.isArray(batch)) continue;
    const remainingRaw = readFinite(batch.remainingQuantity);
    if (remainingRaw === null) continue;
    const remaining = Math.max(0, remainingRaw);
    const threshold = Math.max(0, readFinite(batch.lowStockThreshold) ?? 0);
    const isLowStock = remaining <= 0 || (threshold > 0 && remaining <= threshold);
    if (!isLowStock) continue;

    const brand = cleanText(batch.brand);
    const product = cleanText(batch.productName);
    const label = [brand, product].filter(Boolean).join(' ') || 'Feed batch';
    const unit = cleanText(batch.bagWeightUnit) || 'lbs';
    const bagWeight = Math.max(0, readFinite(batch.bagWeightValue) ?? 0);
    const shortfall = Math.max(0, threshold - remaining);
    let buyQuantity = shortfall;
    if (buyQuantity <= 0) {
      buyQuantity = bagWeight > 0 ? bagWeight : threshold > 0 ? threshold : 1;
    }
    const bagCount = bagWeight > 0 ? Math.max(1, Math.ceil(buyQuantity / bagWeight)) : 0;
    const bagNote = bagCount > 0 ? ` (${bagCount} bag${bagCount === 1 ? '' : 's'})` : '';
    const stockNote =
      threshold > 0
        ? `${formatAmount(remaining)} ${unit} left, low stock at ${formatAmount(threshold)} ${unit}`
        : remaining <= 0
          ? 'out of stock'
          : `${formatAmount(remaining)} ${unit} left`;
    const text = `Buy ${formatAmount(buyQuantity)} ${unit}${bagNote} of ${label} — ${stockNote}`;
    const quantity = `${formatAmount(buyQuantity)} ${unit}${bagNote}`;
    const ratio = threshold > 0 ? remaining / threshold : remaining;
    feedItems.push({
      item: {
        id: `feed-${index}`,
        kind: 'feed',
        text,
        label,
        quantity,
        unit,
        pinned: false,
        remaining,
        threshold,
      },
      order: index,
      ratio,
      depleted: remaining <= 0 ? 0 : 1,
    });
  }

  feedItems.sort(
    (left, right) =>
      left.depleted - right.depleted || left.ratio - right.ratio || left.order - right.order
  );

  const memoItems: FeedShoppingListItem[] = [];
  const memoInput = readMemoItems(input, second);
  for (let index = 0; index < memoInput.length; index++) {
    const raw = memoInput[index];
    let rawText = '';
    let rawQuantity: string | number | undefined;
    if (typeof raw === 'string') {
      rawText = raw;
    } else if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      if (raw.pinned === false) continue;
      rawText = raw.text ?? raw.label ?? raw.name ?? '';
      rawQuantity = raw.quantity;
    } else {
      continue;
    }
    let text = cleanMemoLine(typeof rawText === 'string' ? rawText : '');
    if (!text) continue;
    const quantity =
      typeof rawQuantity === 'string'
        ? cleanText(rawQuantity)
        : typeof rawQuantity === 'number' && Number.isFinite(rawQuantity)
          ? String(rawQuantity)
          : '';
    if (quantity && !text.toLowerCase().includes(quantity.toLowerCase())) {
      text = `${text} — ${quantity}`;
    }
    const pinned = true;
    memoItems.push({
      id: `memo-${index}`,
      kind: 'memo',
      text,
      label: text,
      quantity,
      unit: '',
      pinned,
      remaining: null,
      threshold: null,
    });
  }

  const feedList = feedItems.map((entry) => entry.item);
  const items = [...feedList, ...memoItems];
  const checklistText = items.map((item) => `- [ ] ${item.text}`).join('\n');

  return {
    title: speciesName ? `${speciesName} Feed Run List` : 'Feed Run List',
    speciesName,
    items,
    feedItems: feedList,
    memoItems,
    feedCount: feedList.length,
    memoCount: memoItems.length,
    totalCount: items.length,
    isEmpty: items.length === 0,
    emptyMessage: FEED_RUN_LIST_EMPTY_MESSAGE,
    checklistText,
  };
}
