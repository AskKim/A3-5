/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-125, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_125: ImprovementProse = {
  summary: 'Final milestone 5 item: `hooks/barnStore/speciesSelectors.ts` owns the twenty per-collection species selectors that used to be inline in `baseSpeciesData`, plus the photo index. Each is memoised by `memoizeByCollectionRev` on `collectionRevKey`, an FNV-1a signature over every row\'s `id`/`_rev`, so a write to one collection no longer re-filters or re-sorts the other nineteen, and an unchanged collection keeps the array identity the downstream memos compare. The cache is bounded at 64 entries; `resetSpeciesSelectorCache` clears it for tests. Sorting, filtering, task archived-animal exclusion and photo ordering are unchanged, and `useBarnStore` still returns all 200 keys.',
  userIntent: '`baseSpeciesData` re-filtered and re-sorted every collection whenever the snapshot object changed identity, which any settings or outbox write does, so an untouched collection paid a full localeCompare sort on every store write.',
  restorePlaybook: [
    'Keep every selector a pure function of one collection and the species name — the cache key assumes it.',
    'Bump the entity `_rev` on every write; a silent field edit would serve a stale list until the next revision.',
    'Call `resetSpeciesSelectorCache()` in a test that reuses ids and revisions with different content.',
  ],
};
