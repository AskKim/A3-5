/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: OPFS /archives Offload Moved Into a Sub-Hook.
 * PART 2 — FOR AI / DEVELOPERS: IMP-100, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-100.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_100: ImprovementEntry = {
  id: 'IMP-100',
  title: 'OPFS /archives Offload Moved Into a Sub-Hook',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/workspaceStore/useOpfsArchiveOffload.ts',
    'src/hooks/__tests__/opfsArchiveOffload.test.ts',
    'src/hooks/useWorkspaceStore.ts',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useOpfsArchiveOffload.ts',
      requiredSubstrings: [
        'export function useOpfsArchiveOffload',
        'OPFS_ARCHIVE_STORAGE_PORT',
        'loadBundleBuilder',
      ],
      rationale:
        'The lazy bundle builder keeps `backupVault` and its ZIP code out of the main chunk; a static import here would silently undo that split.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ["from './workspaceStore/useOpfsArchiveOffload'"],
      forbiddenSubstrings: ['const offloadAnimalsToOpfsArchiveInternal = useCallback('],
      rationale:
        'Offload deletes live animals; re-inlining it next to snapshot state invites reading React state instead of the adapter and archiving the wrong barn.',
    },
    {
      filePath: 'src/hooks/__tests__/opfsArchiveOffload.test.ts',
      requiredSubstrings: [
        'drops stale selections',
        'stays disabled with a toast when OPFS archives are unavailable',
      ],
      rationale:
        'Selections must not survive an offload that removed their animal, and a browser without OPFS must keep the animals in the Archived tab rather than pretending to offload.',
    },
  ],
};
