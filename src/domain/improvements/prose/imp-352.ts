/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-352, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_352: ImprovementProse = {
  summary: 'Adds `webSqliteAdapterJsonFallback.test.ts` (7 cases) with `sql.js` mocked to refuse to initialise: the adapter boots its seeded herd on the JSON snapshot, reports the in-memory store by name, saves, batches and deletes animals, keeps the stored photo bytes when a later save only carries a thumbnail, treats an empty batch as a no-op, rehydrates dehydrated photos during a whole-snapshot replace, keeps species ordered by sort order and then name, and answers pedigree neighbourhood and parent-presence questions from the snapshot. Extends `webSqliteAdapterCollections.test.ts` with 6 cases for the SQL pedigree traversal: depth 0, deduped shared grandparents, dangling parents, a parent cycle that must terminate, the eight-generation clamp, the 512-animal cap with 64-row batching, and more than 64 candidate parents. `src/storage/webSqliteAdapter.ts` goes 794/1135 to 879/1135 statements (branch 457/755). Storage rises 68.43/60.03/69.30/70.39 to 69.72/61.49/71.17/71.53, so its floors move to 68/60/70/70 and the global statements floor to 75. Totals are 76.04/65.34/68.40/77.95 over 2,106 tests in 236 files. Two findings: the JSON fallback is reached by making the engine unloadable, not by hiding IndexedDB (that path still gets in-memory SQLite), and a metadata-only photo refresh must never blank `dataUrl`, which is exactly what `mergeFallbackPhoto` protects.',
  userIntent: 'Sometimes the SQLite engine itself will not start: a blocked WASM fetch, a truncated download, a machine too short of memory to compile the module. The app then keeps the whole workspace as a plain JSON snapshot, and nothing on screen says so. A write that went nowhere, a photo whose bytes a list refresh dropped, or a pedigree that came back empty would only surface later as lost work.',
  restorePlaybook: [
    'Mock the engine, not the browser: hiding IndexedDB still boots in-memory SQLite, so only a refusing sql.js reaches the JSON fallback.',
    'Assert what the user gets back (the photo bytes, the loaded snapshot, the pedigree answer), never an internal fallback field.',
    'Seed at least 513 animals for the record cap and 70 distinct parents for the chunking: the interesting branch only opens past those bounds.',
    'Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.',
  ],
};
