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
 */

import { withCrossTabLock as withCrossTabLockCore } from '@engine/storage/crossTabSync';
import { tryParseEncryptedEnvelopeJson } from '../domain/encryptedExport';
import {
  isValidSyncOperation,
  MAX_DELTA_BATCH_FILES,
  MAX_DELTA_JSON_BYTES,
  MAX_DELTA_OPERATIONS,
  validateUploadFileSize,
} from '../domain/inputSanitization';
import { generateUuid } from '../domain/models';
import { DeltaExportFile, SyncOperation } from '../domain/syncOutbox';
import { FileShareOutcome, shareTextFileOrDownload } from '@utils/webFileActions';
import { readBlobAsText } from '@utils/es2018Shims';
import { BackgroundPausedError, isDocumentHidden } from './backgroundFreezeCoordinator';
import { emitAsyncErrorToast, logDiagnosticEvent } from './crashLogger';
import { safeAwaitOpfsClose, safeAwaitOpfsFlush } from '@engine/storage/opfsStream';
import { decryptTextWithPassphrase, encryptTextWithPassphrase } from './passphraseCrypto';
import {
  getSafeIndexedDb,
  getSafeLocalStorage,
  trackActiveIdbConnection,
  isVersionError,
  triggerIndexedDbOpfsDump,
} from './storageProbes';
import {
  clearStorageFullKnown,
  getAdjustedNowIsoUtc,
  isQuotaExceededError,
  reportStorageWriteFailure,
} from './storageProtection';
import { runTrackedTx } from '@engine/storage/trackedTransaction';
import { scopeStorageKey } from './storageNamespace';

const SYNC_IDB_NAME = scopeStorageKey('pedigree_sync_v1');
const SYNC_IDB_VERSION = 3;
export const STORE_OUTBOX = 'sync_outbox';
export const STORE_CONFLICTS = 'sync_conflicts';
const STORE_HANDLES = 'sync_handles';
export const STORE_CHECKPOINTS = 'sync_checkpoints';
/**
 * Pending operations kept. A guard far beyond any normal session: it stops an outbox that never
 * drains from growing without bound, and the trim is reported through diagnostics when it happens.
 */
const MAX_SYNC_OUTBOX_OPERATIONS = 5000;
const BACKUP_SYNC_HANDLE_KEY = 'backup_sync_folder';
const BACKUP_SYNC_ARCHIVE_SUBDIR = 'pedigree-vault-archive';
const BACKUP_SYNC_META_LS_KEY = scopeStorageKey('pedigree.backupSyncMeta.v1');
/** Highest logical counter per device that a written delta file already carried. */
const SYNC_EXPORTED_COUNTERS_LS_KEY = scopeStorageKey('pedigree.syncExportedCounters.v1');
const DEVICE_ID_LS_KEY = scopeStorageKey('pedigree_device_id_v1');
export const LOGICAL_COUNTER_LS_KEY = scopeStorageKey('pedigree_logical_counter_v1');
const SYNC_IDB_TIMEOUT_MS = 7000;
export const SYNC_OUTBOX_LOCK_NAME = scopeStorageKey('pedigree_sync_outbox_v1');
export function withCrossTabLock<T>(
  lockName: string,
  task: () => Promise<T>,
  options?: { timeoutMs?: number; allowUnlockedFallback?: boolean }
): Promise<T> {
  return withCrossTabLockCore(lockName, task, options);
}
/** One warning for a failed IndexedDB read, said once even when onerror and onabort both fire. */
export function createReadFailureReporter(): (message: string, error?: unknown) => void {
  let reportedFailure = false;
  return (message, error) => {
    if (reportedFailure) return;
    reportedFailure = true;
    logDiagnosticEvent({ level: 'warn', category: 'storage', message, error });
  };
}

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

