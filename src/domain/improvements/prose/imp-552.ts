/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-552, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_552: ImprovementProse = {
  summary:
    '`src/storage/webSqliteAdapter.ts` was 2,473 lines: 3,000-plus lines of `WebSqliteAdapter` methods wrapped around three regions that never touched adapter state. The lazy engine loader is `src/storage/webSqliteRuntime.ts` (64 lines): the `InitSqlJs`/`SqlJsInitConfig` types, both memoized import promises (still reset on failure so a transient chunk or WASM fetch error retries on the next storage call), `loadSqlJsRuntime`, `loadSqlWasmUrl` and `createSqlJsStatic`. The schema is `src/storage/webSqliteSchema.ts` (221 lines): `SQLITE_SCHEMA_VERSION = 10`, `SALVAGE_TABLE_NAMES`, the `ALTER TABLE ... ADD COLUMN` parser, `ALTER_STATEMENTS`, `SqliteSchemaAlterColumn`, `SQLITE_SCHEMA_ALTER_COLUMNS`, `applySchemaMigrations` (legacy renames, column adds, defaults and the `user_version` stamp, unchanged in order), `readSqliteUserVersion` and `assertDatabaseNotFromFuture`. The photo readers are `src/storage/webSqlitePhotoReads.ts` (241 lines): the six animal-gallery, feed-bag-tag and ledger-receipt data-URL readers, now taking `db` and `fallbackSnapshot` as parameters while the adapter keeps the cross-tab staleness check, the 200-id chunking and every SQL string. `webSqliteAdapter.ts` is 2,070 lines: the class, the three imports and the schema re-export block, so the hooks, tests and migration matrix that import `SQLITE_SCHEMA_VERSION`, `applySchemaMigrations` or `readSqliteUserVersion` from the adapter path keep working unchanged. Everything moved verbatim — same SQL text, same ALTER order, same sanitizer calls, same error messages. Two scripted cases (a fresh database through `applySchemaMigrations` with a second boot, and every photo reader over a seeded photo/feed/ledger table plus the fallback snapshot) produce byte-identical output between a worktree pinned at 51c3689f and the new tree: 9,482 bytes over two JSON files (schema 8,568 B, SHA-256 `1c34181b…`; photos 914 B, SHA-256 `468e55ed…`), SHA-256 `745e0ca7…` over the concatenated outputs, nothing normalised because the harness touches no clock and no uuid source. `webSqliteRuntime.test.ts` (2 tests), `webSqliteSchema.test.ts` (4 tests) and `webSqlitePhotoReads.test.ts` (5 tests) cover the three modules directly, and the 58-file storage suite (541 tests) passes unchanged.',
  userIntent:
    'Let someone change a migration column or a photo-read query without scrolling past an engine loader and six near-identical readers, with no change to a migrated database or a rendered photo.',
  restorePlaybook: [
    'The adapter is still the only owner of state: it keeps the staleness check (`syncFromPersistedStorageIfStale`) and passes `this.db` / `this.fallbackSnapshot` into the photo readers. Do not let `webSqlitePhotoReads.ts` import the adapter class — that turns the split back into one file and creates a cycle.',
    'Migration order is behaviour: `applySchemaMigrations` runs the legacy renames, then `ALTER_STATEMENTS`, then the version stamp. `SQLITE_SCHEMA_ALTER_COLUMNS` must stay in shipped order because the forward-only matrix walks it to rebuild old table shapes.',
    'The loader must stay dynamic: a static `import sql.js` or the WASM URL puts the vendor chunk back in the modulepreload graph (IMP-161). Both promises stay memoized and are nulled on failure.',
    'Re-run the two-case comparison against 51c3689f before touching a migration, a photo query or the sanitizer call; the harness needs no clock freeze or uuid seed, so any byte difference is a real behaviour change.',
  ],
};
