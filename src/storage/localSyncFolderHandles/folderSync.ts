/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pushes backups and syncs delta files into the remembered local folder.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Folder push, resume, directory sync and picked-directory sync moved verbatim out of
 * `src/storage/localSyncFolderHandles.ts` (R10(a)); the barrel re-exports them at the same path.
 */

import {
  MAX_DELTA_BATCH_FILES,
  MAX_DELTA_JSON_BYTES,
  validateUploadFileSize,
} from '../../domain/inputSanitization';
import { SyncOperation } from '../../domain/syncOutbox';
import type { FileShareOutcome } from '@utils/webFileActions';
import { readBlobAsText } from '@utils/es2018Shims';
import { BackgroundPausedError, isDocumentHidden } from '../backgroundFreezeCoordinator';
import { logDiagnosticEvent } from '../crashLogger';
import { safeAwaitOpfsClose, safeAwaitOpfsFlush } from '@engine/storage/opfsStream';
import { encryptTextWithPassphrase } from '../passphraseCrypto';
import { getAdjustedNowIsoUtc } from '../storageProtection';
import { BACKUP_SYNC_ARCHIVE_SUBDIR, BACKUP_SYNC_FOLDER_NAME, reportSyncWriteFailure } from './shared';
import { SyncCheckpointRecord, SyncDirectoryHandleLike, testSyncHandleOverride } from './types';
import {
  clearSyncCheckpointFromIdb,
  queueSyncOperations,
  saveSyncCheckpointToIdb,
} from './indexedDb';
import {
  EncryptedSyncPassphraseError,
  recordExportedSyncOperations,
} from './syncPassphraseAndCounters';
import {
  buildDeltaFilePayload,
  parseDeltaFileTextAsync,
  safeDeltaDeviceSegment,
} from './deltaFiles';
import {
  loadBackupSyncHandleRecord,
  queryHandleReadWritePermission,
  readLocalSyncMeta,
  saveBackupSyncHandleToIdb,
  supportsDirectoryPicker,
  writeLocalSyncMeta,
} from './folderHandles';

/**
 * Silently pushes an expiring or pruned backup file to the user's connected local/synced folder
 * (`<SyncFolder>/pedigree-vault-archive/<fileName>`) before local retention deletes it.
 * Never triggers interactive permission prompts in the background.
 */
export async function pushBackupPayloadToSyncFolder(
  fileName: string,
  data: Uint8Array | Blob | string
): Promise<{
  ok: boolean;
  skippedReason?: 'unsupported' | 'not_configured' | 'permission_required' | 'write_failed';
  error?: string;
}> {
  const supported = supportsDirectoryPicker() || Boolean(testSyncHandleOverride);
  if (!supported) {
    return { ok: false, skippedReason: 'unsupported' };
  }
  const record = await loadBackupSyncHandleRecord();
  if (!record?.handle) {
    return { ok: false, skippedReason: 'not_configured' };
  }
  const perm = await queryHandleReadWritePermission(record.handle);
  if (perm !== 'granted') {
    const prev = readLocalSyncMeta();
    if (prev) {
      writeLocalSyncMeta({
        ...prev,
        lastPushError: 'Folder permission needs re-authorization before background offload.',
      });
    }
    return { ok: false, skippedReason: 'permission_required' };
  }

  try {
    const archiveDir =
      typeof record.handle.getDirectoryHandle === 'function'
        ? await record.handle.getDirectoryHandle(BACKUP_SYNC_ARCHIVE_SUBDIR, { create: true })
        : record.handle;
    if (typeof archiveDir.getFileHandle !== 'function') {
      throw new Error('This browser cannot save files in the connected sync folder. Reconnect the folder, or download a backup instead.');
    }
    const fh = await archiveDir.getFileHandle(fileName, { create: true });
    if (typeof fh.createWritable !== 'function') {
      throw new Error('This browser cannot write the backup copy to the sync folder. Reconnect the folder, or download a backup instead.');
    }
    const writable = await fh.createWritable();
    try {
      await writable.write(data);
      await safeAwaitOpfsFlush(writable);
      await safeAwaitOpfsClose(writable);
    } catch (err) {
      if ('abort' in writable && typeof writable.abort === 'function') {
        try {
          await writable.abort();
        } catch {
          // Keep the original write failure.
        }
      }
      throw err;
    }
    const prev = readLocalSyncMeta();
    writeLocalSyncMeta({
      folderName: prev?.folderName || record.folderName || BACKUP_SYNC_FOLDER_NAME,
      configuredAtIso: prev?.configuredAtIso || record.configuredAtIso,
      lastPushAtIso: getAdjustedNowIsoUtc(),
      lastPushFileName: fileName,
      lastPushError: null,
    });
    return { ok: true };
  } catch (err) {
    reportSyncWriteFailure(err);
    // Returned { ok: false, error } surfaces folder write failure to caller.
    const msg = err instanceof Error ? err.message : 'Folder write failed';
    const prev = readLocalSyncMeta();
    if (prev) {
      writeLocalSyncMeta({
        ...prev,
        lastPushError: msg,
      });
    }
    return { ok: false, skippedReason: 'write_failed', error: msg };
  }
}

