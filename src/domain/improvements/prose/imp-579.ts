/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-579, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_579: ImprovementProse = {
  summary:
    "`src/storage/sqliteSnapshotReaders.ts` — `readSnapshotFromDatabase` has two ways to read a photo table. The full read selects the column as stored; the lightweight read (`options.lightweightPhotos`) blanks the full-resolution column and filled the preview slot with `CASE WHEN length(thumbnail_data_url) > 0 THEN thumbnail_data_url WHEN length(data_url) <= ${MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS} THEN data_url ELSE '' END`. The second arm honoured the cap; the first did not, so a stored preview of any size was promoted into the snapshot — the exact payload `compactSnapshotThumbnail` refuses, and the exact thing the comment on this module's `MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS` import promises cannot happen (the reader cannot promote a stored preview the hydration step would refuse). The same first arm existed on `feed_batches.tag_photo_thumbnail_data_url` and `ledger_entries.receipt_photo_thumbnail_data_url`. Reproduction, run on the fetched tip: a row holding a 61,462-character stored preview returned `{ photo: 61462, feed: 61462, ledger: 61462 }` from a lightweight read, while `compactSnapshotThumbnail` on the same value returns an empty string; after the change the same row returns three empty strings. Each of the three arms now compares the effective length once — `CASE WHEN (CASE WHEN length(col) > 0 THEN length(col) ELSE length(full) END) > ${MAX}` — so an oversized stored preview is refused rather than promoted, an under-cap preview still loads unchanged, and an under-cap full-resolution image still becomes the preview as before. `scripts/verify-memory-budget.ts` counts one `${MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS}` reference per photo column and requires exactly three; that count is unchanged, and no threshold, floor or allowlist moved. Regression: `src/storage/__tests__/lightweightSnapshotThumbnailCap.test.ts` (2 tests, the first failing without the change, the second pinning that the under-cap paths still work).",
  userIntent:
    'The cap exists so a per-photo preview cannot quietly become a full image retained for the whole session on a phone; a read path that skips it defeats the budget the memory gate measures, and the person who pays is the one whose tab gets killed.',
  restorePlaybook: [
    "Reproduce: insert an `animal_photos` row whose `thumbnail_data_url` is a data URL of roughly 60 KiB, read with `readSnapshotFromDatabase(db, { lightweightPhotos: true }, …)`, and compare the returned `thumbnailDataUrl` against `compactSnapshotThumbnail(<same value>, undefined)`. Before the change the snapshot keeps 61,462 characters; after it, an empty string.",
    'Keep the whole comparison in one SQL expression per column: `scripts/verify-memory-budget.ts` asserts exactly three `${MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS}` references in this file, one per photo column, so a second reference per column fails the gate rather than widening it.',
    'Do not "fix" the second arm away: an under-cap full-resolution payload must still become the preview, which is what the second test asserts for `feed_batches` and `ledger_entries`.',
    'The values are SQL-side, so `MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS` stays the only place the number lives — never inline 49152 in the query.',
  ],
};
