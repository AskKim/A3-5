/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Works out how much each feed allocation cost from its batch's total cost and quantity.
 * PART 2 — FOR AI / DEVELOPERS: Feed allocation cost helpers.
 * Split unchanged out of `economicsLedger.ts`.
 */

import { FeedAllocation, FeedBatch, safeCents } from './shared';

export function computeFeedAllocationCostCents(
  allocation: FeedAllocation,
  batchById: Map<string, FeedBatch>
): number {
  const batch = batchById.get(allocation.feedBatchId);
  if (!batch) return 0;
  const totalCost = safeCents(batch.totalCostCents);
  if (totalCost <= 0) return 0;
  if (!Number.isFinite(batch.totalQuantity) || batch.totalQuantity <= 0) return 0;
  if (!Number.isFinite(allocation.quantity) || allocation.quantity <= 0) return 0;
  const cost = Math.round((totalCost * allocation.quantity) / batch.totalQuantity);
  return Number.isFinite(cost) ? cost : 0;
}

export function buildFeedAllocationCostById(
  feedAllocations: readonly FeedAllocation[],
  batchById: Map<string, FeedBatch>
): Map<string, number> {
  const allocationsByBatch = new Map<string, FeedAllocation[]>();
  for (const alloc of feedAllocations) {
    const list = allocationsByBatch.get(alloc.feedBatchId);
    if (list) list.push(alloc);
    else allocationsByBatch.set(alloc.feedBatchId, [alloc]);
  }
  const costById = new Map<string, number>();
  for (const batchAllocs of allocationsByBatch.values()) {
    const batch = batchById.get(batchAllocs[0].feedBatchId);
    const totalCost = batch ? safeCents(batch.totalCostCents) : 0;
    const validBatch =
      batch !== undefined &&
      totalCost > 0 &&
      Number.isFinite(batch.totalQuantity) &&
      batch.totalQuantity > 0;
    const pricedAllocs = validBatch
      ? batchAllocs.filter(
          (alloc) => Number.isFinite(alloc.quantity) && alloc.quantity > 0
        )
      : [];
    const batchQty = batch?.totalQuantity ?? 0;
    const allocatedQty = pricedAllocs.reduce((sum, alloc) => sum + alloc.quantity, 0);
    const rowsTotalCents =
      validBatch && batchQty > 0
        ? Math.round((totalCost * allocatedQty) / batchQty)
        : 0;
    let allocatedCents = 0;
    pricedAllocs.forEach((alloc, index) => {
      const cents =
        index === pricedAllocs.length - 1
          ? rowsTotalCents - allocatedCents
          : Math.round((totalCost * alloc.quantity) / batchQty);
      allocatedCents += cents;
      costById.set(alloc.id, cents);
    });
    for (const alloc of batchAllocs) {
      if (!costById.has(alloc.id)) costById.set(alloc.id, 0);
    }
  }
  return costById;
}
