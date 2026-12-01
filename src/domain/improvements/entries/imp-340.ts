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
      rationale:
        'A hidden-module build legitimately boots fewer chunks, so removals must warn while anything is hidden; an addition must keep failing, and with nothing hidden the allowlist must stay exact or the ratchet stops ratcheting.',
    },
    {
      filePath: 'scripts/verify-hidden-omission.ts',
      requiredSubstrings: ['hiddenContentModulesWithoutRoute'],
      rationale:
        'A hidden content module with no route omits no screen; without the warning, a manifest listing six of seven hidden ids reads as a bug instead of the documented behaviour.',
    },
    {
      filePath: 'scripts/verify-hidden-omission.ts',
      requiredSubstrings: ['HIDDEN_MODULE_IDS.length === 0'],
      rationale:
        'The PASS line must read the hide list, not the omission manifest: hiding only route-less modules omits no screen, and reporting that as “nothing hidden” hides a real flip in the log.',
    },
    {
      filePath: 'src/app/ModuleHider.ts',
      requiredSubstrings: ['build switch', 'precache'],
      rationale:
        'The file a release reviewer opens first must not describe hiding as surface-only; the build plugin drops a hidden screen from the bundle and the precache.',
    },
    {
      filePath: 'scripts/hidden-omission-plan.ts',
      requiredSubstrings: ['CONTENT_IDS.has(id)'],
      rationale:
        'Only content modules can be screenless surprises — framework plumbing such as `ocr-parser` is expected to have no route, and warning about it would train the reader to ignore the notice.',
    },
  ],
};
