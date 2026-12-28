/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Runs storage work one step at a time per folder so two saves cannot collide, picks the storage limits for this device and logs a file that the index lists but cannot be read.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * OPFS namespace lock and storage policy: `withOpfsNamespaceLock` serializes tasks per namespace; `resolveEffectiveStoragePolicy` applies a tier policy and optional override; `reportLostOpfsRead` logs an unreadable indexed file without throwing.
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


const opfsNamespaceQueues = new Map<OpfsNamespace, Promise<void>>();

export function withOpfsNamespaceLock<T>(
  namespace: OpfsNamespace,
  task: () => Promise<T>
): Promise<T> {
  const prev = opfsNamespaceQueues.get(namespace) ?? Promise.resolve();
  const run = prev.catch(() => undefined).then(task);
  const settled = run.then(
    () => undefined,
    () => undefined
  );
  opfsNamespaceQueues.set(namespace, settled);
  return run.finally(() => {
    if (opfsNamespaceQueues.get(namespace) === settled) {
      opfsNamespaceQueues.delete(namespace);
    }
  });
}


export function resolveEffectiveStoragePolicy(
  override?: Partial<TierStoragePolicy>
): TierStoragePolicy {
  const base = getTierStoragePolicy(detectCurrentDeviceCapability().tier);
  return override ? { ...base, ...override } : base;
}


/**
 * A file the index names but OPFS cannot hand back is unreadable, not absent. The caller still gets
 * its null so nothing throws, but the diagnostics log can tell the two apart afterwards.
 */
export function reportLostOpfsRead(message: string, error: unknown): void {
  logDiagnosticEvent({ level: 'error', category: 'storage', message, error });
}

