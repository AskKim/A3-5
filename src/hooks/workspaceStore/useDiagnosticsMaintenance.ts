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
 * clears the selected animal via `resetSelections`. The action bodies live in
 * `diagnosticsMaintenanceUnits.ts` and load on demand through the existing lazy `aiStudioShared`
 * chunk, so the first screen carries only these wrappers and pays no request.
 */

import { useCallback, useMemo } from 'react';
import type { ImageOptimizationPresetId } from '../../domain/imageOptimizationSpec';
import type {
  DiagnosticsMaintenance,
  DiagnosticsMaintenanceDeps,
} from './diagnosticsMaintenanceDeps';

export type {
  DiagnosticsMaintenance,
  DiagnosticsMaintenanceDeps,
  DiagnosticsMaintenanceStoragePort,
} from './diagnosticsMaintenanceDeps';

type DiagnosticsMaintenanceActionExports = typeof import('./diagnosticsMaintenanceUnits');

/** Loads the action bodies once, on the first diagnostics-maintenance action that needs them. */
const loadDiagnosticsMaintenanceActions = () => import('./diagnosticsMaintenanceUnits');

const lazyDiagnosticsMaintenanceAction = <T extends (...args: never[]) => unknown>(
  name: keyof DiagnosticsMaintenanceActionExports
): T =>
  ((...args: unknown[]) =>
    loadDiagnosticsMaintenanceActions().then((actions) =>
      (actions[name] as unknown as (...input: unknown[]) => unknown)(...args)
    )) as unknown as T;

export const analyzePhotoStorageFootprintAction = lazyDiagnosticsMaintenanceAction<
  DiagnosticsMaintenanceActionExports['analyzePhotoStorageFootprintAction']
>('analyzePhotoStorageFootprintAction');
export const pruneOrphanAnimalPhotosAction = lazyDiagnosticsMaintenanceAction<
  DiagnosticsMaintenanceActionExports['pruneOrphanAnimalPhotosAction']
>('pruneOrphanAnimalPhotosAction');
export const reoptimizeOversizedAnimalPhotosAction = lazyDiagnosticsMaintenanceAction<
  DiagnosticsMaintenanceActionExports['reoptimizeOversizedAnimalPhotosAction']
>('reoptimizeOversizedAnimalPhotosAction');
export const pruneFullResPhotoPayloadsKeepingThumbnailsAction =
  lazyDiagnosticsMaintenanceAction<
    DiagnosticsMaintenanceActionExports['pruneFullResPhotoPayloadsKeepingThumbnailsAction']
  >('pruneFullResPhotoPayloadsKeepingThumbnailsAction');
export const scanDatabaseHealthAction = lazyDiagnosticsMaintenanceAction<
  DiagnosticsMaintenanceActionExports['scanDatabaseHealthAction']
>('scanDatabaseHealthAction');
export const runHealthCheckAndRepairAction = lazyDiagnosticsMaintenanceAction<
  DiagnosticsMaintenanceActionExports['runHealthCheckAndRepairAction']
>('runHealthCheckAndRepairAction');
export const resetDatabaseConnectionAction = lazyDiagnosticsMaintenanceAction<
  DiagnosticsMaintenanceActionExports['resetDatabaseConnectionAction']
>('resetDatabaseConnectionAction');
export const purgeCorruptedCachesAndRecoverAction = lazyDiagnosticsMaintenanceAction<
  DiagnosticsMaintenanceActionExports['purgeCorruptedCachesAndRecoverAction']
>('purgeCorruptedCachesAndRecoverAction');

export function useDiagnosticsMaintenance(
  deps: DiagnosticsMaintenanceDeps
): DiagnosticsMaintenance {
  const { adapterRef, allocateNextLogicalCounter, deviceId, enqueueStoreMutation, hydrateSnapshotForExport, nextEntityRev, notify, nowIsoUtc, photoCacheRef, recordOutboxOps, refreshStorageStatus, reloadFromAdapter, reportPersistenceFailure, resetSelections, saveSafetyRollingBackup, setSnapshot, snapshot, snapshotRef } = deps;
  const ports = useMemo<DiagnosticsMaintenanceDeps>(
    () => ({
      enqueueStoreMutation: enqueueStoreMutation,
      snapshotRef: snapshotRef,
      deviceId: deviceId,
      nextEntityRev: nextEntityRev,
      allocateNextLogicalCounter: allocateNextLogicalCounter,
      nowIsoUtc: nowIsoUtc,
      recordOutboxOps: recordOutboxOps,
      reloadFromAdapter: reloadFromAdapter,
      notify: notify,
      reportPersistenceFailure: reportPersistenceFailure,
      snapshot: snapshot,
      adapterRef: adapterRef,
      photoCacheRef: photoCacheRef,
      hydrateSnapshotForExport: hydrateSnapshotForExport,
      saveSafetyRollingBackup: saveSafetyRollingBackup,
      refreshStorageStatus: refreshStorageStatus,
      setSnapshot: setSnapshot,
      resetSelections: resetSelections,
    }),
    [
      enqueueStoreMutation,
      snapshotRef,
      deviceId,
      nextEntityRev,
      allocateNextLogicalCounter,
      nowIsoUtc,
      recordOutboxOps,
      reloadFromAdapter,
      notify,
      reportPersistenceFailure,
      snapshot,
      adapterRef,
      photoCacheRef,
      hydrateSnapshotForExport,
      saveSafetyRollingBackup,
      refreshStorageStatus,
      setSnapshot,
      resetSelections,
    ]
  );

  const analyzePhotoStorageFootprint = useCallback(
    (presetId?: ImageOptimizationPresetId) =>
      analyzePhotoStorageFootprintAction(ports, presetId),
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
  const scanDatabaseHealth = useCallback(
    () => scanDatabaseHealthAction(ports),
    [ports]
  );
  const runHealthCheckAndRepair = useCallback(
    () => runHealthCheckAndRepairAction(ports),
    [ports]
  );
  const resetDatabaseConnection = useCallback(
    () => resetDatabaseConnectionAction(ports),
    [ports]
  );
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