interface StoredSyncMeta {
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

let testSyncHandleOverride: SyncDirectoryHandleLike | null = null;
export function setBackupSyncHandleForTest(handle: SyncDirectoryHandleLike | null): void {
  testSyncHandleOverride = handle;
}

export function getOrCreateLocalDeviceId(): string {
  const ls = getSafeLocalStorage();
  if (!ls) return `dev-${generateUuid().slice(0, 8)}`;
  try {
    const existing = ls.getItem(DEVICE_ID_LS_KEY);
    if (existing && existing.trim()) return existing.trim();
    const shortId = `dev-${generateUuid().slice(0, 8)}`;
    ls.setItem(DEVICE_ID_LS_KEY, shortId);
    return shortId;
  } catch (err) {
    // Capability probe: blocked localStorage falls back to ephemeral device id.
    if (isQuotaExceededError(err)) reportStorageWriteFailure('save id', err);
    return `dev-${generateUuid().slice(0, 8)}`;
  }
}
async function openSyncIdb(): Promise<IDBDatabase> {
  const dbName = SYNC_IDB_NAME;
  return new Promise((resolve, reject) => {
    const idb = getSafeIndexedDb();
    if (!idb) {
      reject(
        new Error(
          'This browser cannot keep sync data here. Try another browser, or keep exporting backups.'
        )
      );
      return;
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message: `Corrective action: Sync outbox IndexedDB open timed out after ${SYNC_IDB_TIMEOUT_MS}ms — bypassing sync channel I/O`,
      });
      reject(new Error('Sync IndexedDB open timeout'));
    }, SYNC_IDB_TIMEOUT_MS);

    const rejectSyncFolderDb = (err: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err instanceof Error ? err : new Error(String(err ?? 'Sync IndexedDB error')));
    };

    try {
      const req = idb.open(dbName, SYNC_IDB_VERSION);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_OUTBOX)) {
            db.createObjectStore(STORE_OUTBOX, { keyPath: 'op_id' });
          }
          if (!db.objectStoreNames.contains(STORE_CONFLICTS)) {
            db.createObjectStore(STORE_CONFLICTS, { keyPath: 'conflict_id' });
          }
          if (!db.objectStoreNames.contains(STORE_HANDLES)) {
            db.createObjectStore(STORE_HANDLES, { keyPath: 'key' });
          }
          if (!db.objectStoreNames.contains(STORE_CHECKPOINTS)) {
            db.createObjectStore(STORE_CHECKPOINTS, { keyPath: 'taskId' });
          }
        } catch (upgradeErr) {
          // Recorded via triggerIndexedDbOpfsDump and finishReject.
          triggerIndexedDbOpfsDump(
            dbName,
            'Sync outbox IndexedDB schema upgrade failed'
          );
          rejectSyncFolderDb(upgradeErr);
        }
      };
      req.onblocked = () => {
        logDiagnosticEvent({
          level: 'warn',
          category: 'storage',
          message: 'Corrective action: Sync outbox IndexedDB upgrade blocked by another tab — skipping sync write',
        });
      };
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
        const err = req.error;
        if (isVersionError(err)) {
          triggerIndexedDbOpfsDump(dbName, 'Sync outbox IndexedDB VersionError');
        }
        rejectSyncFolderDb(err);
      };
    } catch (err) {
      // Propagates IDB open failure via finishReject.
      rejectSyncFolderDb(err);
    }
  });
}

export async function withSyncIdb<T>(
  run: (db: IDBDatabase) => Promise<T>
): Promise<T> {
  const db = await openSyncIdb();
  const untrackDb = trackActiveIdbConnection(db);
  let closed = false;
  const safeClose = () => {
    if (closed) return;
    closed = true;
    untrackDb();
    try {
      db.close();
    } catch {
      // Ignore close error
    }
  };
  try {
    return await run(db);
  } finally {
    safeClose();
  }
}

