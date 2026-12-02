/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Sync-Conflict Dismissal Moved Into a Sub-Hook.
 * PART 2 — FOR AI / DEVELOPERS: IMP-097, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-097.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_097: ImprovementEntry = {
  id: 'IMP-097',
  title: 'Sync-Conflict Dismissal Moved Into a Sub-Hook',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/workspaceStore/useSyncConflictDismissal.ts',
    'src/hooks/__tests__/syncConflictDismissal.test.ts',
    'src/hooks/useWorkspaceStore.ts',
    'docs/plans/handoff-modularity-reusability.yaml',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useSyncConflictDismissal.ts',
      requiredSubstrings: [
        'export function useSyncConflictDismissal',
        'buildResolvedSyncConflict',
        'markSyncConflictResolved',
      ],
      rationale:
        'Both cleared-conflict paths must build the same resolved record; a local `resolved: true` guess in either caller is how the list and IndexedDB drift apart.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ["from './workspaceStore/useSyncConflictDismissal'"],
      forbiddenSubstrings: ['const dismissSyncConflict = useCallback('],
      rationale:
        'Dismissal is the quiet path: it must not grow a delta operation or a toast of its own, which is exactly what re-inlining it next to resolve invites.',
    },
    {
      filePath: 'src/hooks/__tests__/syncConflictDismissal.test.ts',
      requiredSubstrings: [
        'persists the resolved copy before updating the list',
        'leaves the workspace-data fields alone',
      ],
      rationale:
        'Dismissal must write before it mutates UI state, and it must never touch winning/losing values — those two facts are what make it a dismissal rather than a resolution.',
    },
  ],
};
