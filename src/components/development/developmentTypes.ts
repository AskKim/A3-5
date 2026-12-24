/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The types the developer console's panels share — the screen's own props and the live resource snapshot the telemetry strip reads.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `DevelopmentScreenProps` moved here verbatim from `DevelopmentScreen.tsx` so the panels under
 * this folder can name their slices with `Pick<DevelopmentScreenProps, ...>` without importing the
 * screen back. Types only: nothing here emits code.
 */

import type { CloudSyncClientState } from '../../app/ports/cloudAppFolderSync';
import type { HealthRepairResult, HealthReport } from '../../domain/dataHealthCheck';
import type { VaultBackupMetadata } from '../../domain/backupVault';
import type { ImageOptimizationPresetId } from '../../domain/imageOptimizationSpec';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { PhotoStorageFootprintReport } from '../../domain/photoMaintenance';
import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import type { BackupSyncStatus } from '../../app/ports/localSyncChannels';
import type {
  getTrackedActiveResourceCounts,
  probeBroadcastChannelSupport,
  probeLocalStorageSupport,
} from '../../app/ports/storageProbes';
import type { getActiveOpfsHandleCount, getActiveTempFiles } from '../../app/ports/opfsStorage';
import type {
  RollingBackupMeta,
  StorageProtectionStatus,
} from '../../app/ports/storageProtection';
import type { ImportExportHubSection } from '../ImportExportHubScreen';

export interface DevelopmentScreenProps {
  snapshot: WorkspaceSnapshot;
  engineName: string;
  storageStatus: StorageProtectionStatus | null;
  opfsSupported: boolean;
  opfsVaultBackups: VaultBackupMetadata[];
  deviceCapability: DeviceCapabilityController;
  deviceId?: string;
  rollingBackups?: RollingBackupMeta[];
  syncOperations?: SyncOperation[];
  syncConflicts?: SyncConflictEntry[];
  backupSyncStatus?: BackupSyncStatus | null;
  cloudSyncState?: CloudSyncClientState | null;
  onSyncVaultToSyncFolderNow?: () => Promise<unknown> | void;
  onBackToSettings: () => void;
  onOpenImportExportHub?: (section?: ImportExportHubSection) => void;
  onOpenPromptsDirectory?: () => void;
  onOpenSuggestionsBacklog?: () => void;
  onRefreshStorageStatus: () => Promise<StorageProtectionStatus>;
  onRequestPersistentStorage: () => Promise<StorageProtectionStatus> | void;
  onPurgeOpfsTmp: () => Promise<{ filesRemoved: number; bytesFreed: number }>;
  onClearLocalSyncAndReminderState: () => Promise<void>;
  recordBackupExport: (
    format: 'zip' | 'sqlite' | 'json',
    fileName?: string
  ) => Promise<void> | void;
  onAnalyzePhotoFootprint?: (
    presetId?: ImageOptimizationPresetId
  ) => Promise<PhotoStorageFootprintReport | null>;
  onPruneOrphanPhotos?: () => Promise<{ removedCount: number; reclaimedBytes: number }>;
  onReoptimizeOversizedPhotos?: (
    presetId?: ImageOptimizationPresetId
  ) => Promise<{ updatedCount: number; oversizedFound: number; reclaimedBytes: number }>;
  onPruneFullResPhotoPayloads?: () => Promise<{ prunedCount: number; reclaimedBytes: number }>;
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
  onSaveManualOpfsVaultBackup?: (note?: string) => Promise<unknown> | void;
  onCreateVerifiedPreUpgradeBackup?: () => Promise<{
    verified: boolean;
    checksumSha256: string;
    fileName: string;
  } | null>;
  onSeedAllSpecies: () => Promise<void> | void;
  onClearAllRecords: () => Promise<void> | void;
  onRestoreFactoryDefaults: () => Promise<void> | void;
}

/**
 * The live browser handles the runtime workspaces read. Field types are the ports' own returns, so
 * a port signature change surfaces here instead of drifting.
 */
export interface LiveResourceSnapshot {
  counts: ReturnType<typeof getTrackedActiveResourceCounts>;
  activeOpfsHandles: ReturnType<typeof getActiveOpfsHandleCount>;
  activeTmpFiles: ReturnType<typeof getActiveTempFiles>;
  tabId: string;
  lsProbe: ReturnType<typeof probeLocalStorageSupport>;
  hasSessionStorage: boolean;
  hasBroadcastChannel: ReturnType<typeof probeBroadcastChannelSupport>;
  hasWebLocks: boolean;
  isStandalone: boolean;
}

/** One row of the browser capability matrix in the runtime workspace. */
export interface BrowserMatrixEntry {
  id: string;
  label: string;
  supported: boolean;
  detail: string;
}
