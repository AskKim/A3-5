/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Add Location" form in Cages & Pens lives in its own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-499 (IMP-496 was claimed on main by another chat first, so the
 * id advanced). Allocated from `claims/IMP-499.json` (claimToken below); registered through the
 * generated `./index.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_499: ImprovementEntry = {
  id: 'IMP-499',
  claimToken: '52116623-7ec4-4ca4-ac46-0d42fe7b1b7a',
  title: 'The New Location Form Stands Alone',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/speciesDashboard/CagesNewCageForm.tsx',
    'src/components/README.md',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-499.json',
    'src/domain/improvements/entries/imp-499.ts',
    'src/domain/improvements/prose/imp-499.ts',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/speciesDashboard/CagesNewCageForm.tsx',
      requiredSubstrings: [
        'export function CagesNewCageForm',
        'Link Feedlot Inventory & Recurring Maintenance (Optional)',
        'Saving...',
        'Save Location',
      ],
    },
    {
      filePath: 'src/components/SpeciesHubBlocks.tsx',
      requiredSubstrings: [
        '<CagesNewCageForm',
        'showCageAdvancedFields={showCageAdvancedFields}',
        'onSubmit={submitCage}',
      ],
    },
    {
      filePath: 'src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx',
      requiredSubstrings: ['Add Location'],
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
