/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-320, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_320: ImprovementProse = {
  summary: 'Moves the reload pair and its three effects into `src/hooks/workspaceStore/useSnapshotReload.ts`. `reloadFromAdapter` stays the slice-core `reloadFromAdapter` port, so the hook is built before `sliceCorePorts` and the returned callback is passed into it; `reloadFromAdapterSilently` is returned as well because `useEntityAdapters` takes it as a port. The selection re-validation is now three pure helpers (`retainIfPresent`, `reconcileActiveSpecies`, `reconcileReloadSelections`) instead of closures inside a setters block, so the rule that a deleted animal, chore or species must not stay selected is testable without rendering the hook. `useWorkspaceStore.ts` drops to 1,860 lines together with the idle slice (2,033 before the pair); the moved code is unchanged line for line, and the two older invariants that pinned `registerFreezeLifecycleListener` in the store are re-pointed at the slice file rather than dropped.',
  userIntent: 'Q7 is splitting the 200-key workspace store into one module per behaviour. Snapshot reload was the largest block left inside the hook: two reload paths, a cross-tab subscription, the prior-use sentinel and the freeze/visible trim, all interleaved with the slice port bundle they feed.',
  restorePlaybook: [
    'Keep the silent reload reading snapshot, outbox and conflicts in one `Promise.all`, and keep `clearPhotoCache` and both ancestor caches cleared before the new snapshot is published.',
    'Keep the selection re-validation after the snapshot is set, and keep it functional-update based — it must re-read the previous id, not a value captured at render time.',
    'Never move `reloadFromAdapter` out of the slice-core port bundle: every mutating slice calls it to refresh after a write.',
  ],
};
