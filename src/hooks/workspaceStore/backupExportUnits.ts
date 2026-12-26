/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Makes a snapshot export-ready by hydrating its photos.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Snapshot hydration for `useBackupExports.ts`. An empty target is treated as "no target" because
 * a pre-restore inspection can hand back a blank snapshot while the live workspace still holds the
 * records.
 */
import type { WorkspaceSnapshot } from '../../domain/models';
import { hydrateSnapshotWithPhotoDataUrls, stripPhotoDataUrlsFromSnapshot } from '../../storage/photoHydration';
import type { BackupExportsDeps } from './backupExportDeps';
import { nowEpochMs } from '../../domain/models/helpers';
import { hasWorkspaceDataToProtect } from '../../domain/backupStatus';
import { getAdjustedNowIsoUtc, SafetyBackupFailedError, saveRollingSnapshotBackup } from '../../storage/storageProtection';
import { isOpfsSupported, saveOpfsVaultBackup } from '../../storage/opfsStorage';
import { beginDatabaseWrite } from '../../storage/databaseChange';

/**
 * Hydrate a snapshot for export. An empty target is treated as "no target" because a pre-restore
 * inspection can hand back a blank snapshot while the live workspace still holds the records.
 */
export async function hydrateSnapshotForExportAction(
  deps: BackupExportsDeps,
  targetSnapshot?: WorkspaceSnapshot,
  filterSpecies?: string
): Promise<WorkspaceSnapshot> {
  if (!targetSnapshot) {
    await deps.writeQueueRef.current.catch(() => undefined);
  }
  const liveSnap = deps.snapshotRef.current;
  const base =
    targetSnapshot && !(targetSnapshot.animals.length === 0 && liveSnap && liveSnap.animals.length > 0)
      ? targetSnapshot
      : liveSnap;
  if (!base) {
    throw new Error('Local database is not loaded yet.');
  }
  const adapter = deps.adapterRef.current;
  return hydrateSnapshotWithPhotoDataUrls(
    base,
    async (ids) => (await adapter?.loadAnimalPhotoDataUrlsBatch?.(ids)) ?? {},
    filterSpecies,
    deps.photoCacheRef.current ?? undefined,
    {
      fetchFeedTagBatch: async (ids) =>
        (await adapter?.loadFeedBatchTagPhotoDataUrlsBatch?.(ids)) ?? {},
      fetchLedgerReceiptBatch: async (ids) =>
        (await adapter?.loadLedgerEntryReceiptPhotoDataUrlsBatch?.(ids)) ?? {},
    }
  );
}

/**
 * Mirror a hydrated snapshot into the native backup vault, dehydrating photos above 10 MB and
 * refusing anything above 15.5 MB. A missing bridge or an engine error means "not mirrored", not a
 * failed backup: the rolling and OPFS copies still land.
 */
export async function mirrorSnapshotToNativeVaultIfWrappedAction(
  deps: Pick<BackupExportsDeps, 'activeBridge'>,
  hydratedSnapshot: WorkspaceSnapshot,
  kind: 'manual' | 'monthly' | 'pre_reset' | 'pre_upgrade'
): Promise<boolean> {
  const bridge = deps.activeBridge;
  if (
    !bridge ||
    !bridge.getCapabilities().hasNativeBridge ||
    !bridge.invokeStorageBridge ||
    typeof TextEncoder === 'undefined'
  ) {
    return false;
  }
  try {
    const encoder = new TextEncoder();
    const MAX_NATIVE_MIRROR_BYTES = 14 * 1024 * 1024;
    const estimatedPhotoPayloadBytes = (hydratedSnapshot.animalPhotos ?? []).reduce(
      (sum, photo) => sum + (photo.dataUrl?.length ?? 0),
      0
    );
    let photosDehydrated = estimatedPhotoPayloadBytes > 10 * 1024 * 1024;
    let payloadSnapshot = photosDehydrated
      ? stripPhotoDataUrlsFromSnapshot(hydratedSnapshot)
      : hydratedSnapshot;
    let encoded = encoder.encode(JSON.stringify(payloadSnapshot));
    if (!photosDehydrated && encoded.byteLength > MAX_NATIVE_MIRROR_BYTES) {
      payloadSnapshot = stripPhotoDataUrlsFromSnapshot(hydratedSnapshot);
      encoded = encoder.encode(JSON.stringify(payloadSnapshot));
      photosDehydrated = true;
    }
    if (encoded.byteLength > 15.5 * 1024 * 1024) {
      return false;
    }
    const snapshotId = `${kind}_${nowEpochMs()}`;
    const result = await bridge.invokeStorageBridge({
      action: 'vaultSnapshot',
      key: snapshotId,
      data: encoded,
      options: {
        snapshotId,
        createdAt: getAdjustedNowIsoUtc(),
        format: 'json',
        metadata: {
          kind,
          animalCount: payloadSnapshot.animals.length,
          photosDehydrated,
        },
      },
    });
    return result.ok;
  } catch {
    // Best-effort export: failure returns false to caller.
    return false;
  }
}

/**
 * Write the three safety copies of a hydrated snapshot and refresh the vault listing. Resolves
 * how many copies actually landed. When the snapshot holds records worth protecting and zero
 * copies landed, throws `SafetyBackupFailedError` so the destructive caller stops instead of
 * overwriting the only copy; a snapshot with nothing to protect resolves 0 without throwing.
 */
export async function saveSafetyRollingBackupAction(
  deps: BackupExportsDeps,
  targetSnapshot: WorkspaceSnapshot,
  note?: string
): Promise<number> {
  const hydrated = await hydrateSnapshotForExportAction(deps, targetSnapshot);
  const finish = beginDatabaseWrite();
  const results = await Promise.allSettled([
    saveRollingSnapshotBackup(hydrated),
    isOpfsSupported()
      ? saveOpfsVaultBackup(hydrated, { kind: 'pre_reset', note: note || 'Automatic Backup Copy before delete' })
      : Promise.resolve(null),
    mirrorSnapshotToNativeVaultIfWrappedAction(deps, hydrated, 'pre_reset'),
  ]).then((r) => (finish(), r));
  deps.refreshVaultAndColdStore();
  const landed = results.filter((r) => r.status === 'fulfilled' && r.value).length;
  if (landed === 0 && hasWorkspaceDataToProtect(hydrated)) {
    throw new SafetyBackupFailedError();
  }
  return landed;
}