export async function saveSyncCheckpointToIdb(
  checkpoint: SyncCheckpointRecord
): Promise<void> {
  if (!getSafeIndexedDb()) return;
  try {
    await withSyncIdb(
      (db) =>
        runTrackedTx<void>(db, STORE_CHECKPOINTS, 'readwrite', (tx) => {
          tx.objectStore(STORE_CHECKPOINTS).put(checkpoint);
        }, 'Sync checkpoint aborted')
    );
    clearStorageFullKnown();
  } catch (err) {
    // Non-blocking safeguard
    if (isQuotaExceededError(err)) reportStorageWriteFailure('save checkpoint', err);
  }
}
export async function clearSyncCheckpointFromIdb(taskId: string): Promise<void> {
  if (!getSafeIndexedDb()) return;
  try {
    await withSyncIdb(
      (db) =>
        runTrackedTx<void>(db, STORE_CHECKPOINTS, 'readwrite', (tx) => {
          tx.objectStore(STORE_CHECKPOINTS).delete(taskId);
        }, 'Transaction aborted', { settleOnFailure: () => undefined })
    );
  } catch {
    // Ignore
  }
}

export async function appendSyncOperationsToIdb(
  ops: SyncOperation[],
  options?: { maxOperations?: number }
): Promise<SyncOperation[]> {
  const maxOperations = options?.maxOperations ?? MAX_SYNC_OUTBOX_OPERATIONS;
  if (ops.length === 0 || !getSafeIndexedDb()) return ops;
  return withCrossTabLock(SYNC_OUTBOX_LOCK_NAME, async () => {
    try {
      const written = await withSyncIdb(
        (db) => {
          let writtenOps: SyncOperation[] = ops;
          return runTrackedTx<SyncOperation[]>(db, STORE_OUTBOX, 'readwrite', (tx) => {
              const store = tx.objectStore(STORE_OUTBOX);

              if (typeof store.getAll === 'function') {
                const existingReq = store.getAll();

                existingReq.onsuccess = () => {
                  const existing = (existingReq.result as SyncOperation[]) || [];
                  const overflow = existing.length + ops.length - maxOperations;
                  if (overflow > 0) {
                    const localDeviceId = getOrCreateLocalDeviceId();
                    const trimmable = selectExportedOperationsToTrim({
                      existing,
                      overflow,
                      localDeviceId,
                      exportedUpTo: getExportedSyncCounter(localDeviceId),
                    });
                    for (const op of trimmable) {
                      if (op?.op_id) store.delete(op.op_id);
                    }
                    const keptUnexported = overflow - trimmable.length;
                    if (keptUnexported > 0) {
                      // Nothing could be trimmed because no delta file has carried the work: the
                      // outbox is no longer draining, which the user has to see, not just discover in
                      // a log. The toast is deduped by signature, so repeated appends do not stack.
                      emitAsyncErrorToast({
                        title: 'Sync Outbox Is Full',
                        detail: `${existing.length + ops.length} pending changes exceed the ${maxOperations}-change outbox, and ${keptUnexported} have not been written to a delta file yet, so nothing was trimmed. Open Sync and export a delta to drain it.`,
                        severity: 'warning',
                        sticky: true,
                        category: 'lifecycle',
                        canOpenDiagnostics: true,
                      });
                    }
                    logDiagnosticEvent({
                      level: 'warn',
                      category: 'lifecycle',
                      message:
                        keptUnexported > 0
                          ? `Sync outbox is over its ${maxOperations}-operation cap; dropped ${trimmable.length} already-exported operations and kept ${keptUnexported} that no delta file has carried yet.`
                          : `Sync outbox reached its ${maxOperations}-operation cap; dropped ${trimmable.length} already-exported operations.`,
                      details: {
                        droppedOperations: trimmable.length,
                        keptUnexportedOperations: keptUnexported,
                      },
                    });
                  }
                  const usedByDevice = new Map<string, Set<number>>();
                  const maxByDevice = new Map<string, number>();

                  for (const ex of existing) {
                    if (!ex || typeof ex.device_id !== 'string') continue;
                    let used = usedByDevice.get(ex.device_id);
                    if (!used) {
                      used = new Set<number>();
                      usedByDevice.set(ex.device_id, used);
                    }
                    if (typeof ex.logical_counter === 'number' && Number.isFinite(ex.logical_counter)) {
                      used.add(ex.logical_counter);
                      const prevMax = maxByDevice.get(ex.device_id) || 0;
                      if (ex.logical_counter > prevMax) {
                        maxByDevice.set(ex.device_id, ex.logical_counter);
                      }
                    }
                  }

                  const ls = getSafeLocalStorage();
                  writtenOps = ops.map((op) => {
                    let used = usedByDevice.get(op.device_id);
                    if (!used) {
                      used = new Set<number>();
                      usedByDevice.set(op.device_id, used);
                    }
                    let counter = op.logical_counter;
                    const currentMax = maxByDevice.get(op.device_id) || 0;
                    if (used.has(counter)) {
                      let lsMax = 0;
                      try {
                        lsMax = ls ? Number(ls.getItem(LOGICAL_COUNTER_LS_KEY) || '0') || 0 : 0;
                      } catch {
                        // Capability probe: blocked localStorage treats counter max as 0.
                        lsMax = 0;
                      }
                      counter = Math.max(currentMax, lsMax) + 1;
                      try {
                        ls?.setItem(LOGICAL_COUNTER_LS_KEY, String(counter));
                      } catch (err) {
                        // Non-fatal
                        if (isQuotaExceededError(err)) reportStorageWriteFailure('save counter', err);
                      }
                    }
                    used.add(counter);
                    if (counter > currentMax) {
                      maxByDevice.set(op.device_id, counter);
                    }
                    const normalizedOp = counter === op.logical_counter ? op : { ...op, logical_counter: counter };
                    store.put(normalizedOp);
                    return normalizedOp;
                  });
                };

                existingReq.onerror = () => {
                  for (const op of ops) store.put(op);
                };
              } else {
                for (const op of ops) store.put(op);
              }
          }, 'Sync outbox write aborted', { valueAtComplete: () => writtenOps });
        }
      );
      clearStorageFullKnown();
      return written;
    } catch (err) {
      const failure = err instanceof Error ? err : new Error(String(err));
      logDiagnosticEvent({
        level: 'error',
        category: 'storage',
        message:
          'Sync outbox write failed — the operations were not queued and will not reach a peer until a later edit re-queues them',
        error: failure,
      });
      throw failure;
    }
  });
}

