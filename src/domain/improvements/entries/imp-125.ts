/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Rev-Keyed Memoised Species Selectors.
 * PART 2 — FOR AI / DEVELOPERS: IMP-125, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-125.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_125: ImprovementEntry = {
  id: 'IMP-125',
  title: 'Rev-Keyed Memoised Species Selectors',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/speciesSelectors.ts',
    'src/hooks/__tests__/speciesSelectors.test.ts',
    'src/hooks/useWorkspaceStore.ts',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/speciesSelectors.ts',
      requiredSubstrings: [
        'collectionRevKey',
        'memoizeByCollectionRev',
        'selectSpeciesAnimals',
        'selectSpeciesPhotoIndex',
      ],
      rationale:
        'The rev signature is what makes reuse safe; losing it either drops the memo or serves stale rows.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['selectSpeciesAnimals', 'selectSpeciesPhotoIndex'],
      forbiddenSubstrings: ['const animals = snapshot.animals'],
      rationale:
        'The store must read the memoised selectors; the inline derivation is what this item removed.',
    },
  ],
};
