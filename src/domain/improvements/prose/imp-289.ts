/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-289, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_289: ImprovementProse = {
  summary: '`usePedigreeLookup.ts` owns `loadPedigreeNeighborhood` (adapter recursion, snapshot breadth-first fallback, LRU parents, OPFS archive fill with one read per key per session) and `checkPedigreeBranchesHaveAncestors`. The cache refs stay in the store so a reload clears them; the functions are plain port-driven builders, and the existing store-level pedigree test still runs the real hook.',
  userIntent: 'Loading a pedigree walked three storage tiers inline in the store — the adapter recursion, the bounded LRU of ancestors and the OPFS archive bundles — and the same function also drove the branch-ancestor check. The archive-once-per-session rule was only provable through a mounted store.',
  restorePlaybook: [
    'Keep the adapter recursion first and the snapshot walk as its fallback; removing either breaks offline pedigrees.',
    'Keep the archive-key set in the store: reading the same OPFS bundle twice per session is the regression this slice exists to prevent.',
  ],
};
