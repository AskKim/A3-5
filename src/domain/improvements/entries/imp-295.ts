/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Hide List Becomes the Module Hider, With a Written Contract.
 * PART 2 — FOR AI / DEVELOPERS: IMP-295, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-295.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_295: ImprovementEntry = {
  id: 'IMP-295',
  title: 'The Hide List Becomes the Module Hider, With a Written Contract',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/app/ModuleHider.ts',
    'src/app/README.md',
    'src/app/adminModuleReference.ts',
    'src/app/index.ts',
    'src/app/pedigreeAppConfig.ts',
    'src/app/pedigreeAppWiring.ts',
    'src/App.tsx',
    'src/components/AdminScreen.tsx',
    'src/components/HerdScreen.tsx',
    'src/components/HomeSpeciesScreen.tsx',
    'src/components/SettingsAndSyncScreen.tsx',
    'src/components/SpeciesDashboardScreen.tsx',
    'vite.config.ts',
    'EXTRACTION_INVENTORY.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/app/ModuleHider.ts',
      requiredSubstrings: ['MODULE_HIDER_BEHAVIOUR', 'Hiding is a **surface** switch'],
    },
    {
      filePath: 'src/components/ModuleReferenceScreen.tsx',
      requiredSubstrings: ['MODULE_HIDER_BEHAVIOUR', 'Hiding removes', 'Hiding leaves alone'],
    },
    {
      filePath: 'src/app/README.md',
      requiredSubstrings: ['## The Module Hider', '**Hides:**', '**Keeps:**'],
    },
    {
      filePath: 'src/app/adminModuleReference.ts',
      requiredSubstrings: ['MODULE_HIDER_BEHAVIOUR', 'neither served nor precached'],
    },
  ],
};
