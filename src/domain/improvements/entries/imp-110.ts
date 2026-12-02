/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Sync Outbox Retention (Age Window Plus Hard Cap).
 * PART 2 — FOR AI / DEVELOPERS: IMP-110, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-110.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_110: ImprovementEntry = {
  id: 'IMP-110',
  title: 'Sync Outbox Retention (Age Window Plus Hard Cap)',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/domain/syncRetention.ts',
    'src/hooks/useWorkspaceStore.ts',
    'EXTRACTION_INVENTORY.md',
    'src/hooks/__tests__/syncRetention.test.ts',
  ],
  invariants: [
    {
      filePath: 'src/domain/syncRetention.ts',
      requiredSubstrings: [
        'export function planSyncOperationRetention',
        'DEFAULT_SYNC_RETENTION_POLICY',
      ],
      rationale:
        'Retention is a policy decision, not a storage detail; it has to stay a pure, testable function.',
    },
    {
      filePath: 'src/hooks/workspaceStore/useSyncOutbox.ts',
      requiredSubstrings: ['planSyncOperationRetention', 'replaceSyncOperationsWithRetention'],
      rationale:
        'Without the prune on the rewrite path the outbox silently returns to unbounded growth, which is exactly the regression this entry exists to prevent — and the policy stays in the hooks chunk, never the storage chunk.',
    },
  ],
};
