/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * PART 1 — FOR HUMANS: The prop and filter types the crash/support panel and its nine cards share.
 * PART 2 — FOR AI / DEVELOPERS: `DiagnosticsAndSupportPanelProps` moved here verbatim so the bindings
 * hook and the extracted cards import it without a cycle; `LogFilterTab` moved with it.
 */
import type { WorkspaceSnapshot } from '../../domain/models';
import type { HealthReport, HealthRepairResult } from '../../domain/dataHealthCheck';
import type { ImageOptimizationPresetId } from '../../domain/imageOptimizationSpec';
import type { PhotoStorageFootprintReport } from '../../domain/photoMaintenance';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import type { StorageProtectionStatus } from '../../app/ports/storageProtection';

export interface DiagnosticsAndSupportPanelProps {
  snapshot: WorkspaceSnapshot;
  deviceCapability?: DeviceCapabilityController;
  storageStatus?: StorageProtectionStatus | null;
  onRefreshStorageStatus?: () => Promise<unknown> | void;
  onScanDatabaseHealth: () => Promise<HealthReport | null>;
  onRepairDatabaseHealth: () => Promise<HealthRepairResult | null>;
  onResetDatabaseConnection: () => Promise<void>;
  onPurgeCorruptedCaches: (options: {
    downloadBackupFirst: boolean;
    rebuildLocalDb: boolean;
  }) => Promise<{
    cachesCleared: number;
    serviceWorkersUnregistered: number;
    backupFilename: string | null;
    backupFailed?: boolean;
  }>;
  onLocateConflicts?: () => void;
  onHydrateSnapshotForExport?: (
    targetSnapshot?: WorkspaceSnapshot,
    filterSpecies?: string
  ) => Promise<WorkspaceSnapshot>;
  onAnalyzePhotoFootprint?: (
    presetId?: ImageOptimizationPresetId
  ) => Promise<PhotoStorageFootprintReport | null>;
  onPruneOrphanPhotos?: () => Promise<{ removedCount: number; reclaimedBytes: number }>;
  onReoptimizeOversizedPhotos?: (
    presetId?: ImageOptimizationPresetId
  ) => Promise<{ updatedCount: number; oversizedFound: number; reclaimedBytes: number }>;
  onPruneFullResPhotoPayloads?: () => Promise<{ prunedCount: number; reclaimedBytes: number }>;
  visibleSections?: 'all' | 'logs-and-support' | 'maintenance';
  collapsible?: boolean;
  expanded?: boolean;
  onToggleExpanded?: () => void;
}

export type LogFilterTab = 'all' | 'errors' | 'memory';
