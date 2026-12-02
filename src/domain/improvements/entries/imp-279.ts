/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Entity Adapters and Their CRUD Calls Leave the Store Function.
 * PART 2 — FOR AI / DEVELOPERS: IMP-279, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-279.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_279: ImprovementEntry = {
  id: 'IMP-279',
  title: 'Entity Adapters and Their CRUD Calls Leave the Store Function',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/useEntityAdapters.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/__tests__/entityAdapters.test.ts',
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
      filePath: 'src/hooks/workspaceStore/useEntityAdapters.ts',
      requiredSubstrings: [
        'export async function ignoreAnimalConflictsAction',
        'export async function restoreAnimalConflictAlertAction',
        'export async function assignAnimalToCageAction',
      ],
      forbiddenSubstrings: ["from '../../hooks/useWorkspaceStore'"],
      rationale:
        'The conflict and location writes must stay plain port-driven functions that never import the store they were split out of, or the test path and the store path drift apart again.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['useEntityAdapters({'],
      forbiddenSubstrings: ['const ignoreAnimalConflicts = useCallback('],
      rationale:
        'A second inline conflict handler would write the animal without the summary recomputation the slice owns.',
    },
  ],
};
