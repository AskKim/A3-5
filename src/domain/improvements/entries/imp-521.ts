/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The recovery paths that keep a workspace alive when storage misbehaves now
 * have tests that misbehave on purpose.
 * PART 2 — FOR AI / DEVELOPERS: IMP-521, row 2 of `handoff-error-reporting-2`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_521: ImprovementEntry = {
  id: 'IMP-521',
  claimToken: '75352579-f679-46b3-9047-0f47006ba018',
  title: 'Startup Recovery And Folder Refusals Say What Happened',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/hooks/__tests__/startupHydrationRecovery.test.ts',
    'src/hooks/__tests__/backupSyncFolderActions.test.tsx',
    'src/domain/improvements/claims/IMP-521.json',
    'src/domain/improvements/entries/imp-521.ts',
    'src/domain/improvements/prose/imp-521.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/__tests__/startupHydrationRecovery.test.ts',
      requiredSubstrings: ['Emergency startup rolling backup scan failed', 'Startup health scan skipped'],
    },
    {
      filePath: 'src/hooks/__tests__/backupSyncFolderActions.test.tsx',
      requiredSubstrings: ["'re-authorize Backup Sync folder'", "'disconnect Backup Sync folder'"],
    },
  ],
};
