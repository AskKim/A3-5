/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Herd Survives a SQLite That Will Not Start.
 * PART 2 — FOR AI / DEVELOPERS: IMP-352. The Herd Survives a SQLite That Will Not Start. Registered through
 * `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_352: ImprovementEntry = {
id: 'IMP-352',
    claimToken: '3a400ae0-8cfc-4887-a759-045ff00cba51',
    title: 'The Herd Survives a SQLite That Will Not Start',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'Sometimes the SQLite engine itself will not start: a blocked WASM fetch, a truncated download, a machine too short of memory to compile the module. The app then keeps the whole workspace as a plain JSON snapshot, and nothing on screen says so. A write that went nowhere, a photo whose bytes a list refresh dropped, or a pedigree that came back empty would only surface later as lost work.',
    summary:
      'Adds `webSqliteAdapterJsonFallback.test.ts` (7 cases) with `sql.js` mocked to refuse to initialise: the adapter boots its seeded herd on the JSON snapshot, reports the in-memory store by name, saves, batches and deletes animals, keeps the stored photo bytes when a later save only carries a thumbnail, treats an empty batch as a no-op, rehydrates dehydrated photos during a whole-snapshot replace, keeps species ordered by sort order and then name, and answers pedigree neighbourhood and parent-presence questions from the snapshot. Extends `webSqliteAdapterCollections.test.ts` with 6 cases for the SQL pedigree traversal: depth 0, deduped shared grandparents, dangling parents, a parent cycle that must terminate, the eight-generation clamp, the 512-animal cap with 64-row batching, and more than 64 candidate parents. `src/storage/webSqliteAdapter.ts` goes 794/1135 to 879/1135 statements (branch 457/755). Storage rises 68.43/60.03/69.30/70.39 to 69.72/61.49/71.17/71.53, so its floors move to 68/60/70/70 and the global statements floor to 75. Totals are 76.04/65.34/68.40/77.95 over 2,106 tests in 236 files. Two findings: the JSON fallback is reached by making the engine unloadable, not by hiding IndexedDB (that path still gets in-memory SQLite), and a metadata-only photo refresh must never blank `dataUrl`, which is exactly what `mergeFallbackPhoto` protects.',
    files: [
      'src/storage/__tests__/webSqliteAdapterJsonFallback.test.ts',
      'src/storage/__tests__/webSqliteAdapterCollections.test.ts',
      'src/storage/webSqliteAdapter.ts',
      'vitest.config.ts',
      'src/domain/improvements/entries/imp-352.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/__tests__/webSqliteAdapterJsonFallback.test.ts',
        requiredSubstrings: [
          'sql.js refused to initialise in this session',
          'Ephemeral In-Memory Store (Private/Restricted Mode)',
          'keeps the original photo bytes when a later save only carries the thumbnail',
        ],
        rationale:
          'The engine mock is what reaches the fallback at all, the engine name is what the About screen shows, and the photo merge is the one write that can silently destroy bytes the user cannot retype.',
      },
      {
        filePath: 'src/storage/__tests__/webSqliteAdapterCollections.test.ts',
        requiredSubstrings: [
          'pedigree graph queries',
          'terminates on a parent cycle and clamps an oversized depth to eight generations',
          'refuses to grow past the record cap',
        ],
        rationale:
          'A pedigree walk that loops on corrupt parent links or grows without a cap freezes the tab; these three cases are the guards, so renaming them must fail the ledger gate.',
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: [
          'else if (this.fallbackSnapshot) {',
          'const MAX_RECORDS = 512;',
        ],
        rationale:
          'Dropping the fallback branch turns every save in a session without SQLite into a no-op, and dropping the cap lets a wide pedigree request read the table forever.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'This entry pins the measured data-chunk ceiling; older entries carry the shape token, so the next ratchet edits one place rather than history.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/storage/**': { statements:", 'thresholds: {'],
        rationale:
          'Shape tokens, not numbers: this entry owns the current floors, so the next ratchet edits one place rather than history.',
      },
    ],
    restorePlaybook: [
      'Mock the engine, not the browser: hiding IndexedDB still boots in-memory SQLite, so only a refusing sql.js reaches the JSON fallback.',
      'Assert what the user gets back (the photo bytes, the loaded snapshot, the pedigree answer), never an internal fallback field.',
      'Seed at least 513 animals for the record cap and 70 distinct parents for the chunking: the interesting branch only opens past those bounds.',
      'Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.',
    ],
};
