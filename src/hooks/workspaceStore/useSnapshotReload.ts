/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keeps the open barn in step with the database. There is a full reload, a
 * quiet reload when another tab saves, and the tidy-up that runs when the tab is hidden or shown:
 * full-size photos and ancestor lookups are dropped while hidden, and any write another tab made
 * meanwhile is picked up on the way back.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Snapshot reload slice (Q7), extracted from `useWorkspaceStore`.
 *
 * Three rules live here:
 * 1. The full reload (`reloadFromAdapter`) is the slice-core `reloadFromAdapter` port: every slice
 *    that mutates through the adapter reloads through this one function, so the store must build
 *    this hook before `sliceCorePorts` and pass the returned callback into it.
 * 2. The silent reload is the cross-tab and freeze-resume path. It re-reads the snapshot, outbox and
 *    conflicts in one `Promise.all`, drops photo and ancestor caches, rebuilds the revision index and
 *    then drops selections whose animal, chore or species no longer exists — never before, so a
 *    transient read cannot clear the user's place.
 * 3. Both reload paths are serialized through `enqueueStoreMutation` by their callers; nothing here
 *    writes to the adapter, so a reload can never race a save.
 *
 * The action bodies live in `snapshotReloadActions.ts`, the effects in
 * `useSnapshotReloadWatchers.ts`, and the pure selection helpers in `snapshotReloadSelections.ts`.
 */

import { useCallback, useRef } from 'react';
import type { SnapshotReloadDeps, SnapshotReload } from './snapshotReloadDeps';
import type { SnapshotWritePatch } from './snapshotWritePatch';
import {
  reloadFromAdapterAction,
  reloadFromAdapterSilentlyAction,
} from './snapshotReloadActions';
import { useSnapshotReloadWatchers } from './useSnapshotReloadWatchers';
import {
  reconcileActiveSpecies,
  reconcileReloadSelections,
  retainIfPresent,
  syncStaleAndReload,
} from './snapshotReloadActions';

export type { SnapshotReloadDeps, SnapshotReload } from './snapshotReloadDeps';
export {
  reconcileActiveSpecies,
  reconcileReloadSelections,
  retainIfPresent,
  syncStaleAndReload,
} from './snapshotReloadActions';

export function useSnapshotReload(deps: SnapshotReloadDeps): SnapshotReload {
  const { adapterRef, loadedPedigreeArchiveKeysRef, pedigreeAncestorCacheRef, refreshStorageStatus, refreshVaultAndColdStore, setSnapshot, snapshotRef } = deps;
  // The highest change epoch this workspace has heard about, and the highest one already reflected
  // in the open snapshot. A save that patches the snapshot itself clears its own change event so
  // the listener does not re-read the whole database a second and third time.
  // Read by the cross-tab subscription below, which must not re-subscribe when loading flips:
  // it subscribes once at mount so a factory wipe is heard even during the first load, and
  // ordinary commits are ignored until loading finishes.
  const latestDatabaseEpochRef = useRef(0);
  const lastAppliedDatabaseEpochRef = useRef(0);
  const epochRefs = { latestDatabaseEpochRef, lastAppliedDatabaseEpochRef };

  const reloadFromAdapter = useCallback(
    (patch?: SnapshotWritePatch) =>
      reloadFromAdapterAction(deps, epochRefs, patch),
    [
      adapterRef,
      loadedPedigreeArchiveKeysRef,
      pedigreeAncestorCacheRef,
      refreshStorageStatus,
      refreshVaultAndColdStore,
      setSnapshot,
      snapshotRef,
      deps.setActiveSpeciesName,
      deps.setHighlightedTaskId,
      deps.setPedigreeAnimalId,
      deps.setSelectedAnimalId,
    ]
  );

  const reloadFromAdapterSilently = useCallback(async () => {
    await reloadFromAdapterSilentlyAction(deps, epochRefs);
  }, [
    adapterRef,
    loadedPedigreeArchiveKeysRef,
    pedigreeAncestorCacheRef,
    deps.photoCacheRef,
    deps.rebuildMaxRevIndex,
    refreshStorageStatus,
    refreshVaultAndColdStore,
    deps.setActiveSpeciesName,
    deps.setHighlightedTaskId,
    deps.setPedigreeAnimalId,
    deps.setPedigreeGenerations,
    deps.setSelectedAnimalId,
    setSnapshot,
    deps.setSyncConflicts,
    deps.setSyncOperations,
    snapshotRef,
    deps.syncConflictsRef,
    deps.syncOperationsHydratedRef,
    deps.syncOperationsRef,
  ]);

  useSnapshotReloadWatchers(deps, epochRefs, reloadFromAdapterSilently);

  return { reloadFromAdapter, reloadFromAdapterSilently };
}
