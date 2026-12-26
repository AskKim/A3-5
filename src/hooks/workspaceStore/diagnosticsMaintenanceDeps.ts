/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The ports and the result shape the storage housekeeping slice receives from the store.
 * PART 2 — FOR AI / DEVELOPERS: Shared dependency and result types for `useDiagnosticsMaintenance.ts`
 * and its photo-maintenance and database-recovery units.
 */
import type { MutableRefObject } from 'react';
import type { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import type { PhotoStorageFootprintReport } from '../../domain/photoMaintenance';
import type { ImageOptimizationPresetId } from '../../domain/imageOptimizationSpec';
import type { HealthRepairResult, HealthReport } from '../../domain/dataHealthCheck';
import type { clearPhotoCache } from './usePhotoCache';
import type { SliceCorePorts } from './slicePorts';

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

export interface DiagnosticsMaintenance {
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
