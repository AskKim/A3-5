/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The machinery behind zero-cloud sync — the browser database rows a sync operation waits in, the device counter that keeps them in order, the delta files peers exchange, and the remembered folder the app writes them into.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Local Sync Storage Core, Delta Files & Persisted Folder Handles
 * (`src/storage/localSyncFolderHandles.ts`). Split unchanged out of `localSyncChannels.ts`, which
 * re-exports every public symbol here.
 *
 * Holds what the sync channels are built on: the IndexedDB `pedigree_sync_v1` open/lock helpers and
 * the checkpoint/outbox rows, the device id and monotonic logical counter, the delta payload builder
 * and parser, the persisted `sync_handles` records, and the File System Access folder sync
 * (`showDirectoryPicker`, reconnect, push, share) plus the Backup Sync offload target.
 *
 * Lives below `localSyncChannels.ts` in the module graph: the folder and delta jobs call this core,
 * so the core is here and the channels import it, never the reverse (`verify:layers` fails on a
 * circular module import). IndexedDB names, localStorage keys and outbox semantics are unchanged.
 *
 * Re-export barrel. The storage constants, IndexedDB core, delta files, device id and folder-sync
 * bodies live under `./localSyncFolderHandles/` by concern (R10(a)); every existing public export
 * stays at this path so all importers are unchanged.
 */

export {
  supportsDirectoryPicker,
  queryDirectoryHandleReadPermission,
  saveNamedDirectoryHandleToIdb,
  loadNamedDirectoryHandleFromIdb,
  deleteNamedDirectoryHandleFromIdb,
  getPersistedBackupSyncStatus,
  configureBackupSyncFolder,
  reauthorizeBackupSyncFolder,
  disconnectBackupSyncFolder,
} from './localSyncFolderHandles/folderHandles';

export {
  pushBackupPayloadToSyncFolder,
  resumePersistedDirectorySyncIfGranted,
  syncWithPickedDirectory,
  shareOrDownloadFile,
} from './localSyncFolderHandles/folderSync';

export {
  STORE_OUTBOX,
  STORE_CONFLICTS,
  STORE_CHECKPOINTS,
  LOGICAL_COUNTER_LS_KEY,
  SYNC_OUTBOX_LOCK_NAME,
  withCrossTabLock,
  createReadFailureReporter,
} from './localSyncFolderHandles/shared';

export type {
  SyncCheckpointRecord,
  BackupSyncStatus,
  SyncWritableFileStreamLike,
  SyncFileHandleLike,
  SyncDirectoryHandleLike,
  StoredHandleRecord,
} from './localSyncFolderHandles/types';

export { setBackupSyncHandleForTest } from './localSyncFolderHandles/types';

export { getOrCreateLocalDeviceId } from './localSyncFolderHandles/deviceId';

export {
  withSyncIdb,
  saveSyncCheckpointToIdb,
  clearSyncCheckpointFromIdb,
  appendSyncOperationsToIdb,
  queueSyncOperations,
} from './localSyncFolderHandles/indexedDb';

export {
  EncryptedSyncPassphraseError,
  getExportedSyncCounter,
  recordExportedSyncOperations,
  selectExportedOperationsToTrim,
} from './localSyncFolderHandles/syncPassphraseAndCounters';

export {
  utf8ByteLength,
  safeDeltaDeviceSegment,
  buildDeltaFilePayload,
  parseDeltaFileJson,
  parseDeltaFileTextAsync,
} from './localSyncFolderHandles/deltaFiles';
