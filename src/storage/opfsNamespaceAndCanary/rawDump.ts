/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Rescues what it can from the local database into a recovery file in the backup folder when an upgrade or database error stops the app opening normally, before any reset.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * IndexedDB rescue dumps under OPFS `/backups/recovery-pre-reset-*.json`: `dumpRawRecordsToOpfsRecoveryBackup` falls back from the vault snapshot to batched raw stores, `dumpIndexedDbDatabaseToOpfs` opens version-less with a timeout, and `isVersionError` is re-exported from `storageProbes`.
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


import { compactStamp, measureUtf8ByteLength } from './shared';
import { withOpfsNamespaceLock } from './namespaceLock';
import { saveOpfsVaultBackup, readVaultIndex, enforceVaultRetention, writeVaultIndex } from './vault';
// ---------------------------------------------------------------------------
// 5. IndexedDB `VersionError` / Migration Failure Rescue Dump
// ---------------------------------------------------------------------------

const MAX_RAW_DUMP_BINARY_BYTES = 16 * 1024 * 1024;

function uint8ToBase64Compact(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
  }
  const CHUNK = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    const slice = bytes.subarray(i, i + CHUNK);
    binary += String.fromCharCode(...slice);
  }
  return typeof btoa === 'function' ? btoa(binary) : '';
}

function sanitizeDumpBinaryField(val: unknown): unknown {
  if (val instanceof ArrayBuffer) {
    const view = new Uint8Array(val);
    return view.byteLength > MAX_RAW_DUMP_BINARY_BYTES
      ? { __binaryType: 'ArrayBuffer', byteLength: view.byteLength, omitted: true }
      : { __binaryType: 'ArrayBuffer', byteLength: view.byteLength, base64: uint8ToBase64Compact(view) };
  }
  if (ArrayBuffer.isView(val)) {
    const view = new Uint8Array(val.buffer, val.byteOffset, val.byteLength);
    const ctorName = val.constructor?.name || 'TypedArray';
    return view.byteLength > MAX_RAW_DUMP_BINARY_BYTES
      ? { __binaryType: ctorName, byteLength: view.byteLength, omitted: true }
      : { __binaryType: ctorName, byteLength: view.byteLength, base64: uint8ToBase64Compact(view) };
  }
  return val;
}

function sanitizeDumpRow(row: unknown): unknown {
  if (row instanceof ArrayBuffer || ArrayBuffer.isView(row)) {
    return sanitizeDumpBinaryField(row);
  }
  if (row && typeof row === 'object' && !Array.isArray(row)) {
    const nextRow: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(row as Record<string, unknown>)) {
      nextRow[k] = sanitizeDumpBinaryField(v);
    }
    return nextRow;
  }
  return row;
}

function sanitizeRawStoresForDump(
  stores: Record<string, unknown[]> | undefined
): Record<string, unknown[]> {
  if (!stores) return {};
  const cleaned: Record<string, unknown[]> = {};
  for (const [storeName, rows] of Object.entries(stores)) {
    if (!Array.isArray(rows)) continue;
    cleaned[storeName] = rows.map((row) => sanitizeDumpRow(row));
  }
  return cleaned;
}

export interface RawStoreBatch {
  storeName: string;
  rows: unknown[];
}

const RAW_DUMP_CURSOR_BATCH = 200;

function captureSalvagedSnapshotRow(
  row: unknown,
  captured: { snapshot: WorkspaceSnapshot | null }
): void {
  if (captured.snapshot || !row || typeof row !== 'object') return;
  if (
    Array.isArray((row as WorkspaceSnapshot).animals) &&
    Array.isArray((row as WorkspaceSnapshot).speciesProfiles)
  ) {
    captured.snapshot = row as WorkspaceSnapshot;
    return;
  }
  const nested = (row as { snapshot?: WorkspaceSnapshot }).snapshot;
  if (nested && Array.isArray(nested.animals)) {
    captured.snapshot = nested;
  }
}

function readWholeStore(store: IDBObjectStore): Promise<unknown[]> {
  return new Promise((resolve) => {
    try {
      const request = store.getAll();
      request.onsuccess = () =>
        resolve(Array.isArray(request.result) ? request.result : []);
      request.onerror = () => resolve([]);
    } catch {
      // Absence is the answer: unreadable IDB object store returns empty.
      resolve([]);
    }
  });
}

/**
 * Streams one object store at a time in `RAW_DUMP_CURSOR_BATCH`-row batches, so the largest
 * allocation is one batch rather than every row of every store at once.
 */
