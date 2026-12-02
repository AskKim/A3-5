/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One Move Rule for Species Cards and Species-Hub Blocks.
 * PART 2 — FOR AI / DEVELOPERS: IMP-271, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-271.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_271: ImprovementEntry = {
  id: 'IMP-271',
  title: 'One Move Rule for Species Cards and Species-Hub Blocks',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/useSpeciesOrdering.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/__tests__/speciesOrdering.test.ts',
    'src/hooks/workspaceStore/README.md',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'docs/code-spaghetti-audit.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useSpeciesOrdering.ts',
      requiredSubstrings: [
        'export function moveItemInOrder',
        'reorderSpeciesCardsUnqueued',
        'moveSpeciesHubBlockAction',
      ],
      rationale:
        'One move rule only: `moveItemInOrder` is the only place the boundary math may live, and its no-op return stays `null` so a boundary move writes nothing.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['useSpeciesOrdering({'],
      forbiddenSubstrings: ['const moveSpeciesCard = useCallback('],
      rationale:
        'An inline card-mover again would bypass the shared boundary check that keeps no-op moves from writing.',
    },
  ],
};
