/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Bulk Sync-Conflict Resolution in One Merge.
 * PART 2 — FOR AI / DEVELOPERS: IMP-111, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-111.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_111: ImprovementEntry = {
  id: 'IMP-111',
  title: 'Bulk Sync-Conflict Resolution in One Merge',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/workspaceStore/useSyncConflictResolution.ts',
    'src/hooks/__tests__/syncConflictBulkResolve.test.ts',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useSyncConflictResolution.ts',
      requiredSubstrings: [
        'export async function resolveAllSyncConflictsAction',
        'resolve all sync conflicts',
      ],
      rationale:
        'A bulk path that loops the single resolver would silently reintroduce one full merge per conflict.',
    },
    {
      filePath: 'src/hooks/__tests__/syncConflictBulkResolve.test.ts',
      requiredSubstrings: ['merges every open conflict in a single pass'],
      rationale:
        'The single-merge property is the entire point of this action and is invisible from the outside.',
    },
  ],
};
