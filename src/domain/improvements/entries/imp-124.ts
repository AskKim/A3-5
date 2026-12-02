/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Sync State Moves to Its Own Slice.
 * PART 2 — FOR AI / DEVELOPERS: IMP-124, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-124.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_124: ImprovementEntry = {
  id: 'IMP-124',
  title: 'Sync State Moves to Its Own Slice',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/syncStateSlice.tsx',
    'src/hooks/__tests__/syncStateSlice.test.ts',
    'src/components/ImportExportHubScreen.tsx',
    'src/App.tsx',
    'src/domain/improvementRegistry.ts',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/syncStateSlice.tsx',
      requiredSubstrings: ['SyncStateSliceProvider', 'useSyncStateSlice', 'pendingOperationCount'],
      rationale:
        'The slice is the only place the outbox count is derived; losing it hands the sync panel back its per-render length.',
    },
    {
      filePath: 'src/components/ImportExportHubScreen.tsx',
      requiredSubstrings: ['useSyncStateSlice'],
      forbiddenSubstrings: ['syncOperations?:', 'cloudSyncBusy?:', 'backupSyncStatus?:'],
      rationale:
        'The hub reads sync state from the slice; reinstating optional sync props restarts prop drilling.',
    },
  ],
};
