/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Private Browsing Keeps Working Instead of Failing Every Save.
 * PART 2 — FOR AI / DEVELOPERS: IMP-359. Private Browsing Keeps Working Instead of Failing Every Save. Registered through
 * `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_359: ImprovementEntry = {
id: 'IMP-359',
    claimToken: '4e269232-6a84-4b5a-92c5-f9dcad0ab1ea',
    title: 'Private Browsing Keeps Working Instead of Failing Every Save',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'With IndexedDB blocked — Private Browsing, Lockdown Mode, a refused permission — the app must still open the herd and accept a record for this session. Every save and delete in the SQLite adapter has a persistence step that has to notice there is no disk, and the export button still has to produce a real file. A missed branch there turns a temporary session into a broken screen.',
    summary:
      'Adds `webSqliteAdapterEphemeral.test.ts` (8 cases) running the real adapter with IndexedDB stubbed away. `initialize` takes the ephemeral path, seeds the sample herd in memory, reports `isEphemeralMode()` and an epoch of 1 from the seed write, and offers no wipe or corruption context. Writes and deletes land for the session without a persistence step, `syncFromPersistedStorageIfStale()` resolves false, `replaceSnapshot` swaps the in-memory dataset in one write, an export still produces bytes starting with `SQLit` that inspect back with the saved animal, those bytes import into a second ephemeral adapter, empty and missing photo/feed/receipt lookups resolve empty, and two ephemeral adapters never see each other. `webSqliteAdapter.ts` goes 63.70% to 64.31 statements, 44.76 branches, 68.25 lines; storage rises 66.58/58.56/67.91/68.57 to 66.69/58.69/67.91/68.61 and totals to 75.37/64.80/67.56/77.28 over 1,971 tests in 222 files. No floor moves with this step: storage needs a later slice to cross 67 statements before its own floor can rise, and the hooks/global floors set by IMP-347 still hold. 405 adapter statements remain dark, mostly the disk-persistence and recovery clusters that this suite deliberately avoids.',
    files: [
      'src/storage/__tests__/webSqliteAdapterEphemeral.test.ts',
      'vitest.config.ts',
      'src/domain/improvements/entries/imp-359.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/__tests__/webSqliteAdapterEphemeral.test.ts',
        requiredSubstrings: [
          'boots the sample herd in memory and says the session is ephemeral',
          'still exports a real SQLite file from memory',
          'imports raw SQLite bytes into a second ephemeral tab',
        ],
        rationale:
          'Mode detection, a usable export and a working restore are the three promises Private Browsing makes to a breeder.',
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: ['isEphemeralMode()', 'ephemeralMode = true'],
        rationale:
          'The suite exists to pin the ephemeral branch; if the flag or its setter disappears the tests would silently exercise the disk path instead.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/storage/**': { statements:", "'src/hooks/**': { statements:"],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'Shape token, not a number: IMP-349 owns the current ceiling, so the next ratchet edits one place rather than history.',
      },
    ],
    restorePlaybook: [
      'Stub `indexedDB` to undefined rather than deleting it: the adapter probes the global and jsdom keeps its own window reference.',
      'Assert the mode flag and the epoch together; the in-memory seed counts as the first write, so an epoch of 0 would mean the seed never happened.',
      'Keep the export assertion on the real `SQLit` header — a JSON fallback dressed up as a database is exactly the bug this guards.',
      'Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.',
    ],
};
