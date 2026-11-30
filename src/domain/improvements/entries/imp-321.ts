/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The idle housekeeping — the monthly vault backup and the read-back canary —
 * now lives in one small module with its own gate, instead of a 110-line effect inside the store.
 * PART 2 — FOR AI / DEVELOPERS: IMP-321. Registered through `./index.ts`; do not move it into a
 * `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_321: ImprovementEntry = {
  id: 'IMP-321',
  title: 'Idle Backup and Export Canary Leave the Store',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'The same Q7 pass needs the last self-contained background effect out of `useWorkspaceStore`: the idle monthly OPFS backup and the export canary scheduler, which reach nothing else in the hook except the snapshot, the in-flight guard, the hydration helpers and the warning setter.',
  summary:
    'Extracts the effect into `src/hooks/workspaceStore/useIdleMaintenance.ts` and gives its entry condition a name: `shouldRunIdleMaintenance` refuses to run while loading, before the first snapshot, during wiped-storage recovery, or on a browser without OPFS. The scheduler itself is unchanged — `requestIdleCallback` with a 3.5 s fallback, a re-schedule on the freeze coordinator\'s visible callback, `assertForegroundOrPause` before each phase, and `BackgroundPausedError` treated as a normal pause. The canary warning stays the only user-visible output, and the two invariants that pinned `runOpfsExportCanary` in the store now pin this module. The two slices together take the store from 2,033 to 1,860 lines.',
  files: [
    'src/hooks/workspaceStore/useIdleMaintenance.ts',
    'src/hooks/__tests__/idleMaintenance.test.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/domain/improvements/registry-part-02.ts',
    'src/hooks/workspaceStore/README.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useIdleMaintenance.ts',
      requiredSubstrings: [
        'export function useIdleMaintenance',
        "assertForegroundOrPause('Monthly OPFS Backup')",
        'shouldRunIdleMaintenance',
      ],
      rationale:
        'The pause checks before the backup and before the canary are what keep this effect from writing while the app is backgrounded on a phone.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: [
        'useIdleMaintenance({',
        'hasSnapshot: hasSnapshotReady',
      ],
      rationale:
        'The store owns the snapshot gate and the in-flight ref; the effect must be called with them rather than reading module state.',
    },
    {
      filePath: 'src/hooks/__tests__/idleMaintenance.test.ts',
      requiredSubstrings: ['never writes a backup while wiped storage is being recovered'],
      rationale:
        'Writing a monthly backup over a workspace that is being recovered from wiped storage is the one destructive outcome this gate exists to prevent.',
    },
  ],
  restorePlaybook: [
    'Keep the effect visibility-guarded on entry and after each phase: a hidden tab must not start or continue the backup.',
    'Keep `backgroundMaintenanceInFlightRef` as the single-flight guard shared with the store, and clear it in `finally` on every path.',
    'Never let the canary failure throw: a failed read-back sets `exportCanaryWarning` and continues.',
  ],
};
