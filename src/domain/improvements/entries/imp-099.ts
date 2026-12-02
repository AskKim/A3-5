/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Rolling IndexedDB Backup Actions Moved Into a Sub-Hook.
 * PART 2 — FOR AI / DEVELOPERS: IMP-099, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-099.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_099: ImprovementEntry = {
  id: 'IMP-099',
  title: 'Rolling IndexedDB Backup Actions Moved Into a Sub-Hook',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/workspaceStore/useRollingBackupActions.ts',
    'src/hooks/__tests__/rollingBackupActions.test.ts',
    'src/hooks/useWorkspaceStore.ts',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useRollingBackupActions.ts',
      requiredSubstrings: [
        'export function useRollingBackupActions',
        'ROLLING_BACKUP_STORAGE_PORT',
        'runDestructiveRestore',
      ],
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ["from './workspaceStore/useRollingBackupActions'"],
      forbiddenSubstrings: ['const restoreRollingBackupByKey = useCallback('],
    },
    {
      filePath: 'src/hooks/__tests__/rollingBackupActions.test.ts',
      requiredSubstrings: [
        'restores in safety order inside the mutation queue',
        'keeps the selected species',
      ],
    },
  ],
};
