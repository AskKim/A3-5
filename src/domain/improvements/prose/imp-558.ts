/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-558, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_558: ImprovementProse = {
  summary:
    '`src/hooks/__tests__/startupHydrationRemainder.test.ts` (10 tests) covers the dark half of the boot path through `resolveStartupLanding` and the `useStartupHydration` hook the app mounts. Deep links: a scanned animal that no longer exists says so while still opening the named species herd, a linked pen and a linked chore each get their own sentence, and an unconfigured species gets the “on this device” wording. Crash recovery: an adapter whose `initialize` rejects with a rolling backup available opens the recovered workspace, routes to `home` and tells the owner the recovery source in the diagnostics sentence. Deferred tidy-up after first paint: an expired resolved conflict is pruned from the review log while the open one stays on screen, a refused persistent-storage probe leaves the storage status alone instead of blanking it, a negative weight is repaired and re-saved, a refused repair save keeps the repaired snapshot in memory and still finishes the boot, and unmounting before the timer fires touches no screen setter. Measured on the same tree with the suite excluded and included (full `vitest run --coverage`, same exclusion set): `useStartupHydration.ts` moved from 86.85% statements / 73.38% branches / 85.71% functions / 90.18% lines with 23 uncovered (152/175) to 95.42 / 84.67 / 90.47 / 98.77 with 8 uncovered (167/175); the suite grew from 3310 to 3337 tests and whole-tree totals moved 82.83 / 71.05 / 74.78 / 84.84 to 82.88 / 71.10 / 74.80 / 84.89. No floor, threshold, include-list or exclusion was touched.',
  userIntent:
    'A boot that recovers, a link that points at a deleted pen and a background repair all happen before the owner reads a word — so the sentences they see when something went wrong have to be exactly the ones this suite pins.',
  restorePlaybook: [
    'Drive the hook with `renderHook` and the deps object the workspace store passes — never call the private `runDeferredStartupProbes` directly.',
    'Keep the adapter a stub whose `initialize` resolves a real-shaped snapshot or rejects: that is the whole contract `loadStartupWorkspace` relies on.',
    'Assert the sentences (`setErrorMessage`, `setStatusMessage`) rather than that a setter was called: the wording is what the owner reads.',
    'Still dark after this slice: the wiped-recovery branch (421/425), the missing-snapshot and empty-repair early returns (335/349/354/356) and the conflict-retention no-expiry arm (300), plus the unmount-during-timer line — defensive early returns, not gaps this entry claims.',
  ],
};
