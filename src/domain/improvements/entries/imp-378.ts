/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When an old local backup rolls off because storage is full, the app has to say
 * so — once, accurately, and not forever. This proves the warning survives a bad stored row, counts up
 * while the same problem continues, and that "push my backups to the sync folder" reports the truth
 * when no folder is connected instead of claiming success.
 * PART 2 — FOR AI / DEVELOPERS: IMP-378. Registered through `./index.ts`, which is generated; do not
 * move it back into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_378: ImprovementEntry = {
  id: 'IMP-378',
  claimToken: '3732d08b-92e4-4a5f-a945-5202e8b65631',
  title: 'The Prune Warning and the Flush Result Are Checked',
  category: 'backup-safety',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: ['src/storage/__tests__/opfsStoragePruneWarning.test.ts', 'scripts/chunk-budget.json'],
  invariants: [
    {
      filePath: 'src/storage/__tests__/opfsStoragePruneWarning.test.ts',
      requiredSubstrings: ['readOpfsPruneSyncWarning', 'flushOpfsBackupsToSyncFolder', 'manualCap: 1'],
      rationale:
        'The real-prune case is the only one that reaches the writer; a reader-only suite passes while the count-accumulation branch stays dark.',
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: ['"dataChunkKiB":'],
      rationale:
        'The newest entry pins the measured data-chunk ceiling; older entries carry the shape token so the next ratchet edits one place.',
    },
  ],
};
