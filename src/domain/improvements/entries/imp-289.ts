/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pedigree Lookup Is Its Own Slice.
 * PART 2 — FOR AI / DEVELOPERS: IMP-289, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-289.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_289: ImprovementEntry = {
  id: 'IMP-289',
  title: 'Pedigree Lookup Is Its Own Slice',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/workspaceStore/usePedigreeLookup.ts',
    'src/hooks/__tests__/pedigreeLookup.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['usePedigreeLookup({', 'Snapshot reload'],
      forbiddenSubstrings: ['const loadPedigreeNeighborhood = useCallback('],
    },
    {
      filePath: 'src/hooks/workspaceStore/usePedigreeLookup.ts',
      requiredSubstrings: [
        'loadPedigreeNeighborhoodAction',
        'checkPedigreeBranchesHaveAncestorsAction',
        'loadedArchiveKeysRef',
      ],
    },
    {
      filePath: 'src/hooks/__tests__/pedigreeLookup.test.ts',
      requiredSubstrings: ['loadPedigreeNeighborhoodAction', 'checkPedigreeBranchesHaveAncestorsAction'],
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: [
        '"chunkCount"',
        '"staticEdges"',
        '"largestChunkKiB"',
        '"precacheKiB"',
        '"maxKiB"',
        '"dataChunkKiB"',
      ],
    },
  ],
};
