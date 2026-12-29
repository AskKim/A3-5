/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Counts the Wean & Split Litter choices (Keep, For Sale, Growout) with a sex breakdown, and maps each choice onto kit fields the app already has.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helper (WO-79). A missing disposition counts as Keep. Rows that share an `index` count once.
 */

export type KitDisposition = 'keep' | 'for-sale' | 'growout';

export interface WeanSplitRow {
  index?: number;
  disposition?: KitDisposition;
  sex?: string;
}

export interface WeanSplitCounts {
  total: number;
  female: number;
  male: number;
  unknown: number;
}

export interface WeanSplitSummary extends WeanSplitCounts {
  keep: number;
  forSale: number;
  growout: number;
  byDisposition: Record<KitDisposition, WeanSplitCounts>;
}

const emptyCounts = (): WeanSplitCounts => ({ total: 0, female: 0, male: 0, unknown: 0 });

function bump(counts: WeanSplitCounts, sex: string | undefined): void {
  counts.total += 1;
  if (sex === 'Female') counts.female += 1;
  else if (sex === 'Male') counts.male += 1;
  else counts.unknown += 1;
}

export function summarizeWeanSplit(
  rows: ReadonlyArray<WeanSplitRow | null | undefined>
): WeanSplitSummary {
  const sex = emptyCounts();
  const byDisposition: Record<KitDisposition, WeanSplitCounts> = {
    keep: emptyCounts(),
    'for-sale': emptyCounts(),
    growout: emptyCounts(),
  };
  const seen = new Set<number>();
  for (const row of rows) {
    if (!row) continue;
    if (typeof row.index === 'number') {
      if (seen.has(row.index)) continue;
      seen.add(row.index);
    }
    const disposition: KitDisposition =
      row.disposition === 'for-sale' || row.disposition === 'growout' ? row.disposition : 'keep';
    bump(byDisposition[disposition], row.sex);
    bump(sex, row.sex);
  }
  return {
    ...sex,
    keep: byDisposition.keep.total,
    forSale: byDisposition['for-sale'].total,
    growout: byDisposition.growout.total,
    byDisposition,
  };
}

/** Maps a choice onto the kit fields the app already stores; no new schema field. */
export function dispositionToKitFields(
  disposition: KitDisposition | undefined
): { forSale?: boolean; note?: string } {
  return disposition === 'for-sale'
    ? { forSale: true }
    : disposition === 'keep'
      ? { forSale: false }
      : disposition === 'growout'
        ? { forSale: false, note: 'Growout' }
        : {};
}
