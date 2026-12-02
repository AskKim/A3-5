/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A hidden-module release now passes its own gates, and the build says out loud
 * which hidden module still ships its code.
 * PART 2 — FOR AI / DEVELOPERS: IMP-340. Registered through `./index.ts`, which is generated; do
 * not move it back into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_340: ImprovementEntry = {
  id: 'IMP-340',
  claimToken: 'e070662e-c7af-4fc8-a43a-62a9f9ab5682',
  title: 'Hidden-Module Releases Pass Their Gates and Report What Still Ships',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'scripts/verify-chunk-graph.ts',
    'scripts/hidden-omission-plan.ts',
    'scripts/verify-hidden-omission.ts',
    'src/app/ModuleHider.ts',
    'src/components/ModuleReferenceScreen.tsx',
    'src/app/moduleHiderIds.ts',
    'src/app/__tests__/hiddenOmissionPlan.test.ts',
    'scripts/README.md',
    'ROADMAP.md',
    'artifacts/hidden-judge-lands-on-all-species.png',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-chunk-graph.ts',
      requiredSubstrings: ['HIDDEN_MODULE_IDS.length > 0', 'budgetWarnings.push', 'boot allowlist'],
    },
    {
      filePath: 'scripts/verify-hidden-omission.ts',
      requiredSubstrings: ['hiddenContentModulesWithoutRoute'],
    },
    {
      filePath: 'scripts/verify-hidden-omission.ts',
      requiredSubstrings: ['HIDDEN_MODULE_IDS.length === 0'],
    },
    {
      filePath: 'src/app/ModuleHider.ts',
      requiredSubstrings: ['build switch', 'precache'],
    },
    {
      filePath: 'scripts/hidden-omission-plan.ts',
      requiredSubstrings: ['CONTENT_IDS.has(id)'],
    },
  ],
};
