/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The feed ledger's derived lists and file helpers: batch filter, lot trace, manufacturer directory matches, CSV download and copy-phone reset.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useFeedLedgerBindings` so the screen bindings hook does not pull the manufacturer directory, slug pattern and file-action modules in.
 */

import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import {
  formatFeedLedgerCsv,
  isFeedBatchLowStock,
  traceFeedLotToCagesAndLitters,
} from '@askkim/pedigree-feed/feedInventory';
import {
  type FeedDirectoryCategory,
  filterFeedManufacturerDirectory,
  matchManufacturerForBrand,
} from '@askkim/pedigree-feed/feedManufacturerDirectory';
import {
  type FeedAllocationTargetType,
  type FeedBatch,
  todayDateIso,
} from '../../domain/models';
import { SLUG_NON_ALNUM_PATTERN, foldSearchText } from '../../domain/inputSanitization';
import { copyTextWithFallback, downloadTextFile } from '@utils/webFileActions';
import type { BatchFilter } from './feedLedgerTypes';

export type FeedDirectoryFilter = FeedDirectoryCategory | 'all';

export function filterFeedLedgerBatches(
  feedBatches: FeedBatch[],
  batchFilter: BatchFilter,
  batchSearch: string
): FeedBatch[] {
  const q = foldSearchText(batchSearch);
  return feedBatches.filter((batch) => {
    if (batchFilter === 'active' && batch.remainingQuantity <= 0) return false;
    // Match the KPI: a depleted lot is badged Depleted, not Low Stock.
    if (
      batchFilter === 'low_stock' &&
      (batch.remainingQuantity <= 0 || !isFeedBatchLowStock(batch))
    ) {
      return false;
    }
    if (batchFilter === 'recalled' && !batch.recallFlagged) return false;
    if (
      batchFilter === 'has_photo' &&
      !batch.tagPhotoDataUrl &&
      !batch.tagPhotoThumbnailDataUrl
    ) {
      return false;
    }
    if (!q) return true;
    return foldSearchText(
      [
        batch.brand,
        batch.productName,
        batch.lotNumber,
        batch.millCode,
        batch.supplierName,
        batch.notes,
      ].join(' ')
    ).includes(q);
  });
}

export function traceFeedLedgerLot(input: {
  lotQuery: string;
  batches: FeedBatch[];
  allocations: Parameters<typeof traceFeedLotToCagesAndLitters>[0]['allocations'];
  cages: Parameters<typeof traceFeedLotToCagesAndLitters>[0]['cages'];
  breedings: Parameters<typeof traceFeedLotToCagesAndLitters>[0]['breedings'];
  animals: Parameters<typeof traceFeedLotToCagesAndLitters>[0]['animals'];
}) {
  return traceFeedLotToCagesAndLitters(input);
}

export function filterFeedManufacturerMatches(input: {
  query: string;
  speciesName: string;
  category: FeedDirectoryFilter;
}) {
  return filterFeedManufacturerDirectory(input);
}

export function matchFeedManufacturerHint(brand: string) {
  return matchManufacturerForBrand(brand);
}

export function distinctFeedLotSummary(feedBatches: FeedBatch[]) {
  const seen = new Set<string>();
  const out: Array<{ lotNumber: string; recallFlagged: boolean }> = [];
  for (const b of feedBatches) {
    const lot = b.lotNumber.trim();
    if (!lot) continue;
    const key = lot.toUpperCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ lotNumber: lot, recallFlagged: Boolean(b.recallFlagged) });
  }
  return out;
}

export async function downloadFeedLedgerCsvFile(
  feedBatches: FeedBatch[],
  feedAllocations: Parameters<typeof formatFeedLedgerCsv>[1],
  currencyCode: string,
  speciesName: string
): Promise<void> {
  const csv = formatFeedLedgerCsv(feedBatches, feedAllocations, currencyCode);
  const slug = speciesName.toLowerCase().replace(SLUG_NON_ALNUM_PATTERN, '-');
  await downloadTextFile(`${slug}-feed-ledger-${todayDateIso()}.csv`, csv, 'text/csv');
}

export async function copyPhoneWithReset(
  entryId: string,
  phone: string,
  setCopiedPhoneId: Dispatch<SetStateAction<string | null>>,
  timerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>
): Promise<void> {
  await copyTextWithFallback(phone);
  setCopiedPhoneId(entryId);
  if (timerRef.current !== null) clearTimeout(timerRef.current);
  timerRef.current = setTimeout(() => {
    timerRef.current = null;
    setCopiedPhoneId((curr) => (curr === entryId ? null : curr));
  }, 2200);
}
