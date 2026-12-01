/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-359, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_359: ImprovementProse = {
  summary: 'Adds `webSqliteAdapterEphemeral.test.ts` (8 cases) running the real adapter with IndexedDB stubbed away. `initialize` takes the ephemeral path, seeds the sample herd in memory, reports `isEphemeralMode()` and an epoch of 1 from the seed write, and offers no wipe or corruption context. Writes and deletes land for the session without a persistence step, `syncFromPersistedStorageIfStale()` resolves false, `replaceSnapshot` swaps the in-memory dataset in one write, an export still produces bytes starting with `SQLit` that inspect back with the saved animal, those bytes import into a second ephemeral adapter, empty and missing photo/feed/receipt lookups resolve empty, and two ephemeral adapters never see each other. `webSqliteAdapter.ts` goes 63.70% to 64.31 statements, 44.76 branches, 68.25 lines; storage rises 66.58/58.56/67.91/68.57 to 66.69/58.69/67.91/68.61 and totals to 75.37/64.80/67.56/77.28 over 1,971 tests in 222 files. No floor moves with this step: storage needs a later slice to cross 67 statements before its own floor can rise, and the hooks/global floors set by IMP-347 still hold. 405 adapter statements remain dark, mostly the disk-persistence and recovery clusters that this suite deliberately avoids.',
  userIntent: 'With IndexedDB blocked — Private Browsing, Lockdown Mode, a refused permission — the app must still open the herd and accept a record for this session. Every save and delete in the SQLite adapter has a persistence step that has to notice there is no disk, and the export button still has to produce a real file. A missed branch there turns a temporary session into a broken screen.',
  restorePlaybook: [
    'Stub `indexedDB` to undefined rather than deleting it: the adapter probes the global and jsdom keeps its own window reference.',
    'Assert the mode flag and the epoch together; the in-memory seed counts as the first write, so an epoch of 0 would mean the seed never happened.',
    'Keep the export assertion on the real `SQLit` header — a JSON fallback dressed up as a database is exactly the bug this guards.',
    'Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.',
  ],
};
