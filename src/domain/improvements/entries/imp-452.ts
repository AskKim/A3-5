/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A save that ran out of device storage, or failed for any other reason,
 * now puts a sentence on the screen and a record in diagnostics instead of disappearing.
 * PART 2 — FOR AI / DEVELOPERS: IMP-452, row 5 of `handoff-error-logging`. Allocated from
 * `claims/IMP-452.json` (claimToken below). Registered through the generated `./index.ts`; do not
 * move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_452: ImprovementEntry = {
  id: 'IMP-452',
  claimToken: '60b14835-8e57-4c87-8155-458584e5f8be',
  title: 'A Failed Save Says Why',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/__tests__/persistenceFailureReporting.test.tsx',
    'src/storage/cloudAppFolderSync.ts',
    'src/storage/__tests__/cloudAppFolderSync.test.ts',
    'src/domain/improvements/claims/IMP-452.json',
    'src/domain/improvements/entries/imp-452.ts',
    'src/domain/improvements/prose/imp-452.ts',
    'docs/plans/handoff-error-logging.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: [
        'reportPersistenceFailure',
        'Device storage is full while trying to',
        'Low device memory while trying to',
        'Could not ${actionLabel}: ${detail}',
      ],
    },
    {
      filePath: 'src/hooks/__tests__/persistenceFailureReporting.test.tsx',
      requiredSubstrings: [
        'Device storage is full while trying to',
        'Could not save Render Test Ewe: write blocked',
        'save Render Test Ewe failed',
      ],
    },
    {
      filePath: 'src/storage/cloudAppFolderSync.ts',
      requiredSubstrings: [
        'Cloud sync state could not be read; starting from defaults',
        'Cloud sync state could not be saved',
      ],
    },
    {
      filePath: 'src/storage/__tests__/cloudAppFolderSync.test.ts',
      requiredSubstrings: [
        'pedigree.cloudSyncState.v1',
        'Cloud sync state could not be read; starting from defaults',
        'Cloud sync state could not be saved',
      ],
    },
  ],
};
