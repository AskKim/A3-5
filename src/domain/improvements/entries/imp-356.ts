/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Sync Orchestration Is Tested Where It Moves a Barn Between Devices.
 * PART 2 — FOR AI / DEVELOPERS: IMP-356. Sync Orchestration Is Tested Where It Moves a Barn Between Devices. Registered through
 * `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_356: ImprovementEntry = {
id: 'IMP-356',
    claimToken: '16ccb711-a397-48c9-9834-697060314adb',
    title: 'Sync Orchestration Is Tested Where It Moves a Barn Between Devices',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/hooks/__tests__/syncOrchestration.test.tsx',
      'vitest.config.ts',
      'src/domain/improvements/entries/imp-356.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/syncOrchestration.test.tsx',
        requiredSubstrings: [
          'LAN P2P merged 1 op(s) cleanly.',
          'Verified Pre-Upgrade Safety Backup saved (1 animals',
          'Deleted archive bundle from OPFS /archives.',
        ],
        rationale:
          'These receipts prove the peer merge, the verified backup and the archive cleanup are still asserted instead of only their returned values.',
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
        filePath: 'src/hooks/workspaceStore/useSyncActions.ts',
        requiredSubstrings: ['export function useSyncActions', 'reconcileP2pOutboxOps'],
        rationale:
          'The suite drives these entry points; a rename that leaves the tests pointing at nothing must fail the ledger gate rather than pass silently.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'Shape token, not a number: IMP-357 owns the current ceiling, so the next ratchet edits one place rather than history.',
      },
    ],
};
