/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Herd Survives a SQLite That Will Not Start.
 * PART 2 — FOR AI / DEVELOPERS: IMP-352. The Herd Survives a SQLite That Will Not Start. Registered through
 * `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_352: ImprovementEntry = {
id: 'IMP-352',
    claimToken: '3a400ae0-8cfc-4887-a759-045ff00cba51',
    title: 'The Herd Survives a SQLite That Will Not Start',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/storage/__tests__/webSqliteAdapterJsonFallback.test.ts',
      'src/storage/__tests__/webSqliteAdapterCollections.test.ts',
      'src/storage/webSqliteAdapter.ts',
      'vitest.config.ts',
      'src/domain/improvements/entries/imp-352.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/__tests__/webSqliteAdapterJsonFallback.test.ts',
        requiredSubstrings: [
          'sql.js refused to initialise in this session',
          'Ephemeral In-Memory Store (Private/Restricted Mode)',
          'keeps the original photo bytes when a later save only carries the thumbnail',
        ],
        rationale:
          'The engine mock is what reaches the fallback at all, the engine name is what the About screen shows, and the photo merge is the one write that can silently destroy bytes the user cannot retype.',
      },
      {
        filePath: 'src/storage/__tests__/webSqliteAdapterCollections.test.ts',
        requiredSubstrings: [
          'pedigree graph queries',
          'terminates on a parent cycle and clamps an oversized depth to eight generations',
          'refuses to grow past the record cap',
        ],
        rationale:
          'A pedigree walk that loops on corrupt parent links or grows without a cap freezes the tab; these three cases are the guards, so renaming them must fail the ledger gate.',
      },
      {
        filePath: 'src/storage/webSqliteAdapter.ts',
        requiredSubstrings: [
          'else if (this.fallbackSnapshot) {',
          'const MAX_RECORDS = 512;',
        ],
        rationale:
          'Dropping the fallback branch turns every save in a session without SQLite into a no-op, and dropping the cap lets a wide pedigree request read the table forever.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'This entry pins the measured data-chunk ceiling; older entries carry the shape token, so the next ratchet edits one place rather than history.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/storage/**': { statements:", 'thresholds: {'],
        rationale:
          'Shape tokens, not numbers: this entry owns the current floors, so the next ratchet edits one place rather than history.',
      },
    ],
};
