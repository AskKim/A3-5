/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Bulk Conflict Resolution Is Reachable From the Review Log.
 * PART 2 — FOR AI / DEVELOPERS: IMP-113, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-113.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_113: ImprovementEntry = {
  id: 'IMP-113',
  title: 'Bulk Conflict Resolution Is Reachable From the Review Log',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/components/ImportExportHubScreen.tsx',
    'src/hooks/workspaceStore/useSyncConflictResolution.ts',
    'docs/contracts/barn-store-contract.md',
  ],
  invariants: [
    {
      filePath: 'src/components/ImportExportHubScreen.tsx',
      requiredSubstrings: ['BULK_RESOLVE_LOCK_KEY'],
    },
    {
      filePath: 'src/components/hub/HubSyncPanel.tsx',
      requiredSubstrings: ['Keep all applied', 'Use all alternate'],
    },
    {
      filePath: 'src/hooks/workspaceStore/useSyncConflictResolution.ts',
      requiredSubstrings: ['typeof conflictId !== \'string\'', 'resolveAllSyncConflictsAction'],
    },
  ],
};
