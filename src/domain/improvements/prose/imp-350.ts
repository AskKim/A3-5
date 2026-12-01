/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-350, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_350: ImprovementProse = {
  summary: 'Adds `webSqliteAdapterRecovery.test.ts` (9 cases) booting the real adapter on a fake IndexedDB store. A missing primary blob rebuilds a real SQLite file from the JSON mirror and leaves `SQLit` bytes on disk; a corrupted primary with a mirror recovers and sets the corruption notice; corruption with no mirror pauses auto-seed and reports `corrupted_sqlite` instead of returning a fresh sample herd as if nothing happened; `allowSeedFresh` seeds a working fallback and writes the mirror; an emptied store with prior-use evidence pauses with the `sentinel` reason; a second tab’s commit is reloaded by `syncFromPersistedStorageIfStale` (a repeat returns false), and a corrupted newer blob falls back to the JSON mirror; `resetConnection` reconnects to the persisted file and drops the mirror; `rebuildCleanDatabase` drops the herd, reseeds and leaves a loadable file. `webSqliteAdapter.ts` goes 64.31% to 69.60 statements, 49.27 branches, 57.91 functions, 74.12 lines. Storage rises 66.69/58.69/67.91/68.61 to 67.67/59.34/68.41/69.64, so its floor moves to 66/58/67/68; totals are 75.50/64.87/67.62/77.42 over 1,980 tests in 223 files. The global floor (74/63/66/76) and the hooks, domain, components and engine floors hold. Three findings worth keeping: the empty-store recovery branch only runs when animals and species profiles are both empty, so an “empty” fixture that keeps the default species never reaches the seed guard; the JSON mirror is written fire-and-forget and at most every 15 seconds, so a recovery test must seed the mirror directly or read the app’s own copy; and a corrupted primary stays on disk while the session runs from the mirror, which is exactly the state the next launch has to recover from.',
  userIntent: 'The browser SQLite file is the only copy of a breeder’s herd, and the ways it can go wrong all look the same on screen: a missing blob, a corrupted header, another tab’s newer write, or the browser having wiped the site’s storage. A silent empty herd or a stale screen looks like a working app right up until the breeder saves over the herd they still had.',
  restorePlaybook: [
    'Seed the mirror or the corrupt bytes directly in the fake IndexedDB map: the adapter’s own mirror write is fire-and-forget and rate-limited, so a test that races it is flaky for the wrong reason.',
    'Assert the reason on `getWipedRecoveryContext()` and the exact bytes left on disk, not just the returned snapshot — a shell returned without the context hides the pause from the recovery UI.',
    'For an “empty” store, clear the species profiles too: the recovery branch is guarded on animals and species being empty together, so the default fixture never reaches it.',
    'Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.',
  ],
};