/**
 * Append ops to the durable outbox and report whether the transaction committed.
 *
 * The caller must not extend its in-memory queue or tell the user "saved" on `ok: false`; the
 * diagnostic is already logged, and `error` is the signal to surface.
 */
export async function queueSyncOperations(
  ops: SyncOperation[],
  options?: { maxOperations?: number }
): Promise<{ ok: true; writtenOps: SyncOperation[] } | { ok: false; writtenOps: []; error: Error }> {
  try {
    const writtenOps = await appendSyncOperationsToIdb(ops, options);
    return { ok: true, writtenOps };
  } catch (err) {
    // Returned { ok: false, error } surfaces op append failure to caller.
    return { ok: false, writtenOps: [], error: err instanceof Error ? err : new Error(String(err)) };
  }
}
export class EncryptedSyncPassphraseError extends Error {
  readonly code: 'PASSPHRASE_REQUIRED' | 'PASSPHRASE_INCORRECT';

  constructor(code: 'PASSPHRASE_REQUIRED' | 'PASSPHRASE_INCORRECT', message: string) {
    super(message);
    this.name = 'EncryptedSyncPassphraseError';
    this.code = code;
  }
}

function readExportedSyncCounters(): Record<string, number> {
  const ls = getSafeLocalStorage();
  if (!ls) return {};
  try {
    const parsed = JSON.parse(ls.getItem(SYNC_EXPORTED_COUNTERS_LS_KEY) || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [deviceId, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof deviceId === 'string' && typeof value === 'number' && Number.isFinite(value)) {
        out[deviceId] = value;
      }
    }
    return out;
  } catch {
    // Absence is the answer: unreadable peer cursor map returns empty.
    return {};
  }
}

