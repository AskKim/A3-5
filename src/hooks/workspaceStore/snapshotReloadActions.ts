/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The two reload actions — a full reload from the database and a quiet reload after another tab saves.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The reload action bodies, split out of `useSnapshotReload.ts`. Both are plain async functions over
 * ports; the hook wraps them in `useCallback` with the original dependency lists and passes the
 * shared epoch refs in. They never write to the adapter, so a reload can never race a save.
 */
import type { MutableRefObject } from 'react';
import { requireAdapter } from '../../domain/models/helpers';
import { resolveOpeningPreviewGenerations } from '../../domain/pedigreeDepthRules';
import {
  loadAllSyncConflictsFromIdb,
  loadAllSyncOperationsFromIdb,
} from '../../storage/localSyncChannels';
import { clearPhotoCache } from './usePhotoCache';
import { isSameSpecies, type WorkspaceSnapshot } from '../../domain/models';
import type { ReloadSelections, SnapshotReloadDeps } from './snapshotReloadDeps';
import { applySnapshotWritePatch, type SnapshotWritePatch } from './snapshotWritePatch';
import { hydrateRecurringChoreDaysFromSettings } from '../../domain/recurringChoreBackup';

export interface SnapshotReloadEpochRefs {
  latestDatabaseEpochRef: MutableRefObject<number>;
  lastAppliedDatabaseEpochRef: MutableRefObject<number>;
}

type ReloadSelectionSetters = Pick<
  SnapshotReloadDeps,
  | 'setSelectedAnimalId'
  | 'setPedigreeAnimalId'
  | 'setHighlightedTaskId'
  | 'setActiveSpeciesName'
>;

export type ReloadFromAdapterDeps = Pick<
  SnapshotReloadDeps,
  | 'adapterRef'
  | 'snapshotRef'
  | 'pedigreeAncestorCacheRef'
  | 'loadedPedigreeArchiveKeysRef'
  | 'setSnapshot'
  | 'refreshStorageStatus'
  | 'refreshVaultAndColdStore'
> &
  ReloadSelectionSetters;

export async function reloadFromAdapterAction(
  deps: ReloadFromAdapterDeps,
  refs: SnapshotReloadEpochRefs,
  patch?: SnapshotWritePatch
): Promise<void> {
  const { snapshotRef } = deps;
  const current = snapshotRef.current;
  const fresh =
    patch && current
      ? applySnapshotWritePatch(current, patch)
      : await requireAdapter(deps.adapterRef).loadSnapshot({ lightweightPhotos: true });
  deps.pedigreeAncestorCacheRef.current.clear();
  deps.loadedPedigreeArchiveKeysRef.current.clear();
  snapshotRef.current = fresh;
  // The repeat rules for chores travel in settings, so put them back on this device after a load
  // or a restore. A device that already holds rules keeps its own intervals for the same tasks.
  hydrateRecurringChoreDaysFromSettings(fresh.settings.recurringChoreDays);
  deps.setSnapshot(fresh);
  reconcileReloadSelectionsIntoState(fresh, deps);
  refs.lastAppliedDatabaseEpochRef.current = refs.latestDatabaseEpochRef.current;
  void deps.refreshStorageStatus();
  void deps.refreshVaultAndColdStore();
}

export type ReloadSilentlyDeps = Pick<
  SnapshotReloadDeps,
  | 'adapterRef'
  | 'snapshotRef'
  | 'photoCacheRef'
  | 'pedigreeAncestorCacheRef'
  | 'loadedPedigreeArchiveKeysRef'
  | 'syncOperationsRef'
  | 'syncConflictsRef'
  | 'syncOperationsHydratedRef'
  | 'setSnapshot'
  | 'setPedigreeGenerations'
  | 'setSyncOperations'
  | 'setSyncConflicts'
  | 'setSelectedAnimalId'
  | 'setPedigreeAnimalId'
  | 'setHighlightedTaskId'
  | 'setActiveSpeciesName'
  | 'rebuildMaxRevIndex'
  | 'refreshStorageStatus'
  | 'refreshVaultAndColdStore'
>;

