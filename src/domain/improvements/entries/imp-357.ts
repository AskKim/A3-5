/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Every SQLite Collection Is Saved and Read Back, Not Just Mapped.
 * PART 2 — FOR AI / DEVELOPERS: IMP-357. Every SQLite Collection Is Saved and Read Back, Not Just Mapped. Registered through
 * `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_357: ImprovementEntry = {
id: 'IMP-357',
    claimToken: 'e29a727d-594c-4d1b-bf62-953d37451993',
    title: 'Every SQLite Collection Is Saved and Read Back, Not Just Mapped',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'The browser SQLite file is the only copy of a breeder’s herd, and the adapter writes every table through its own SQL and row mapper. A column that stops being written, a batch writer that mislabels a row or a delete that leaves the row behind is invisible until a backup is opened, so each collection needs a real write-then-read round trip instead of a mock that agrees with itself.',
    summary:
      'Adds `webSqliteAdapterCollections.test.ts` (11 cases) running real sql.js in memory against a stubbed IndexedDB/locks layer. Each collection group saves one row through the single-row writer and one through the batch writer, reads the snapshot back and deletes through the single delete (plus the animal and task batch deletes), asserting the row is present and then gone: settings/species, animals and photos with data-URL hydration, breedings, tasks and care logs, cages, shows, feed lots with tag-photo hydration and allocations, ledger entries with receipt hydration, processing logs, project books, CRM clients, waitlist and reservations, wool, mileage, journal, and the judge clubs, assignments and expenses. `replaceSnapshot` is checked in one write, and `exportRawSqliteBytes` must produce a real file whose first five bytes are `SQLit`, inspect cleanly through `inspectRawSqliteBytes`, and import into a second adapter through `importRawSqliteBytes`. `webSqliteAdapter.ts` goes 44.66% to 62.81 statements, 43.57 branches, 56.22 functions, 67.06 lines. Storage rises 62.08/48.59/56.55/63.89 to 66.46/58.52/67.99/68.44, so the global floors move to 74/63/66/76 and storage to 65/57/66/67; totals are 75.12/64.66/67.39/77.03 over 1,947 tests in 220 files. The hooks floor set by IMP-356 holds, and domain, components and engine stay put. A settings round trip must reuse the id it loaded: `loadSnapshot` reads `workspace_settings LIMIT 1`, so saving an object with a new id appends a second row that the reader never returns.',
    files: [
      'src/storage/__tests__/webSqliteAdapterCollections.test.ts',
      'vitest.config.ts',
      'src/domain/improvements/entries/imp-357.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/__tests__/webSqliteAdapterCollections.test.ts',
        requiredSubstrings: [
          'round-trips animals, photos and both delete paths',
          'inspectRawSqliteBytes',
          'importRawSqliteBytes',
        ],
        rationale:
          'The photo/delete round trip and the raw-byte export-inspect-import path are the two places a regression would silently lose herd data.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: [
          "'src/hooks/**': { statements:",
          "'src/storage/**': { statements:",
          "'src/components/**': { statements:",
        ],
        rationale:
          'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet.',
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: ['export class WebSqliteAdapter', 'async importRawSqliteBytes'],
        rationale:
          'These are the class and the raw-import entry point the suite drives; a rename must fail the ledger gate rather than leave the tests pointing at nothing.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'Shape token, not a number: IMP-358 owns the current ceiling, so the next ratchet edits one place rather than history.',
      },
    ],
    restorePlaybook: [
      'Keep the sql.js database real: the stubbed IndexedDB layer only holds the bytes, so the SQL, row mappers and snapshot readers are what the assertions exercise.',
      'Read the settings row before saving and reuse its id; a fresh id appends a second `workspace_settings` row and `LIMIT 1` keeps returning the original.',
      'Assert the row after a load, not the value passed to the writer — the mappers normalise dates, photo payloads and defaults on the way back out.',
      'Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.',
    ],
};
