/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Feed Inventory card on the species hub lives in its own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-509 (505-508 were taken on main). Claim token below.
 */

import type { ImprovementEntry } from '../types';

export const IMP_509: ImprovementEntry = {
  id: 'IMP-509',
  claimToken: '9d9bb98b-1d35-45ce-bc0b-6a6e28a2ed94',
  title: 'The Feed Inventory Card Stands Alone',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/speciesDashboard/SpeciesFeedBlock.tsx',
    'src/components/README.md',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-509.json',
    'src/domain/improvements/entries/imp-509.ts',
    'src/domain/improvements/prose/imp-509.ts',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/speciesDashboard/SpeciesFeedBlock.tsx',
      requiredSubstrings: [
        'export function SpeciesFeedBlock',
        'Open Feed Ledger',
        'lot(s) flagged for recall check',
      ],
    },
    {
      filePath: 'src/components/SpeciesDashboardScreen.tsx',
      requiredSubstrings: ['feedSummary={feedSummary}', 'onNavigate={onNavigate}'],
      },
      {
      filePath: 'src/components/SpeciesHubBlocks.tsx',
      requiredSubstrings: ['<SpeciesFeedBlock'],
    },
    {
      filePath: 'src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx',
      requiredSubstrings: ['Housing view mode'],
    },
  ],
};
