/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The heading row of the show editor dialog lives in its own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-511, the self-contained slice carved from the 654-line show
 * editor panel. Claim token below.
 */

import type { ImprovementEntry } from '../types';

export const IMP_511: ImprovementEntry = {
  id: 'IMP-511',
  claimToken: 'e05e806a-2722-4548-befa-a4acc71609e3',
  title: 'The Show Editor Header Stands Alone',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/speciesDashboard/SpeciesShowEditorHeader.tsx',
    'src/components/README.md',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-511.json',
    'src/domain/improvements/entries/imp-511.ts',
    'src/domain/improvements/prose/imp-511.ts',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/speciesDashboard/SpeciesShowEditorHeader.tsx',
      requiredSubstrings: [
        'export function SpeciesShowEditorHeader',
        'Close show editor',
        'compressed E-Leg certificates.',
      ],
    },
    {
      filePath: 'src/components/SpeciesDashboardScreen.tsx',
      requiredSubstrings: [
        '<SpeciesShowEditorHeader',
        'isSubmitting={showSubmitLock.isSubmitting}',
        'onClose={closeShowEditor}',
      ],
    },
    {
      filePath: 'src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx',
      requiredSubstrings: ['Add Show'],
    },
  ],
};
