/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Module Unit Has Its Own Page.
 * PART 2 — FOR AI / DEVELOPERS: IMP-309, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-309.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_309: ImprovementEntry = {
  id: 'IMP-309',
  title: 'The Module Unit Has Its Own Page',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/components/ModuleReferenceScreen.tsx',
    'src/components/AdminScreen.tsx',
    'src/app/ModuleHider.ts',
    'src/app/adminModuleReference.ts',
    'src/hooks/workspaceStore/workspaceRoutes.ts',
    'src/App.tsx',
    'vite.config.ts',
    'scripts/chunk-cycle-allowlist.json',
    'scripts/chunk-budget.json',
    'src/domain/improvementRegistry.ts',
    'src/components/README.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/app/moduleHiderIds.ts',
      requiredSubstrings: ['modules: \'admin\'', '\'modules\','],
    },
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ['dataHealthCheck|animalConflicts'],
    },
    {
      filePath: 'src/components/ModuleReferenceScreen.tsx',
      requiredSubstrings: ['buildAdminModuleChart', 'aria-controls', 'scrollIntoView'],
    },
    {
      filePath: 'src/components/AdminScreen.tsx',
      requiredSubstrings: ['onOpenModules', 'Module reference'],
    },
    {
      filePath: 'src/components/routes/modules.tsx',
      requiredSubstrings: ['ModuleReferenceScreen = lazyNamedRoute', "id: 'modules'"],
    },
  ],
};
