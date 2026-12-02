/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Backup Hydration Is Its Own Tested Slice.
 * PART 2 — FOR AI / DEVELOPERS: IMP-288, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-288.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_288: ImprovementEntry = {
  id: 'IMP-288',
  title: 'Backup Hydration Is Its Own Tested Slice',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/workspaceStore/useBackupExports.ts',
    'src/hooks/__tests__/backupExports.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['useBackupExports({', 'Pedigree neighbourhood lookup'],
      forbiddenSubstrings: ['const hydrateSnapshotForExport = useCallback('],
    },
    {
      filePath: 'src/hooks/workspaceStore/useBackupExports.ts',
      requiredSubstrings: [
        'hydrateSnapshotForExportAction',
        'saveSafetyRollingBackupAction',
        'mirrorSnapshotToNativeVaultIfWrappedAction',
      ],
    },
    {
      filePath: 'src/hooks/__tests__/backupExports.test.ts',
      requiredSubstrings: ['hydrateSnapshotForExportAction', 'saveSafetyRollingBackupAction'],
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: [
        '"chunkCount"',
        '"staticEdges"',
        '"largestChunkKiB"',
        '"precacheKiB"',
        '"maxKiB"',
        '"dataChunkKiB"',
      ],
    },
  ],
};
