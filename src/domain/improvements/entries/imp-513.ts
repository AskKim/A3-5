/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The per-animal results rows in the show editor live in their own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-513, carved from the show editor panel body. Claim token below.
 */

import type { ImprovementEntry } from '../types';

export const IMP_513: ImprovementEntry = {
  id: 'IMP-513',
  claimToken: '22e07e47-1a4e-478b-9c98-c921f702028b',
  title: 'The Results Table Stands Alone',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/speciesDashboard/SpeciesShowResultsEditor.tsx',
    'src/components/README.md',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-513.json',
    'src/domain/improvements/entries/imp-513.ts',
    'src/domain/improvements/prose/imp-513.ts',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/speciesDashboard/SpeciesShowResultsEditor.tsx',
      requiredSubstrings: [
        'export function SpeciesShowResultsEditor',
        'Entered Animal Placements, Awards &amp; E-Leg Vault',
        'MAX_SHOW_ELEG_ATTACHMENTS_PER_RESULT',
      ],
    },
    {
      filePath: 'src/components/SpeciesDashboardScreen.tsx',
      requiredSubstrings: [
        '<SpeciesShowResultsEditor',
        'updateAnimalShowResult={updateAnimalShowResult}',
        'handleUploadELegFiles={handleUploadELegFiles}',
      ],
    },
    {
      filePath: 'src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx',
      requiredSubstrings: ['E-Leg'],
    },
  ],
};
