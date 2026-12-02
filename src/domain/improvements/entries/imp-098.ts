/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Sync-Conflict Resolution Moved Into a Sub-Hook.
 * PART 2 — FOR AI / DEVELOPERS: IMP-098, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-098.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_098: ImprovementEntry = {
  id: 'IMP-098',
  title: 'Sync-Conflict Resolution Moved Into a Sub-Hook',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/workspaceStore/useSyncConflictResolution.ts',
    'src/hooks/__tests__/syncConflictResolution.test.ts',
    'src/hooks/useWorkspaceStore.ts',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useSyncConflictResolution.ts',
      requiredSubstrings: [
        'export function useSyncConflictResolution',
        'SYNC_RESOLUTION_ENGINE',
        'syncOperationsHydratedRef',
      ],
      rationale:
        'The hydrated check is what stops resolution from replacing the in-memory op log with a stale reloaded one; removing it silently drops operations from the sync index.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ["from './workspaceStore/useSyncConflictResolution'"],
      forbiddenSubstrings: ['const resolveSyncConflict = useCallback('],
      rationale:
        'Resolution rewrites snapshot and op log together; re-inlining it invites a caller that does only one of the two.',
    },
    {
      filePath: 'src/hooks/__tests__/syncConflictResolution.test.ts',
      requiredSubstrings: [
        'loads the operation log when it is not hydrated yet',
        'reports a failure without marking the conflict resolved',
      ],
      rationale:
        'Those are the two ways this path can corrupt sync state: stale op-log replacement and a half-applied resolution marked clean.',
    },
  ],
};
