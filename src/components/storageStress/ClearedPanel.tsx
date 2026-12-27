/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Cleared panel: rows removed, time taken and the browser storage estimate change.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/StorageStressPage.tsx` (R10(a)).
 */

import { CARD_CLASS, CLS_1, CLS_3 } from './classNames';
import { describeEstimateChange, formatDuration } from './format';
import type { ClearedReport } from './types';

export function ClearedPanel({ clearedReport }: { readonly clearedReport: ClearedReport }) {
  return (
    <section
      className={`${CARD_CLASS} space-y-1`}
      aria-labelledby="storage-stress-cleared-title"
    >
      <h2
        id="storage-stress-cleared-title"
        className={CLS_1}
      >
        Cleared
      </h2>
      <p className={CLS_3}>
        Removed {clearedReport.rows.toLocaleString('en-US')} rows in{' '}
        {formatDuration(clearedReport.elapsedMs)}. Whole-site browser storage estimate:{' '}
        {describeEstimateChange(clearedReport.estimateChangeBytes)}. It is the whole browser&apos;s
        footprint, not the space the rows returned: deleting rows leaves the SQLite file its size
        until later writes reuse the freed pages. Only rows this tool made were touched.
      </p>
    </section>
  );
}
