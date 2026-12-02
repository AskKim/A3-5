/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-567, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_567: ImprovementProse = {
  summary:
    '`src/storage/__tests__/pwaUpdateRemainder.test.ts` (10 tests) covers the quiet half of the update manager through its exported functions. Precache purge: with no Cache Storage at all it reports zero, with caches present it deletes only the `workbox`/`precache` names and reports how many went (a `keeper-data` cache survives), and a failing cache list reports zero instead of throwing. The version gate: with no fetch implementation at all `fetchUpgradeGateDecision` resolves null and `checkForPwaUpdateNow` answers `unavailable`. Worker callbacks: `onOfflineReady` marks the app offline-ready, `onRegisteredSW` ignores a missing registration and one with nothing installing, and a focus event while the owner has marked the device offline never calls `registration.update`. The banner: a policy change reaches the mounted banner, `checkNow(true)` answers `unavailable` with no gate, and `applyUpdate()` resolves false when no waiting worker exists. Finally the forced swap: `attachControllerChangeReloadGuard` with no reload function uses the default path and reloads once. Measured on the same tree with the suite excluded and included (full `vitest run --coverage`, same exclusion set): `pwaUpdateManager.ts` moved from 88.23% statements / 84.96% branches / 80% functions / 91.01% lines with 22 uncovered (165/187) to 98.93 / 92.48 / 100 / 99.40 with 2 uncovered (185/187); the suite grew from 3357 to 3367 tests and whole-tree totals moved 82.95 / 71.17 / 74.86 / 84.96 to 82.99 / 71.19 / 74.93 / 84.99. No floor, threshold, include-list or exclusion was touched.',
  userIntent:
    'A stale build that keeps loading itself, an update check fired from a tab the owner marked offline, and a cache purge that must never touch keeper data are exactly the cases nobody sees when they work — so they need tests, not hope.',
  restorePlaybook: [
    'Drive the exported functions (`purgePrecacheCaches`, `checkForPwaUpdateNow`, `fetchUpgradeGateDecision`, `initPwaUpdater`, `attachControllerChangeReloadGuard`, `usePwaUpdateStatus`) and stub `caches`/`fetch` on the global object; never reach into the module state directly.',
    'Call `resetPwaUpdateManagerForTests()` and `resetConnectivityStateForTests()` in both beforeEach and afterEach — a manual-offline flag left behind turns the next `checkNow` into `offline`.',
    'Keep the `keeper-data` cache assertion: the purge exists to drop build output, and deleting the owner’s data cache would be the worst possible regression.',
    'Still dark after this slice: the “decision but no waiting registration” arm (300) and the missing-registration early return (360), both defensive branches.',
  ],
};
