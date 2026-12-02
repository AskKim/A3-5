/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The sync outbox is now two small modules — one that turns two workspace versions into field-level changes, one that replays another device's changes — and every operation and merged snapshot it produces is byte-for-byte the same as before.
 * PART 2 — FOR AI / DEVELOPERS: IMP-548, row 1 of `handoff-component-decomposition`'s much-larger-than-1,000 cluster (the `src/domain/syncOutbox.ts` slice), allocated from `claims/IMP-548.json`.
 *
 * `syncOutbox.ts` held two unrelated halves: the diff that turns two snapshots into `SyncOperation`
 * records, and the merge that replays a peer delta field by field. `src/domain/syncOutbox/diffing.ts`
 * now holds the operation factory, the ordering comparators, the revision bump, the envelope and
 * field-level diff, the photo-blob stripper and `diffSnapshotsToSyncOperations`;
 * `src/domain/syncOutbox/merge.ts` holds the entity labels, the collection cloning helper and
 * `mergeDeltaOperations` with its 23-case apply switch, conflict detection and supersede rules.
 * Both were moved verbatim; `syncOutbox.ts` went 754 → 60 lines as the type/contract header plus
 * re-exports, so no call site moved and no comparison, threshold or ordering changed.
 */
import type { ImprovementEntry } from '../types';

export const IMP_548: ImprovementEntry = {
  id: 'IMP-548',
  claimToken: '7dce7cda-5e5e-476c-a618-bcb516524241',
  title: 'The Sync Outbox Splits Into Its Diffing And Merge Halves',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/syncOutbox.ts',
    'src/domain/syncOutbox/diffing.ts',
    'src/domain/syncOutbox/merge.ts',
    'src/domain/__tests__/syncOutboxDiffing.test.ts',
    'src/domain/__tests__/syncOutboxMerge.test.ts',
    'src/domain/improvements/entries/imp-548.ts',
    'src/domain/improvements/prose/imp-548.ts',
    'src/domain/improvements/claims/IMP-548.json',
  ],
  invariants: [
    {
      filePath: 'src/domain/syncOutbox.ts',
      requiredSubstrings: [
        "} from './syncOutbox/diffing';",
        "export { mergeDeltaOperations } from './syncOutbox/merge';",
      ],
      forbiddenSubstrings: ['case \'feedAllocation\':'],
    },
    {
      filePath: 'src/domain/syncOutbox/diffing.ts',
      requiredSubstrings: ['export function diffSnapshotsToSyncOperations(', 'export function stripPhotoBlobsForSync('],
    },
    {
      filePath: 'src/domain/syncOutbox/merge.ts',
      requiredSubstrings: ['export function mergeDeltaOperations(', 'case \'judgeExpense\':'],
    },
  ],
};
