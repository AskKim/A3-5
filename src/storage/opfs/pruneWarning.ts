/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Remembers a Backup Sync warning when an old local backup could not be copied off the device or was rolled off without a sync copy, so the app can tell the keeper to reconnect or export a manual backup.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Backup-sync prune warning state in local storage (`pedigree.opfsPruneWarning.v1`): `readOpfsPruneSyncWarning`, `clearOpfsPruneSyncWarning` and `recordOpfsPruneSyncWarning` keep the count, last file, reason code, retained flag and keeper message.
 */

import type { VaultBackupKind, VaultBackupMetadata } from '../../domain/backupVault';
import { getTierStoragePolicy, TierStoragePolicy } from '../../domain/deviceCapability';
import {
  APP_SCHEMA_BUILD_TAG,
  WorkspaceSnapshot,
  CURRENT_BACKUP_SCHEMA_VERSION,
  generateUuid,
  nowIsoUtc,
} from '../../domain/models';
import { utf8StringToBytes } from '@engine/binaryEncoding';
import { createSha256Stream, sha256HexPure } from '@engine/primitives/crypto';
import { openOpfsFileChunkWriter } from '@engine/storage/opfsStream';
import { logDiagnosticEvent } from '../crashLogger';
import { pushBackupPayloadToSyncFolder } from '../localSyncChannels';
import { detectCurrentDeviceCapability } from '../deviceCapabilityDetector';
import {
  getOpfsSubdir,
  isOpfsSupported,
  listDirEntries,
  markTempOpfsFileActive,
  OpfsDirectoryHandle,
  OpfsFileHandle,
  OpfsNamespace,
  readOpfsFileBytes,
  readOpfsFileText,
  removeOpfsEntrySafe,
  unmarkTempOpfsFileActive,
  writeChunksToOpfsDir,
  writeFileToOpfsDir,
} from '../opfsTempStream';
import {
  getSafeIndexedDb,
  getSafeLocalStorage,
  registerIndexedDbOpfsDumper,
  trackActiveIdbConnection,
  trackActiveIdbTransaction,
} from '../storageProbes';
import {
  clearStorageFullKnown,
  isQuotaExceededError,
  reportStorageWriteFailure,
} from '../storageProtection';
import { scopeStorageKey } from '../storageNamespace';


const OPFS_PRUNE_WARNING_KEY = scopeStorageKey('pedigree.opfsPruneWarning.v1');

// ---------------------------------------------------------------------------
// 2. Backup-Sync Prune Warning
// ---------------------------------------------------------------------------

export interface OpfsPruneSyncWarning {
  count: number;
  lastFileName: string;
  kind: VaultBackupKind;
  reason: 'not_configured' | 'permission_required' | 'write_failed' | 'unsupported';
  retained?: boolean;
  timestampIso: string;
  message: string;
}

export function readOpfsPruneSyncWarning(): OpfsPruneSyncWarning | null {
  const ls = getSafeLocalStorage();
  if (!ls) return null;
  try {
    const raw = ls.getItem(OPFS_PRUNE_WARNING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OpfsPruneSyncWarning>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.lastFileName !== 'string') {
      return null;
    }
    const reason =
      parsed.reason === 'permission_required' ||
      parsed.reason === 'write_failed' ||
      parsed.reason === 'unsupported'
        ? parsed.reason
        : 'not_configured';
    return {
      count: Number(parsed.count) || 1,
      lastFileName: parsed.lastFileName,
      kind: (parsed.kind as VaultBackupKind) || 'manual',
      reason,
      retained:
        typeof parsed.retained === 'boolean'
          ? parsed.retained
          : reason === 'permission_required' || reason === 'write_failed',
      timestampIso: String(parsed.timestampIso || ''),
      message: String(parsed.message || ''),
    };
  } catch {
    // Absence is the answer: unreadable OPFS prune warning returns null.
    return null;
  }
}

export function clearOpfsPruneSyncWarning(): void {
  const ls = getSafeLocalStorage();
  if (!ls) return;
  try {
    ls.removeItem(OPFS_PRUNE_WARNING_KEY);
  } catch {
    // Ignore
  }
}

export function recordOpfsPruneSyncWarning(
  newCount: number,
  lastItem: VaultBackupMetadata,
  reason: OpfsPruneSyncWarning['reason'],
  options?: { retained?: boolean }
): void {
  if (newCount <= 0) return;
  const retained =
    options?.retained ?? (reason === 'permission_required' || reason === 'write_failed');
  const existing = readOpfsPruneSyncWarning();
  const totalCount =
    existing && existing.reason === reason ? (existing.count || 0) + newCount : newCount;
  const reasonNote =
    reason === 'permission_required'
      ? 'Connected Backup Sync folder needs re-authorization'
      : reason === 'write_failed'
      ? 'Backup Sync folder write failed'
      : reason === 'unsupported'
      ? 'This browser cannot persist folder sync handles automatically'
      : 'No Backup Sync folder is connected';
  const next: OpfsPruneSyncWarning = {
    count: totalCount,
    lastFileName: lastItem.fileName,
    kind: lastItem.kind,
    reason,
    retained,
    timestampIso: nowIsoUtc(),
    message: retained
      ? `${totalCount} expiring local backup(s) could not offload (${reasonNote}) and were retained locally until sync succeeds. Re-authorize your Backup Sync folder or export a manual backup.`
      : `${totalCount} aging local backup(s) rolled off storage without an off-device sync copy (${reasonNote}). Connect a sync folder or download a manual backup.`,
  };
  const ls = getSafeLocalStorage();
  if (ls) {
    try {
      ls.setItem(OPFS_PRUNE_WARNING_KEY, JSON.stringify(next));
    } catch (err) {
      if (isQuotaExceededError(err)) reportStorageWriteFailure('save sync warning', err);
    }
  }
  logDiagnosticEvent({ level: 'warn', category: 'storage', message: retained ? `Retained ${newCount} expiring OPFS backup(s) locally after Backup Sync offload failed (${reason}): ${lastItem.fileName}` : `Pruned ${newCount} expiring OPFS backup(s) without sync offload (${reason}): ${lastItem.fileName}` });
}

