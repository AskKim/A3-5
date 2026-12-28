/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The record and folder-handle types used by local sync storage.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Handle and record types moved verbatim out of `src/storage/localSyncFolderHandles.ts` (R10(a));
 * the barrel re-exports the public types at the same path.
 */

export interface SyncCheckpointRecord {
  taskId: string;
  folderName: string;
  phase: 'scanning_peers' | 'writing_delta' | 'writing_master';
  peerFilesRead: number;
  incomingOpsQueued: number;
  updatedAtIso: string;
}

export interface BackupSyncStatus {
  supported: boolean;
  configured: boolean;
  folderName: string | null;
  configuredAtIso: string | null;
  permissionState: 'granted' | 'prompt' | 'denied' | 'unsupported';
  lastPushAtIso: string | null;
  lastPushFileName: string | null;
  lastPushError: string | null;
}

export interface StoredSyncMeta {
  folderName: string;
  configuredAtIso: string;
  lastPushAtIso?: string | null;
  lastPushFileName?: string | null;
  lastPushError?: string | null;
}

export interface SyncWritableFileStreamLike {
  write(data: string | Uint8Array | Blob | ArrayBuffer): Promise<void>;
  flush?(): void | Promise<void>;
  close(): void | Promise<void>;
}

export interface SyncFileHandleLike {
  kind?: 'file' | 'directory';
  name?: string;
  getFile?(): Promise<Blob | File>;
  createWritable?(): Promise<SyncWritableFileStreamLike>;
}

export interface SyncDirectoryHandleLike {
  kind?: 'directory';
  name?: string;
  queryPermission?(opts: { mode: 'read' | 'readwrite' }): Promise<'granted' | 'prompt' | 'denied'>;
  requestPermission?(opts: { mode: 'read' | 'readwrite' }): Promise<'granted' | 'prompt' | 'denied'>;
  entries?(): AsyncIterable<[string, SyncFileHandleLike]>;
  getDirectoryHandle?(
    name: string,
    opts?: { create?: boolean }
  ): Promise<SyncDirectoryHandleLike>;
  getFileHandle?(
    name: string,
    opts?: { create?: boolean }
  ): Promise<{
    createWritable?(): Promise<SyncWritableFileStreamLike>;
  }>;
}

export interface StoredHandleRecord {
  key: string;
  handle: SyncDirectoryHandleLike;
  folderName: string;
  configuredAtIso: string;
}

export let testSyncHandleOverride: SyncDirectoryHandleLike | null = null;
export function setBackupSyncHandleForTest(handle: SyncDirectoryHandleLike | null): void {
  testSyncHandleOverride = handle;
}
