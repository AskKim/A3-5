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
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: [
          "'src/hooks/**': { statements:",
          "'src/storage/**': { statements:",
          "'src/components/**': { statements:",
        ],
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: ['export class WebSqliteAdapter', 'async importRawSqliteBytes'],
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
      },
    ],
};
