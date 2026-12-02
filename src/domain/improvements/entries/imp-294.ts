/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Admin Page: The Hide List Read Back as a Chart.
 * PART 2 — FOR AI / DEVELOPERS: IMP-294, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-294.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_294: ImprovementEntry = {
  id: 'IMP-294',
  title: 'Admin Page: The Hide List Read Back as a Chart',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/components/AdminScreen.tsx',
    'src/components/HomeSpeciesScreen.tsx',
    'src/components/__tests__/adminScreen.render.test.tsx',
    'src/app/adminModuleReference.ts',
    'src/app/__tests__/adminModuleReference.test.ts',
    'src/app/ModuleHider.ts',
    'src/app/README.md',
    'src/components/README.md',
    'src/components/SettingsAndSyncScreen.tsx',
    'src/hooks/useWorkspaceStore.ts',
    'src/App.tsx',
    'src/domain/improvementRegistry.ts',
    'EXTRACTION_INVENTORY.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/app/adminModuleReference.ts',
      requiredSubstrings: ['ADMIN_MODULE_REFERENCE', 'buildAdminModuleChart', 'Is this even a thing?'],
    },
    {
      filePath: 'src/app/moduleHiderIds.ts',
      requiredSubstrings: ['export type AppModuleId', "'admin',"],
    },
    {
      filePath: 'src/components/routes/index.tsx',
      requiredSubstrings: ['admin: adminRoute'],
    },
    {
      filePath: 'src/components/routes/admin.tsx',
      requiredSubstrings: ['AdminScreen'],
    },
  ],
};
