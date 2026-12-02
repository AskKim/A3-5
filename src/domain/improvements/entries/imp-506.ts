/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The two storage failures that were dropped now report themselves — a corrupt
 * vault index says so, and a failed OPFS mirror of the pre-upgrade backup is no longer silent.
 * PART 2 — FOR AI / DEVELOPERS: IMP-506, row 2 of `handoff-error-reporting`. Allocated from
 * `claims/IMP-506.json` (claimToken below); registered through the generated `./index.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_506: ImprovementEntry = {
  id: 'IMP-506',
  claimToken: '688489a6-1ff8-40cd-8ac9-ea1b81d519c2',
  title: 'Storage Failures Stop Reporting Into A Void',
  category: 'backup-safety',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/storage/opfsStorage.ts',
    'src/hooks/workspaceStore/useSyncActions.ts',
    'src/storage/__tests__/opfsVaultCorruption.test.ts',
    'src/hooks/__tests__/syncOrchestration.test.tsx',
    'docs/plans/handoff-error-reporting.yaml',
    'src/domain/improvements/claims/IMP-506.json',
    'src/domain/improvements/entries/imp-506.ts',
    'src/domain/improvements/prose/imp-506.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/opfsStorage.ts',
      requiredSubstrings: [
        'Vault index could not be parsed; rebuilding it from the backups directory',
        'reportLostOpfsRead(',
      ],
    },
    {
      filePath: 'src/hooks/workspaceStore/useSyncActions.ts',
      requiredSubstrings: [
        "reportPersistenceFailure('mirror the pre-upgrade backup into the OPFS vault', error)",
      ],
    },
    {
      filePath: 'src/storage/__tests__/opfsVaultCorruption.test.ts',
      requiredSubstrings: ["expect(ring).toContain('Vault index could not be parsed')"],
    },
    {
      filePath: 'src/hooks/__tests__/syncOrchestration.test.tsx',
      requiredSubstrings: [
        "'mirror the pre-upgrade backup into the OPFS vault'",
      ],
    },
  ],
};
