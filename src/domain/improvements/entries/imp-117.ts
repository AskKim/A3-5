/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Conflicts Can Be Cleared by Expiry Without a Delete Path.
 * PART 2 — FOR AI / DEVELOPERS: IMP-117, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-117.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_117: ImprovementEntry = {
  id: 'IMP-117',
  title: 'Conflicts Can Be Cleared by Expiry Without a Delete Path',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/domain/syncConflictExpiry.ts',
    'src/storage/localSyncChannels.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/domain/__tests__/syncConflictExpiry.test.ts',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/syncConflictExpiry.ts',
      requiredSubstrings: [
        'export function planSyncConflictRetention',
        'conflict.resolved === true',
      ],
      rationale:
        'The resolved check is the safety property: expiring an open conflict destroys an undecided choice.',
    },
    {
      filePath: 'src/hooks/workspaceStore/useStartupHydration.ts',
      requiredSubstrings: ['planSyncConflictRetention', 'deleteSyncConflictsFromIdb'],
      rationale:
        'A planner nobody calls leaves the log growing forever — the state this entry replaces.',
    },
  ],
};
