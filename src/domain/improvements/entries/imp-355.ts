/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Flat Collections Are Tested Where They Normalise and Tombstone.
 * PART 2 — FOR AI / DEVELOPERS: IMP-355. The Flat Collections Are Tested Where They Normalise and Tombstone. Registered through
 * `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_355: ImprovementEntry = {
id: 'IMP-355',
    claimToken: 'b8c83093-8c76-4439-8f98-9a33de684b15',
    title: 'The Flat Collections Are Tested Where They Normalise and Tombstone',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/hooks/__tests__/collectionActions.test.tsx',
      'vitest.config.ts',
      'src/domain/improvements/entries/imp-355.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/collectionActions.test.tsx',
        requiredSubstrings: [
          'Saved waitlist entry #1 for Ada Lovelace.',
          'Saved reservation SA-0004 (Ada Lovelace).',
          'Added Master Task: Call about deposit',
        ],
        rationale:
          'These receipts prove the normalisers, the agreement numbering and the CRM task name are still asserted, not just the row shape.',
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
        filePath: 'src/hooks/workspaceStore/useCollectionActions.ts',
        requiredSubstrings: ['export function useCollectionActions', 'createCrmReminderTask'],
        rationale:
          'The suite drives these entry points; a rename that leaves the tests pointing at nothing must fail the ledger gate rather than pass silently.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'Shape token, not a number: IMP-356 owns the current ceiling, so the next ratchet edits one place rather than history.',
      },
    ],
};
