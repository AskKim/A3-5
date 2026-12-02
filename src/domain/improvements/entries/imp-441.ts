/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The species hub calls the store where it uses it, and the seam keeps only
 * the handful of calls that are genuinely not a rename.
 * PART 2 — FOR AI / DEVELOPERS: IMP-441, follow-through on IMP-429's facade door.
 * Registered through `./index.ts`, which is generated; its prose lives in `../prose/imp-441.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_441: ImprovementEntry = {
  id: 'IMP-441',
  claimToken: '809049f1-9e56-4df0-b853-ba79b0e1aa5d',
  title: 'The Species Hub Calls The Store At The Use Site, Not Through A Flat Action List',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/speciesDashboardStoreProps.ts',
    'src/components/__tests__/speciesDashboardStoreProps.test.tsx',
    'src/domain/improvements/claims/IMP-441.json',
    'src/domain/improvements/entries/imp-441.ts',
    'src/domain/improvements/prose/imp-441.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/SpeciesDashboardScreen.tsx',
      requiredSubstrings: [
        'await store.saveTask({',
        'await store.assignAnimalToCage(',
        '} = bindSpeciesDashboardActions(store, snapshot);',
      ],
      forbiddenSubstrings: ['onCompleteBreedingTask?: ('],
      rationale:
        'The screen reaches the store at the call site it uses; the seam answers only the calls that are not a rename, so a renamed store method must not come back as a prop-shaped binding.',
    },
    {
      filePath: 'src/components/speciesDashboardStoreProps.ts',
      requiredSubstrings: [
        'export function bindSpeciesDashboardActions',
        'export type SpeciesDashboardStore = Pick<',
      ],
      forbiddenSubstrings: ['onToggleTask:'],
      rationale:
        'The seam keeps the species prefix, the migration result its modal cannot take, the .ICS title and the silent settings patch; a bare rename in that object is the flat action list growing back.',
    },
    {
      filePath: 'src/components/__tests__/speciesDashboardStoreProps.test.tsx',
      requiredSubstrings: [
        'Object.keys(actions).sort()',
        'showHomeSummaryGrid: false }, { silent: true }',
      ],
      rationale:
        'The surface pin names the six adapters, and the silent settings patch is the one adapter a typecheck cannot protect.',
    },
  ],
};
