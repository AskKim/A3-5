/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One file now owns keeping the open barn in step with the database — the full
 * reload, the quiet reload when another tab saves, and the photo/ancestor trim when the tab is hidden.
 * PART 2 — FOR AI / DEVELOPERS: IMP-319. Registered through `./index.ts`; do not move it into a
 * `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_319: ImprovementEntry = {
  id: 'IMP-319',
  title: 'Snapshot Reload Earns Its Own Slice',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  userIntent:
    'Q7 is splitting the 200-key workspace store into one module per behaviour. Snapshot reload was the largest block left inside the hook: two reload paths, a cross-tab subscription, the prior-use sentinel and the freeze/visible trim, all interleaved with the slice port bundle they feed.',
  summary:
    'Moves the reload pair and its three effects into `src/hooks/workspaceStore/useSnapshotReload.ts`. `reloadFromAdapter` stays the slice-core `reloadFromAdapter` port, so the hook is built before `sliceCorePorts` and the returned callback is passed into it; `reloadFromAdapterSilently` is returned as well because `useEntityAdapters` takes it as a port. The selection re-validation is now three pure helpers (`retainIfPresent`, `reconcileActiveSpecies`, `reconcileReloadSelections`) instead of closures inside a setters block, so the rule that a deleted animal, chore or species must not stay selected is testable without rendering the hook. `useWorkspaceStore.ts` drops to 1,860 lines together with the idle slice (2,033 before the pair); the moved code is unchanged line for line, and the two older invariants that pinned `registerFreezeLifecycleListener` in the store are re-pointed at the slice file rather than dropped.',
  files: [
    'src/hooks/workspaceStore/useSnapshotReload.ts',
    'src/hooks/__tests__/snapshotReload.test.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/domain/improvements/registry-part-02.ts',
    'src/hooks/workspaceStore/README.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useSnapshotReload.ts',
      requiredSubstrings: [
        'export function useSnapshotReload',
        'reloadFromAdapterSilently',
        'reconcileReloadSelections',
      ],
      rationale:
        'Both reload paths must stay in this module: the cross-tab and freeze-resume effects call the silent one, and the slice-core port is the full one.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: [
        'const { reloadFromAdapter, reloadFromAdapterSilently } = useSnapshotReload({',
        'reloadFromAdapter,',
      ],
      rationale:
        'The hook must be built before `sliceCorePorts`; a later call would hand the slices a stale reload and the memo would capture an undefined port.',
    },
    {
      filePath: 'src/hooks/__tests__/snapshotReload.test.ts',
      requiredSubstrings: ['drops every selection whose record vanished in the reload'],
      rationale:
        'The reload is the only place a deleted record can empty the user selection; losing this case lets a deleted animal stay open on another device.',
    },
  ],
  restorePlaybook: [
    'Keep the silent reload reading snapshot, outbox and conflicts in one `Promise.all`, and keep `clearPhotoCache` and both ancestor caches cleared before the new snapshot is published.',
    'Keep the selection re-validation after the snapshot is set, and keep it functional-update based — it must re-read the previous id, not a value captured at render time.',
    'Never move `reloadFromAdapter` out of the slice-core port bundle: every mutating slice calls it to refresh after a write.',
  ],
};
