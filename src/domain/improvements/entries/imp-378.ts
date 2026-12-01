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
  userIntent:
    'The warning that tells a breeder an old local backup rolled off without an off-device copy is stored as a JSON row in `localStorage`, and nothing tested what happens when that row is unreadable, written by an older version, or accumulated across two prunes. The flush button that is supposed to push those backups to the sync folder had the same gap: its failure answer is what the screen shows.',
  summary:
    'Adds `opfsStoragePruneWarning.test.ts` (5 cases). Reading a warning answers null for a missing key, corrupt JSON, and a row with no `lastFileName`; an unknown `reason` normalises to `not_configured` with `retained: false`, a stored `permission_required` derives `retained: true`, and an explicit `retained: false` is kept over that derivation while `count` defaults to 1 and `kind` to `manual`. Clearing removes the row and is safe to repeat. The prune path is driven for real with `manualCap: 1`: the second save records the roll-off with `retained: false` and the browser sentence (`unsupported`, because jsdom has no directory picker), and a third save adds to the same warning, so the count reads 2 and the message says `2 aging local backup(s)` instead of restarting at one. Finally, `flushOpfsBackupsToSyncFolder` answers `{pushed: 0, failed: 0}` with no backups folder, `pushed: 0, failed: 1, skippedReason: unsupported` with one backup and no connected folder, and `{pushed: 0, failed: 0}` when the index names a file that is gone. `src/storage/opfsStorage.ts` goes 86.58% to 87.64/77.62/89.28/91.03, storage reaches 73.40/64.30/73.58/75.17 and totals 76.86/65.86/69.06/78.75 over 2,272 tests in 255 files. No floor moved: storage needed a whole point at statements or branches and earned about a third of one, and a floor is not raised in a commit that does not cross an integer. This entry was renumbered twice (from IMP-376, then IMP-377) because parallel chats claimed both ids while it was being written; each claim was pushed before the entry existed. Probing found that the flush reports `unsupported` (not `not_configured`) under jsdom, because the reason is decided by whether the browser can persist a directory handle at all.',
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
      requiredSubstrings: ['"dataChunkKiB": 1097'],
      rationale:
        'The newest entry pins the measured data-chunk ceiling; older entries carry the shape token so the next ratchet edits one place.',
    },
  ],
  restorePlaybook: [
    'Assert the stored row through the public reader, not `localStorage` directly: the reader is what normalises a stranger row, and a direct `getItem` assertion keeps the normalisation untested.',
    'For the prune writer, drive a real save past the cap with `policyOverride`; a hand-written warning row cannot reach the accumulation branch.',
  ],
};
