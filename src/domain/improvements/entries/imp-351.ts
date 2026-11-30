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
    userIntent:
      'After the first screen paints the store keeps working on the herd: it repairs a parent link that points at an animal that is gone, trims old resolved sync conflicts, asks the browser for a permanent storage lock and reloads the herd when another tab saves. All of it is invisible, so a repair that only reached memory, a conflict log that never shrank or a stale screen after a second tab save would go unnoticed.',
    summary:
      'Adds `deferredMaintenanceEffects.test.tsx` (4 cases) mounting the real store on the in-memory adapter with `fake-indexeddb` behind the sync log: the deferred startup pass strips a `sireId` that names a missing animal and the repaired snapshot is what the adapter now holds; a resolved conflict older than the 30-day window is deleted from IndexedDB while an open one is kept and rendered; the persistent-storage verdict lands in `storageStatus` after boot; and a cross-tab commit swaps in the other tab’s herd, falls back to the species that still exists, and leaves `isLoading` false. Two boot-routing cases join `sqliteRestoreAndBootRouting.test.tsx`: an unknown species on a scanned-animal link still says the animal was not found, and a pinned landing species opens its dashboard instead of the home page. `useWorkspaceStore.ts` goes 69.88% to 72.43 statements, 56.50 branches, 65.47 functions, 74.16 lines. Hooks rise 79.32/64.59/73.79/81.08 to 79.91/65.19/74.19/81.71, so the hooks branches and functions floors move to 64/73 while statements and lines stay at 78/80; totals are 75.59/64.91/67.71/77.51 over 1,986 tests in 224 files. Storage, domain, components, engine and the global floor keep the values IMP-350 set. Three findings worth keeping: the health repair reads `snapshotRef`, so the adapter’s stored copy is what proves the repair was persisted; only conflicts with `resolved === true` expire, and the clock is `resolved_at` falling back to `detected_at`; and the cross-tab handler enqueues its reload through the mutation queue, so the snapshot swap lands after the handler has already returned.',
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
    restorePlaybook: [
      'Seed the conflict rows into `fake-indexeddb` through `saveSyncConflictInIdb` before mounting: the deferred pass only runs after the first paint, so rows written after boot are never read by it.',
      'Assert the adapter’s stored snapshot for a repair, not the rendered one — the store repairs `snapshotRef` and the UI copy would still look right if the write had been skipped.',
      'Fire the captured cross-tab handlers inside `act` and wait for the snapshot swap: the reload is queued, so the handler returning is not the reload finishing.',
      'Keep raising a floor only in the commit that adds the test which earned it, and leave an area floor alone when nothing in that area moved.',
    ],
};
