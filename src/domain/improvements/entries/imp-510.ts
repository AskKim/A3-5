/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The list of shows on the species hub lives in its own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-510. Claim token below.
 */

import type { ImprovementEntry } from '../types';

export const IMP_510: ImprovementEntry = {
  id: 'IMP-510',
  claimToken: '968ca717-d7a5-4317-9824-7a50a5943d54',
  title: 'The Shows List Moves Out',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/speciesDashboard/SpeciesShowsList.tsx',
    'src/components/README.md',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-510.json',
    'src/domain/improvements/entries/imp-510.ts',
    'src/domain/improvements/prose/imp-510.ts',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/speciesDashboard/SpeciesShowsList.tsx',
      requiredSubstrings: [
        'export function SpeciesShowsList',
        'No shows scheduled.',
        'Remark Cards',
      ],
    },
    {
      filePath: 'src/components/SpeciesHubBlocks.tsx',
      requiredSubstrings: [
        '<SpeciesShowsList',
        'onEditShow={openEditShowEditor}',
        'onDeleteShow={store.deleteShow}',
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
