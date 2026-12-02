/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A chore row's header and its action buttons live in their own file, and the
 * row renders and behaves exactly as before.
 * PART 2 — FOR AI / DEVELOPERS: IMP-491, the third slice of the `SpeciesDashboardScreen` row in
 * `handoff-component-decomposition`. Allocated from `claims/IMP-491.json` (claimToken below);
 * registered through the generated `./index.ts`, never a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_491: ImprovementEntry = {
  id: 'IMP-491',
  claimToken: '4a87ac02-3904-40f5-b881-eb4612a3d63a',
  title: 'A Chore Row Owns Its Header And Buttons',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/speciesDashboard/TaskRowChrome.tsx',
    'src/components/README.md',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-491.json',
    'src/domain/improvements/entries/imp-491.ts',
    'src/domain/improvements/prose/imp-491.ts',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/speciesDashboard/TaskRowChrome.tsx',
      requiredSubstrings: [
        'export function TaskRowHeader',
        'export function TaskRowActions',
        'Opened from calendar (dismiss)',
        'Add chore to system calendar (.ICS)',
        'Delete chore',
      ],
    },
    {
      filePath: 'src/components/SpeciesHubBlocks.tsx',
      requiredSubstrings: [
        '<TaskRowHeader',
        '<TaskRowActions',
        'onDismissHighlight={() => store.setHighlightedTaskId(null)}',
        'store.deleteTask(t.id)',
      ],
    },
    {
      filePath: 'src/components/__tests__/speciesDashboardHub.render.test.tsx',
      requiredSubstrings: [
        'Opened from calendar \\(dismiss\\)',
        'Delete chore',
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
