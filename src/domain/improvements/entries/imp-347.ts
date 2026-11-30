/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A SQLite Backup Can Never Be Empty, and a Scanned Link Lands Right.
 * PART 2 — FOR AI / DEVELOPERS: IMP-347. A SQLite Backup Can Never Be Empty, and a Scanned Link Lands Right. Registered through
 * `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_347: ImprovementEntry = {
id: 'IMP-347',
    claimToken: 'd50b993f-13cd-4b9d-9f3a-62f6b4217022',
    title: 'A SQLite Backup Can Never Be Empty, and a Scanned Link Lands Right',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'Two silent failures sit in the store. An export can serialise before the last writes land and hand back a database with no animals, which a breeder then trusts as their backup. A restore can accept the file yet keep the herd already on screen, or a QR code or back button can open the wrong screen, and nobody finds out until the data they expected is missing.',
    summary:
      'Adds `sqliteRestoreAndBootRouting.test.tsx` (16 cases) mounting the real store on the in-memory adapter. Export returns the bytes only after the inspector confirms the serialized database still holds the loaded animals, and refuses with the blocked-empty message otherwise; inspection rejects when the engine cannot inspect and otherwise describes the incoming file against the herd on screen; import saves a pre-import safety snapshot, swaps the herd, clears another device’s backup reminder marker through `saveSettings`, reports the animal and photo counts, and a thrown import keeps the old herd and surfaces the error. Boot honours animal, cage, task and route-only deep links (with the corrective URL clean-up), notices a scanned animal that no longer exists, steps back on popstate, reloads from the adapter on a cross-tab commit and drops the selection whose animal vanished, and surfaces wiped-storage and corruption notices. `useWorkspaceStore.ts` goes 66.7% to 69.88 statements, 53.87 branches, 63.09 functions, 71.50 lines. Hooks rise 76.90/62.47/72.02/78.64 to 79.32/64.59/73.79/81.08, so the hooks floor moves to 78/63/72/80; totals are 75.34/64.78/67.57/77.25 over 1,963 tests in 221 files, and global and storage keep the floors IMP-346 set. The in-memory adapter declared `seed`, `read` and `writes` but never implemented them, so a silent reload could not have been observed; all three now behave as documented.',
    files: [
      'src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx',
      'src/hooks/__tests__/support/memoryStorageAdapter.ts',
      'vitest.config.ts',
      'src/domain/improvements/entries/imp-347.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/sqliteRestoreAndBootRouting.test.tsx',
        requiredSubstrings: [
          'swaps in the imported herd, clears backup markers',
          'reloads from the adapter when another tab commits',
          'opens the scanned animal profile from a QR deep link',
        ],
        rationale:
          'These are the three silent failures: an untrusted backup, a restore that did not take, and a scan that landed on the wrong screen.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useBackupFileTransfers.ts',
        requiredSubstrings: [
          'const exportSqliteBytes = useCallback',
          'const importSqliteBytes = useCallback',
        ],
        rationale:
          'The suite drives these exact seams; a rename must fail the ledger gate instead of leaving the tests pointing at nothing.',
      },
      {
        filePath: 'src/hooks/workspaceStore/useSnapshotReload.ts',
        requiredSubstrings: ['subscribeCrossTabDbCommits'],
        rationale:
          'The store still subscribes to cross-tab commits and the suite drives that subscription, so a rename must fail the ledger gate.',
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: [
          "'src/hooks/**': { statements:",
          "'src/storage/**': { statements:",
        ],
        rationale:
          'Shape tokens, not numbers: IMP-346 owns the current floors, so an older pin would break the next ratchet.',
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ["\"dataChunkKiB\":"],
        rationale:
          'Shape token, not a number: IMP-348 owns the current ceiling, so the next ratchet edits one place rather than history.',
      },
    ],
    restorePlaybook: [
      'Keep the store mounting for real: only the raw byte boundary is stubbed, so the safety backup, settings clean-up and selection pruning run as shipped.',
      'Assert the message a breeder sees, not an internal flag — a silently swallowed restore failure is exactly the bug this slice exists to catch.',
      'Set the deep link with history.replaceState before mounting; the store reads location.search once during boot and then cleans the query away.',
      'Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.',
    ],
};
