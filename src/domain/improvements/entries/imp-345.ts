/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Sync Orchestration Is Tested Where It Moves a Barn Between Devices.
 * PART 2 — FOR AI / DEVELOPERS: IMP-345. Sync Orchestration Is Tested Where It Moves a Barn Between Devices. Registered through
 * `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_345: ImprovementEntry = {
id: 'IMP-345',
    claimToken: '3c158fe8-71e1-461c-a96e-ddf65e97a24c',
    title: 'Sync Orchestration Is Tested Where It Moves a Barn Between Devices',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    userIntent:
      'LAN reconciliation, cloud app-folder sync, the verified pre-upgrade backup and the archive/restore actions are the paths a breeder trusts with the only copy of a herd. A merge that silently drops a peer edit, a background tick that surfaces an unhandled rejection or a backup that reports success without a download leaves the barn in a state nobody chose, so the orchestration slice needs its branches pinned.',
    summary:
      'Adds `syncOrchestration.test.ts` (17 cases) rendering `useSyncActions` directly, with the real `mergeDeltaOperations` and only the cloud, OPFS and file boundaries stubbed. P2P: no snapshot answers an empty summary without a toast, a clean peer edit writes the merged snapshot and records retention/max-rev/index/state with `LAN P2P merged 1 op(s) cleanly.`, a real due-date collision still applies the peer start date while logging one task conflict through `appendSyncConflictsToIdb`, and a refused write reports `reconcile LAN P2P outbox` and rethrows. Delta payload: the file is `delta_<deviceId>.json`, carries `pedigree-delta-v1` and only the exporting device’s operations. Cloud: manual sync toggles busy, reports 3 uploads across 2 tight-storage chunks and 1 pull, names the HTTP 403/507 pause, falls back to a skip reason, and a background tick neither toasts nor claims a rolling backup; the scheduler refuses a disabled, non-automatic or token-less state and fires the 1,800 ms timer when all three hold; reset-before-retry and warning acknowledgement publish the persisted states. Pre-upgrade backup: downloads the verified JSON, keeps the OPFS copy, mirrors the native vault, records the export and the verification flag and reports the animal count, returning null without a snapshot or on a failed download. Recovery: prune-warning dismissal, missing-archive notice, archive download, stub-clearing delete, and the last/latest-vault restore and clean-rebuild paths with their failures. `useSyncActions.ts` goes 61.80% to 93.56 statements, 75.45 branches, 88.57 functions, 94.29 lines. Hooks rise 75.11/60.75/70.94/76.76 to 76.90/62.47/72.02/78.64, so their floors move to 75/61/71/77; totals are 74.53/63.57/65.99/76.40 over 1,936 tests in 219 files. Global, domain, components, storage and engine floors stay put because no whole point was earned outside hooks.',
    files: [
      'src/hooks/__tests__/syncOrchestration.test.tsx',
      'vitest.config.ts',
      'src/domain/improvements/entries/imp-345.ts',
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
          'Shape token, not a number: IMP-346 owns the current ceiling, so the next ratchet edits one place rather than history.',
      },
    ],
    restorePlaybook: [
      'Keep `mergeDeltaOperations` real in these tests: the applied counts and conflict rows are the guarantee, and stubbing the merge would only test the stub.',
      'The background cloud tick must never toast or report an error; if a test needs to observe the failure, observe the returned result, not the UI setters.',
      '`buildDeltaFilePayload` is snake_case (`device_id`) and filters to the exporting device, so a peer-authored op in the fixture proves the filter rather than padding the count.',
      'Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.',
    ],
};
