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
          'boots an empty workspace in memory and says the session is ephemeral',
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
};
