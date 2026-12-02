/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Sync Outbox and Conflict Log Can No Longer Grow Forever.
 * PART 2 — FOR AI / DEVELOPERS: IMP-302, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-302.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_302: ImprovementEntry = {
  id: 'IMP-302',
  title: 'The Sync Outbox and Conflict Log Can No Longer Grow Forever',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/storage/localSyncChannels.ts',
    'src/storage/__tests__/localSyncChannelsCaps.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/localSyncChannels.ts',
      requiredSubstrings: [
        'MAX_SYNC_OUTBOX_OPERATIONS',
        'MAX_SYNC_CONFLICT_ENTRIES',
        'selectExportedOperationsToTrim',
        'recordExportedSyncOperations',
        'Sync Outbox Is Full',
      ],
      rationale:
        'Removing either constant returns the store to unbounded growth, and losing the exported proof or the selector turns the trim back into data loss.',
    },
  ],
};