async function checkpointDirectorySyncPause(params: {
  folderName: string;
  phase: SyncCheckpointRecord['phase'];
  peerFilesRead: number;
  incomingOps: SyncOperation[];
}): Promise<never> {
  let queuedCount = 0;
  if (params.incomingOps.length > 0) {
    const queued = await queueSyncOperations(params.incomingOps);
    if (queued.ok) queuedCount = queued.writtenOps.length;
  }
  await saveSyncCheckpointToIdb({
    taskId: 'directory_sync',
    folderName: params.folderName,
    phase: params.phase,
    peerFilesRead: params.peerFilesRead,
    // Only what the transaction committed may be reported as queued.
    incomingOpsQueued: queuedCount,
    updatedAtIso: getAdjustedNowIsoUtc(),
  });
  logDiagnosticEvent({
    level: 'info',
    category: 'lifecycle',
    message: `Folder sync (${params.folderName}) paused on background hide at phase "${params.phase}" (${queuedCount}/${params.incomingOps.length} incoming ops checkpointed)`,
  });
  throw new BackgroundPausedError('Folder Sync', {
    checkpointSummary:
      queuedCount === params.incomingOps.length
        ? `${queuedCount} new sync change(s) from other devices were saved safely before the app paused. Return to the app to resume the folder sync.`
        : `${queuedCount} of ${params.incomingOps.length} new sync change(s) from other devices were saved before the app paused; the rest were not saved. Return to the app to resume the folder sync.`,
  });
}

