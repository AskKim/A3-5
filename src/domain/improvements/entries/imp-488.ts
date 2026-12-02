/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breeding checkoff on a chore row lives in its own file, and the row
 * renders and behaves exactly as before.
 * PART 2 — FOR AI / DEVELOPERS: IMP-488, the second slice of the `SpeciesDashboardScreen` row in
 * `handoff-component-decomposition` (IMP-487 was taken on main by another chat, so this slice moved
 * to the next free id). Allocated from `claims/IMP-488.json` (claimToken below). Registered through
 * the generated `./index.ts`; do not add a registry-0N.ts part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_488: ImprovementEntry = {
  id: 'IMP-488',
  claimToken: '54727b03-09b1-4180-b2ff-84c51d5df2b9',
  title: 'The Breeding Checkoff Stands On Its Own',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/speciesDashboard/TaskCheckoffTray.tsx',
    'src/components/README.md',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-488.json',
    'src/domain/improvements/entries/imp-488.ts',
    'src/domain/improvements/prose/imp-488.ts',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/speciesDashboard/TaskCheckoffTray.tsx',
      requiredSubstrings: [
        'export function TaskQuickCheckoff',
        'export function BirthCheckoffTray',
        'Palpated +',
        'Missed / False',
        'Save &amp; Complete',
      ],
    },
    {
      filePath: 'src/components/SpeciesDashboardScreen.tsx',
      requiredSubstrings: ['setActiveBirthCheckoffTaskId(null)'],
      },
      {
      filePath: 'src/components/SpeciesHubBlocks.tsx',
      requiredSubstrings: ['<TaskQuickCheckoff', '<BirthCheckoffTray', 'onSubmit={(e) => {'],
    },
    {
      filePath: 'src/components/__tests__/speciesDashboardHub.render.test.tsx',
      requiredSubstrings: ['Palpated +', 'Record ${species.birthEventLabel}', 'Save & Complete'],
    },
  ],
};
