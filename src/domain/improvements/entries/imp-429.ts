/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The species hub now takes the workspace store through its own narrow facade
 * door, instead of 46 callbacks the app shell assembled for it.
 * PART 2 — FOR AI / DEVELOPERS: IMP-429, the last row of `handoff-store-facade-adoption`.
 * Registered through `./index.ts`, which is generated; its prose lives in `../prose/imp-429.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_429: ImprovementEntry = {
  id: 'IMP-429',
  claimToken: '21413551-ce6e-4825-af84-96edb33092df',
  title: 'The Species Hub Takes The Store Facades, Not Forty-Six Props',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/speciesDashboardStoreProps.ts',
    'src/components/routes/dashboard.tsx',
    'src/components/__tests__/support/dashboardStoreStub.ts',
    'src/components/__tests__/speciesDashboardStoreProps.test.tsx',
    'src/components/__tests__/speciesDashboardHub.render.test.tsx',
    'src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx',
    'src/components/__tests__/moduleGating.render.test.tsx',
    'src/components/__tests__/screensSmoke.render.test.tsx',
    'src/components/README.md',
    'docs/plans/handoff-store-facade-adoption.yaml',
    'src/domain/improvements/claims/IMP-429.json',
    'src/domain/improvements/entries/imp-429.ts',
    'src/domain/improvements/prose/imp-429.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/SpeciesDashboardScreen.tsx',
      requiredSubstrings: [
        'store: SpeciesDashboardStore;',
        '} = bindSpeciesDashboardActions(store, snapshot);',
      ],
      forbiddenSubstrings: ['onCompleteBreedingTask?: ('],
      rationale:
        'The screen takes the facade door and asks the seam for its adapter calls; the optional flat action prop is what the old forty-six-attribute interface looked like, so its return is the regression this pin catches.',
    },
    {
      filePath: 'src/components/speciesDashboardStoreProps.ts',
      requiredSubstrings: [
        'export type SpeciesDashboardStore = Pick<',
        'export function bindSpeciesDashboardActions',
        "from '../hooks/workspaceStore/storeFacades'",
      ],
      rationale:
        "The screen's door is a Pick of the store rather than the whole surface, and the adapters live in one exported function: accepting `WorkspaceStore` here would put every key back in reach of the hub.",
    },
    {
      filePath: 'src/components/routes/dashboard.tsx',
      requiredSubstrings: ['buildSpeciesDashboardScreenProps({'],
      forbiddenSubstrings: ['activeSpeciesName'],
      rationale:
        'The route hands the builder its sources; the species the hub is on now comes from the store, so a route-level species name would be a second copy of it.',
    },
    {
      filePath: 'src/components/__tests__/speciesDashboardStoreProps.test.tsx',
      requiredSubstrings: [
        'toHaveBeenCalledWith(SPECIES',
        'showHomeSummaryGrid: false }, { silent: true }',
      ],
      rationale:
        'The species forwarding and the silent settings patch are the two adapters a typecheck cannot protect; the test is what stops them drifting after the move into the screen.',
    },
    {
      filePath: 'src/components/__tests__/support/dashboardStoreStub.ts',
      requiredSubstrings: ['export function buildDashboardStoreStub'],
      rationale:
        'One stub for the four render suites keeps the facade door honest: a store key the hub gains or loses fails to compile here before any suite runs.',
    },
  ],
};
