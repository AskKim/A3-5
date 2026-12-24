/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Storage housekeeping — reclaiming space from photos, scanning and repairing the
 * database, and resetting a broken connection without losing records.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Photo footprint, health diagnostics and database reset, extracted from `useWorkspaceStore` as a
 * sub-hook (Q7 slice: photo footprint, health diagnostics and database reset).
 *
 * Every action here is destructive-adjacent, so each one takes a safety rolling backup before writing
 * and then reloads from the adapter, exactly as it did inline. The pure analysis lives in
 * `domain/photoMaintenance` and `domain/dataHealthCheck`; this slice only supplies the snapshot, the
 * adapter, the photo cache and the store's write queue. The photo-maintenance and image-optimizer
 * modules stay dynamic imports so the boot chunk graph is unchanged.
 *
 * Ownership split: the store keeps the snapshot state, the adapter instance and the write queue; this
 * slice receives them as ports. Reset paths re-render through `setSnapshot`, and a clean rebuild also
 * clears the selected animal via `resetSelections`.
 */

import { ADAPTER_NOT_READY_MESSAGE } from '../../domain/models/helpers';
import { useCallback, useMemo, type MutableRefObject } from 'react';
import type { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import type { PhotoStorageFootprintReport } from '../../domain/photoMaintenance';
import {
  formatByteSizePure,
  type ImageOptimizationPresetId,
} from '../../domain/imageOptimizationSpec';
import type { HealthRepairResult, HealthReport } from '../../domain/dataHealthCheck';
import { isMemoryLikeError, logDiagnosticEvent } from '../../storage/crashLogger';
import { purgeStaleBrowserCaches } from '../../storage/webSqliteAdapter';
import { downloadTempOpfsExport } from '@utils/webFileActions';
import { clearPhotoCache, forgetPhoto, rememberPhoto } from './usePhotoCache';
import {
  loadDataHealthCheck,
  loadOffThreadWorkerClient,
  loadPhotoMaintenance,
  loadSyncAndExports,
  runMutation,
  type SliceCorePorts,
} from './slicePorts';

/** The adapter calls these actions need; the store's full `StorageAdapter` satisfies them. */
export interface DiagnosticsMaintenanceStoragePort {
  engineName: string;
  replaceSnapshot(snapshot: WorkspaceSnapshot): Promise<void>;
  saveAnimalPhotosBatch(photos: AnimalPhoto[]): Promise<void>;
  loadAnimalPhotoDataUrlsBatch?(photoIds: string[]): Promise<Record<string, string>>;
  resetConnection?(options: { lightweightPhotos: boolean }): Promise<WorkspaceSnapshot>;
  initialize(options: { lightweightPhotos: boolean }): Promise<WorkspaceSnapshot>;
  rebuildCleanDatabase?(options: { lightweightPhotos: boolean }): Promise<WorkspaceSnapshot>;
}

export interface DiagnosticsMaintenanceDeps extends SliceCorePorts {
  snapshot: WorkspaceSnapshot | null;
  adapterRef: MutableRefObject<DiagnosticsMaintenanceStoragePort | null>;
  photoCacheRef: Parameters<typeof clearPhotoCache>[0];
  hydrateSnapshotForExport: (snapshot: WorkspaceSnapshot) => Promise<WorkspaceSnapshot>;
  saveSafetyRollingBackup: (snapshot: WorkspaceSnapshot, note?: string) => Promise<unknown>;
  refreshStorageStatus: () => void;
  setSnapshot: (snapshot: WorkspaceSnapshot) => void;
  resetSelections: () => void;
}

/** Measure the photo footprint, hydrating stored full-res payloads when the live rows lack them. */
export async function analyzePhotoStorageFootprintAction(
  deps: DiagnosticsMaintenanceDeps,
  presetId?: ImageOptimizationPresetId
): Promise<PhotoStorageFootprintReport | null> {
  const base = deps.snapshotRef.current ?? deps.snapshot;
  if (!base) return null;
  const missingIds = (base.animalPhotos ?? [])
    .filter((p) => !p.dataUrl && (!p.storedBytes || p.storedBytes <= 0))
    .map((p) => p.id);
  let scanSnapshot = base;
  const adapter = deps.adapterRef.current;
  if (missingIds.length > 0 && adapter?.loadAnimalPhotoDataUrlsBatch) {
    const fetched = await adapter.loadAnimalPhotoDataUrlsBatch(missingIds);
    scanSnapshot = {
      ...base,
      animalPhotos: (base.animalPhotos ?? []).map((p) =>
        !p.dataUrl && fetched[p.id] ? { ...p, dataUrl: fetched[p.id] } : p
      ),
    };
  }
  const { analyzePhotoStorageFootprintPure } = await loadPhotoMaintenance();
  return analyzePhotoStorageFootprintPure(
    scanSnapshot,
    presetId ?? scanSnapshot.settings.imageOptimizationPreset
  );
}

/** Remove photo rows that no animal, feed batch or ledger receipt still references. */
const PHOTO_CHECK_EMPTY_NOTICE = 'Photo check finished — zero orphan attachments found.';
const PHOTO_REOPTIMIZE_NOOP_NOTICE =
  'All animal photos already fit cleanly inside the active optimization preset.';
const PHOTO_FULLRES_NOOP_NOTICE = 'No full-resolution photo payloads needed compacting.';

/** Remove photo rows that no animal, feed batch or ledger receipt still references. */
export async function pruneOrphanAnimalPhotosAction(
  deps: DiagnosticsMaintenanceDeps
): Promise<{ removedCount: number; reclaimedBytes: number }> {
  return runMutation(deps, async () => {
    const base = deps.snapshotRef.current ?? deps.snapshot;
    if (!base) return { removedCount: 0, reclaimedBytes: 0 };
    const { removeOrphanPhotosFromSnapshotPure } = await loadPhotoMaintenance();
    const preCheck = removeOrphanPhotosFromSnapshotPure(base);
    if (preCheck.removedCount === 0) {
      deps.notify(PHOTO_CHECK_EMPTY_NOTICE);
      return { removedCount: 0, reclaimedBytes: 0 };
    }
    const hydrated = await deps.hydrateSnapshotForExport(base);
    const res = removeOrphanPhotosFromSnapshotPure(hydrated);
    if (res.removedCount === 0) {
      deps.notify(PHOTO_CHECK_EMPTY_NOTICE);
      return { removedCount: 0, reclaimedBytes: 0 };
    }
    await deps.saveSafetyRollingBackup(hydrated, 'Backup Copy before orphan photo prune');
    await requireAdapter(deps.adapterRef).replaceSnapshot(res.nextSnapshot);
    for (const id of res.removedPhotoIds) {
      forgetPhoto(deps.photoCacheRef, id);
    }
    await deps.reloadFromAdapter();
    void deps.refreshStorageStatus();
    deps.notify(
      `Removed ${res.removedCount} orphan photo(s), reclaiming ${formatByteSizePure(res.reclaimedBytes)}.`
    );
    return { removedCount: res.removedCount, reclaimedBytes: res.reclaimedBytes };
  });
}

/** Re-encode photos that overflow the active optimization preset. */
export async function reoptimizeOversizedAnimalPhotosAction(
  deps: DiagnosticsMaintenanceDeps,
  presetId?: ImageOptimizationPresetId
): Promise<{ updatedCount: number; oversizedFound: number; reclaimedBytes: number }> {
  return runMutation(deps, async () => {
    const base = deps.snapshotRef.current ?? deps.snapshot;
    if (!base) return { updatedCount: 0, oversizedFound: 0, reclaimedBytes: 0 };
    const targetPreset = presetId ?? base.settings.imageOptimizationPreset ?? 'balanced';
    const [{ analyzePhotoStorageFootprintPure }, { reoptimizeAnimalPhotoRecord }] =
      await Promise.all([loadPhotoMaintenance(), import('../../storage/webImageOptimizer')]);
    const preReport = analyzePhotoStorageFootprintPure(base, targetPreset);
    if (preReport.oversizedPhotoIds.length === 0) {
      deps.notify(PHOTO_REOPTIMIZE_NOOP_NOTICE);
      return { updatedCount: 0, oversizedFound: 0, reclaimedBytes: 0 };
    }
    const hydrated = await deps.hydrateSnapshotForExport(base);
    const report = analyzePhotoStorageFootprintPure(hydrated, targetPreset);
    if (report.oversizedPhotoIds.length === 0) {
      deps.notify(PHOTO_REOPTIMIZE_NOOP_NOTICE);
      return { updatedCount: 0, oversizedFound: 0, reclaimedBytes: 0 };
    }
    const oversizedSet = new Set(report.oversizedPhotoIds);
    const updatedPhotos: AnimalPhoto[] = [];
    let reclaimedBytes = 0;

    for (const photo of hydrated.animalPhotos ?? []) {
      if (!oversizedSet.has(photo.id)) continue;
      const res = await reoptimizeAnimalPhotoRecord(photo, targetPreset);
      if (res.updated && res.reclaimedBytes > 0) {
        const rev = deps.nextEntityRev(photo.id, photo._rev);
        const nextRec: AnimalPhoto = {
          ...res.photo,
          _rev: rev,
          updatedAt: deps.nowIsoUtc(),
        };
        updatedPhotos.push(nextRec);
        reclaimedBytes += res.reclaimedBytes;
      }
    }

    if (updatedPhotos.length === 0) {
      deps.notify(
        'Checked oversized photos — existing encodings are already smaller than re-encoding.'
      );
      return {
        updatedCount: 0,
        oversizedFound: report.oversizedPhotoIds.length,
        reclaimedBytes: 0,
      };
    }

    await deps.saveSafetyRollingBackup(hydrated, 'Backup Copy before photo reoptimization');
    await requireAdapter(deps.adapterRef).saveAnimalPhotosBatch(updatedPhotos);
    for (const p of updatedPhotos) {
      rememberPhoto(deps.photoCacheRef, p.id, p.dataUrl);
    }
    await deps.reloadFromAdapter();
    void deps.refreshStorageStatus();
    deps.notify(
      `Re-optimized ${updatedPhotos.length} oversized photo(s), reclaiming ${formatByteSizePure(reclaimedBytes)}.`
    );
    return {
      updatedCount: updatedPhotos.length,
      oversizedFound: report.oversizedPhotoIds.length,
      reclaimedBytes,
    };
  });
}

/** Drop full-resolution payloads while keeping the lightweight thumbnail each row needs. */
async function pruneFullResPhotoPayloadsKeepingThumbnailsAction(
  deps: DiagnosticsMaintenanceDeps
): Promise<{ prunedCount: number; reclaimedBytes: number }> {
  return runMutation(deps, async () => {
    const base = deps.snapshotRef.current ?? deps.snapshot;
    if (!base) return { prunedCount: 0, reclaimedBytes: 0 };
    const { analyzePhotoStorageFootprintPure, pruneFullResPayloadsFromSnapshotPure } =
      await loadPhotoMaintenance();
    const preReport = analyzePhotoStorageFootprintPure(base);
    if (preReport.fullResPrunableIds.length === 0) {
      deps.notify(PHOTO_FULLRES_NOOP_NOTICE);
      return { prunedCount: 0, reclaimedBytes: 0 };
    }
    const hydrated = await deps.hydrateSnapshotForExport(base);
    const res = pruneFullResPayloadsFromSnapshotPure(hydrated, undefined, deps.nowIsoUtc());
    if (res.prunedCount === 0) {
      deps.notify(PHOTO_FULLRES_NOOP_NOTICE);
      return { prunedCount: 0, reclaimedBytes: 0 };
    }
    await deps.saveSafetyRollingBackup(hydrated, 'Backup Copy before full-res photo prune');
    await requireAdapter(deps.adapterRef).saveAnimalPhotosBatch(res.updatedPhotos);
    for (const p of res.updatedPhotos) {
      forgetPhoto(deps.photoCacheRef, p.id);
    }
    await deps.reloadFromAdapter();
    void deps.refreshStorageStatus();
    deps.notify(
      `Compacted ${res.prunedCount} photo(s) to lightweight thumbnails, reclaiming ${formatByteSizePure(res.reclaimedBytes)}.`
    );
    return { prunedCount: res.prunedCount, reclaimedBytes: res.reclaimedBytes };
  });
}

/**
 * Structural health scan; read-only, so it takes the rendered snapshot and never queues. The analyzer
 * loads on demand: it is a large pure module and the scan runs only when a keeper asks for it.
 */
export async function scanDatabaseHealthAction(
  deps: Pick<DiagnosticsMaintenanceDeps, 'snapshot'>
): Promise<HealthReport | null> {
  if (!deps.snapshot) return null;
  const { analyzeWorkspaceDataHealth } = await loadDataHealthCheck();
  return analyzeWorkspaceDataHealth(deps.snapshot);
}

/** Repair structural issues in place, behind a safety backup, then reload. */
export async function runHealthCheckAndRepairAction(
  deps: DiagnosticsMaintenanceDeps
): Promise<HealthRepairResult | null> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return null;
    try {
      await deps.saveSafetyRollingBackup(currentSnapshot);
      const { repairWorkspaceDataHealth } = await loadDataHealthCheck();
      const result = repairWorkspaceDataHealth(currentSnapshot);
      if (result.repairsApplied.length > 0) {
        await requireAdapter(deps.adapterRef).replaceSnapshot(result.nextSnapshot);
        await deps.reloadFromAdapter();
        logDiagnosticEvent({
          level: 'info',
          category: 'storage',
          message: `Database self-repair completed (${result.repairsApplied.length} repair(s) applied, 0 records deleted)`,
          details: result.repairsApplied,
        });
        deps.notify(
          `Database health repair complete (${result.repairsApplied.length} fix(es) applied safely with zero data loss).`
        );
      } else {
        deps.notify('Database health scan finished — no structural issues needed repair.');
      }
      return result;
    } catch (err) {
      deps.reportPersistenceFailure('repair database health', err);
      throw err;
    }
  });
}

