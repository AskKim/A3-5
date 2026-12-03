/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The receipt-photo batch reader now has exactly one way in — a list of ids —
 * and the leftover debug probe an earlier run left behind is no longer in the repository.
 * PART 2 — FOR AI / DEVELOPERS: IMP-578, the residual row of the persistence sweep.
 */
import type { ImprovementEntry } from '../types';

export const IMP_578: ImprovementEntry = {
  id: 'IMP-578',
  claimToken: '4778eedd-4ae7-4ed0-9661-27409c738684',
  title: 'The Receipt Batch Reader Keeps One Id-Only Path',
  category: 'backup-safety',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/storage/webSqlitePhotoReads.ts',
    'src/storage/__tests__/webSqlitePhotoReads.test.ts',
    'src/domain/improvements/claims/IMP-578.json',
    'src/domain/improvements/entries/imp-578.ts',
    'src/domain/improvements/prose/imp-578.ts',
    'IMPROVEMENTS.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/webSqlitePhotoReads.ts',
      requiredSubstrings: [
        'export async function loadLedgerEntryReceiptPhotoDataUrlsBatchFromDb',
        'if (!entryIds || entryIds.length === 0) return out;',
      ],
    },
    {
      filePath: 'src/storage/__tests__/webSqlitePhotoReads.test.ts',
      requiredSubstrings: [
        'expect(prepare).not.toHaveBeenCalled();',
        'The reader must answer',
      ],
    },
  ],
};
