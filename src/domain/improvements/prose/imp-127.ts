/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-127, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_127: ImprovementProse = {
  summary: 'Milestone 7 starts with `hooks/__tests__/barnStoreIntegration.test.tsx`, a jsdom render-level harness driving `useBarnStore` through `renderHook`, and `hooks/__tests__/support/memoryStorageAdapter.ts`, a typed in-memory `StorageAdapter` that upserts and deletes by method name, cascades animal deletes to photos and care logs, and returns a deep copy per `loadSnapshot` so the hook sees the browser\'s new-object-per-reload shape. All four loops are covered: a save through the store appearing in the derived species list, a JSON replace import serving the restored rows for the same ids and revisions (the IMP-126 guard, proven through the store rather than the selector alone), an OPFS archive offload that writes the bundle and reloads the stub-only barn, and a peer field collision that is logged then resolved through the store. The shared in-memory OPFS tree moved to `storage/__tests__/support/inMemoryOpfs.ts` so the storage tests and the harness use one mock. `jsdom`, `@testing-library/react`, its `@testing-library/dom` peer and `fake-indexeddb` are dev dependencies.',
  userIntent: 'Every store test so far was a pure-function test or a key snapshot, so the loops that actually break — a real React commit, a write through the adapter, a snapshot that comes back as a new object, derived selectors and their memo re-running, and a restore replacing the dataset underneath them — had no coverage at all.',
  restorePlaybook: [
    'Keep the adapter honest: every write must be visible to the next `loadSnapshot`, and the snapshot must come back as a new object.',
    'Enter a species route (`setRoute(\'herd\')`) before asserting derived lists; non-species routes return empty lists by design.',
    'Keep `fake-indexeddb/auto` imported before the store so the outbox and conflict log persist as they do in the browser.',
  ],
};
