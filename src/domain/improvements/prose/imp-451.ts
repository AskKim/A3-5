/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-451, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_451: ImprovementProse = {
  summary:
    'Ten cases join `capturedIdeasStore.test.ts` (two before, 12 now), taking `src/storage/capturedIdeasStore.ts` from 38.31/32.38/47.62/38.14 to 76.25/68.57/66.67/77.97. With `new IDBFactory()` stubbed as the global IndexedDB, each save lands a row in `pedigree_ideas_v1`, the rows come back newest first, and a load prefers the DB over a divergent localStorage copy; a stored list is sanitised on the way in, dropping an invalid row, a duplicate id and a non-object. A throwing `indexedDB.open` falls through to the OPFS mirror (built on the shared in-memory OPFS mock), and a blank mirror is not a list, so the localStorage copy behind it still loads. Save writes the mirror as pretty-printed JSON, and a fresh empty DB leaves that mirror as the only source. A memory `IStorageAdapter` stands in for the native bridge: it is read first, and save, delete and clear each write the new list through it, with clear writing `[]`; an adapter that throws on read falls through to the browser stores, and one that throws on write does not fail a save another store accepted. A save no store accepted rejects with the offline-storage sentence. A `QuotaExceededError` on the first pass is purged and retried — two write attempts, one entry — while a quota error that survives the retry is rethrown as itself, and the 500-entry cap refuses the next idea with the limit sentence.',
  userIntent:
    'Captured ideas are the one store where the user has typed something and not yet filed it, so losing them is invisible: nothing downstream re-derives them. The suite only ever proved the localStorage path, which meant the IndexedDB primary, the OPFS mirror and the iOS native-bridge copy — the three paths that exist precisely because browser storage gets evicted — had no test at all, and neither did the "we could not save this anywhere" branch.',
  restorePlaybook: [
    'Install `new IDBFactory()` from `fake-indexeddb` with `vi.stubGlobal("indexedDB", factory)` per test rather than importing `fake-indexeddb/auto`: the auto import makes every other case in the file think a database exists, which silently changes the fallback order the first describe asserts.',
    'Read rows back through the factory directly (`open("pedigree_ideas_v1", 1)` then `getAll()` on `captured_ideas`) and recreate the object store in `onupgradeneeded`, or the read opens a database the module has not created yet.',
    'Seed the OPFS mirror through `createInMemoryOpfsMock()` and `setOpfsRootResolverForTest`, then write the file with `getDirectoryHandle("ideas", { create: true })` and the handle\'s `createWritable()`; read it back from `mock.rootNode.dirs.get("ideas")?.files.get("captured-ideas.json")?.bytes`.',
    'Reset in `afterEach` with `configureCapturedIdeasBackingStore(null)`, `setOpfsRootResolverForTest(null)` and `resetOpfsProbesForTests()`: the module keeps the adapter in module scope, so a leaked adapter makes the next case read the wrong store.',
    'Force the "no store accepted it" branch by removing every store at once — `vi.stubGlobal("indexedDB", undefined)`, no OPFS resolver, and a localStorage whose `setItem` throws a plain `Error` (a quota error is rethrown instead, which is a different assertion).',
    'For the retry, make `setItem` throw a `QuotaExceededError` on its first call only and count calls; the wrapper retries the whole save once, so two attempts is the observable proof that the purge ran.',
  ],
};
