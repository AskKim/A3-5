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
      rationale:
        'The leaf is the one place a module is switched off and the one list the build plugin reads; splitting the status word away from it puts hiding back in two places that can disagree.',
    },
    {
      filePath: 'scripts/vite-plugin-omit-hidden-screens.ts',
      requiredSubstrings: ["apply: 'build'", 'hidden-omitted.json'],
      rationale:
        'Build-only keeps `npm run dev` honest about the code it still serves, and the emitted manifest is what lets the gate check a build instead of trusting the plugin.',
    },
    {
      filePath: 'scripts/verify-hidden-omission.ts',
      requiredSubstrings: ['hiddenRouteIdsFor', 'precacheKiB'],
      rationale:
        'Ownership has to be applied on both sides or hiding admin ships its child screens, and a gate that only looks at file names would pass while the weight stayed cached.',
    },
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ['omitHiddenScreensPlugin()', 'moduleHiderIds'],
      rationale:
        'An unregistered plugin never runs, and without the manual chunk group the leaf became a 31st boot chunk for ids the shell already loads.',
    },
  ],
};
