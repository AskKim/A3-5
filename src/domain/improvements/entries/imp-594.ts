/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd-facing screens — pedigree, judge notebook, bench, species
 * dashboard, home, species memo and breeding — now have tests over the paths they were missing.
 * PART 2 — FOR AI / DEVELOPERS: IMP-594, the execution of `handoff-coverage-gaps-8` from the measured
 * 2026-12-03 report on f3898931 (PedigreeScreen 84.25 %, JudgeNotebookScreen 78.80 %, BenchScreen
 * 68.08 %, SpeciesDashboardScreen 86.48 %, HomeSpeciesScreen 53.84 %, SpeciesMemoScreen 56.55 %,
 * BreedingScreen 86.41 % lines).
 * Allocated from `claims/IMP-594.json` (claimToken below). Registered through the generated
 * `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_594: ImprovementEntry = {
  id: 'IMP-594',
  claimToken: '3712c360-81d6-4fab-b2ae-3a7208baea46',
  title: 'The Herd-Facing Screens Are Tested Through Their Remaining Flows',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/components/__tests__/pedigreeScreenResiduals.render.test.tsx',
    'src/components/__tests__/judgeNotebookScreenFlows.render.test.tsx',
    'src/components/__tests__/benchScreenFlows.render.test.tsx',
    'src/components/__tests__/speciesMemoScreenFlows.render.test.tsx',
    'src/components/__tests__/speciesDashboardScreenFlows.render.test.tsx',
    'src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx',
    'src/components/__tests__/breedingScreenResiduals.render.test.tsx',
    'docs/plans/handoff-coverage-gaps-8.yaml',
    'src/domain/improvements/claims/IMP-594.json',
    'src/domain/improvements/entries/imp-594.ts',
    'src/domain/improvements/prose/imp-594.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/__tests__/pedigreeScreenResiduals.render.test.tsx',
      requiredSubstrings: ['Open Profile in Herd', 'Expand All Gen 4+'],
    },
    {
      filePath: 'src/components/__tests__/judgeNotebookScreenFlows.render.test.tsx',
      requiredSubstrings: ['View Agreement', 'Mark Contract Signed'],
    },
    {
      filePath: 'src/components/__tests__/benchScreenFlows.render.test.tsx',
      requiredSubstrings: ['Save & Stay', 'Reset Sheet'],
    },
    {
      filePath: 'src/components/__tests__/speciesMemoScreenFlows.render.test.tsx',
      requiredSubstrings: ['Clear Pad', 'Stored locally'],
    },
    {
      filePath: 'src/components/__tests__/speciesDashboardScreenFlows.render.test.tsx',
      requiredSubstrings: ['Show Entry Form', 'Card Layout'],
    },
    {
      filePath: 'src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx',
      requiredSubstrings: ['1 Cage Over Capacity', 'Hide strip'],
    },
    {
      filePath: 'src/components/__tests__/breedingScreenResiduals.render.test.tsx',
      requiredSubstrings: ['Shared Ancestor Path Contributions', 'Both parents are Confirmed Carriers'],
    },
  ],
};
