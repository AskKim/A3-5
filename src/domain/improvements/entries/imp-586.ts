/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: "Repair workspace" used to crash on the very photo row it exists to fix — a
 * gallery entry that arrived without a creation timestamp. It now orders such rows by their defaults
 * and still picks exactly one Cover Photo.
 * PART 2 — FOR AI / DEVELOPERS: IMP-586, repair survives a photo row with no `createdAt`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_586: ImprovementEntry = {
  id: 'IMP-586',
  claimToken: '179e6e3e-06db-421e-a3d2-a823edc1ce96',
  title: 'Repair Workspace Survives A Photo Row With No Timestamp',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/domain/dataHealthCheck.ts',
    'src/domain/__tests__/healthRepairMissingPhotoTimestamp.test.ts',
    'src/domain/improvements/claims/IMP-586.json',
    'src/domain/improvements/entries/imp-586.ts',
    'src/domain/improvements/prose/imp-586.ts',
    'IMPROVEMENTS.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/dataHealthCheck.ts',
      requiredSubstrings: [
        '(Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0) ||',
        'safeStr(a.createdAt).localeCompare(safeStr(b.createdAt))',
      ],
    },
    {
      filePath: 'src/domain/__tests__/healthRepairMissingPhotoTimestamp.test.ts',
      requiredSubstrings: [
        'normalises the Cover Photo instead of throwing on the missing timestamp',
        'leaves no auto-repairable issue behind on a snapshot that mixes every repairable kind',
      ],
    },
  ],
};
