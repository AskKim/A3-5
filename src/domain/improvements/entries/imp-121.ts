/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Sync-Conflict Slice Leaves Prop Drilling.
 * PART 2 — FOR AI / DEVELOPERS: IMP-121, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-121.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_121: ImprovementEntry = {
  id: 'IMP-121',
  title: 'Sync-Conflict Slice Leaves Prop Drilling',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/workspaceStore/syncConflictSlice.tsx',
    'src/hooks/__tests__/syncConflictSlice.test.ts',
    'src/components/ImportExportHubScreen.tsx',
    'src/App.tsx',
    'src/domain/improvementRegistry.ts',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/syncConflictSlice.tsx',
      requiredSubstrings: [
        'selectOpenConflicts',
        'SyncConflictSliceProvider',
        'useSyncConflictSlice',
      ],
      rationale:
        'The slice is the only place the open-conflict list is derived; losing it re-introduces per-render filtering.',
    },
    {
      filePath: 'src/components/ImportExportHubScreen.tsx',
      requiredSubstrings: ['useSyncConflictSlice'],
      forbiddenSubstrings: ['onResolveSyncConflict', 'onDismissSyncConflict'],
      rationale:
        'The hub reads conflicts from the slice; re-adding the props restarts prop drilling for the next screen.',
    },
  ],
};
