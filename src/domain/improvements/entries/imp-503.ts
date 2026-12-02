/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The per-species view every component suite hands a screen is now built in one place, so a fixture change cannot leave ten copies drifting apart.
 * PART 2 — FOR AI / DEVELOPERS: IMP-503, allocated from `claims/IMP-503.json` (claimToken below).
 *
 * `activeDataFrom(snapshot, speciesName?, overrides?)` in
 * `src/components/__tests__/activeSpeciesDataFixture.ts` returns the `ActiveSpeciesData` the screens
 * receive: the profile resolved by name (first profile when omitted), that species' animals split
 * into active and archived, the herd map and empty photo/conflict/COI maps, species-filtered cages,
 * breedings, tasks, care logs and shows, and every remaining snapshot collection with the existing
 * `?? []` fallbacks. Ten suites had copy-pasted it — eight as a local `activeDataFrom`, plus the
 * inline literals in the judge, economics, feed, journal, breeding and pedigree suites — and they now
 * import the one builder. `overrides` merges last for a suite that patches a field. No assertion,
 * expected value or test name changed; the fourteen touched suites stay green.
 */
import type { ImprovementEntry } from '../types';

export const IMP_503: ImprovementEntry = {
  id: 'IMP-503',
  claimToken: 'd29d42c6-6830-4a64-a33f-74b8d3b3fc01',
  title: "The Component Suites Share One ActiveSpeciesData Builder",
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/__tests__/activeSpeciesDataFixture.ts',
    'src/components/__tests__/clientCrm.render.test.tsx',
    'src/components/__tests__/clientCrm.deep.render.test.tsx',
    'src/components/__tests__/screensSmoke.render.test.tsx',
    'src/components/__tests__/reportsJournalBench.render.test.tsx',
    'src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx',
    'src/components/__tests__/speciesPanels.render.test.tsx',
    'src/components/__tests__/speciesDashboardHub.render.test.tsx',
    'src/components/__tests__/moduleGating.render.test.tsx',
    'src/components/__tests__/judgeNotebook.render.test.tsx',
    'src/components/__tests__/economicsLedger.render.test.tsx',
    'src/components/__tests__/pedigreeExplorer.render.test.tsx',
    'src/components/__tests__/journalScreen.deep.render.test.tsx',
    'src/components/__tests__/feedLedger.render.test.tsx',
    'src/components/__tests__/breedingScreen.deep.render.test.tsx',
    'src/components/__tests__/herdRegistry.render.test.tsx',
    'src/domain/improvements/entries/imp-503.ts',
    'src/domain/improvements/prose/imp-503.ts',
    'src/domain/improvements/claims/IMP-503.json',
  ],
  invariants: [
    {
      filePath: 'src/components/__tests__/activeSpeciesDataFixture.ts',
      requiredSubstrings: ['export function activeDataFrom', 'totalRecordCount: animals.length'],
    },
  ],
};
