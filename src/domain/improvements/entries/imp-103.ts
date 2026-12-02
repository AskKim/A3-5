/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One Destructive-Restore Orchestrator With Verified Rollback.
 * PART 2 — FOR AI / DEVELOPERS: IMP-103, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-103.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_103: ImprovementEntry = {
  id: 'IMP-103',
  title: 'One Destructive-Restore Orchestrator With Verified Rollback',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/workspaceStore/restoreOrchestrator.ts',
    'src/hooks/__tests__/restoreOrchestrator.test.ts',
    'src/hooks/workspaceStore/useOpfsVaultActions.ts',
    'src/hooks/workspaceStore/useRollingBackupActions.ts',
    'docs/decisions/0001-destructive-restore.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/restoreOrchestrator.ts',
      requiredSubstrings: [
        'export async function runDestructiveRestore',
        'verifyRowCounts',
        'Your previous workspace was put back.',
      ],
      rationale:
        'Verification without a rollback is worse than none: it detects a bad restore and still leaves the user with it.',
    },
    {
      filePath: 'src/hooks/workspaceStore/useOpfsVaultActions.ts',
      requiredSubstrings: ['runDestructiveRestore'],
      forbiddenSubstrings: ['const cleanedVaultSnap'],
      rationale:
        'The OPFS path must not clean and replace on its own again — that is how the two restore paths drifted apart the first time.',
    },
    {
      filePath: 'docs/decisions/0001-destructive-restore.md',
      requiredSubstrings: ['Every destructive restore goes through one orchestrator', 'verify the committed row counts'],
      rationale:
        'The ordering is a contract, and an ADR is what stops a future path from quietly doing it differently.',
    },
  ],
};
