/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Breeding Writes and the Task Save Leave the Store Function.
 * PART 2 — FOR AI / DEVELOPERS: IMP-280, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-280.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_280: ImprovementEntry = {
  id: 'IMP-280',
  title: 'Breeding Writes and the Task Save Leave the Store Function',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/useBreedingAndTasks.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/__tests__/breedingAndTasks.test.ts',
    'src/hooks/__tests__/slicePorts.test.ts',
    'src/hooks/workspaceStore/README.md',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'docs/code-spaghetti-audit.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useBreedingAndTasks.ts',
      requiredSubstrings: [
        'export async function saveTaskAction',
        'afterSave: async ({ row: task, prev, snapshot: currentSnapshot })',
        'export function downloadOfflineIcsForTasksAction',
      ],
      rationale:
        'The calendar hand-off only exists on a new dated chore; loosening that condition would re-offer every saved chore to the calendar, and the export path must stay one shared function.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['useBreedingAndTasks({'],
      forbiddenSubstrings: ['const saveTask = useCallback('],
      rationale:
        'A second inline task save would drop the calendar hand-off or the queue/revision/outbox order the controller guarantees.',
    },
  ],
};
