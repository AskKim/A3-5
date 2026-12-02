/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Backup File Transfers Are Their Own Slice.
 * PART 2 — FOR AI / DEVELOPERS: IMP-293, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-293.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_293: ImprovementEntry = {
  id: 'IMP-293',
  title: 'Backup File Transfers Are Their Own Slice',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/workspaceStore/useBackupFileTransfers.ts',
    'src/hooks/__tests__/backupFileTransfers.test.ts',
    'src/hooks/workspaceStore/README.md',
    'src/domain/improvements/registry-part-05.ts',
    'scripts/chunk-budget.json',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['useBackupFileTransfers({', 'Backups, restores and wipe recovery'],
      forbiddenSubstrings: ['const exportSqliteBytes = useCallback('],
    },
    {
      filePath: 'src/hooks/workspaceStore/useBackupFileTransfers.ts',
      requiredSubstrings: [
        'exportSqliteBytesAction',
        'inspectSqliteRestoreBytesAction',
        'importSqliteBytesAction',
        'Pre-SQLite-import safety snapshot',
      ],
    },
    {
      filePath: 'src/hooks/__tests__/backupFileTransfers.test.ts',
      requiredSubstrings: ['Blocked empty SQLite export', 'saveSafetyRollingBackup'],
    },
    {
      filePath: 'scripts/chunk-budget.json',
      // Shape tokens, not measurements: the bundle moved with the icon re-render and this
      // entry's own rationale says the next slice that moves it turns these keys back into
      // shapes, so the numbers no longer churn here.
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
