/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The show field grid and the save footer leave the screen.
 * PART 2 — FOR AI / DEVELOPERS: IMP-514, two modules carved from the show editor panel body.
 */

import type { ImprovementEntry } from '../types';

export const IMP_514: ImprovementEntry = {
  id: 'IMP-514',
  claimToken: 'db908ff3-cd0c-4bfb-9582-9bb5b488933f',
  title: 'The Show Editor Panel Is Finally Out',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/speciesDashboard/SpeciesShowFieldsGrid.tsx',
    'src/components/speciesDashboard/SpeciesShowFooter.tsx',
    'src/components/README.md',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-514.json',
    'src/domain/improvements/entries/imp-514.ts',
    'src/domain/improvements/prose/imp-514.ts',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/speciesDashboard/SpeciesShowFieldsGrid.tsx',
      requiredSubstrings: [
        'export function SpeciesShowFieldsGrid',
        'max-h-36 overflow-y-auto grid grid-cols-1',
        'setPendingShowWithdrawalWarning(null)',
      ],
    },
    {
      filePath: 'src/components/speciesDashboard/SpeciesShowFooter.tsx',
      requiredSubstrings: [
        'export function SpeciesShowFooter',
        'showSubmitLock.isSubmitting',
        '{showAnimalIds.length > 0 && (',
      ],
    },
    {
      filePath: 'src/components/SpeciesDashboardScreen.tsx',
      requiredSubstrings: [
        '<SpeciesShowFieldsGrid',
        '<SpeciesShowFooter',
        'p-5 overflow-y-auto space-y-4 text-xs flex-1',
      ],
    },
  ],
};
