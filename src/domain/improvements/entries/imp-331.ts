/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A switched-off module now leaves the build, not just the menu — its screen is
 * not shipped and not precached.
 * PART 2 — FOR AI / DEVELOPERS: IMP-331. Registered through `./index.ts`, which is generated; do
 * not move it back into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_331: ImprovementEntry = {
  id: 'IMP-331',
  claimToken: '4bf0e546-1215-43d5-a90d-348de0a9c11d',
  title: 'Hidden Modules Leave the Build, Not Just the Menu',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/app/moduleHiderIds.ts',
    'src/app/ModuleHider.ts',
    'scripts/hidden-omission-plan.ts',
    'scripts/vite-plugin-omit-hidden-screens.ts',
    'scripts/verify-hidden-omission.ts',
    'vite.config.ts',
    'package.json',
    '.github/workflows/ci.yml',
    'src/app/adminModuleReference.ts',
    'src/components/ModuleReferenceScreen.tsx',
    'src/app/__tests__/hiddenOmissionPlan.test.ts',
    'src/app/README.md',
    'scripts/README.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/app/moduleHiderIds.ts',
      requiredSubstrings: ['MODULE_STATUS', 'HIDDEN_MODULE_IDS'],
    },
    {
      filePath: 'scripts/vite-plugin-omit-hidden-screens.ts',
      requiredSubstrings: ["apply: 'build'", 'hidden-omitted.json'],
    },
    {
      filePath: 'scripts/verify-hidden-omission.ts',
      requiredSubstrings: ['hiddenRouteIdsFor', 'precacheKiB'],
    },
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ['omitHiddenScreensPlugin()', 'moduleHiderIds'],
    },
  ],
};