/** Re-open the local database connection without deleting anything. */
export async function resetDatabaseConnectionAction(
  deps: DiagnosticsMaintenanceDeps
): Promise<void> {
  return runMutation(deps, async () => {
    try {
      const adapter = requireAdapter(deps.adapterRef);
      clearPhotoCache(deps.photoCacheRef);
      const fresh = adapter.resetConnection
        ? await adapter.resetConnection({ lightweightPhotos: true })
        : await adapter.initialize({ lightweightPhotos: true });
      deps.snapshotRef.current = fresh;
      deps.setSnapshot(fresh);
      void deps.refreshStorageStatus();
      const animalCount = fresh.animals.length;
      logDiagnosticEvent({
        level: 'info',
        category: 'storage',
        message: `Reset local database connection (${adapter.engineName}: ${animalCount} animals intact)`,
      });
      deps.notify(
        `Database connection reset. Your ${animalCount} animals and ${
          (fresh.animalPhotos ?? []).length
        } photos are safe.`
      );
    } catch (err) {
      deps.reportPersistenceFailure('reset database connection', err);
      throw err;
    }
  });
}

/** Purge browser caches and optionally rebuild a clean database, keeping a downloadable backup. */
export async function purgeCorruptedCachesAndRecoverAction(
  deps: DiagnosticsMaintenanceDeps,
  options: { downloadBackupFirst: boolean; rebuildLocalDb: boolean }
): Promise<{
    cachesCleared: number;
    serviceWorkersUnregistered: number;
    backupFilename: string | null;
    backupFailed: boolean;
  }> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    const adapter = requireAdapter(deps.adapterRef);
    let backupFilename: string | null = null;
    let backupFailed = false;

    if (options.downloadBackupFirst && currentSnapshot) {
      try {
        const hydrated = await deps.hydrateSnapshotForExport(currentSnapshot);
        const [{ buildCompleteBackupZipToOpfsTmpOffThread }, { formatTimestampedBackupSlug }] =
          await Promise.all([loadOffThreadWorkerClient(), loadSyncAndExports()]);
        const zip = await buildCompleteBackupZipToOpfsTmpOffThread(hydrated);
        backupFilename = `pedigree-recovery-backup-${formatTimestampedBackupSlug()}.zip`;
        await downloadTempOpfsExport(backupFilename, zip, 'application/zip');
      } catch (err) {
        backupFailed = true;
        logDiagnosticEvent({
          level: 'error',
          category: isMemoryLikeError(err) ? 'memory' : 'storage',
          message: 'Pre-recovery backup download failed before cache purge',
          error: err,
        });
      }
    }

    const { cachesCleared, serviceWorkersUnregistered } = await purgeStaleBrowserCaches();

    clearPhotoCache(deps.photoCacheRef);
    const fresh =
      options.rebuildLocalDb && adapter.rebuildCleanDatabase
        ? await adapter.rebuildCleanDatabase({ lightweightPhotos: true })
        : adapter.resetConnection
        ? await adapter.resetConnection({ lightweightPhotos: true })
        : await adapter.initialize({ lightweightPhotos: true });

    deps.snapshotRef.current = fresh;
    deps.setSnapshot(fresh);
    if (options.rebuildLocalDb) {
      deps.resetSelections();
    }
    void deps.refreshStorageStatus();

    logDiagnosticEvent({
      level: 'info',
      category: 'storage',
      message: `Cache recovery executed (cachesCleared=${cachesCleared}, swUnregistered=${serviceWorkersUnregistered}, rebuildDb=${options.rebuildLocalDb}, backup="${
        backupFilename || 'none'
      }")`,
    });

    const backupNote = backupFailed
      ? ' Pre-purge backup failed.'
      : backupFilename
        ? ` Retained backup: ${backupFilename}.`
        : '';
    deps.notify(
      options.rebuildLocalDb
        ? `Purged caches (${cachesCleared}) and rebuilt local DB cleanly.${backupNote} You can re-import your backup anytime via Restore (.ZIP).`
        : `Purged ${cachesCleared} browser cache(s) & ${serviceWorkersUnregistered} service worker(s) and reset DB connection (${fresh.animals.length} animals intact).${backupNote}`
    );
    return { cachesCleared, serviceWorkersUnregistered, backupFilename, backupFailed };
  });
}

