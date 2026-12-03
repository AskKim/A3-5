/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A photo preview that is too large to keep in memory is now dropped when the
 * app reads the database, exactly as it already was when the app builds the snapshot.
 * PART 2 — FOR AI / DEVELOPERS: IMP-579, the lightweight-read half of the snapshot preview cap.
 */
import type { ImprovementEntry } from '../types';

export const IMP_579: ImprovementEntry = {
  id: 'IMP-579',
  claimToken: '69e1ff72-bb2e-40f9-84d2-1d016656531c',
  title: 'A Lightweight Read Refuses A Preview Over The Cap',
  category: 'backup-safety',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/storage/sqliteSnapshotReaders.ts',
    'src/storage/__tests__/lightweightSnapshotThumbnailCap.test.ts',
    'src/domain/improvements/claims/IMP-579.json',
    'src/domain/improvements/entries/imp-579.ts',
    'src/domain/improvements/prose/imp-579.ts',
    'IMPROVEMENTS.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/sqliteSnapshotReaders.ts',
      requiredSubstrings: [
        'CASE WHEN (CASE WHEN length(thumbnail_data_url) > 0 THEN length(thumbnail_data_url) ELSE length(data_url) END) > ${MAX_SNAPSHOT_THUMBNAIL_DATA_URL_CHARS}',
        "'' AS data_url",
      ],
    },
    {
      filePath: 'src/storage/__tests__/lightweightSnapshotThumbnailCap.test.ts',
      requiredSubstrings: [
        'drops a stored preview over the cap the hydration helper refuses',
        'keeps a preview under the cap unchanged, and promotes an under-cap full image as before',
      ],
    },
  ],
};
