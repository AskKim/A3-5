/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Actions that finish Getting Started, clear the workspace and hold the
 * shared purge helpers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The offline-capable species-data actions and purge helpers stay in this module. Sample-only
 * actions (which already need the lazy `sample-tools` chunk) live in `speciesSampleActionUnits.ts`.
 */
import { animalEditorDraftKey, clearFormDraft, requireAdapter } from '../../domain/models/helpers';
import {
  isSameSpecies,
  type SpeciesProfile,
  type WorkspaceSettings,
  type WorkspaceSnapshot,
} from '../../domain/models';
import { UI_YIELD_MS } from '@utils/timingConstants';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { localSaveNotice } from '../../app/localSaveNotice';
import { isStorageFullError } from '@engine/storage/storageWatch';
import { loadOnboarding, loadSampleData, loadSyncAndExports, runMutation } from './slicePorts';
import type { GettingStartedChoice, GettingStartedSaveOutcome, SpeciesDataActionsDeps } from './speciesDataTypes';
import type { WorkspaceRoute } from './workspaceRoutes';
import { hasNonTestingWorkspaceData } from '../../domain/backupStatus';
import {
  diffSnapshotsToSyncOperations,
  type SyncConflictEntry,
  type SyncOperation,
} from '../../domain/syncOutbox';
import {
  deleteSyncConflictsFromIdb,
  loadAllSyncConflictsFromIdb,
  loadAllSyncOperationsFromIdb,
  replaceSyncOperationsInIdb,
} from '../../storage/localSyncChannels';
import { clearPhotoCache, forgetPhoto } from './usePhotoCache';

type SampleBundle = NonNullable<
  ReturnType<Awaited<ReturnType<typeof loadSampleData>>['buildSampleDataForSpecies']>
>;

/**
 * Merges sample bundles over a base snapshot in one shape for every load door. Feed rows follow
 * the module switch where the door offers them; a hidden feed screen gets no sample rows.
 */
export async function mergeSampleBundles(
  base: WorkspaceSnapshot,
  bundles: readonly SampleBundle[],
  includeFeed: boolean
): Promise<WorkspaceSnapshot> {
  const { mergeWorkspaceSnapshots } = await loadSyncAndExports();
  const bundleKeys = Object.keys(bundles[0] ?? {}).filter((key) => key !== 'speciesProfile');
  const emptyKeys = Object.keys(base).filter(
    (key) => key !== 'settings' && key !== 'speciesProfiles' && !bundleKeys.includes(key)
  );
  return mergeWorkspaceSnapshots(base, {
    settings: base.settings,
    speciesProfiles: bundles.map((bundle) => bundle.speciesProfile),
    ...Object.fromEntries([
      ...bundleKeys.map((key) => [
        key,
        includeFeed || !key.startsWith('feed')
          ? bundles.flatMap(
              (bundle) => bundle[key as keyof SampleBundle] as unknown[]
            )
          : [],
      ]),
      ...emptyKeys.map((key) => [key, []]),
    ]),
  } as WorkspaceSnapshot).snapshot;
}

/**
 * Builds reload-safe sample bundles for the named species (or profiles), one per turn of the
 * event loop so a throttled phone paints its busy state. Seed rows already here are preserved.
 */
export async function buildFilteredSampleBundles(
  current: WorkspaceSnapshot,
  entries: readonly (string | SpeciesProfile)[]
): Promise<{ bundles: SampleBundle[]; preservedAnimals: number }> {
  const { buildSampleDataForSpecies, filterSampleBundleForReload } = await loadSampleData();
  const bundles: SampleBundle[] = [];
  let preservedAnimals = 0;
  for (const entry of entries) {
    const name = typeof entry === 'string' ? entry : entry.name;
    const profile =
      typeof entry === 'string'
        ? current.speciesProfiles.find((sp) => isSameSpecies(sp.name, name))
        : entry;
    const built = buildSampleDataForSpecies(name, profile);
    if (built) {
      const bundle = filterSampleBundleForReload(current, built);
      preservedAnimals += built.animals.length - bundle.animals.length;
      bundles.push(bundle);
    }
    await new Promise((resolve) => setTimeout(resolve, UI_YIELD_MS));
  }
  return { bundles, preservedAnimals };
}


/**
 * Records the finished Getting Started run: name, chosen species, how the keeper started and the
 * completion stamp — and seeds the sample herds only when that was the choice. One write, so a
 * crash cannot leave the stamp set with half the data in place.
 */
