/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Screens Reach the Store Only Through the Facades.
 * PART 2 — FOR AI / DEVELOPERS: IMP-305, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-305.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_305: ImprovementEntry = {
  id: 'IMP-305',
  title: 'Screens Reach the Store Only Through the Facades',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/storeFacades.ts',
    'scripts/verify-facades.ts',
    'package.json',
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/speciesDashboardStoreProps.ts',
    'src/components/herdScreenStoreProps.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-facades.ts',
      requiredSubstrings: ['STORE_IMPORT', 'workspaceStore/storeFacades', 'verify:facades'],
    },
    {
      filePath: 'src/hooks/workspaceStore/storeFacades.ts',
      requiredSubstrings: ['ActiveSpeciesData', 'WorkspaceRoute'],
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['verify:facades'],
    },
  ],
};