async function runDirectorySyncWithHandle(params: {
  dirHandle: SyncDirectoryHandleLike;
  deviceId: string;
  localOperations: SyncOperation[];
  masterBackupJson: string;
  passphrase?: string;
  visibilityDoc?: { visibilityState?: string };
}): Promise<{
  folderName: string;
  peerFilesRead: number;
  incomingOps: SyncOperation[];
  encryptedPeersSkipped: number;
  wroteEncrypted: boolean;
}> {
  const folderName = String(params.dirHandle?.name || 'Sync Folder');
  const incomingOps: SyncOperation[] = [];
  let peerFilesRead = 0;
  let encryptedPeersSkipped = 0;
  const activePassphrase = params.passphrase?.trim() ? params.passphrase : undefined;

  if (typeof params.dirHandle.entries === 'function') {
    for await (const [name, handle] of params.dirHandle.entries()) {
    if (isDocumentHidden(params.visibilityDoc)) {
      await checkpointDirectorySyncPause({
        folderName,
        phase: 'scanning_peers',
        peerFilesRead,
        incomingOps,
      });
    }
    if (peerFilesRead >= MAX_DELTA_BATCH_FILES) break;
    if (
      handle.kind === 'file' &&
      /^delta_.*\.json$/i.test(name) &&
      name !== `delta_${safeDeltaDeviceSegment(params.deviceId)}.json`
    ) {
      try {
        if (typeof handle.getFile !== 'function') continue;
        const file = await handle.getFile();
        const fileNameLabel = 'name' in file && typeof file.name === 'string' ? file.name : name;
        const check = validateUploadFileSize(
          fileNameLabel,
          file.size,
          MAX_DELTA_JSON_BYTES,
          'a sync delta file'
        );
        if (!check.ok) continue;
        const text = await readBlobAsText(file);
        const parsed = await parseDeltaFileTextAsync(text, activePassphrase);
        incomingOps.push(...parsed.operations);
        peerFilesRead++;
      } catch (err) {
        // Encrypted or unreadable peer file is counted in skipped/warning totals.
        if (err instanceof EncryptedSyncPassphraseError) {
          encryptedPeersSkipped++;
        }
        // Ignore corrupt/partial sync temp files safely
      }
    }
    }
  }

  if (isDocumentHidden(params.visibilityDoc)) {
    await checkpointDirectorySyncPause({
      folderName,
      phase: 'writing_delta',
      peerFilesRead,
      incomingOps,
    });
  }

  // Write this device's own immutable delta file (optionally encrypted)
  const deltaFilename = `delta_${safeDeltaDeviceSegment(params.deviceId)}.json`;
  const deltaFilePayload = buildDeltaFilePayload(params.deviceId, params.localOperations);
  const plainDeltaJson = JSON.stringify(deltaFilePayload, null, 2);
  const deltaPayload = activePassphrase
    ? JSON.stringify(
        await encryptTextWithPassphrase(plainDeltaJson, activePassphrase, {
          payloadKind: 'delta_log',
          originalFileName: deltaFilename,
        }),
        null,
        2
      )
    : plainDeltaJson;
  if (typeof params.dirHandle.getFileHandle !== 'function') {
    throw new Error('This browser cannot write files in the selected sync folder. Choose another folder, or use Share / Export Device Delta instead.');
  }
  const deltaHandle = await params.dirHandle.getFileHandle(deltaFilename, { create: true });
  if (typeof deltaHandle.createWritable !== 'function') {
    throw new Error('This browser cannot save sync changes in the selected sync folder. Choose another folder, or use Share / Export Device Delta instead.');
  }
  const deltaWritable = await deltaHandle.createWritable();
  try {
    await deltaWritable.write(deltaPayload);
    await safeAwaitOpfsFlush(deltaWritable);
    await safeAwaitOpfsClose(deltaWritable);
  } catch (err) {
    if ('abort' in deltaWritable && typeof deltaWritable.abort === 'function') {
      try {
        await deltaWritable.abort();
      } catch {
        // Keep the original write failure.
      }
    }
    throw err;
  }
  // The delta file is on disk: only now may these ops be trimmed as exported.
  recordExportedSyncOperations(deltaFilePayload.operations);

  if (isDocumentHidden(params.visibilityDoc)) {
    await checkpointDirectorySyncPause({
      folderName,
      phase: 'writing_master',
      peerFilesRead,
      incomingOps,
    });
  }

  // Also refresh local master JSON in the sync folder for full snapshot redundancy (optionally encrypted)
  const masterPayload = activePassphrase
    ? JSON.stringify(
        await encryptTextWithPassphrase(params.masterBackupJson, activePassphrase, {
          payloadKind: 'json_backup',
          originalFileName: 'pedigree_master_backup.json',
        }),
        null,
        2
      )
    : params.masterBackupJson;
  const masterHandle = await params.dirHandle.getFileHandle('pedigree_master_backup.json', {
    create: true,
  });
  if (typeof masterHandle.createWritable !== 'function') {
    throw new Error('This browser cannot save the backup copy in the selected sync folder. Choose another folder, or use Share / Export Device Delta instead.');
  }
  const masterWritable = await masterHandle.createWritable();
  try {
    await masterWritable.write(masterPayload);
    await safeAwaitOpfsFlush(masterWritable);
    await safeAwaitOpfsClose(masterWritable);
  } catch (err) {
    if ('abort' in masterWritable && typeof masterWritable.abort === 'function') {
      try {
        await masterWritable.abort();
      } catch {
        // Keep the original write failure.
      }
    }
    throw err;
  }

  await clearSyncCheckpointFromIdb('directory_sync');

  return {
    folderName,
    peerFilesRead,
    incomingOps,
    encryptedPeersSkipped,
    wroteEncrypted: Boolean(activePassphrase),
  };
}

