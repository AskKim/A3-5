/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-555, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_555: ImprovementProse = {
  summary:
    'After IMP-552, `src/storage/webSqliteAdapter.ts` was 2,070 lines and most of what was left was sixty-odd `save*`/`delete*` methods, each a two-branch wrapper that writes through SQLite when a database is open and through the in-memory snapshot when it is not. That block — plus the `saveEntity`, `saveEntityBatch` and `deleteEntity` helpers it calls, `upsertFallbackList` and the three `mergeFallback*` photo/feed/receipt mergers — is now `src/storage/webSqliteEntityWrites.ts` (796 lines), an abstract base class. `WebSqliteAdapter` extends it and keeps the parts that need the adapter: `db`, `fallbackSnapshot`, `withLockedWrite` and everything that is not an entity write. Every method body, SQL string, lock reason, delete cascade and fallback sort is unchanged — the class declares the three members it needs abstract and inherits the rest. The adapter is 1,332 lines. Three scripted cases write the same fixtures through every delegate (the fallback snapshot path with a null database, the SQLite path over a fresh schema, and the delete cascades after it) and produce byte-identical output between a worktree pinned at 2671b85e and the new tree: 15,626 bytes over three JSON files (fallback snapshot 5,323 B, SHA-256 `9311a59e…`; database dump 5,282 B, `c4423210…`; post-cascade dump 5,021 B, `ec7ad124…`), SHA-256 `c774ea31…` over the concatenated outputs, with the clock frozen at 2026-01-15T12:00Z and `crypto.randomUUID` seeded, and nothing normalised. `webSqliteEntityWrites.test.ts` (8 tests) covers the module directly through a test subclass, and the 57-file storage suite passes unchanged.',
  userIntent:
    'Let someone change how one record type is written, or add another, without scrolling past sixty near-identical methods for the other forty record types.',
  restorePlaybook: [
    'The base class is state-free on purpose: it declares `db`, `fallbackSnapshot` and `withLockedWrite` abstract and holds no constructor state. Do not give it its own `db` — the adapter instance must stay the only owner.',
    'Order and reasons are behaviour: the lock reason string (`saveAnimal`, `deleteAnimalsBatch`, …) reaches the persistence log, so a rename is a log change even when the SQL is identical.',
    'The fallback branches keep their exact semantics: the batch empty-guard returns before locking, photo saves merge an existing `dataUrl` when the incoming one is empty, and `deleteAnimal`/`deleteAnimalsBatch` cascade to photos, care logs and wool harvests in both branches.',
    'Re-run the three-case comparison against 2671b85e before touching a writer or a cascade; the harness needs no normalisation, so any byte difference is a real behaviour change.',
  ],
};