async function* readObjectStoreInBatches(
  db: IDBDatabase,
  storeName: string
): AsyncGenerator<unknown[], void, void> {
  let tx: IDBTransaction;
  try {
    tx = db.transaction([storeName], 'readonly');
  } catch {
    // Best-effort cleanup: missing store skips OPFS dump.
    return;
  }
  const untrackTx = trackActiveIdbTransaction(tx);
  try {
    const store = tx.objectStore(storeName);
    if (typeof store.openCursor !== 'function') {
      // Exotic/partial IndexedDB shims: fall back to the one-shot read rather than losing the rescue.
      const rows = await readWholeStore(store);
      if (rows.length > 0) yield rows;
      return;
    }
    const request = store.openCursor();
    let deliver: ((cursor: IDBCursorWithValue | null) => void) | null = null;
    request.onsuccess = () => {
      const cursor = request.result ?? null;
      const resolve = deliver;
      deliver = null;
      resolve?.(cursor);
    };
    request.onerror = () => {
      const resolve = deliver;
      deliver = null;
      resolve?.(null);
    };
    const nextCursor = () =>
      new Promise<IDBCursorWithValue | null>((resolve) => {
        deliver = resolve;
      });

    let cursor = await nextCursor();
    while (cursor) {
      const rows: unknown[] = [];
      while (cursor && rows.length < RAW_DUMP_CURSOR_BATCH) {
        rows.push(cursor.value);
        cursor.advance(1);
        cursor = await nextCursor();
      }
      if (rows.length > 0) yield rows;
    }
  } finally {
    untrackTx();
  }
}

function readObjectStoresInBatches(
  db: IDBDatabase,
  storeNames: string[],
  captured: { snapshot: WorkspaceSnapshot | null }
): AsyncIterable<RawStoreBatch> {
  return (async function* () {
    for (const storeName of storeNames) {
      for await (const rows of readObjectStoreInBatches(db, storeName)) {
        for (const row of rows) captureSalvagedSnapshotRow(row, captured);
        yield { storeName, rows };
      }
    }
  })();
}

/**
 * Writes the recovery dump as a single JSON document without ever materialising it: the header
 * goes out first, then each store's rows batch by batch, and the SHA-256/byte size are computed
 * from the same chunks as they stream to disk.
 */
async function streamRawStoresDumpToOpfs(
  backupsDir: OpfsDirectoryHandle,
  fileName: string,
  header: Record<string, unknown>,
  storeBatches: AsyncIterable<RawStoreBatch>
): Promise<{ byteSize: number; checksumSha256: string }> {
  const writer = await openOpfsFileChunkWriter(backupsDir, fileName);
  const hash = createSha256Stream();
  let byteSize = 0;
  let wroteStore = false;
  let wroteRowInStore = false;
  let openStore: string | null = null;

  const writeChunk = async (text: string) => {
    if (text.length === 0) return;
    await writer.write(text);
    byteSize += measureUtf8ByteLength(text);
    hash.update(utf8StringToBytes(text));
  };

  try {
    await writeChunk(`${JSON.stringify(header).slice(0, -1)},"stores":{`);
    for await (const batch of storeBatches) {
      if (batch.storeName !== openStore) {
        if (openStore !== null) await writeChunk(']');
        if (wroteStore) await writeChunk(',');
        await writeChunk(`${JSON.stringify(batch.storeName)}:[`);
        openStore = batch.storeName;
        wroteStore = true;
        wroteRowInStore = false;
      }
      if (batch.rows.length > 0) {
        const rowsText = batch.rows
          .map((row) => JSON.stringify(sanitizeDumpRow(row)) ?? 'null')
          .join(',');
        await writeChunk(`${wroteRowInStore ? ',' : ''}${rowsText}`);
        wroteRowInStore = true;
      }
    }
    if (openStore !== null) await writeChunk(']');
    await writeChunk('}}');
    await writer.close();
    return { byteSize, checksumSha256: hash.digestHex() };
  } catch (err) {
    await writer.abort();
    await removeOpfsEntrySafe(backupsDir, fileName);
    throw err;
  }
}

/**
 * Dumps salvaged snapshot or raw IndexedDB object stores to OPFS `/backups/recovery-pre-reset-*.json`
 * when a schema migration or IndexedDB `VersionError` aborts before attempting any reset.
 */
