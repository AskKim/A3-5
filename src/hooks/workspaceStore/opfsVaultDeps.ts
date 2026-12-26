/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared deps type for the backup vault slice — what the hook and its save and restore actions take.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useOpfsVaultActions.ts` so the save action, the restore actions and the hook share
 * one deps type without importing the hook.
 */
import type { VaultBackupMetadata } from '../../domain/backupVault';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { SliceRestorePorts } from './slicePorts';

/** The OPFS vault + download primitives this slice calls. */
export interface OpfsVaultStoragePort {
  isOpfsSupported: typeof import('../../storage/opfsStorage').isOpfsSupported;
  saveRollingSnapshotBackup: typeof import('../../storage/storageProtection').saveRollingSnapshotBackup;
  saveOpfsVaultBackup: typeof import('../../storage/opfsStorage').saveOpfsVaultBackup;
  loadOpfsVaultBackup: typeof import('../../storage/opfsStorage').loadOpfsVaultBackup;
  readOpfsVaultBackupBlob: typeof import('../../storage/opfsStorage').readOpfsVaultBackupBlob;
  deleteOpfsVaultBackup: typeof import('../../storage/opfsStorage').deleteOpfsVaultBackup;
  downloadBlobDirect: typeof import('@utils/webFileActions').downloadBlobDirect;
}

export interface OpfsVaultDeps extends SliceRestorePorts {
  notify: (message: string) => void;
  reportPersistenceFailure: (action: string, error: unknown) => void;
  /** React state snapshot, read by save so a manual save captures what the user sees. */
  snapshot: WorkspaceSnapshot | null;
  /** Latest committed snapshot, read by restore inside the queued mutation. */
  snapshotRef: { current: WorkspaceSnapshot | null };
  opfsVaultBackups: readonly VaultBackupMetadata[];
  hydrateSnapshotForExport: (snapshot: WorkspaceSnapshot) => Promise<WorkspaceSnapshot>;
  mirrorToNativeVault: (snapshot: WorkspaceSnapshot) => Promise<unknown>;
  setActiveSpeciesName: (name: string) => void;
  reloadFromAdapter: () => Promise<void>;
  refreshStorageStatus: () => void | Promise<unknown>;
  recordBackupExport: (kind: 'json', fileName: string) => Promise<void>;
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  /** Reads back what the adapter committed; enables post-restore row-count verification. */
  readCommittedSnapshot?: () => Promise<WorkspaceSnapshot | null>;
  /** Test seam; production leaves this unset to use the real OPFS modules. */
  storage?: OpfsVaultStoragePort;
}
