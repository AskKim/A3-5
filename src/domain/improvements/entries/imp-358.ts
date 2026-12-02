/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A SQLite Backup Can Never Be Empty, and a Scanned Link Lands Right.
 * PART 2 — FOR AI / DEVELOPERS: IMP-358. A SQLite Backup Can Never Be Empty, and a Scanned Link Lands Right. Registered through
 * `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_358: ImprovementEntry = {
id: 'IMP-358',
    claimToken: 'e4421654-3307-4707-9cbe-57cd955c7819',
    title: 'A SQLite Backup Can Never Be Empty, and a Scanned Link Lands Right',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx',
      'src/hooks/__tests__/support/memoryStorageAdapter.ts',
      'vitest.config.ts',
      'src/domain/improvements/entries/imp-358.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx',
        requiredSubstrings: [
          'swaps in the imported herd, clears backup markers',
          'reloads from the adapter when another tab commits',
          'opens the scanned animal profile from a QR deep link',
        ],
      },
      {
        filePath: 'src/hooks/workspaceStore/useBackupFileTransfers.ts',
        requiredSubstrings: [
          'const exportSqliteBytes = useCallback',
          'const importSqliteBytes = useCallback',
        ],
      },
      {
        filePath: 'src/hooks/workspaceStore/useSnapshotReload.ts',
        requiredSubstrings: ['subscribeCrossTabDbCommits'],
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: [
          "'src/hooks/**': { statements:",
          "'src/storage/**': { statements:",
        ],
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
      },
    ],
};
