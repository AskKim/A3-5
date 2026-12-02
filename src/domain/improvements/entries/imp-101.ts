/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Typed Facades Over the Barn Store Surface.
 * PART 2 — FOR AI / DEVELOPERS: IMP-101, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-101.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_101: ImprovementEntry = {
  id: 'IMP-101',
  title: 'Typed Facades Over the Barn Store Surface',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/workspaceStore/storeFacades.ts',
    'src/hooks/__tests__/storeContract.keys.json',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/storeFacades.ts',
      requiredSubstrings: [
        'export type WorkspaceStoreFacadeCoverage',
        'WorkspaceStoreUnfacetedKeys',
        'selectAnimalFacade',
        'export type WorkspaceStoreBackupFacade',
      ],
    },
    {
      filePath: 'src/hooks/__tests__/storeContract.keys.json',
      requiredSubstrings: ['addOptimizedAnimalPhotos'],
    },
  ],
};