/**
 * Resumes an interrupted folder sync automatically when the browser returns to `'visible'`
 * without requiring an extra user tap as long as folder read/write permission remains `'granted'`.
 */
export async function resumePersistedDirectorySyncIfGranted(params: {
  deviceId: string;
  localOperations: SyncOperation[];
  masterBackupJson: string;
  passphrase?: string;
  visibilityDoc?: { visibilityState?: string };
}): Promise<
  | {
      resumed: true;
      folderName: string;
      peerFilesRead: number;
      incomingOps: SyncOperation[];
      encryptedPeersSkipped: number;
      wroteEncrypted: boolean;
    }
  | {
      resumed: false;
      reason: 'no_handle' | 'permission_required';
      folderName?: string;
    }
> {
  const record = await loadBackupSyncHandleRecord();
  if (!record?.handle) {
    return { resumed: false, reason: 'no_handle' };
  }
  const perm = await queryHandleReadWritePermission(record.handle);
  if (perm !== 'granted') {
    return {
      resumed: false,
      reason: 'permission_required',
      folderName: record.folderName,
    };
  }
  const res = await runDirectorySyncWithHandle({
    dirHandle: record.handle,
    deviceId: params.deviceId,
    localOperations: params.localOperations,
    masterBackupJson: params.masterBackupJson,
    passphrase: params.passphrase,
    visibilityDoc: params.visibilityDoc,
  });
  return { resumed: true, ...res };
}

/**
 * Option B: Syncs local `delta_<device_id>.json` and master backup directly with a user-chosen
 * local folder (e.g., SyncThing folder on Android or Desktop Chrome/Edge) while reading all peer `delta_*.json`.
 * Also persists the folder handle as the pre-prune Backup Sync Folder and checkpoints cleanly on background freeze.
 */
export async function syncWithPickedDirectory(params: {
  deviceId: string;
  localOperations: SyncOperation[];
  masterBackupJson: string;
  passphrase?: string;
  dirHandleOverride?: SyncDirectoryHandleLike;
  visibilityDoc?: { visibilityState?: string };
}): Promise<{
  folderName: string;
  peerFilesRead: number;
  incomingOps: SyncOperation[];
  encryptedPeersSkipped: number;
  wroteEncrypted: boolean;
}> {
  let dirHandle = params.dirHandleOverride;
  if (!dirHandle) {
    const picker = (
      window as unknown as {
        showDirectoryPicker?: (opts?: {
          id?: string;
          mode?: 'read' | 'readwrite';
        }) => Promise<SyncDirectoryHandleLike>;
      }
    ).showDirectoryPicker;
    if (!picker) {
      throw new Error(
        'This browser cannot open a shared folder directly. Use Share / Export Device Delta or Merge Peer Delta Files instead.'
      );
    }
    dirHandle = await picker({ id: 'pedigree-backup-sync', mode: 'readwrite' });
  }
  await saveBackupSyncHandleToIdb(dirHandle, String(dirHandle.name || 'Sync Folder'));
  return runDirectorySyncWithHandle({
    dirHandle,
    deviceId: params.deviceId,
    localOperations: params.localOperations,
    masterBackupJson: params.masterBackupJson,
    passphrase: params.passphrase,
    visibilityDoc: params.visibilityDoc,
  });
}

/**
 * Option C: Shares a generated file via native Web Share API (`navigator.share`) when available,
 * gracefully falling back to direct browser download on desktop/unsupported browsers.
 */
export async function shareOrDownloadFile(params: {
  filename: string;
  content: string;
  mimeType: string;
  title: string;
}): Promise<FileShareOutcome> {
  const { shareTextFileOrDownload } = await import('@utils/webFileActions');
  return shareTextFileOrDownload(params);
}
