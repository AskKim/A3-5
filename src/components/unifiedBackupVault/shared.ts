/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared constants, class-name shorthands, types and helpers for the backup vault panel split.
 *
 * PART 1 — FOR HUMANS: Shared constants, class shorthands, types and helpers for the Local Backups panel split.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Exports the panel props and row types, restore button names and shared styling values.
 */
import type { VaultBackupMetadata } from '../../domain/backupVault';
import type { DeviceCapabilityTierNumber } from '../../domain/deviceCapability';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { BackupSyncStatus } from '../../app/ports/localSyncChannels';
import type { OpfsPruneSyncWarning } from '../../app/ports/opfsStorage';
import type { RollingBackupMeta } from '../../app/ports/storageProtection';
import type { BackupDrillSummary, SnapshotDiffSummary } from '../../domain/snapshotCompare';
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { formatLocalDateTime } from '../../domain/localeFormatter';

export const MUTED = 'text-[var(--workspace-muted)]';
export const INK = 'text-[var(--workspace-ink)]';
export const B = 'border-[var(--workspace-border)]';
export const S = 'bg-[var(--workspace-surface)]';
export const C = 'bg-[var(--workspace-canvas)]';
export const H = 'hover:bg-[var(--workspace-subtle)]';
export const D = 'disabled:opacity-50';
export const TB = 'text-base';
export const RXL = 'rounded-xl';
export const RLG = 'rounded-lg';
export const NW = 'whitespace-nowrap';
export const FS = 'font-semibold';
export const IFI = 'inline-flex items-center';
export const SHARED_CLASS_5 = `px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${TB}`;
export const SHARED_CLASS_6 = `basis-full min-w-0 max-w-full break-words ${TB} ${INK}`;
export const SHARED_CLASS_7 = `font-medium ${INK} flex flex-wrap items-center gap-x-1.5`;
export const SHARED_CLASS_8 = `${TB} ${MUTED} tabular-nums shrink-0 sm:font-mono`;
export const SHARED_CLASS_9 = 'flex flex-wrap items-center gap-1.5 max-w-full';
export const SHARED_CLASS_10 = `${TB} font-mono tabular-nums ${MUTED}`;
export const SHARED_CLASS_11 = `${TB} ${MUTED}`;
export const SHARED_CLASS_12 = 'flex flex-wrap items-start justify-between gap-2';
export const SHARED_TEXT_1 = 'vault-sync-availability-reason';

export function fieldLengthHint(value: string, max: number): string {
  const remaining = Math.max(0, max - value.length);
  const maxLabel = max.toLocaleString('en-US');
  return remaining === 0
    ? `Field is full (${maxLabel} characters max). Extra text is not added.`
    : `${remaining.toLocaleString('en-US')} character${remaining === 1 ? '' : 's'} left (${maxLabel} max).`;
}

export const ROLLING_BACKUP_KIND_LABEL = 'Backup Copy (Fallback)';
export const RESTORE_REPLACES_NOTICE =
  'Restoring replaces all records on this device with the backup. It does not merge. A Backup Copy of your current workspace is saved first in Local Backups when there are records to save.';
export const DELETE_VAULT_ERROR = 'Could not delete this Backup Copy. Try again.';

export function restoreBackupButtonName(kindLabel: string, timestampIso: string, byteSize: number): string {
  return `Restore ${kindLabel} from ${formatLocalDateTime(timestampIso)}, ${formatByteSizePure(byteSize)}`;
}

export type OpenedBackup = VaultBackupMetadata & { inspection: PreRestoreArchiveInspection };

export interface UnifiedBackupVaultPanelProps {
  opfsSupported: boolean;
  opfsBackups: VaultBackupMetadata[];
  rollingBackups: RollingBackupMeta[];
  coldBundlesCount: number;
  archivedAnimalsCount: number;
  deviceTier?: DeviceCapabilityTierNumber;
  backupSyncStatus?: BackupSyncStatus | null;
  pruneSyncWarning?: OpfsPruneSyncWarning | null;
  onSaveManualVaultBackup: (note?: string) => Promise<unknown> | void;
  onRestoreOpfsBackup: (key: string) => Promise<void>;
  onDownloadOpfsBackup: (key: string) => Promise<void>;
  onDeleteOpfsBackup: (key: string) => Promise<void>;
  onRestoreRollingBackup: (key: string) => Promise<void>;
  onDeleteRollingBackup: (key: string) => Promise<void>;
  onOpenColdStoreModal: () => void;
  onConnectBackupSync?: () => Promise<unknown>;
  onReauthorizeBackupSync?: () => Promise<unknown>;
  onDisconnectBackupSync?: () => Promise<unknown>;
  onSyncVaultToSyncNow?: () => Promise<unknown>;
  onDismissPruneWarning?: () => void;
  /** Current workspace snapshot, for the quiet Rescue Bundle link owned by `rescue-bundle`. */
  snapshot?: WorkspaceSnapshot;
  /** Current workspace snapshot used by the backup compare and safety check. */
  liveSnapshot?: WorkspaceSnapshot;
}

export interface BackupCompareState {
  title: string;
  subtitle: string;
  restoreTargetKey: string | null;
  diff: SnapshotDiffSummary;
  drillSummary: BackupDrillSummary | null;
  isSandbox: boolean;
}
