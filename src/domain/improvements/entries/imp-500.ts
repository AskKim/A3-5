/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Shows & Events" heading row lives in its own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-500, carved from the shows block. Allocated from
 * `claims/IMP-500.json` (claimToken below); registered through the generated `./index.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_500: ImprovementEntry = {
  id: 'IMP-500',
  claimToken: '540fe4d6-9270-47c8-9d69-5947fe9ecaa7',
  title: 'The Shows Header Stands Alone',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/speciesDashboard/SpeciesShowsHeader.tsx',
    'src/components/README.md',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-500.json',
    'src/domain/improvements/entries/imp-500.ts',
    'src/domain/improvements/prose/imp-500.ts',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/speciesDashboard/SpeciesShowsHeader.tsx',
      requiredSubstrings: [
        'export function SpeciesShowsHeader',
        'Show strings &amp; entry deadlines for {speciesName}',
        'Add Show',
      ],
    },
    {
      filePath: 'src/components/SpeciesHubBlocks.tsx',
      requiredSubstrings: [
        '<SpeciesShowsHeader',
        'onAddShow={openNewShowEditor}',
        'reorderControls={renderReorderControls()}',
      ],
    },
    {
      filePath: 'src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx',
      requiredSubstrings: ['Add Show'],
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
