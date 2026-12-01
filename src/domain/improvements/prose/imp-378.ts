/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-378, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_378: ImprovementProse = {
  summary: 'Adds `opfsStoragePruneWarning.test.ts` (5 cases). Reading a warning answers null for a missing key, corrupt JSON, and a row with no `lastFileName`; an unknown `reason` normalises to `not_configured` with `retained: false`, a stored `permission_required` derives `retained: true`, and an explicit `retained: false` is kept over that derivation while `count` defaults to 1 and `kind` to `manual`. Clearing removes the row and is safe to repeat. The prune path is driven for real with `manualCap: 1`: the second save records the roll-off with `retained: false` and the browser sentence (`unsupported`, because jsdom has no directory picker), and a third save adds to the same warning, so the count reads 2 and the message says `2 aging local backup(s)` instead of restarting at one. Finally, `flushOpfsBackupsToSyncFolder` answers `{pushed: 0, failed: 0}` with no backups folder, `pushed: 0, failed: 1, skippedReason: unsupported` with one backup and no connected folder, and `{pushed: 0, failed: 0}` when the index names a file that is gone. `src/storage/opfsStorage.ts` goes 86.58% to 87.64/77.62/89.28/91.03, storage reaches 73.40/64.30/73.58/75.17 and totals 76.86/65.86/69.06/78.75 over 2,272 tests in 255 files. No floor moved: storage needed a whole point at statements or branches and earned about a third of one, and a floor is not raised in a commit that does not cross an integer. This entry was renumbered twice (from IMP-376, then IMP-377) because parallel chats claimed both ids while it was being written; each claim was pushed before the entry existed. Probing found that the flush reports `unsupported` (not `not_configured`) under jsdom, because the reason is decided by whether the browser can persist a directory handle at all.',
  userIntent: 'The warning that tells a breeder an old local backup rolled off without an off-device copy is stored as a JSON row in `localStorage`, and nothing tested what happens when that row is unreadable, written by an older version, or accumulated across two prunes. The flush button that is supposed to push those backups to the sync folder had the same gap: its failure answer is what the screen shows.',
  restorePlaybook: [
    'Assert the stored row through the public reader, not `localStorage` directly: the reader is what normalises a stranger row, and a direct `getItem` assertion keeps the normalisation untested.',
    'For the prune writer, drive a real save past the cap with `policyOverride`; a hand-written warning row cannot reach the accumulation branch.',
  ],
};
