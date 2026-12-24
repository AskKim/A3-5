/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Backup state for the reminder banner, plus the one way a snapshot is made
 * export-ready: photos hydrated, then rolling/OPFS/native copies written.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Backup meta, export hydration and native vault mirroring, extracted from `useWorkspaceStore`
 * (Q7 slice: backup meta, export hydration and native vault mirroring).
 *
 * Every export and every destructive action funnels through two functions here:
 * `hydrateSnapshotForExport` (waits for the write queue, falls back to the live snapshot, and pulls
 * full-res photos through the adapter or the bounded cache) and `saveSafetyRollingBackup` (the
 * rolling IDB copy, the OPFS vault copy and the native bridge mirror, all settled together).
 *
 * The reminder state itself is derived: the persisted settings win, the local values fill in while a
 * write is in flight, and `clockSkewMs` keeps the evaluation on server time.
 */
import { useCallback, useMemo, type MutableRefObject } from 'react';
import type { VaultBackupMetadata } from '../../domain/backupVault';
import type { WorkspaceSnapshot } from '../../domain/models';
import { nowEpochMs } from '../../domain/models/helpers';
import {
  evaluateBackupStatus,
  hasWorkspaceDataToProtect,
  type BackupStatusEvaluation,
  type LastBackupMeta,
} from '../../domain/backupStatus';
import { hydrateSnapshotWithPhotoDataUrls, stripPhotoDataUrlsFromSnapshot } from '../../storage/photoHydration';
import {
  getAdjustedNowIsoUtc,
  getAdjustedNowMs,
  SafetyBackupFailedError,
  saveRollingSnapshotBackup,
} from '../../storage/storageProtection';
import { resolveEffectiveSnoozedUntilMs } from './backupReminder';
import { isOpfsSupported, saveOpfsVaultBackup } from '../../storage/opfsStorage';
import { beginDatabaseWrite } from '../../storage/databaseChange';
import type { IPlatformBridge } from '@engine/bridge';
import type { clearPhotoCache } from './usePhotoCache';

/** The adapter reads an export needs to hydrate a snapshot's photos. */
interface BackupExportStoragePort {
  loadAnimalPhotoDataUrlsBatch?(photoIds: string[]): Promise<Record<string, string>>;
  loadFeedBatchTagPhotoDataUrlsBatch?(batchIds: string[]): Promise<Record<string, string>>;
  loadLedgerEntryReceiptPhotoDataUrlsBatch?(entryIds: string[]): Promise<Record<string, string>>;
}

export interface BackupExportsDeps {
  snapshot: WorkspaceSnapshot | null;
  localLastBackupMeta: LastBackupMeta | null;
  localSnoozedUntilMs: number;
  clockSkewMs: number | null;
  writeQueueRef: MutableRefObject<Promise<unknown>>;
  snapshotRef: MutableRefObject<WorkspaceSnapshot | null>;
  adapterRef: MutableRefObject<BackupExportStoragePort | null>;
  photoCacheRef: Parameters<typeof clearPhotoCache>[0];
  activeBridge?: IPlatformBridge;
  refreshVaultAndColdStore: () => void;
}

interface BackupExports {
  effectiveLastBackupMeta: LastBackupMeta | null;
  effectiveBackupSnoozedUntilMs: number;
  backupStatus: BackupStatusEvaluation | null;
  hydrateSnapshotForExport: (
    targetSnapshot?: WorkspaceSnapshot,
    filterSpecies?: string
  ) => Promise<WorkspaceSnapshot>;
  mirrorSnapshotToNativeVaultIfWrapped: (
    hydratedSnapshot: WorkspaceSnapshot,
    kind: 'manual' | 'monthly' | 'pre_reset' | 'pre_upgrade'
  ) => Promise<boolean>;
  saveSafetyRollingBackup: (targetSnapshot: WorkspaceSnapshot, note?: string) => Promise<number>;
}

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
  let results: PromiseSettledResult<boolean | VaultBackupMetadata | null>[];
  try {
    results = await Promise.allSettled([
      saveRollingSnapshotBackup(hydrated),
      isOpfsSupported()
        ? saveOpfsVaultBackup(hydrated, {
            kind: 'pre_reset',
            note: note || 'Automatic Backup Copy before delete',
          })
        : Promise.resolve(null),
      mirrorSnapshotToNativeVaultIfWrappedAction(deps, hydrated, 'pre_reset'),
    ]);
  } finally {
    finish();
  }
  deps.refreshVaultAndColdStore();
  const landed = results.filter(
    (result) => result.status === 'fulfilled' && Boolean(result.value)
  ).length;
  if (landed === 0 && hasWorkspaceDataToProtect(hydrated)) {
    throw new SafetyBackupFailedError();
  }
  return landed;
}

export function useBackupExports(deps: BackupExportsDeps): BackupExports {
  const {
    snapshot,
    localLastBackupMeta,
    localSnoozedUntilMs,
    clockSkewMs,
    writeQueueRef,
    snapshotRef,
    adapterRef,
    photoCacheRef,
    activeBridge,
    refreshVaultAndColdStore,
  } = deps;

  const effectiveLastBackupMeta: LastBackupMeta | null =
    snapshot?.settings.lastBackupMeta ?? localLastBackupMeta;

  const effectiveBackupSnoozedUntilMs: number = resolveEffectiveSnoozedUntilMs(
    snapshot?.settings.backupReminderSnoozedUntilMs,
    localSnoozedUntilMs
  );

  const backupStatus: BackupStatusEvaluation | null = useMemo(() => {
    if (!snapshot) return null;
    void clockSkewMs;
    return evaluateBackupStatus(
      snapshot,
      effectiveLastBackupMeta,
      getAdjustedNowMs(),
      effectiveBackupSnoozedUntilMs
    );
  }, [snapshot, effectiveLastBackupMeta, effectiveBackupSnoozedUntilMs, clockSkewMs]);

  const ports = useMemo(
    () => ({
      snapshot,
      localLastBackupMeta,
      localSnoozedUntilMs,
      clockSkewMs,
      writeQueueRef,
      snapshotRef,
      adapterRef,
      photoCacheRef,
      activeBridge,
      refreshVaultAndColdStore,
    }),
    [
      snapshot,
      localLastBackupMeta,
      localSnoozedUntilMs,
      clockSkewMs,
      writeQueueRef,
      snapshotRef,
      adapterRef,
      photoCacheRef,
      activeBridge,
      refreshVaultAndColdStore,
    ]
  );

  const hydrateSnapshotForExport = useCallback(
    (targetSnapshot?: WorkspaceSnapshot, filterSpecies?: string) =>
      hydrateSnapshotForExportAction(ports, targetSnapshot, filterSpecies),
    [ports]
  );

  const mirrorSnapshotToNativeVaultIfWrapped = useCallback(
    (hydratedSnapshot: WorkspaceSnapshot, kind: 'manual' | 'monthly' | 'pre_reset' | 'pre_upgrade') =>
      mirrorSnapshotToNativeVaultIfWrappedAction(ports, hydratedSnapshot, kind),
    [ports]
  );

  const saveSafetyRollingBackup = useCallback(
    (targetSnapshot: WorkspaceSnapshot, note?: string) =>
      saveSafetyRollingBackupAction(ports, targetSnapshot, note),
    [ports]
  );

  return {
    effectiveLastBackupMeta,
    effectiveBackupSnoozedUntilMs,
    backupStatus,
    hydrateSnapshotForExport,
    mirrorSnapshotToNativeVaultIfWrapped,
    saveSafetyRollingBackup,
  };
}
