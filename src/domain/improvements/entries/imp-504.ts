/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Cages & Pens list lives in its own file, with its edit form, assign
 * select and over-capacity prompt.
 * PART 2 — FOR AI / DEVELOPERS: IMP-504 (IMP-501 was taken on main by another chat mid-slice, and
 * 502/503 were taken too). Allocated from `claims/IMP-504.json` (claimToken below).
 */

import type { ImprovementEntry } from '../types';

export const IMP_504: ImprovementEntry = {
  id: 'IMP-504',
  claimToken: '9b6df804-ae9b-41b9-8c54-ac965a8315dc',
  title: 'The Cages List Body Moves Out',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/speciesDashboard/SpeciesCagesList.tsx',
    'src/components/speciesDashboard/CageOccupantChips.tsx',
    'src/components/README.md',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-504.json',
    'src/domain/improvements/entries/imp-504.ts',
    'src/domain/improvements/prose/imp-504.ts',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/speciesDashboard/SpeciesCagesList.tsx',
      requiredSubstrings: [
        'export function SpeciesCagesList',
        'Assign animal to ${c.label}',
        'Assign Anyway',
      ],
    },
    {
      filePath: 'src/components/SpeciesHubBlocks.tsx',
      requiredSubstrings: [
        '<SpeciesCagesList',
        'editingCageId={editingCageId}',
        'cageAssignLock={cageAssignLock}',
      ],
    },
    {
      filePath: 'src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx',
      requiredSubstrings: ['Housing view mode'],
    },
    {
      filePath: 'src/components/SpeciesDashboardScreen.tsx',
      requiredSubstrings: [
        'SpeciesHubBlocks',
        '<SpeciesHubBlockMap',
        'blockIds={orderedBlockIds}',
      ],
    },
  ],
};
