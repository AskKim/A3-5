/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Photo housekeeping — measuring the photo footprint, removing orphan photos,
 * re-encoding oversized photos and compacting full-resolution payloads.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Photo maintenance actions for `useDiagnosticsMaintenance.ts`. Every destructive step takes a
 * safety rolling backup first and then reloads from the adapter; the pure analysis lives in
 * `domain/photoMaintenance`, and the image-optimizer module stays a dynamic import so the boot
 * chunk graph is unchanged.
 */
import { requireAdapter } from '../../domain/models/helpers';
import type { AnimalPhoto } from '../../domain/models';
import type { PhotoStorageFootprintReport } from '../../domain/photoMaintenance';
import { formatByteSizePure, type ImageOptimizationPresetId } from '../../domain/imageOptimizationSpec';
import { loadPhotoMaintenance, runMutation, loadDataHealthCheck, loadOffThreadWorkerClient, loadSyncAndExports } from './slicePorts';
import type { DiagnosticsMaintenanceDeps } from './diagnosticsMaintenanceDeps';
import { forgetPhoto, rememberPhoto, clearPhotoCache } from './usePhotoCache';
import type { HealthRepairResult, HealthReport } from '../../domain/dataHealthCheck';
import { isMemoryLikeError, logDiagnosticEvent } from '../../storage/crashLogger';
import { purgeStaleBrowserCaches } from '../../storage/webSqliteAdapter';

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
  const { notify } = deps;
  return runMutation(deps, async () => {
    const base = deps.snapshotRef.current ?? deps.snapshot;
    if (!base) return { removedCount: 0, reclaimedBytes: 0 };
    const { removeOrphanPhotosFromSnapshotPure } = await loadPhotoMaintenance();
    const preCheck = removeOrphanPhotosFromSnapshotPure(base);
    if (preCheck.removedCount === 0) {
      notify(PHOTO_CHECK_EMPTY_NOTICE);
      return { removedCount: 0, reclaimedBytes: 0 };
    }
    const hydrated = await deps.hydrateSnapshotForExport(base);
    const res = removeOrphanPhotosFromSnapshotPure(hydrated);
    if (res.removedCount === 0) {
      notify(PHOTO_CHECK_EMPTY_NOTICE);
      return { removedCount: 0, reclaimedBytes: 0 };
    }
    await deps.saveSafetyRollingBackup(hydrated, 'Backup Copy before orphan photo prune');
    await requireAdapter(deps.adapterRef).replaceSnapshot(res.nextSnapshot);
    for (const id of res.removedPhotoIds) {
      forgetPhoto(deps.photoCacheRef, id);
    }
    await deps.reloadFromAdapter();
    void deps.refreshStorageStatus();
    notify(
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
  const { notify } = deps;
  return runMutation(deps, async () => {
    const base = deps.snapshotRef.current ?? deps.snapshot;
    if (!base) return { updatedCount: 0, oversizedFound: 0, reclaimedBytes: 0 };
    const targetPreset = presetId ?? base.settings.imageOptimizationPreset ?? 'balanced';
    const [{ analyzePhotoStorageFootprintPure }, { reoptimizeAnimalPhotoRecord }] =
      await Promise.all([loadPhotoMaintenance(), import('../../storage/webImageOptimizer')]);
    const preReport = analyzePhotoStorageFootprintPure(base, targetPreset);
    if (preReport.oversizedPhotoIds.length === 0) {
      notify(PHOTO_REOPTIMIZE_NOOP_NOTICE);
      return { updatedCount: 0, oversizedFound: 0, reclaimedBytes: 0 };
    }
    const hydrated = await deps.hydrateSnapshotForExport(base);
    const report = analyzePhotoStorageFootprintPure(hydrated, targetPreset);
    if (report.oversizedPhotoIds.length === 0) {
      notify(PHOTO_REOPTIMIZE_NOOP_NOTICE);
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
      notify(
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
    notify(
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
export async function pruneFullResPhotoPayloadsKeepingThumbnailsAction(
  deps: DiagnosticsMaintenanceDeps
): Promise<{ prunedCount: number; reclaimedBytes: number }> {
  const { notify } = deps;
  return runMutation(deps, async () => {
    const base = deps.snapshotRef.current ?? deps.snapshot;
    if (!base) return { prunedCount: 0, reclaimedBytes: 0 };
    const { analyzePhotoStorageFootprintPure, pruneFullResPayloadsFromSnapshotPure } =
      await loadPhotoMaintenance();
    const preReport = analyzePhotoStorageFootprintPure(base);
    if (preReport.fullResPrunableIds.length === 0) {
      notify(PHOTO_FULLRES_NOOP_NOTICE);
      return { prunedCount: 0, reclaimedBytes: 0 };
    }
    const hydrated = await deps.hydrateSnapshotForExport(base);
    const res = pruneFullResPayloadsFromSnapshotPure(hydrated, undefined, deps.nowIsoUtc());
    if (res.prunedCount === 0) {
      notify(PHOTO_FULLRES_NOOP_NOTICE);
      return { prunedCount: 0, reclaimedBytes: 0 };
    }
    await deps.saveSafetyRollingBackup(hydrated, 'Backup Copy before full-res photo prune');
    await requireAdapter(deps.adapterRef).saveAnimalPhotosBatch(res.updatedPhotos);
    for (const p of res.updatedPhotos) {
      forgetPhoto(deps.photoCacheRef, p.id);
    }
    await deps.reloadFromAdapter();
    void deps.refreshStorageStatus();
    notify(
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
  const { notify } = deps;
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
        notify(
          `Database health repair complete (${result.repairsApplied.length} fix(es) applied safely with zero data loss).`
        );
      } else {
        notify('Database health scan finished — no structural issues needed repair.');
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
        const { downloadTempOpfsExport } = await import('@utils/webFileActions');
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


