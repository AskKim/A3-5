/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The show editor's medication-withdrawal warning lives in its own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-512, carved from the show editor panel body. Claim token below.
 */

import type { ImprovementEntry } from '../types';

export const IMP_512: ImprovementEntry = {
  id: 'IMP-512',
  claimToken: '77e44c93-a723-4c9b-8895-6fbc8ae2a865',
  title: 'The Show Withdrawal Warning Stands Alone',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/speciesDashboard/SpeciesShowWithdrawalWarning.tsx',
    'src/components/README.md',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-512.json',
    'src/domain/improvements/entries/imp-512.ts',
    'src/domain/improvements/prose/imp-512.ts',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/speciesDashboard/SpeciesShowWithdrawalWarning.tsx',
      requiredSubstrings: [
        'export function SpeciesShowWithdrawalWarning',
        'Medication Withdrawal Overlaps Show Date',
        "'Save Show Anyway'",
      ],
    },
    {
      filePath: 'src/components/SpeciesDashboardScreen.tsx',
      requiredSubstrings: [
        '<SpeciesShowWithdrawalWarning',
        'warning={pendingShowWithdrawalWarning}',
        'onSaveAnyway={() => void executeSaveShow()}',
      ],
    },
    {
      filePath: 'src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx',
      requiredSubstrings: ['Medication Withdrawal Overlaps'],
    },
  ],
};