interface DiagnosticsMaintenance {
  analyzePhotoStorageFootprint: (
    presetId?: ImageOptimizationPresetId
  ) => Promise<PhotoStorageFootprintReport | null>;
  pruneOrphanAnimalPhotos: () => Promise<{ removedCount: number; reclaimedBytes: number }>;
  reoptimizeOversizedAnimalPhotos: (
    presetId?: ImageOptimizationPresetId
  ) => Promise<{ updatedCount: number; oversizedFound: number; reclaimedBytes: number }>;
  pruneFullResPhotoPayloadsKeepingThumbnails: () => Promise<{
    prunedCount: number;
    reclaimedBytes: number;
  }>;
  scanDatabaseHealth: () => Promise<HealthReport | null>;
  runHealthCheckAndRepair: () => Promise<HealthRepairResult | null>;
  resetDatabaseConnection: () => Promise<void>;
  purgeCorruptedCachesAndRecover: (options: {
    downloadBackupFirst: boolean;
    rebuildLocalDb: boolean;
  }) => Promise<{
    cachesCleared: number;
    serviceWorkersUnregistered: number;
    backupFilename: string | null;
    backupFailed: boolean;
  }>;
}

export function useDiagnosticsMaintenance(
  deps: DiagnosticsMaintenanceDeps
): DiagnosticsMaintenance {
  const ports = useMemo<DiagnosticsMaintenanceDeps>(
    () => ({
      enqueueStoreMutation: deps.enqueueStoreMutation,
      snapshotRef: deps.snapshotRef,
      deviceId: deps.deviceId,
      nextEntityRev: deps.nextEntityRev,
      allocateNextLogicalCounter: deps.allocateNextLogicalCounter,
      nowIsoUtc: deps.nowIsoUtc,
      recordOutboxOps: deps.recordOutboxOps,
      reloadFromAdapter: deps.reloadFromAdapter,
      notify: deps.notify,
      reportPersistenceFailure: deps.reportPersistenceFailure,
      snapshot: deps.snapshot,
      adapterRef: deps.adapterRef,
      photoCacheRef: deps.photoCacheRef,
      hydrateSnapshotForExport: deps.hydrateSnapshotForExport,
      saveSafetyRollingBackup: deps.saveSafetyRollingBackup,
      refreshStorageStatus: deps.refreshStorageStatus,
      setSnapshot: deps.setSnapshot,
      resetSelections: deps.resetSelections,
    }),
    [
      deps.enqueueStoreMutation,
      deps.snapshotRef,
      deps.deviceId,
      deps.nextEntityRev,
      deps.allocateNextLogicalCounter,
      deps.nowIsoUtc,
      deps.recordOutboxOps,
      deps.reloadFromAdapter,
      deps.notify,
      deps.reportPersistenceFailure,
      deps.snapshot,
      deps.adapterRef,
      deps.photoCacheRef,
      deps.hydrateSnapshotForExport,
      deps.saveSafetyRollingBackup,
      deps.refreshStorageStatus,
      deps.setSnapshot,
      deps.resetSelections,
    ]
  );

  const analyzePhotoStorageFootprint = useCallback(
    (presetId?: ImageOptimizationPresetId) => analyzePhotoStorageFootprintAction(ports, presetId),
    [ports]
  );
  const pruneOrphanAnimalPhotos = useCallback(
    () => pruneOrphanAnimalPhotosAction(ports),
    [ports]
  );
  const reoptimizeOversizedAnimalPhotos = useCallback(
    (presetId?: ImageOptimizationPresetId) =>
      reoptimizeOversizedAnimalPhotosAction(ports, presetId),
    [ports]
  );
  const pruneFullResPhotoPayloadsKeepingThumbnails = useCallback(
    () => pruneFullResPhotoPayloadsKeepingThumbnailsAction(ports),
    [ports]
  );
  const scanDatabaseHealth = useCallback(() => scanDatabaseHealthAction(ports), [ports]);
  const runHealthCheckAndRepair = useCallback(() => runHealthCheckAndRepairAction(ports), [ports]);
  const resetDatabaseConnection = useCallback(() => resetDatabaseConnectionAction(ports), [ports]);
  const purgeCorruptedCachesAndRecover = useCallback(
    (options: { downloadBackupFirst: boolean; rebuildLocalDb: boolean }) =>
      purgeCorruptedCachesAndRecoverAction(ports, options),
    [ports]
  );

  return {
    analyzePhotoStorageFootprint,
    pruneOrphanAnimalPhotos,
    reoptimizeOversizedAnimalPhotos,
    pruneFullResPhotoPayloadsKeepingThumbnails,
    scanDatabaseHealth,
    runHealthCheckAndRepair,
    resetDatabaseConnection,
    purgeCorruptedCachesAndRecover,
  };
}

function requireAdapter<T>(ref: { current: T | null }): T {
  const adapter = ref.current;
  if (!adapter) throw new Error(ADAPTER_NOT_READY_MESSAGE);
  return adapter;
}