export async function completeGettingStartedAction(
  deps: SpeciesDataActionsDeps,
  choice: GettingStartedChoice
): Promise<GettingStartedSaveOutcome> {
  return runMutation(deps, async (): Promise<GettingStartedSaveOutcome> => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return 'failed';
    try {
      const { buildSetupCompletionPatch, selectPresetSpeciesProfiles } = await loadOnboarding();
      const ts = deps.nowIsoUtc();
      const speciesProfiles = selectPresetSpeciesProfiles(
        currentSnapshot,
        choice.speciesNames
      );
      const defaultSpeciesKept = speciesProfiles.some((profile) =>
        isSameSpecies(profile.name, currentSnapshot.settings.defaultSpecies)
      );
      const settings: WorkspaceSettings = {
        ...currentSnapshot.settings,
        ...buildSetupCompletionPatch({
          workspaceName: choice.workspaceName,
          mode: choice.mode,
          completedAtIso: ts,
        }),
        defaultSpecies: defaultSpeciesKept
          ? currentSnapshot.settings.defaultSpecies
          : speciesProfiles[0]?.name ?? currentSnapshot.settings.defaultSpecies,
        pinnedLandingSpecies: '',
        updatedAt: ts,
      };
      let nextSnapshot: WorkspaceSnapshot = {
        ...currentSnapshot,
        settings,
        speciesProfiles,
      };

      if (choice.mode === 'sample') {
        const { bundles } = await buildFilteredSampleBundles(currentSnapshot, speciesProfiles);
        if (bundles.length > 0) {
          if (hasNonTestingWorkspaceData(currentSnapshot)) {
            await deps.saveSafetyRollingBackup(currentSnapshot);
          }
          nextSnapshot = await mergeSampleBundles(
            nextSnapshot,
            bundles,
            isAppRouteEnabled('feed')
          );
        }
      }

      await requireAdapter(deps.adapterRef).replaceSnapshot(nextSnapshot);
      await deps.reloadFromAdapter();
      if (choice.mode !== 'import' && speciesProfiles[0]) {
        deps.setActiveSpeciesName(speciesProfiles[0].name);
      }
      // First run holds every launch on Home while the wizard is open. Once setup closes, open the
      // deep-linked screen the held launch asked for; otherwise stay on Home.
      const pending =
        typeof window !== 'undefined' && window.history.state
          ? (window.history.state as { pendingSetupRoute?: WorkspaceRoute }).pendingSetupRoute
          : null;
      deps.setRoute(pending ?? 'home');
      if (pending) window.history.state.pendingSetupRoute = null;
      // Sample mode: the persistent slim home bar ('Sample herd added.' + Delete
      // dropdown) is the confirmation; no dismissible duplicate toast.
      if (choice.mode !== 'sample') deps.notify(
        localSaveNotice(
          choice.mode === 'import'
            ? 'Workspace ready. Choose a file or platform to import your records.'
            : 'Workspace ready. Add your first animal when you are.'
        )
      );
      return 'saved';
    } catch (err) {
      deps.reportPersistenceFailure('finish workspace setup', err);
      return isStorageFullError(err) ? 'storage-full' : 'failed';
    }
  });
}


/** Clears every animal, photo, breeding and chore record while keeping the species profiles. */
export async function clearAllRecordsKeepSpeciesAction(
  deps: SpeciesDataActionsDeps
): Promise<boolean> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return false;
    try {
      await deps.saveSafetyRollingBackup(currentSnapshot);
      const empty = {
        ...Object.fromEntries(
          Object.keys(currentSnapshot).map((key) => [key, []])
        ),
        settings: {
          ...currentSnapshot.settings,
          lastBackupMeta: undefined,
          backupReminderSnoozedUntilMs: undefined,
          updatedAt: deps.nowIsoUtc(),
        },
        speciesProfiles: currentSnapshot.speciesProfiles,
      } as WorkspaceSnapshot;
      await requireAdapter(deps.adapterRef).replaceSnapshot(empty);
      clearPhotoCache(deps.photoCacheRef);
      await deps.clearLocalSyncAndBackupReminderState();
      deps.setSelectedAnimalId(null);
      deps.setPedigreeAnimalId(null);
      await deps.reloadFromAdapter();
      deps.notify('Deleted all animal, photo, breeding, and task data across all species.');
      return true;
    } catch (err) {
      deps.reportPersistenceFailure('clear all animal data', err);
      return false;
    }
  });
}


/** Drops the cached photo bytes for every photo the new snapshot no longer contains. */
export function forgetRemovedPhotos(
  deps: SpeciesDataActionsDeps,
  previous: WorkspaceSnapshot,
  next: WorkspaceSnapshot
): void {
  const keptPhotoIds = new Set((next.animalPhotos ?? []).map((p) => p.id));
  for (const photo of previous.animalPhotos ?? []) {
    if (!keptPhotoIds.has(photo.id)) forgetPhoto(deps.photoCacheRef, photo.id);
  }
}

export function clearSelectionForRemovedAnimals(
  deps: SpeciesDataActionsDeps,
  removedAnimalIds: Set<string>
): void {
  const { pedigreeAnimalId, selectedAnimalId } = deps;
  if (selectedAnimalId && removedAnimalIds.has(selectedAnimalId)) {
    deps.setSelectedAnimalId(null);
  }
  if (pedigreeAnimalId && removedAnimalIds.has(pedigreeAnimalId)) {
    deps.setPedigreeAnimalId(null);
  }
}

function syncEntityKey(op: Pick<SyncOperation, 'entity_type' | 'entity_uuid'>): string {
  return `${op.entity_type}::${op.entity_uuid}`;
}