export async function dumpRawRecordsToOpfsRecoveryBackup(params: {
  sourceDbName: string;
  reason: string;
  stores?: Record<string, unknown[]>;
  salvagedSnapshot?: WorkspaceSnapshot | null;
  storeBatches?: AsyncIterable<RawStoreBatch>;
}): Promise<VaultBackupMetadata | null> {
  if (params.salvagedSnapshot) {
    try {
      return await saveOpfsVaultBackup(params.salvagedSnapshot, {
        kind: 'recovery_dump',
        note: `Auto-dumped before reset (${params.sourceDbName}): ${params.reason}`,
      });
    } catch {
      // Dedicated backup write failed: the raw dump below is the recovery path, so the reset is still protected
    }
  }

  return withOpfsNamespaceLock('backups', async () => {
    const backupsDir = await getOpfsSubdir('backups', true);
    if (!backupsDir) return null;

    const createdAtIso = nowIsoUtc();
    const stamp = compactStamp(createdAtIso);
    const fileName = `recovery-pre-reset-${stamp}-${generateUuid().slice(0, 6)}.json`;
    const header = {
      format: 'pedigree-raw-recovery-dump',
      _schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
      vaultKind: 'recovery_dump' as VaultBackupKind,
      sourceDbName: params.sourceDbName,
      reason: params.reason,
      createdAtIso,
      createdByAppVersion: APP_SCHEMA_BUILD_TAG,
    };
    let byteSize = 0;
    let checksumSha256 = '';

    try {
      if (params.storeBatches) {
        const streamed = await streamRawStoresDumpToOpfs(
          backupsDir,
          fileName,
          header,
          params.storeBatches
        );
        byteSize = streamed.byteSize;
        checksumSha256 = streamed.checksumSha256;
      } else {
        const jsonText = JSON.stringify({
          ...header,
          stores: sanitizeRawStoresForDump(params.stores),
        });
        await writeFileToOpfsDir(backupsDir, fileName, jsonText);
        byteSize = measureUtf8ByteLength(jsonText);
        checksumSha256 = sha256HexPure(jsonText);
      }
      const meta: VaultBackupMetadata = {
        key: fileName,
        fileName,
        kind: 'recovery_dump',
        schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
        createdAtIso,
        createdByAppVersion: APP_SCHEMA_BUILD_TAG,
        workspaceName: 'Raw Store Dump',
        animalCount: 0,
        photoCount: 0,
        speciesCount: 0,
        byteSize,
        checksumSha256,
        source: 'opfs',
        note: `Raw IndexedDB dump (${params.sourceDbName}): ${params.reason}`,
        compressed: false,
      };
      const existing = await readVaultIndex(backupsDir);
      const nextList = await enforceVaultRetention(backupsDir, [
        meta,
        ...existing.filter((i) => i.key !== meta.key),
      ]);
      await writeVaultIndex(backupsDir, nextList);
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message: `Corrective action: Saved raw IndexedDB recovery dump "${fileName}" to OPFS /backups before reset (${params.reason})`,
      });
      return meta;
    } catch (err) {
      logDiagnosticEvent({
        level: 'error',
        category: 'storage',
        message: `Failed writing OPFS recovery dump for "${params.sourceDbName}"`,
        error: err,
      });
      return null;
    }
  });
}

/**
 * Attempts a version-less `indexedDB.open(dbName)` (opening at whatever disk version exists)
 * to extract surviving object store contents into OPFS `/backups/recovery-pre-reset-*.json`
 * when a `VersionError` or `onupgradeneeded` failure happens.
 */
export async function dumpIndexedDbDatabaseToOpfs(
  dbName: string,
  reason: string
): Promise<VaultBackupMetadata | null> {
  const idb = getSafeIndexedDb();
  if (!idb) return null;

  let rescuedDb: IDBDatabase | null = null;
  let untrackDb: (() => void) | null = null;
  try {
    rescuedDb = await new Promise<IDBDatabase>((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        reject(new Error('Rescue IndexedDB open timed out'));
      }, 4000);
      try {
        const req = idb.open(dbName);
        req.onsuccess = () => {
          if (settled) {
            try {
              req.result.close();
            } catch {
              // Ignore
            }
            return;
          }
          settled = true;
          clearTimeout(timer);
          resolve(req.result);
        };
        req.onerror = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(req.error || new Error('Rescue IndexedDB open failed'));
        };
      } catch (openErr) {
        // Propagates IDB open error via reject when not already settled.
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(openErr);
        }
      }
    });

    untrackDb = trackActiveIdbConnection(rescuedDb);
    const storeNames = Array.from(rescuedDb.objectStoreNames);
    const captured: { snapshot: WorkspaceSnapshot | null } = { snapshot: null };

    const rawDumpMeta = await dumpRawRecordsToOpfsRecoveryBackup({
      sourceDbName: dbName,
      reason,
      storeBatches: readObjectStoresInBatches(rescuedDb, storeNames, captured),
    });

    if (captured.snapshot) {
      try {
        return await saveOpfsVaultBackup(captured.snapshot, {
          kind: 'recovery_dump',
          note: `Auto-dumped before reset (${dbName}): ${reason}`,
        });
      } catch {
        // The streamed raw-store dump above still protects the reset
      }
    }
    return rawDumpMeta;
  } catch (err) {
    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message: `Could not salvage object stores from "${dbName}" before reset`,
      error: err,
    });
    return null;
  } finally {
    untrackDb?.();
    if (rescuedDb) {
      try {
        rescuedDb.close();
      } catch {
        // Ignore
      }
    }
  }
}

export { isVersionError } from '../storageProbes';

