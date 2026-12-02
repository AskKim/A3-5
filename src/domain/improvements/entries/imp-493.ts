/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Cages & Pens" header and its toolbar live in their own file, and the
 * block renders and behaves exactly as before.
 * PART 2 — FOR AI / DEVELOPERS: IMP-493, the first slice of the plan's cages unit (the block's form
 * and board/list bodies stay inline for their own passes). Allocated from `claims/IMP-493.json`
 * (claimToken below); registered through the generated `./index.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_493: ImprovementEntry = {
  id: 'IMP-493',
  claimToken: 'bf8a8b29-db61-4638-bd50-b057cea7b2c2',
  title: 'The Cages Header And Toolbar Stand Alone',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/speciesDashboard/SpeciesCagesHeader.tsx',
    'src/components/README.md',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-493.json',
    'src/domain/improvements/entries/imp-493.ts',
    'src/domain/improvements/prose/imp-493.ts',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/speciesDashboard/SpeciesCagesHeader.tsx',
      requiredSubstrings: [
        'export function SpeciesCagesHeader',
        'Housing view mode',
        'Add Location',
        'QR Cards',
        'over capacity',
      ],
    },
    {
      filePath: 'src/components/SpeciesHubBlocks.tsx',
      requiredSubstrings: [
        '<SpeciesCagesHeader',
        'onChangeViewMode={setCageViewMode}',
      ],
    },
    {
      filePath: 'src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx',
      requiredSubstrings: [
        'Housing view mode',
        'Add Location',
      ],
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