function snapshotRecordIds(snapshot: WorkspaceSnapshot): Set<string> {
  const ids = new Set<string>();
  for (const value of Object.values(snapshot)) {
    if (!Array.isArray(value)) continue;
    for (const row of value) {
      if (row && typeof row === 'object' && typeof (row as { id?: unknown }).id === 'string') {
        ids.add((row as { id: string }).id);
      }
    }
  }
  return ids;
}

function mentionsAnyId(value: unknown, ids: ReadonlySet<string>): boolean {
  if (typeof value === 'string') return ids.has(value);
  if (Array.isArray(value)) return value.some((item) => mentionsAnyId(item, ids));
  if (value && typeof value === 'object') {
    return Object.values(value as Record<string, unknown>).some((item) =>
      mentionsAnyId(item, ids)
    );
  }
  return false;
}

function conflictOnlyMentionsRemovedIds(
  conflict: SyncConflictEntry,
  removedIds: ReadonlySet<string>,
  keptIds: ReadonlySet<string>
): boolean {
  const mentionsRemoved =
    removedIds.has(conflict.entity_uuid) ||
    mentionsAnyId(conflict.winning_value, removedIds) ||
    mentionsAnyId(conflict.losing_value, removedIds);
  if (!mentionsRemoved) return false;
  const mentionsKept =
    keptIds.has(conflict.entity_uuid) ||
    mentionsAnyId(conflict.winning_value, keptIds) ||
    mentionsAnyId(conflict.losing_value, keptIds);
  return !mentionsKept;
}

/**
 * Reconciles the sync outbox and conflict review log with a purge: new delete and cleared-link ops
 * are queued, old create/edit ops for removed rows are dropped, and conflict rows that only mention
 * removed records are pruned. Pending ops for kept records are never dropped.
 */
async function reconcilePurgeSyncState(
  deps: SpeciesDataActionsDeps,
  current: WorkspaceSnapshot,
  next: WorkspaceSnapshot
): Promise<void> {
  const ops = diffSnapshotsToSyncOperations({
    previous: current,
    next,
    deviceId: deps.deviceId,
    nextCounter: deps.allocateNextLogicalCounter,
    timestamp: deps.nowIsoUtc(),
  });
  if (ops.length === 0) return;
  const deleteOps = ops.filter((op) => op.field_name === '__delete__');
  const removedKeys = new Set(deleteOps.map(syncEntityKey));
  const removedIds = new Set(deleteOps.map((op) => op.entity_uuid));

  // Recording the new delete and field ops also advances the max-rev index for every touched row.
  await deps.recordOutboxOps(ops);

  const opIds = new Set(ops.map((op) => op.op_id));
  const durableOps = await loadAllSyncOperationsFromIdb();
  const landedOps = durableOps.filter((op) => opIds.has(op.op_id));
  if (landedOps.length === ops.length) {
    const keptOps = durableOps.filter(
      (op) => !opIds.has(op.op_id) && !removedKeys.has(syncEntityKey(op))
    );
    if (keptOps.length !== durableOps.length - landedOps.length) {
      await replaceSyncOperationsInIdb([...keptOps, ...landedOps]);
    }
  }

  if (removedIds.size > 0) {
    const keptIds = snapshotRecordIds(next);
    const conflicts = await loadAllSyncConflictsFromIdb();
    const pruneIds = conflicts
      .filter((conflict) => conflictOnlyMentionsRemovedIds(conflict, removedIds, keptIds))
      .map((conflict) => conflict.conflict_id);
    if (pruneIds.length > 0) await deleteSyncConflictsFromIdb(pruneIds);
  }
}

function clearRemovedAnimalDrafts(
  current: WorkspaceSnapshot,
  removedAnimalIds: ReadonlySet<string>
): void {
  const restoreAtIso = current.settings.lastRestoreMeta?.restoredAtIso;
  for (const animal of current.animals) {
    if (removedAnimalIds.has(animal.id)) {
      clearFormDraft(animalEditorDraftKey(restoreAtIso, animal.species, animal.id));
    }
  }
}

/** Safety backup, one write, sync cleanup, photo/selection cleanup and the toast — every purge door's ending. */
export async function writePurgedSnapshot(
  deps: SpeciesDataActionsDeps,
  current: WorkspaceSnapshot,
  result: { nextSnapshot: WorkspaceSnapshot; removedAnimalIds: Set<string> },
  message: string,
  failLabel: string
): Promise<void> {
  try {
    await deps.saveSafetyRollingBackup(current);
    await requireAdapter(deps.adapterRef).replaceSnapshot(result.nextSnapshot);
    await reconcilePurgeSyncState(deps, current, result.nextSnapshot);
    forgetRemovedPhotos(deps, current, result.nextSnapshot);
    clearSelectionForRemovedAnimals(deps, result.removedAnimalIds);
    clearRemovedAnimalDrafts(current, result.removedAnimalIds);
    await deps.reloadFromAdapter();
    deps.notify(localSaveNotice(message));
  } catch (err) {
    deps.reportPersistenceFailure(failLabel, err);
  }
}

export const clearedParentLinksSentence = (n: number) =>
  n > 0 ? ` Cleared ${n} sample parent link${n === 1 ? '' : 's'} on real animals.` : '';

