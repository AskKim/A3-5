/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Barn Store Decomposition Begins: Pure Policy Leaves First.
 * PART 2 — FOR AI / DEVELOPERS: IMP-090, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-090.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_090: ImprovementEntry = {
  id: 'IMP-090',
  title: 'Barn Store Decomposition Begins: Pure Policy Leaves First',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/workspaceStore/photoCacheBudget.ts',
    'src/hooks/__tests__/photoCacheBudget.test.ts',
    'src/hooks/useWorkspaceStore.ts',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/photoCacheBudget.ts',
      requiredSubstrings: ['export function getPhotoCacheBudgetForTier', 'export interface PhotoCacheBudget'],
      rationale:
        'The extracted slice must keep its public surface so the hook and any future slice share one policy.',
    },
    {
      filePath: 'src/hooks/workspaceStore/usePhotoCache.ts',
      requiredSubstrings: ["from './photoCacheBudget'"],
      rationale:
        'The photo-cache slice must consume the extracted budget policy rather than re-deriving cache sizes, which would let the two drift.',
    },
    {
      filePath: 'src/hooks/__tests__/photoCacheBudget.test.ts',
      requiredSubstrings: ['never shrinks as the tier rises', 'non-finite tiers'],
      rationale:
        'The slice keeps the guard rails that made it safe to move: monotonic sizing and the preserved non-finite behaviour.',
    },
  ],
};
