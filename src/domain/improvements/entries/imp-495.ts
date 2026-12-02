/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal chips inside a cage row live in their own file, and the Cages &
 * Pens list renders and behaves exactly as before.
 * PART 2 — FOR AI / DEVELOPERS: IMP-495, the self-contained slice carved from the cages board/list
 * body (IMP-494 was taken on main by another chat). Allocated from `claims/IMP-495.json`
 * (claimToken below); registered through the generated `./index.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_495: ImprovementEntry = {
  id: 'IMP-495',
  claimToken: '24d3dde4-98dd-4bdd-9e5b-419ac45b0f50',
  title: 'The Cage Occupant Chips Stand Alone',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/speciesDashboard/CageOccupantChips.tsx',
    'src/components/README.md',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-495.json',
    'src/domain/improvements/entries/imp-495.ts',
    'src/domain/improvements/prose/imp-495.ts',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/speciesDashboard/CageOccupantChips.tsx',
      requiredSubstrings: [
        'export function CageOccupantChips',
        'Remove ${occ.name} from ${cageLabel}',
        'disabled={unassignBusy}',
      ],
    },
    {
      // The mount moved into the extracted list body, so the token check follows it there; keeping
      // the screen path here would have made the entry red while the chips were still mounted.
      filePath: 'src/components/speciesDashboard/SpeciesCagesList.tsx',
      requiredSubstrings: [
        '<CageOccupantChips',
        'onUnassign={handleUnassignFromCage}',
        'isUnassignBusy={(animalId) =>',
      ],
    },
    {
      filePath: 'src/components/__tests__/speciesDashboardCageAndShow.render.test.tsx',
      requiredSubstrings: ['Housing view mode'],
    },
  ],
};
