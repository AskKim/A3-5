/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Add Chore form lives in its own file, and the dashboard renders exactly
 * the same pixels as before.
 * PART 2 — FOR AI / DEVELOPERS: IMP-486, the first slice of the `SpeciesDashboardScreen` row in
 * `handoff-component-decomposition`; the task board, reminder and breeding panels remain open in
 * that row's remainder. Allocated from `claims/IMP-486.json` (claimToken below). Registered through
 * the generated `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_486: ImprovementEntry = {
  id: 'IMP-486',
  claimToken: 'd122e18f-9bb1-45bf-b81b-79ec1092cfd7',
  title: 'The Add Chore Form Stands On Its Own',
  category: 'workflow-polish',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/speciesDashboard/NewTaskForm.tsx',
    'src/components/README.md',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-486.json',
    'src/domain/improvements/entries/imp-486.ts',
    'src/domain/improvements/prose/imp-486.ts',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/speciesDashboard/NewTaskForm.tsx',
      requiredSubstrings: [
        'export function NewTaskForm',
        'export interface NewTaskFormProps',
        'Save Chore',
        'TASK_CATEGORIES',
        'TASK_PRIORITIES',
      ],
    },
    {
      filePath: 'src/components/SpeciesHubBlocks.tsx',
      requiredSubstrings: [
        '<NewTaskForm',
        'submitTask={submitTask}',
        'setTaskCategory={setTaskCategory}',
      ],
    },
    {
      filePath: 'src/components/__tests__/speciesDashboardHub.render.test.tsx',
      requiredSubstrings: [
        'Add Chore',
        'Save Chore',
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
