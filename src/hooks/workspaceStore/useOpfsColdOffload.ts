/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Moves retired animals out of the active database and into a packed archive.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Cold store offload, extracted from `useWorkspaceStore` as a sub-hook.
 *
 * Offloading retires animals out of the active database into a zipped cold-store bundle: load the
 * authoritative snapshot, hydrate photos, build the bundle, write it, replace the snapshot with the
 * stubs-only one, then drop selections that pointed at animals which left. It reads the adapter
 * rather than React state on purpose, so an offload queued right after a save cannot archive a stale
 * workspace.
 *
 * The bundle builder stays a dynamic import in the default path so `backupVault` keeps its own
 * chunk; tests inject a builder instead of running the real ZIP pipeline.
 */
import { useCallback } from 'react';
import type { WorkspaceSnapshot } from '../../domain/models';
import { isOpfsSupported, saveOpfsColdBundle } from '../../storage/opfsStorage';
import { nextPaint } from './paintBeforeWrite';
import { loadBackupVault, runMutation } from './slicePorts';

type BackupVaultModule = typeof import('../../domain/backupVault');
type ColdBundle = ReturnType<BackupVaultModule['buildColdStoreBundle']>;
type ColdBundleBuilder = BackupVaultModule['buildColdStoreBundle'];

/** The cold-store primitives this slice calls. */
export interface OpfsColdStorePort {
  isOpfsSupported: typeof isOpfsSupported;
  saveOpfsColdBundle: typeof saveOpfsColdBundle;
}

interface OpfsOffloadResult {
  archivedCount: number;
  stubCount: number;
  removedCount: number;
  fileName: string;
}

export interface OpfsColdOffloadDeps {
  notify: (message: string) => void;
  reportPersistenceFailure: (action: string, error: unknown) => void;
  snapshotRef: { current: WorkspaceSnapshot | null };
  /** Reads the adapter (not React state) so a queued offload never archives a stale workspace. */
  loadFreshSnapshot: () => Promise<WorkspaceSnapshot | null>;
  hydrateSnapshotForExport: (snapshot: WorkspaceSnapshot) => Promise<WorkspaceSnapshot>;
  replaceSnapshot: (snapshot: WorkspaceSnapshot) => Promise<void>;
  clearPhotoCache: () => void;
  selectedAnimalId: string | null;
  pedigreeAnimalId: string | null;
  clearSelectedAnimal: () => void;
  clearPedigreeAnimal: () => void;
  reloadFromAdapter: () => Promise<void>;
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  /** Test seam; production leaves this unset and the real bundle builder is imported lazily. */
  buildColdBundle?: ColdBundleBuilder;
  /** Test seam; production leaves this unset to use the real OPFS module. */
  storage?: OpfsColdStorePort;
}

/** Offload without touching the mutation queue; only call from code that already holds it. */
export async function offloadAnimalsToColdStoreUnqueued(
  deps: OpfsColdOffloadDeps,
  animalIds: string[]
): Promise<OpfsOffloadResult | null> {
  const requested = animalIds.length;
  if (!requested) return null;
  if (!(deps.storage?.isOpfsSupported ?? isOpfsSupported)()) {
    deps.notify(
      'This browser cannot store offloaded animals, so Sold and Deceased stay in Herd → Archived. Use a newer browser.'
    );
    return null;
  }
  try {
    deps.notify(`Offloading ${requested} animal${requested === 1 ? '' : 's'}…`);
    // Paint the note before hydration and the ZIP write take the main thread.
    await nextPaint();
    const freshBase = await deps.loadFreshSnapshot();
    if (!freshBase) return null;
    const [hydrated, buildColdStoreBundle] = await Promise.all([
      deps.hydrateSnapshotForExport(freshBase),
      deps.buildColdBundle ?? loadBackupVault().then((mod) => mod.buildColdStoreBundle),
    ]);
    const built: ColdBundle = buildColdStoreBundle(hydrated, animalIds);
    const archivedCount = built.indexEntry.animalCount;
    if (!archivedCount) {
      deps.notify(
        'No Active or Archived animals are selected to offload. Select at least one.'
      );
      return null;
    }
    // A null result means the bundle never landed (no usable OPFS folder). Removing the animals
    // anyway would delete the only copy, so stop here and keep the herd as it is.
    const saveBundle = deps.storage?.saveOpfsColdBundle ?? saveOpfsColdBundle;
    if (!(await saveBundle(built.indexEntry, built.zipBytes))) {
      throw new Error(
        'The offload archive could not be saved, so no animals were removed from your herd.'
      );
    }
    await deps.replaceSnapshot(built.nextActiveSnapshot);
    deps.clearPhotoCache();

    const removedSet = new Set(built.removedAnimalIds);
    for (const [animalId, clear] of [
      [deps.selectedAnimalId, deps.clearSelectedAnimal],
      [deps.pedigreeAnimalId, deps.clearPedigreeAnimal],
    ] as const) {
      if (animalId && removedSet.has(animalId)) clear();
    }

    await deps.reloadFromAdapter();
    deps.notify(
      `Offloaded ${archivedCount} animal${archivedCount === 1 ? '' : 's'} from your herd. To get it back, open Import/Export → Offloaded animals, then press Restore to Active.`
    );
    return {
      archivedCount,
      stubCount: built.stubAnimalIds.length,
      removedCount: built.removedAnimalIds.length,
      fileName: built.fileName,
    };
  } catch (err) {
    deps.reportPersistenceFailure('offload animals', err);
    return null;
  }
}

/** Offload animals, serialized with every other store mutation. */
export const offloadAnimalsToColdStoreAction = (
  deps: OpfsColdOffloadDeps,
  animalIds: string[]
): Promise<OpfsOffloadResult | null> =>
  runMutation(deps, () => offloadAnimalsToColdStoreUnqueued(deps, animalIds));

interface OpfsColdOffload {
  offloadAnimalsToColdStore: (animalIds: string[]) => Promise<OpfsOffloadResult | null>;
  offloadAnimalsToColdStoreInternal: (
    animalIds: string[]
  ) => Promise<OpfsOffloadResult | null>;
}

export function useOpfsColdOffload(deps: OpfsColdOffloadDeps): OpfsColdOffload {
  // The caller builds this deps bundle inline on every render, so naming its fields in the
  // dependency arrays never held a callback steady; depending on the bundle itself keeps each
  // closure reading the freshest fields, which the unqueued path reads at call time anyway.
  const offloadAnimalsToColdStoreInternal = useCallback(
    (animalIds: string[]) => offloadAnimalsToColdStoreUnqueued(deps, animalIds),
    [deps]
  );
  const offloadAnimalsToColdStore = useCallback(
    (animalIds: string[]) =>
      runMutation(deps, () => offloadAnimalsToColdStoreUnqueued(deps, animalIds)),
    [deps]
  );
  return { offloadAnimalsToColdStore, offloadAnimalsToColdStoreInternal };
}