/** Highest logical counter a written delta file already carried for one device. */
export function getExportedSyncCounter(deviceId: string): number {
  return readExportedSyncCounters()[deviceId] ?? 0;
}

/** Records what a written delta file carried, so the outbox can trim only proven work. */
export function recordExportedSyncOperations(ops: SyncOperation[]): void {
  const ls = getSafeLocalStorage();
  if (!ls || ops.length === 0) return;
  const counters = readExportedSyncCounters();
  let changed = false;
  for (const op of ops) {
    if (!op || typeof op.device_id !== 'string') continue;
    if (typeof op.logical_counter !== 'number' || !Number.isFinite(op.logical_counter)) continue;
    const previous = counters[op.device_id] ?? 0;
    if (op.logical_counter > previous) {
      counters[op.device_id] = op.logical_counter;
      changed = true;
    }
  }
  if (!changed) return;
  try {
    ls.setItem(SYNC_EXPORTED_COUNTERS_LS_KEY, JSON.stringify(counters));
    clearStorageFullKnown();
  } catch (err) {
    // Non-fatal: the outbox simply keeps more than it needs to.
    if (isQuotaExceededError(err)) reportStorageWriteFailure('save exports', err);
  }
}

/**
 * Local operations the outbox may drop without losing work: their logical counter is already inside
 * a written delta file for this device. Peer operations and anything newer are never candidates.
 */
export function selectExportedOperationsToTrim(params: {
  existing: SyncOperation[];
  overflow: number;
  localDeviceId: string;
  exportedUpTo: number;
}): SyncOperation[] {
  if (params.overflow <= 0) return [];
  return params.existing
    .filter(
      (op) =>
        op &&
        op.device_id === params.localDeviceId &&
        typeof op.logical_counter === 'number' &&
        Number.isFinite(op.logical_counter) &&
        op.logical_counter <= params.exportedUpTo
    )
    .sort((a, b) => a.logical_counter - b.logical_counter)
    .slice(0, params.overflow);
}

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
    throw new Error('Selected file is not a valid Pedigree delta log.');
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
    throw new Error('Selected file is not a valid Pedigree delta log.');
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