export async function reloadFromAdapterSilentlyAction(
  deps: ReloadSilentlyDeps,
  refs: SnapshotReloadEpochRefs
): Promise<void> {
  const { syncConflictsRef, syncOperationsRef } = deps;
  const adapter = deps.adapterRef.current;
  if (!adapter) return;
  const [fresh, freshOps, freshConflicts] = await Promise.all([
    adapter.loadSnapshot({ lightweightPhotos: true }),
    loadAllSyncOperationsFromIdb().catch(() => syncOperationsRef.current),
    loadAllSyncConflictsFromIdb().catch(() => syncConflictsRef.current),
  ]);
  clearPhotoCache(deps.photoCacheRef);
  deps.pedigreeAncestorCacheRef.current.clear();
  deps.loadedPedigreeArchiveKeysRef.current.clear();
  deps.snapshotRef.current = fresh;
  deps.setSnapshot(fresh);
  refs.lastAppliedDatabaseEpochRef.current = refs.latestDatabaseEpochRef.current;
  deps.setPedigreeGenerations(
    resolveOpeningPreviewGenerations(fresh.settings.pedigreePreviewGenerations)
  );
  deps.rebuildMaxRevIndex(freshOps);
  if (deps.syncOperationsHydratedRef.current) {
    syncOperationsRef.current = freshOps;
    deps.setSyncOperations(freshOps);
  }
  syncConflictsRef.current = freshConflicts;
  deps.setSyncConflicts(freshConflicts);

  reconcileReloadSelectionsIntoState(fresh, deps);

  void deps.refreshStorageStatus();
  void deps.refreshVaultAndColdStore();
}

/** A selection survives only while its record still exists; a deleted record must not stay open. */
export function retainIfPresent(id: string | null, ids: ReadonlySet<string>): string | null {
  return id && !ids.has(id) ? null : id;
}

/**
 * Keep the current species when the fresh snapshot still has it (matching ignores case and padding),
 * otherwise open the first profile, then the default species. A species deleted on another device
 * must not leave the herd screens filtered to nothing.
 */
export function reconcileActiveSpecies(fresh: WorkspaceSnapshot, prev: string): string {
  if (fresh.speciesProfiles.some((sp) => isSameSpecies(sp.name, prev))) {
    return prev;
  }
  return fresh.speciesProfiles[0]?.name || fresh.settings.defaultSpecies || prev;
}

/** Both the full reload used by restores and the silent reload validate all four selections here. */
function reconcileReloadSelectionsIntoState(
  fresh: WorkspaceSnapshot,
  setters: ReloadSelectionSetters
): void {
  const animalIds = new Set(fresh.animals.map((a) => a.id));
  const taskIds = new Set(fresh.tasks.map((t) => t.id));
  setters.setSelectedAnimalId((prev) => retainIfPresent(prev, animalIds));
  setters.setPedigreeAnimalId((prev) => retainIfPresent(prev, animalIds));
  setters.setHighlightedTaskId((prev) => retainIfPresent(prev, taskIds));
  setters.setActiveSpeciesName((prev) => reconcileActiveSpecies(fresh, prev));
}

export const SELECTION_CLEARED_NOTICE =
  'The previous selection is not in the restored data, so the selection was cleared.';

/** True when any of the four selections no longer fits the fresh dataset. */
export function selectionClearedAfterReload(
  fresh: WorkspaceSnapshot,
  previous: ReloadSelections
): boolean {
  const kept = reconcileReloadSelections(fresh, previous);
  return (
    kept.selectedAnimalId !== previous.selectedAnimalId ||
    kept.pedigreeAnimalId !== previous.pedigreeAnimalId ||
    kept.highlightedTaskId !== previous.highlightedTaskId ||
    kept.activeSpeciesName !== previous.activeSpeciesName
  );
}

/** All four re-validations in one pure step, for the tests and for readers of the rule. */
export function reconcileReloadSelections(
  fresh: WorkspaceSnapshot,
  current: ReloadSelections
): ReloadSelections {
  const animalIds = new Set(fresh.animals.map((a) => a.id));
  const taskIds = new Set(fresh.tasks.map((t) => t.id));
  return {
    selectedAnimalId: retainIfPresent(current.selectedAnimalId, animalIds),
    pedigreeAnimalId: retainIfPresent(current.pedigreeAnimalId, animalIds),
    highlightedTaskId: retainIfPresent(current.highlightedTaskId, taskIds),
    activeSpeciesName: reconcileActiveSpecies(fresh, current.activeSpeciesName),
  };
}

export async function syncStaleAndReload(
  adapter: { syncFromPersistedStorageIfStale?: () => Promise<boolean> },
  reload: () => Promise<void>
): Promise<void> {
  const sync = adapter.syncFromPersistedStorageIfStale;
  // A failed sync must stop the queued write: treating it as "nothing newer" lets a stale
  // snapshot overwrite the newer copy on disk.
  if (sync && (await sync.call(adapter))) await reload();
}
