/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-321, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_321: ImprovementProse = {
  summary: 'Extracts the effect into `src/hooks/workspaceStore/useIdleMaintenance.ts` and gives its entry condition a name: `shouldRunIdleMaintenance` refuses to run while loading, before the first snapshot, during wiped-storage recovery, or on a browser without OPFS. The scheduler itself is unchanged — `requestIdleCallback` with a 3.5 s fallback, a re-schedule on the freeze coordinator\'s visible callback, `assertForegroundOrPause` before each phase, and `BackgroundPausedError` treated as a normal pause. The canary warning stays the only user-visible output, and the two invariants that pinned `runOpfsExportCanary` in the store now pin this module. The two slices together take the store from 2,033 to 1,860 lines.',
  userIntent: 'The same Q7 pass needs the last self-contained background effect out of `useWorkspaceStore`: the idle monthly OPFS backup and the export canary scheduler, which reach nothing else in the hook except the snapshot, the in-flight guard, the hydration helpers and the warning setter.',
  restorePlaybook: [
    'Keep the effect visibility-guarded on entry and after each phase: a hidden tab must not start or continue the backup.',
    'Keep `backgroundMaintenanceInFlightRef` as the single-flight guard shared with the store, and clear it in `finally` on every path.',
    'Never let the canary failure throw: a failed read-back sets `exportCanaryWarning` and continues.',
  ],
};
