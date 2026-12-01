/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Silent Startup Repairs Reach The Disk.
 * PART 2 — FOR AI / DEVELOPERS: IMP-351. The Silent Startup Repairs Reach The Disk. Registered through
 * `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_351: ImprovementEntry = {
id: 'IMP-351',
    claimToken: '71f8a4ae-f7e8-4404-8f19-740feafa5faa',
    title: 'The Silent Startup Repairs Reach The Disk',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/hooks/__tests__/deferredMaintenanceEffects.test.tsx',
      'src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx',
      'vitest.config.ts',
      'src/domain/improvements/entries/imp-351.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/deferredMaintenanceEffects.test.tsx',
        requiredSubstrings: [
          'repairs a parent link that points at a missing animal and persists the repair',
          'prunes resolved sync conflicts past the window and keeps an open one',
          'swaps in another tab’s herd and falls back to a species that still exists',
        ],
        rationale:
          'These are the three silent failures: a repair that never reached the disk, a review log that never shrank, and a screen that stayed stale after another tab saved.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/hooks/**': { statements:"],
        rationale:
          'Shape token, not a number: this is the newest entry that raises a floor, so an older pin would break the next ratchet.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'This is the newest measurement; the next slice that moves the registry prose updates these numbers here and turns them back into shape tokens.',
      },
    ],
};
