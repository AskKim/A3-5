/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The sync outbox and the conflict log no longer load everything at once, and a
 * long "copied" timer can no longer outlive the screen that started it.
 * PART 2 — FOR AI / DEVELOPERS: IMP-325. The memory audit's three IndexedDB `getAll()` warnings in
 * `localSyncChannels.ts` are cursors now, and the feed-ledger copy toast clears its timer. Registered
 * through `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_325: ImprovementEntry = {
  id: 'IMP-325',
  claimToken: '7455c7ae-5239-452f-8a95-53b22697984a',
  title: 'The Sync Stores Read by Cursor, and the Copy Toast Clears Its Timer',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  summary:
    '`loadAllSyncOperationsFromIdb` builds its result one row at a time from an `openCursor` walk instead of `getAll()`; `appendSyncConflictsToIdb` trims with a cursor that holds only ids and timestamps; `loadAllSyncConflictsFromIdb` keeps the newest `MAX_SYNC_CONFLICT_REVIEW_ROWS` rows while the cursor runs. `FeedLedgerScreen` moves its 2.2 s "copied" timer into a ref and clears it on re-copy and unmount. Same rows, same order, same retention window.',
  userIntent:
    'The memory audit listed three `getAll()` reads in the sync layer: the outbox read, the conflict-log trim that read every payload before deciding what to delete, and the conflict review list handed to an operator screen. Each one peaks at the whole store rather than at what the caller needs.',
  files: [
    'src/storage/localSyncChannels.ts',
    'src/components/FeedLedgerScreen.tsx',
    'src/storage/__tests__/localSyncChannelsCaps.test.ts',
  ],
  invariants: [
    {
      filePath: 'src/storage/localSyncChannels.ts',
      requiredSubstrings: [
        'const req = tx.objectStore(STORE_OUTBOX).openCursor();',
        'const trimReq = store.openCursor();',
        'MAX_SYNC_CONFLICT_REVIEW_ROWS',
      ],
      rationale:
        'A `getAll()` back into any of the three reads restores the peak the memory audit reported.',
    },
    {
      filePath: 'src/components/FeedLedgerScreen.tsx',
      requiredSubstrings: ['copiedPhoneTimerRef', 'clearTimeout(copiedPhoneTimerRef.current)'],
      rationale:
        'The copy toast must keep its timer in a ref and clear it, or a fast navigation leaves the entry id retained.',
    },
  ],
  restorePlaybook: [
    'Re-introduce `getAll()` only with a measured ceiling the caller can prove; the cursor shapes here are the bounded versions.',
    'Keep conflict retention at `MAX_SYNC_CONFLICT_ENTRIES` and the review read at the same cap so a legacy store cannot return more rows than the log is allowed to keep.',
  ],
  rejected:
    'Capping the outbox read instead of its write-side trim: a short read followed by a rewrite would drop pending operations a delta file never carried.',
};
