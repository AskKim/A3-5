/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A Wiped or Corrupted Herd Comes Back Instead of Vanishing.
 * PART 2 — FOR AI / DEVELOPERS: IMP-350. A Wiped or Corrupted Herd Comes Back Instead of Vanishing. Registered through
 * `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_350: ImprovementEntry = {
id: 'IMP-350',
    claimToken: 'a42469ad-c8ea-4d1f-8891-88bbfc20267d',
    title: 'A Wiped or Corrupted Herd Comes Back Instead of Vanishing',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/storage/__tests__/webSqliteAdapterRecovery.test.ts',
      'vitest.config.ts',
      'src/domain/improvements/entries/imp-350.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/__tests__/webSqliteAdapterRecovery.test.ts',
        requiredSubstrings: [
          'rebuilds a real SQLite file from the JSON mirror',
          'pauses auto-seed on a corrupt file with no mirror',
          'rebuildCleanDatabase drops the herd and leaves an empty, loadable workspace',
        ],
        rationale:
          'These are the three silent failures: a herd that never came back, a seed that overwrote the last copy, and a reset that left an unreadable file.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/storage/**': { statements:"],
        rationale:
          'Shape token, not a number: this is the newest entry that raises a floor, so an older pin would break the next ratchet.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'Shape token, not a number: IMP-351 owns the current ceiling, so the next ratchet edits one place rather than history.',
      },
    ],
};
