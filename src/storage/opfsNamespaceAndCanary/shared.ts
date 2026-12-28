/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Small shared helpers for the browser storage code: measure text size in bytes, make a short date stamp, check an ISO date and sort backups newest first.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared helpers for `opfsNamespaceAndCanary`: `measureUtf8ByteLength`, `compactStamp`, `isValidIsoDateString` and `compareCreatedAtIsoDesc`.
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


export function measureUtf8ByteLength(text: string): number {
  if (typeof Blob !== 'undefined') {
    return new Blob([text]).size;
  }
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).byteLength;
  }
  return text.length;
}

export function compactStamp(iso: string): string {
  return iso.replace(/[-:T.Z]/g, '').slice(0, 15);
}

export function isValidIsoDateString(value: unknown): value is string {
  return (
    typeof value === 'string' && value.trim().length > 0 && !Number.isNaN(Date.parse(value))
  );
}

export function compareCreatedAtIsoDesc(
  a: { createdAtIso?: unknown },
  b: { createdAtIso?: unknown }
): number {
  const aMs = typeof a.createdAtIso === 'string' ? Date.parse(a.createdAtIso) : NaN;
  const bMs = typeof b.createdAtIso === 'string' ? Date.parse(b.createdAtIso) : NaN;
  const aValid = Number.isFinite(aMs);
  const bValid = Number.isFinite(bMs);
  if (aValid && bValid) return bMs - aMs;
  if (aValid) return -1;
  if (bValid) return 1;
  return 0;
}