export function supportsDirectoryPicker(): boolean {
  return (
    typeof window !== 'undefined' &&
    'showDirectoryPicker' in window &&
    typeof (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker ===
      'function'
  );
}

function readLocalSyncMeta(): StoredSyncMeta | null {
  try {
    const ls = getSafeLocalStorage();
    if (!ls) return null;
    const raw = ls.getItem(BACKUP_SYNC_META_LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSyncMeta>;
    if (!parsed || typeof parsed.folderName !== 'string') return null;
    return {
      folderName: parsed.folderName,
      configuredAtIso: String(parsed.configuredAtIso || getAdjustedNowIsoUtc()),
      lastPushAtIso: typeof parsed.lastPushAtIso === 'string' ? parsed.lastPushAtIso : null,
      lastPushFileName: typeof parsed.lastPushFileName === 'string' ? parsed.lastPushFileName : null,
      lastPushError: typeof parsed.lastPushError === 'string' ? parsed.lastPushError : null,
    };
  } catch {
    // Absence is the answer: missing or unreadable sync meta returns null.
    return null;
  }
}

function writeLocalSyncMeta(meta: StoredSyncMeta | null): void {
  try {
    const ls = getSafeLocalStorage();
    if (!ls) return;
    if (!meta) {
      ls.removeItem(BACKUP_SYNC_META_LS_KEY);
    } else {
      ls.setItem(BACKUP_SYNC_META_LS_KEY, JSON.stringify(meta));
    }
    clearStorageFullKnown();
  } catch (err) {
    // Non-fatal
    if (isQuotaExceededError(err)) reportStorageWriteFailure('save settings', err);
  }
}

async function saveBackupSyncHandleToIdb(
  handle: SyncDirectoryHandleLike,
  folderName: string
): Promise<void> {
  const configuredAtIso = getAdjustedNowIsoUtc();
  writeLocalSyncMeta({
    ...(readLocalSyncMeta() || {}),
    folderName,
    configuredAtIso,
    lastPushError: null,
  });
  if (!getSafeIndexedDb()) return;
  try {
    await withSyncIdb(
      (db) =>
        runTrackedTx<void>(db, STORE_HANDLES, 'readwrite', (tx) => {
            const store = tx.objectStore(STORE_HANDLES);
            const rec: StoredHandleRecord = {
              key: BACKUP_SYNC_HANDLE_KEY,
              handle,
              folderName,
              configuredAtIso,
            };
            store.put(rec);
        }, 'Sync handle write aborted')
    );
    clearStorageFullKnown();
  } catch (err) {
    // Non-fatal
    if (isQuotaExceededError(err)) reportStorageWriteFailure('save handle', err);
  }
}

async function loadBackupSyncHandleRecord(): Promise<StoredHandleRecord | null> {
  if (testSyncHandleOverride) {
    return {
      key: BACKUP_SYNC_HANDLE_KEY,
      handle: testSyncHandleOverride,
      folderName: String(testSyncHandleOverride.name || 'Test Sync Folder'),
      configuredAtIso: getAdjustedNowIsoUtc(),
    };
  }
  if (!getSafeIndexedDb()) return null;
  try {
    return await withSyncIdb(
      (db) =>
        runTrackedTx<StoredHandleRecord | null>(db, STORE_HANDLES, 'readonly', (tx, resolve) => {
            const store = tx.objectStore(STORE_HANDLES);
            const req = store.get(BACKUP_SYNC_HANDLE_KEY);
            req.onsuccess = () => {
              const res = req.result as StoredHandleRecord | undefined;
              resolve(res?.handle ? res : null);
            };
            req.onerror = () => {
              resolve(null);
            };
        }, 'Transaction aborted', { settleOnFailure: () => null })
    );
  } catch {
    // Absence is the answer: missing sync folder handle returns null.
    return null;
  }
}

async function queryHandlePermission(
  handle: SyncDirectoryHandleLike | null | undefined,
  mode: 'read' | 'readwrite'
): Promise<'granted' | 'prompt' | 'denied'> {
  if (!handle) return 'denied';
  if (typeof handle.queryPermission === 'function') {
    try {
      const res = await handle.queryPermission({ mode });
      if (res === 'granted' || res === 'prompt' || res === 'denied') return res;
    } catch {
      // Capability probe: queryPermission failure defaults to 'prompt'.
      return 'prompt';
    }
  }
  return 'granted';
}

async function queryHandleReadWritePermission(
  handle: SyncDirectoryHandleLike | null | undefined
): Promise<'granted' | 'prompt' | 'denied'> {
  return queryHandlePermission(handle, 'readwrite');
}

export async function queryDirectoryHandleReadPermission(
  handle: SyncDirectoryHandleLike | null | undefined
): Promise<'granted' | 'prompt' | 'denied'> {
  return queryHandlePermission(handle, 'read');
}

export async function saveNamedDirectoryHandleToIdb(
  key: string,
  handle: SyncDirectoryHandleLike,
  folderName: string
): Promise<void> {
  if (!getSafeIndexedDb()) return;
  const configuredAtIso = getAdjustedNowIsoUtc();
  await withSyncIdb(
    (db) =>
      runTrackedTx<void>(db, STORE_HANDLES, 'readwrite', (tx) => {
          const rec: StoredHandleRecord = {
            key,
            handle,
            folderName,
            configuredAtIso,
          };
          tx.objectStore(STORE_HANDLES).put(rec);
      }, 'Directory handle write aborted')
  );
}

export async function loadNamedDirectoryHandleFromIdb(
  key: string
): Promise<StoredHandleRecord | null> {
  if (!getSafeIndexedDb()) return null;
  // A stored handle that cannot be read is not the same as one that was never saved: the user must
  // reconnect the sync folder, and this line is the only record that it happened.
  const reportReadFailure = createReadFailureReporter();
  try {
    return await withSyncIdb(
      (db) =>
        runTrackedTx<StoredHandleRecord | null>(db, STORE_HANDLES, 'readonly', (tx, resolve) => {
          const req = tx.objectStore(STORE_HANDLES).get(key);
          req.onsuccess = () => {
            const res = req.result as StoredHandleRecord | undefined;
            resolve(res?.handle ? res : null);
          };
          req.onerror = () => {
            reportReadFailure('Saved sync folder handle could not be read; reconnect the folder to resume automatic sync', req.error);
            resolve(null);
          };
        }, 'Transaction aborted', {
          settleOnFailure: (error, phase) => {
            reportReadFailure(
              phase === 'abort'
                ? 'Saved sync folder handle read aborted; reconnect the folder to resume automatic sync'
                : 'Saved sync folder handle could not be read; reconnect the folder to resume automatic sync',
              error
            );
            return null;
          },
        })
    );
  } catch (error) {
    reportReadFailure('Saved sync folder handle store could not be opened', error);
    return null;
  }
}

export async function deleteNamedDirectoryHandleFromIdb(key: string): Promise<void> {
  if (!getSafeIndexedDb()) return;
  try {
    await withSyncIdb(
      (db) =>
        runTrackedTx<void>(db, STORE_HANDLES, 'readwrite', (tx) => {
            tx.objectStore(STORE_HANDLES).delete(key);
        }, 'Transaction aborted', { settleOnFailure: () => undefined })
    );
  } catch {
    // Ignore
  }
}

export async function getPersistedBackupSyncStatus(): Promise<BackupSyncStatus> {
  const meta = readLocalSyncMeta();
  const supported = supportsDirectoryPicker() || Boolean(testSyncHandleOverride);
  if (!supported) {
    return {
      supported: false,
      configured: Boolean(meta),
      folderName: meta?.folderName ?? null,
      configuredAtIso: meta?.configuredAtIso ?? null,
      permissionState: 'unsupported',
      lastPushAtIso: meta?.lastPushAtIso ?? null,
      lastPushFileName: meta?.lastPushFileName ?? null,
      lastPushError: meta?.lastPushError ?? null,
    };
  }

  const record = await loadBackupSyncHandleRecord();
  if (!record?.handle) {
    return {
      supported: true,
      configured: false,
      folderName: null,
      configuredAtIso: null,
      permissionState: 'prompt',
      lastPushAtIso: meta?.lastPushAtIso ?? null,
      lastPushFileName: meta?.lastPushFileName ?? null,
      lastPushError: meta?.lastPushError ?? null,
    };
  }

  const permissionState = await queryHandleReadWritePermission(record.handle);
  return {
    supported: true,
    configured: true,
    folderName: meta?.folderName || record.folderName || String(record.handle.name || 'Sync Folder'),
    configuredAtIso: meta?.configuredAtIso || record.configuredAtIso,
    permissionState,
    lastPushAtIso: meta?.lastPushAtIso ?? null,
    lastPushFileName: meta?.lastPushFileName ?? null,
    lastPushError: meta?.lastPushError ?? null,
  };
}

export async function configureBackupSyncFolder(): Promise<BackupSyncStatus> {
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
      'Persisted folder sync is not supported in this browser. Use Chrome/Edge/Android Chromium or export manual backups regularly.'
    );
  }
  const handle = await picker({ id: 'pedigree-backup-sync', mode: 'readwrite' });
  if (typeof handle.requestPermission === 'function') {
    const state = await handle.requestPermission({ mode: 'readwrite' });
    if (state !== 'granted') {
      throw new Error('Read/write folder permission was not granted.');
    }
  }
  await saveBackupSyncHandleToIdb(handle, String(handle.name || 'Backup Sync Folder'));
  return getPersistedBackupSyncStatus();
}

