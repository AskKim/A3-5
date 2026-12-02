/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The rolling local backups are now tested against a real IndexedDB database.
 * PART 2 — FOR AI / DEVELOPERS: IMP-516, the storageProtection rolling-backup suite. Claim token below.
 */

import type { ImprovementEntry } from '../types';

export const IMP_516: ImprovementEntry = {
  id: 'IMP-516',
  claimToken: '91502fb3-29fb-4844-94c1-a3a1d05f288f',
  title: 'The Rolling Backups Prove Themselves',
  category: 'backup-safety',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/storage/storageProtection.ts',
    'src/storage/__tests__/storageProtectionRollingBackups.test.ts',
    'docs/plans/handoff-storage-protection-coverage.yaml',
    'src/domain/improvements/claims/IMP-516.json',
    'src/domain/improvements/entries/imp-516.ts',
    'src/domain/improvements/prose/imp-516.ts',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/storageProtection.ts',
      requiredSubstrings: [
        'export async function saveRollingSnapshotBackup',
        'export async function listRollingSnapshotBackups',
        'export async function loadRollingSnapshotBackup',
        'export async function deleteRollingSnapshotBackup',
        'MAX_ROLLING_BACKUPS',
      ],
    },
    {
      filePath: 'src/storage/__tests__/storageProtectionRollingBackups.test.ts',
      requiredSubstrings: [
        "import 'fake-indexeddb/auto'",
        'keeps only the newest backups and prunes the oldest by saved time',
        'degrades to no backup when the browser exposes no IndexedDB',
      ],
    },
  ],
};
