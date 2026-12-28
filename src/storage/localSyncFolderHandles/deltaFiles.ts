/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds and reads the delta files that peers exchange during local sync.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Delta payload, byte and parse helpers moved verbatim out of
 * `src/storage/localSyncFolderHandles.ts` (R10(a)); the barrel re-exports them at the same path.
 */

import { tryParseEncryptedEnvelopeJson } from '../../domain/encryptedExport';
import {
  isValidSyncOperation,
  MAX_DELTA_JSON_BYTES,
  MAX_DELTA_OPERATIONS,
  validateUploadFileSize,
} from '../../domain/inputSanitization';
import { DeltaExportFile, SyncOperation } from '../../domain/syncOutbox';
import { decryptTextWithPassphrase } from '../passphraseCrypto';
import { getAdjustedNowIsoUtc } from '../storageProtection';
import { INVALID_DELTA_MESSAGE } from './shared';
import { EncryptedSyncPassphraseError } from './syncPassphraseAndCounters';

/** UTF-8 byte length (TextEncoder is native; importing a counter pulled a chunk into boot). */
export function utf8ByteLength(text: string): number {
  return typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(text).length : text.length;
}

/** Filesystem-safe device segment for delta filenames (device ids are not trusted paths). */
export function safeDeltaDeviceSegment(deviceId: string): string {
  return deviceId.replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'device';
}

export function buildDeltaFilePayload(
  deviceId: string,
  operations: SyncOperation[]
): DeltaExportFile {
  // Pure (Helium 6.7): building a payload proves nothing reached a peer. Callers
  // recordExportedSyncOperations only after the write/share actually succeeds.
  const localOperations = operations.filter((op) => op.device_id === deviceId);
  return {
    format: 'pedigree-delta-v1',
    device_id: deviceId,
    exported_at: getAdjustedNowIsoUtc(),
    operations: localOperations,
  };
}

export function parseDeltaFileJson(text: string): SyncOperation[] {
  const sizeCheck = validateUploadFileSize('delta.json', utf8ByteLength(text), MAX_DELTA_JSON_BYTES, 'a sync delta file');
  if (!sizeCheck.ok) {
    throw new Error(sizeCheck.error);
  }
  const encryptedEnv = tryParseEncryptedEnvelopeJson(text);
  if (encryptedEnv) {
    throw new EncryptedSyncPassphraseError(
      'PASSPHRASE_REQUIRED',
      'This delta sync file is passphrase-encrypted. Enter the sync passphrase to unlock it.'
    );
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(INVALID_DELTA_MESSAGE);
  }
  const parsedRecord =
    parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as { operations?: unknown })
      : null;
  const rawOps =
    parsedRecord && Array.isArray(parsedRecord.operations)
      ? parsedRecord.operations
      : Array.isArray(parsed)
      ? parsed
      : null;
  if (!rawOps) {
    throw new Error(INVALID_DELTA_MESSAGE);
  }
  if (rawOps.length > MAX_DELTA_OPERATIONS) {
    throw new Error(
      `Delta log contains ${rawOps.length.toLocaleString('en-US')} operations, exceeding the ${MAX_DELTA_OPERATIONS.toLocaleString('en-US')} operation safety limit.`
    );
  }
  return rawOps.filter((op: unknown): op is SyncOperation => isValidSyncOperation(op));
}

export async function parseDeltaFileTextAsync(
  text: string,
  passphrase?: string
): Promise<{ operations: SyncOperation[]; wasEncrypted: boolean }> {
  const sizeCheck = validateUploadFileSize('delta.json', utf8ByteLength(text), MAX_DELTA_JSON_BYTES, 'a sync delta file');
  if (!sizeCheck.ok) {
    throw new Error(sizeCheck.error);
  }
  const encryptedEnv = tryParseEncryptedEnvelopeJson(text);
  if (!encryptedEnv) {
    return { operations: parseDeltaFileJson(text), wasEncrypted: false };
  }
  const cleanPass = passphrase?.trim() || passphrase || '';
  if (!cleanPass) {
    throw new EncryptedSyncPassphraseError(
      'PASSPHRASE_REQUIRED',
      'This delta sync file is passphrase-encrypted. Enter the sync passphrase above and try again.'
    );
  }
  let decryptedText: string;
  try {
    decryptedText = await decryptTextWithPassphrase(encryptedEnv, cleanPass);
  } catch (err) {
    throw new EncryptedSyncPassphraseError(
      'PASSPHRASE_INCORRECT',
      err instanceof Error
        ? err.message
        : 'Incorrect passphrase for encrypted delta sync file.'
    );
  }
  return { operations: parseDeltaFileJson(decryptedText), wasEncrypted: true };
}