export async function reauthorizeBackupSyncFolder(): Promise<BackupSyncStatus> {
  const record = await loadBackupSyncHandleRecord();
  if (!record?.handle) {
    return configureBackupSyncFolder();
  }
  if (typeof record.handle.requestPermission === 'function') {
    await record.handle.requestPermission({ mode: 'readwrite' });
  }
  return getPersistedBackupSyncStatus();
}

export async function disconnectBackupSyncFolder(): Promise<BackupSyncStatus> {
  writeLocalSyncMeta(null);
  if (getSafeIndexedDb()) {
    try {
      await withSyncIdb(
        (db) =>
          runTrackedTx<void>(db, STORE_HANDLES, 'readwrite', (tx) => {
              const store = tx.objectStore(STORE_HANDLES);
              store.delete(BACKUP_SYNC_HANDLE_KEY);
          }, 'Transaction aborted', { settleOnFailure: () => undefined })
      );
    } catch {
      // Ignore
    }
  }
  return getPersistedBackupSyncStatus();
}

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
      throw new Error('Vault sync directory handle does not support creating files.');
    }
    const fh = await archiveDir.getFileHandle(fileName, { create: true });
    if (typeof fh.createWritable !== 'function') {
      throw new Error('Archive sync file handle does not support createWritable().');
    }
    const writable = await fh.createWritable();
    try {
      await writable.write(data);
      await safeAwaitOpfsFlush(writable);
    } finally {
      await safeAwaitOpfsClose(writable);
    }
    clearStorageFullKnown();
    const prev = readLocalSyncMeta();
    writeLocalSyncMeta({
      folderName: prev?.folderName || record.folderName || 'Backup Sync Folder',
      configuredAtIso: prev?.configuredAtIso || record.configuredAtIso,
      lastPushAtIso: getAdjustedNowIsoUtc(),
      lastPushFileName: fileName,
      lastPushError: null,
    });
    return { ok: true };
  } catch (err) {
    // Returned { ok: false, error } surfaces folder write failure to caller.
    if (isQuotaExceededError(err)) reportStorageWriteFailure('save file', err);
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
        ? `${queuedCount} peer delta operation(s) saved safely before background pause.`
        : `${queuedCount} of ${params.incomingOps.length} peer delta operation(s) could be saved before background pause; the rest were not queued.`,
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
    throw new Error('Selected sync folder handle does not support writing files.');
  }
  const deltaHandle = await params.dirHandle.getFileHandle(deltaFilename, { create: true });
  if (typeof deltaHandle.createWritable !== 'function') {
    throw new Error('Selected sync folder delta handle does not support createWritable().');
  }
  const deltaWritable = await deltaHandle.createWritable();
  try {
    await deltaWritable.write(deltaPayload);
    await safeAwaitOpfsFlush(deltaWritable);
  } finally {
    await safeAwaitOpfsClose(deltaWritable);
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
    throw new Error('Selected sync folder master handle does not support createWritable().');
  }
  const masterWritable = await masterHandle.createWritable();
  try {
    await masterWritable.write(masterPayload);
    await safeAwaitOpfsFlush(masterWritable);
  } finally {
    await safeAwaitOpfsClose(masterWritable);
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
        'Folder Sync API is not supported in this browser. Use Web Share or manual delta export instead.'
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
  return shareTextFileOrDownload(params);
}
