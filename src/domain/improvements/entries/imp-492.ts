/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The active pairings card on the species hub lives in its own file, and the
 * card renders and behaves exactly as before.
 * PART 2 — FOR AI / DEVELOPERS: IMP-492. The handoff's next unit was "the CRM reminder cards", but
 * those are not in `SpeciesDashboardScreen` — `crmSummary` is only handed to `SpeciesPulseStrip`,
 * and the reminder cards render in `ClientCrmScreen` — so this pass took the remaining named family,
 * the breeding panels. Allocated from `claims/IMP-492.json` (claimToken below).
 */

import type { ImprovementEntry } from '../types';

export const IMP_492: ImprovementEntry = {
  id: 'IMP-492',
  claimToken: '5ca55178-1303-4cae-8e4e-a84db8e7f41f',
  title: 'The Pairings Card Stands On Its Own',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/speciesDashboard/SpeciesBreedingsBlock.tsx',
    'src/components/README.md',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-492.json',
    'src/domain/improvements/entries/imp-492.ts',
    'src/domain/improvements/prose/imp-492.ts',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/speciesDashboard/SpeciesBreedingsBlock.tsx',
      requiredSubstrings: [
        'export function SpeciesBreedingsBlock',
        'Open Breeding Lab',
        'Shift {staleCount} Post-Birth Chore',
        'Calculated from {speciesProfile.gestationDays}-day',
      ],
    },
    {
      filePath: 'src/components/SpeciesDashboardScreen.tsx',
      requiredSubstrings: ['breeding'],
      },
      {
      filePath: 'src/components/SpeciesHubBlocks.tsx',
      requiredSubstrings: ['<SpeciesBreedingsBlock', 'onRecalculatePostBirth={(breedingId) =>'],
    },
    {
      filePath: 'src/components/__tests__/speciesDashboardHub.render.test.tsx',
      requiredSubstrings: ['Active Pairings'],
    },
  ],
};
