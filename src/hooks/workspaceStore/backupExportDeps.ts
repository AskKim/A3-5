/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The ports and result shape the backup-export slice receives from the store.
 * PART 2 — FOR AI / DEVELOPERS: Shared dependency and result types for `useBackupExports.ts` and
 * its hydration and safety-copy units.
 */
import type { MutableRefObject } from 'react';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { BackupStatusEvaluation, LastBackupMeta } from '../../domain/backupStatus';
import type { IPlatformBridge } from '@engine/bridge/index';
import type { clearPhotoCache } from './usePhotoCache';

/** The adapter reads an export needs to hydrate a snapshot's photos. */
export interface BackupExportStoragePort {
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

export interface BackupExports {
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
