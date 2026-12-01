/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-325, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_325: ImprovementProse = {
  summary: '`loadAllSyncOperationsFromIdb` builds its result one row at a time from an `openCursor` walk instead of `getAll()`; `appendSyncConflictsToIdb` trims with a cursor that holds only ids and timestamps; `loadAllSyncConflictsFromIdb` keeps the newest `MAX_SYNC_CONFLICT_REVIEW_ROWS` rows while the cursor runs. `FeedLedgerScreen` moves its 2.2 s "copied" timer into a ref and clears it on re-copy and unmount. Same rows, same order, same retention window.',
  userIntent: 'The memory audit listed three `getAll()` reads in the sync layer: the outbox read, the conflict-log trim that read every payload before deciding what to delete, and the conflict review list handed to an operator screen. Each one peaks at the whole store rather than at what the caller needs.',
  restorePlaybook: [
    'Re-introduce `getAll()` only with a measured ceiling the caller can prove; the cursor shapes here are the bounded versions.',
    'Keep conflict retention at `MAX_SYNC_CONFLICT_ENTRIES` and the review read at the same cap so a legacy store cannot return more rows than the log is allowed to keep.',
  ],
};
