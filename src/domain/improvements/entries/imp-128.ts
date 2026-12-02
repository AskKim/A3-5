/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checksum-Level Restore Verification.
 * PART 2 — FOR AI / DEVELOPERS: IMP-128, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-128.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_128: ImprovementEntry = {
  id: 'IMP-128',
  title: 'Checksum-Level Restore Verification',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/domain/snapshotChecksum.ts',
    'src/domain/__tests__/snapshotChecksum.test.ts',
    'src/hooks/workspaceStore/restoreOrchestrator.ts',
    'src/hooks/workspaceStore/useOpfsVaultActions.ts',
    'src/hooks/workspaceStore/useRollingBackupActions.ts',
    'src/hooks/__tests__/restoreOrchestrator.test.ts',
  ],
  invariants: [
    {
      filePath: 'src/domain/snapshotChecksum.ts',
      requiredSubstrings: ['computeSnapshotChecksum', 'sha256HexPure', 'VOLATILE_KEYS'],
      rationale:
        'Volatile payload exclusion is what keeps checksum verification from failing every real restore.',
    },
    {
      filePath: 'src/hooks/workspaceStore/restoreOrchestrator.ts',
      requiredSubstrings: ['verifyChecksum', 'computeSnapshotChecksum', 'Restore checksum verification failed'],
      rationale:
        'A restore path without the checksum gate only proves the row count survived.',
    },
    {
      filePath: 'src/hooks/workspaceStore/useOpfsVaultActions.ts',
      requiredSubstrings: ['verifyChecksum: true'],
      rationale:
        'Every restore plan must opt into the checksum check, or the default leaves it off.',
    },
  ],
};
