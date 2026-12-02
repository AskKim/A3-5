/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: OPFS Vault Save/Describe/Delete/Restore Moved Into a Sub-Hook.
 * PART 2 — FOR AI / DEVELOPERS: IMP-096, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-096.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_096: ImprovementEntry = {
  id: 'IMP-096',
  title: 'OPFS Vault Save/Describe/Delete/Restore Moved Into a Sub-Hook',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/workspaceStore/useOpfsVaultActions.ts',
    'src/hooks/__tests__/opfsVaultActions.test.ts',
    'src/hooks/useWorkspaceStore.ts',
    'docs/plans/handoff-modularity-reusability.yaml',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useOpfsVaultActions.ts',
      requiredSubstrings: [
        'export function useOpfsVaultActions',
        'OPFS_VAULT_STORAGE_PORT',
        'describeOpfsVaultBackup',
        'restoreOpfsVaultBackupUnqueued',
      ],
      rationale:
        'The injected storage port is what lets the restore path be tested without a real OPFS; the unqueued restore is what keeps the wiped-recovery path from deadlocking on the mutation lock.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ["from './workspaceStore/useOpfsVaultActions'"],
      forbiddenSubstrings: ['const restoreOpfsVaultBackupInternal = useCallback('],
      rationale:
        'Re-inlining restore would separate the safety snapshot from the replace, which is the one ordering that prevents a failed restore from destroying the only copy of a barn.',
    },
    {
      filePath: 'src/hooks/__tests__/opfsVaultActions.test.ts',
      requiredSubstrings: [
        'runs inside the mutation queue in safety order',
        'skips the safety snapshot after a wiped-storage recovery',
      ],
      rationale:
        'Those two tests are the guard rails for the restore: the order of side effects, and the deliberate exception after storage was wiped (there is nothing left to back up).',
    },
  ],
};
