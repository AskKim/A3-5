/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the feed-run list combines low-stock feed and pinned Memo items,
 * puts the lowest stock first, writes what to buy and how much, and never unpins a Memo item.
 * PART 2 — FOR AI / DEVELOPERS: Vitest coverage for `src/domain/feedShoppingList.ts` (WO-119).
 */
import { describe, expect, it } from 'vitest';
import type { FeedBatch } from '../models';
import {
  buildFeedShoppingList,
  FEED_RUN_LIST_EMPTY_MESSAGE,
  type FeedShoppingMemoItem,
} from '@askkim/pedigree-feed/feedShoppingList';

function batch(overrides: Partial<FeedBatch>): FeedBatch {
  return {
    id: 'b1',
    species: 'Rabbit',
    brand: 'Mill House',
    productName: 'Grow Pellets',
    lotNumber: '',
    millCode: '',
    manufactureDateIso: '',
    purchaseDateIso: '2026-12-01',
    bagCount: 1,
    bagWeightValue: 50,
    bagWeightUnit: 'lbs',
    totalQuantity: 100,
    remainingQuantity: 20,
    lowStockThreshold: 25,
    supplierName: '',
    notes: '',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('buildFeedShoppingList (WO-119)', () => {
  it('combines low-stock feed first with pinned Memo items and keeps amounts readable', () => {
    const memoItems: FeedShoppingMemoItem[] = [
      { text: '- [ ] Mineral block', pinned: true },
      { text: 'Apple cider vinegar', pinned: true },
      { text: 'Old hay twine', pinned: false },
    ];
    const memoBefore = JSON.stringify(memoItems);
    const batches = [
      batch({ id: 'normal', remainingQuantity: 40, lowStockThreshold: 25 }),
      batch({ id: 'low', brand: 'Prairie', productName: 'Alfalfa', remainingQuantity: 10, lowStockThreshold: 25 }),
      batch({ id: 'depleted', brand: 'Valley', productName: 'Oats', remainingQuantity: 0, lowStockThreshold: 30 }),
    ];

    const list = buildFeedShoppingList({
      speciesName: 'Rabbit',
      feedBatches: batches,
      pinnedMemoItems: memoItems,
    });

    expect(list.feedCount).toBe(2);
    expect(list.memoCount).toBe(2);
    expect(list.totalCount).toBe(4);
    expect(list.isEmpty).toBe(false);
    expect(list.title).toBe('Rabbit Feed Run List');
    expect(list.items.map((item) => item.kind)).toEqual(['feed', 'feed', 'memo', 'memo']);
    expect(list.feedItems[0].text).toContain('Buy 30 lbs');
    expect(list.feedItems[0].text).toContain('Valley Oats');
    expect(list.feedItems[1].text).toContain('Buy 15 lbs');
    expect(list.feedItems[1].text).toContain('Prairie Alfalfa');
    expect(list.feedItems[1].text).toContain('1 bag');
    expect(list.memoItems.map((item) => item.text)).toEqual(['Mineral block', 'Apple cider vinegar']);
    expect(list.memoItems.every((item) => item.pinned)).toBe(true);
    expect(JSON.stringify(memoItems)).toBe(memoBefore);
    expect(list.checklistText).toContain('- [ ] Buy 30 lbs');
    expect(list.checklistText).toContain('- [ ] Apple cider vinegar');
  });

  it('accepts positional arguments and leaves sparse or empty records safe', () => {
    const sparse = [
      batch({ id: 'a', remainingQuantity: 25, lowStockThreshold: 25 }),
      batch({ id: 'b', remainingQuantity: Number.NaN, lowStockThreshold: 25 }),
      { id: 'bad' } as unknown as FeedBatch,
    ];
    const list = buildFeedShoppingList(sparse, ['  ', null as unknown as string, 'Salt block']);

    expect(list.feedCount).toBe(1);
    expect(list.memoCount).toBe(1);
    expect(list.feedItems[0].text).toContain('Buy 50 lbs');
    expect(list.memoItems[0]).toMatchObject({ text: 'Salt block', pinned: true });

    const empty = buildFeedShoppingList({ feedBatches: [], pinnedMemoItems: [] });
    expect(empty.isEmpty).toBe(true);
    expect(empty.items).toEqual([]);
    expect(empty.checklistText).toBe('');
    expect(empty.emptyMessage).toBe(FEED_RUN_LIST_EMPTY_MESSAGE);
    expect(buildFeedShoppingList(null).isEmpty).toBe(true);
    expect(buildFeedShoppingList(undefined).title).toBe('Feed Run List');
  });

  it('treats exact threshold and just-above threshold as the low-stock boundary', () => {
    const atThreshold = buildFeedShoppingList([
      batch({ id: 'at', remainingQuantity: 25, lowStockThreshold: 25 }),
    ]);
    const aboveThreshold = buildFeedShoppingList([
      batch({ id: 'above', remainingQuantity: 25.01, lowStockThreshold: 25 }),
    ]);

    expect(atThreshold.feedCount).toBe(1);
    expect(atThreshold.feedItems[0].text).toContain('50 lbs');
    expect(aboveThreshold.feedCount).toBe(0);
    expect(aboveThreshold.isEmpty).toBe(true);
  });

  it('handles bad input without throwing and never changes its inputs', () => {
    const batches = Object.freeze([
      Object.freeze(batch({ id: 'low', remainingQuantity: 5, lowStockThreshold: 25 })),
    ]);
    const memo = Object.freeze([Object.freeze({ text: 'Electrolytes', pinned: true })]);
    const before = JSON.stringify({ batches, memo });

    const list = buildFeedShoppingList({
      feedBatches: batches,
      pinnedMemoItems: memo,
      speciesName: '  Rabbit  ',
    });
    expect(list.feedCount).toBe(1);
    expect(list.memoCount).toBe(1);
    expect(list.memoItems[0].pinned).toBe(true);
    expect(JSON.stringify({ batches, memo })).toBe(before);

    const malformed = buildFeedShoppingList({
      feedBatches: [
        null as unknown as FeedBatch,
        [] as unknown as FeedBatch,
        { remainingQuantity: 'not a number' } as unknown as FeedBatch,
      ],
      pinnedMemoItems: [123 as unknown as FeedShoppingMemoItem, { text: 42 } as unknown as FeedShoppingMemoItem],
    });
    expect(malformed.isEmpty).toBe(true);
  });
});
