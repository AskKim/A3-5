/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The database has one owner. Every read of the saved database and every save
 * goes through this file, so no screen keeps a second copy. A save is finished only after the bytes
 * are written and read back the same. The database lives in the browser file system under `/db`;
 * an older browser without it uses IndexedDB instead, through this same door. After every good save
 * one event tells every reader that the rows changed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One owner for the persisted database image (`src/storage/databaseStore.ts`).
 *
 * 1. One owner. `readDatabaseBytes` and `writeDatabaseBytes` are the only ways the app reaches the
 *    saved database; no caller keeps its own copy of the file.
 * 2. A save is done only when it is verified. `writeDatabaseBytes` writes, reads the file back and
 *    compares it byte for byte. A short or corrupt write is put back the way it was and reported as
 *    `DatabaseSaveError`; it is never swallowed and never reported as saved.
 * 3. `/db` only. The OPFS root, `/tmp`, `/backups` and `/cold` belong to other features and are
 *    never removed or rewritten here. `clearDatabaseBytes` removes the one database file, and only
 *    an explicit reset calls it.
 * 4. One change event: `subscribeDatabaseChange` fires once per committed write and once per clear.
 * 5. Two lanes, one interface. `opfs` writes `db/pedigree_master.sqlite`; `indexeddb` writes the
 *    same image under the key the app always used, for a browser without OPFS.
 * 6. One migration, verified, idempotent: an existing IndexedDB copy is copied to `/db` and read
 *    back byte for byte. The marker is written only after that passes, so a second run does nothing.
 *    The old copy stays in place and is not read again by this module.
 */

import { logDiagnosticEvent } from './crashLogger';
import {
  getOpfsSubdir,
  isOpfsSupported,
  readOpfsFileBytes,
  readOpfsFileText,
  removeOpfsEntrySafe,
  writeFileToOpfsDir,
} from './opfsTempStream';
import { IDB_PRIMARY_KEY, idbDelete, idbGet, idbSet } from './sqliteIdbPersistence';
import {
  beginDatabaseWrite,
  publishDatabaseChange,
  type DatabaseChangeEvent,
  type DatabaseLane,
} from './databaseChange';

// A reader imports the event from `./databaseChange` directly, so this module stays out of the
// boot chunk; these re-exports keep one name for every caller and test.
export { subscribeDatabaseChange, resetDatabaseChangeForTests } from './databaseChange';
export type { DatabaseChangeEvent, DatabaseLane } from './databaseChange';

/** The OPFS folder this module owns; it never touches a sibling folder. */
export const DATABASE_OPFS_NAMESPACE = 'db';

/** The one database file inside `/db`. */
export const DATABASE_FILE_NAME = 'pedigree_master.sqlite';

/**
 * The last complete image, kept beside the file on a browser whose OPFS write truncates in place.
 * It is read only when the primary is missing its tail, so a kill mid-save shows the old rows.
 */
export const DATABASE_PREVIOUS_FILE_NAME = `${DATABASE_FILE_NAME}.previous`;

/** The one-time migration's record, so a second open changes nothing. */
export const DATABASE_MIGRATION_MARKER = 'migration.json';

/** A save that did not hold. `stage` says where it stopped. Never swallowed. */
export type DatabaseSaveStage = 'write' | 'verify' | 'restore';

export class DatabaseSaveError extends Error {
  readonly stage: DatabaseSaveStage;
  readonly lane: DatabaseLane;
  readonly bytesWritten: number;

  constructor(
    stage: DatabaseSaveStage,
    lane: DatabaseLane,
    bytesWritten: number,
    message: string,
    options?: { cause?: unknown }
  ) {
    super(message, options);
    this.name = 'DatabaseSaveError';
    this.stage = stage;
    this.lane = lane;
    this.bytesWritten = bytesWritten;
  }
}

/** What one committed save reports. */
export interface DatabaseWriteReceipt {
  readonly lane: DatabaseLane;
  readonly bytes: number;
  readonly reason: string;
  readonly epoch: number;
}

/** What the migration did this session. */
export type DatabaseMigrationOutcome = 'none' | 'copied' | 'already-migrated' | 'failed';

export interface DatabaseOpenResult {
  readonly lane: DatabaseLane;
  readonly migration: DatabaseMigrationOutcome;
}

let lane: DatabaseLane | null = null;
let epoch = 0;
let migration: DatabaseMigrationOutcome = 'none';
let opening: Promise<DatabaseOpenResult> | null = null;

/** The lane this session is on, or `null` before the store has opened once. */
export function getDatabaseLane(): DatabaseLane | null {
  return lane;
}

/** The device card's line, so an old device is never a surprise. */
export function describeDatabaseLane(forLane: DatabaseLane | null = lane): string {
  if (forLane === 'opfs') return `Database lane: OPFS /${DATABASE_OPFS_NAMESPACE}`;
  if (forLane === 'indexeddb') return 'Database lane: IndexedDB (this browser has no usable OPFS)';
  return 'Database lane: not opened yet';
}

/** Sends the one change event after a committed write or a clear. */
function emit(kind: 'write' | 'clear', bytes: number, reason: string): void {
  if (!lane) return;
  epoch += 1;
  const event: DatabaseChangeEvent = {
    kind,
    lane,
    bytes,
    epoch,
    reason,
    atIso: new Date().toISOString(),
  };
  publishDatabaseChange(event);
}

/**
 * Header-only proof that an image is not cut short: the magic, the page size and the page count
 * every SQLite file carries. Its twin is `validateSqliteFileHeader` in
 * `@engine/primitives/sanitization`; this copy stays here so the boot chunk does not pull the
 * archive code that module lives beside.
 */
function isCompleteSqliteImage(bytes: Uint8Array | null): bytes is Uint8Array {
  if (!bytes || bytes.byteLength < 100) return false;
  const magic = 'SQLite format 3\0';
  for (let index = 0; index < magic.length; index += 1) {
    if (bytes[index] !== magic.charCodeAt(index)) return false;
  }
  const pageSizeRaw = (bytes[16] << 8) | bytes[17];
  const pageSize = pageSizeRaw === 1 ? 65536 : pageSizeRaw;
  if (pageSize < 512) return false;
  const pageCount =
    ((bytes[28] << 24) >>> 0) + (bytes[29] << 16) + (bytes[30] << 8) + bytes[31];
  return pageCount === 0 || bytes.byteLength >= pageSize * pageCount;
}

/** Byte-for-byte comparison; the whole test of a save and of the migration. */
export function areDatabaseBytesEqual(
  left: Uint8Array | null | undefined,
  right: Uint8Array | null | undefined
): boolean {
  if (!left || !right || left.byteLength !== right.byteLength) return false;
  for (let index = 0; index < left.byteLength; index += 1) {
    if (left[index] !== right[index]) return false;
  }
  return true;
}

/** The IndexedDB lane's read, and the migration's source copy. */
async function readIndexedDbCopy(): Promise<Uint8Array | null> {
  const stored = await idbGet<Uint8Array>(IDB_PRIMARY_KEY).catch(() => undefined);
  return stored instanceof Uint8Array ? stored : null;
}

/** Picks the lane once per session; the folder is opened again when a call needs it. */
async function ensureLane(): Promise<DatabaseLane> {
  if (lane) return lane;
  lane = 'indexeddb';
  if (isOpfsSupported()) {
    const dir = await getOpfsSubdir(DATABASE_OPFS_NAMESPACE, true).catch(() => null);
    if (dir) lane = 'opfs';
  }
  return lane;
}

/**
 * Copies the old IndexedDB image into `/db` once, and proves it.
 *
 * The marker is written only after the copy reads back identical, so a crash mid-migration leaves
 * no marker and the next open retries; a finished migration is skipped whole. The old IndexedDB key
 * stays where it is (rule 6).
 */
async function migrateOnce(): Promise<DatabaseMigrationOutcome> {
  const finishWrite = beginDatabaseWrite();
  try {
    return await migrateOnceNow();
  } finally {
    finishWrite();
  }
}

async function migrateOnceNow(): Promise<DatabaseMigrationOutcome> {
  const dir = await getOpfsSubdir(DATABASE_OPFS_NAMESPACE, true).catch(() => null);
  if (!dir) return 'failed';
  if (await readOpfsFileText(dir, DATABASE_MIGRATION_MARKER).catch(() => null)) {
    return 'already-migrated';
  }
  if (await readOpfsFileBytes(dir, DATABASE_FILE_NAME).catch(() => null)) {
    return 'already-migrated';
  }
  const oldBytes = await readIndexedDbCopy();
  if (!oldBytes || oldBytes.byteLength === 0) return 'none';
  try {
    await writeFileToOpfsDir(dir, DATABASE_FILE_NAME, oldBytes);
    if (!areDatabaseBytesEqual(await readOpfsFileBytes(dir, DATABASE_FILE_NAME), oldBytes)) {
      // A half copy is worse than none: remove it and let the next open try again.
      await removeOpfsEntrySafe(dir, DATABASE_FILE_NAME);
      return 'failed';
    }
    await writeFileToOpfsDir(
      dir,
      DATABASE_MIGRATION_MARKER,
      JSON.stringify({ from: 'indexeddb', bytes: oldBytes.byteLength, atIso: new Date().toISOString() })
    );
    logDiagnosticEvent({
      level: 'info',
      category: 'storage',
      message: `Moved local DB to OPFS /${DATABASE_OPFS_NAMESPACE} (${oldBytes.byteLength} bytes); IndexedDB copy kept`,
    });
    return 'copied';
  } catch (error) {
    await removeOpfsEntrySafe(dir, DATABASE_FILE_NAME);
    logDiagnosticEvent({
      level: 'error',
      category: 'storage',
      message: 'Move to OPFS /db failed; IndexedDB copy untouched',
      error,
    });
    return 'failed';
  }
}

/** Opens the one store: picks the lane and runs the one-time migration. Once per session. */
export function openDatabaseStore(): Promise<DatabaseOpenResult> {
  if (opening) return opening;
  opening = (async (): Promise<DatabaseOpenResult> => {
    const resolved = await ensureLane();
    migration = resolved === 'opfs' ? await migrateOnce() : 'none';
    return { lane: resolved, migration };
  })();
  return opening;
}

/** Every read of the one database image goes here. */
export async function readDatabaseBytes(): Promise<Uint8Array | null> {
  if ((await ensureLane()) === 'indexeddb') return readIndexedDbCopy();
  const dir = await getOpfsSubdir(DATABASE_OPFS_NAMESPACE, true).catch(() => null);
  if (!dir) return null;
  const primary = await readOpfsFileBytes(dir, DATABASE_FILE_NAME).catch(() => null);
  if (isCompleteSqliteImage(primary)) return primary;
  const previous = await readOpfsFileBytes(dir, DATABASE_PREVIOUS_FILE_NAME).catch(() => null);
  if (isCompleteSqliteImage(previous)) {
    logDiagnosticEvent({
      level: 'warn',
      category: 'storage',
      message:
        'The saved database is cut short; reading the previous complete image so the last good save is kept',
    });
    return previous;
  }
  return primary;
}

/**
 * The one save path. Writes, reads back, compares, and only then says saved.
 *
 * A failed or short write is undone by writing the previous bytes back, so a reader after a failed
 * save sees the old rows, not a mixture.
 */
export async function writeDatabaseBytes(
  bytes: Uint8Array,
  reason: string
): Promise<DatabaseWriteReceipt> {
  // Admin simulation only. Vite folds this whole block out of a keeper build: the compiled Admin
  // status is `hidden` and the mode is `production`, so nothing below reaches the release.
  if (
    (typeof __PEDIGREE_ADMIN_STATUS__ === 'string' && __PEDIGREE_ADMIN_STATUS__ === 'active') ||
    import.meta.env.MODE === 'test'
  ) {
    const bridge = (
      globalThis as {
        __PEDIGREE_SIMULATED_FAULTS__?: {
          isActive?: (id: string) => boolean;
          record?: (id: string, detail: string) => void;
        };
      }
    ).__PEDIGREE_SIMULATED_FAULTS__;
    for (const id of ['array-buffer', 'storage-full', 'save-did-not-hold'] as const) {
      if (!bridge?.isActive?.(id)) continue;
      bridge.record?.(id, `writeDatabaseBytes(${reason}) refused before writing`);
      if (id === 'save-did-not-hold') {
        throw new DatabaseSaveError(
          'write',
          lane ?? 'indexeddb',
          bytes?.byteLength ?? 0,
          'The save did not hold: simulated IndexedDB write failure. Your last saved records are kept.'
        );
      }
      if (id === 'storage-full') {
        const error = new Error(
          'SIMULATED storage full: browser storage quota reached (QuotaExceededError).'
        ) as Error & { code?: number };
        error.name = 'QuotaExceededError';
        error.code = 22;
        throw error;
      }
      throw new RangeError(
        'ArrayBuffer allocation failed: simulated buffer overrun / out of memory.'
      );
    }
  }
  const finishWrite = beginDatabaseWrite();
  try {
    return await writeDatabaseBytesNow(bytes, reason);
  } finally {
    finishWrite();
  }
}

async function writeDatabaseBytesNow(
  bytes: Uint8Array,
  reason: string
): Promise<DatabaseWriteReceipt> {
  const onLane = await ensureLane();
  if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0) {
    throw new DatabaseSaveError('write', onLane, 0, 'Nothing to save: the database image was empty.');
  }
  const unverified = `The save did not hold: ${bytes.byteLength} bytes written. Your last saved records are kept.`;
  // When the put-back fails, "your last saved records are kept" is not true. The keeper gets the
  // plain truth and the three things they can do, and no mechanism: nothing is retried or copied.
  const unrestored =
    'The save did not hold, and the app could not put the previous copy back. What is saved now may be the new records, or only part of them. Reopen the app and check your herd. If any animal is missing or changed, restore a backup you hold, or import your herd file again.';

  if (onLane === 'indexeddb') {
    // Kept for the same reason the OPFS lane keeps it: a save that reports failure must leave the
    // store as it was, and a read-back that answers nothing is a save that did not hold.
    const previousCopy = await readIndexedDbCopy();
    try {
      await idbSet(IDB_PRIMARY_KEY, bytes);
    } catch (error) {
      throw new DatabaseSaveError(
        'write',
        onLane,
        bytes.byteLength,
        `The database could not be written to IndexedDB (${error instanceof Error ? error.message : String(error)}). Your last saved records are unchanged.`,
        { cause: error }
      );
    }
    if (!areDatabaseBytesEqual(await readIndexedDbCopy(), bytes)) {
      // Put the old image back before reporting: the keeper was told nothing was saved.
      let stage: DatabaseSaveStage = 'verify';
      try {
        if (previousCopy) await idbSet(IDB_PRIMARY_KEY, previousCopy);
        else await idbDelete(IDB_PRIMARY_KEY);
      } catch {
        // Deliberately silent: the throw below names this step through `stage`.
        stage = 'restore';
      }
      throw new DatabaseSaveError(
        stage,
        onLane,
        bytes.byteLength,
        stage === 'restore' ? unrestored : unverified
      );
    }
    emit('write', bytes.byteLength, reason);
    return { lane: onLane, bytes: bytes.byteLength, reason, epoch };
  }

  const dir = await getOpfsSubdir(DATABASE_OPFS_NAMESPACE, true).catch(() => null);
  if (!dir) {
    throw new DatabaseSaveError(
      'write',
      onLane,
      bytes.byteLength,
      'The /db folder could not be opened, so nothing was saved. Your last saved records are unchanged.'
    );
  }
  const previous = await readOpfsFileBytes(dir, DATABASE_FILE_NAME).catch(() => null);
  try {
    await writeFileToOpfsDir(dir, DATABASE_FILE_NAME, bytes, { keepPrevious: true });
  } catch (error) {
    throw new DatabaseSaveError(
      'write',
      onLane,
      bytes.byteLength,
      `The database could not be written to /db (${error instanceof Error ? error.message : String(error)}). Your last saved records are unchanged.`,
      { cause: error }
    );
  }
      if (!areDatabaseBytesEqual(await readOpfsFileBytes(dir, DATABASE_FILE_NAME), bytes)) {
      // Put the old image back before reporting: a reader must not see the half write.
    let stage: DatabaseSaveStage = 'verify';
    try {
      if (previous) await writeFileToOpfsDir(dir, DATABASE_FILE_NAME, previous);
      else await removeOpfsEntrySafe(dir, DATABASE_FILE_NAME);
    } catch {
      // Deliberately silent: the throw below names this step through `stage`, so the keeper reads
      // one honest message instead of a second, nested one.
      stage = 'restore';
    }
    throw new DatabaseSaveError(
      stage,
      onLane,
      bytes.byteLength,
      stage === 'restore' ? unrestored : unverified
    );
  }
  emit('write', bytes.byteLength, reason);
  return { lane: onLane, bytes: bytes.byteLength, reason, epoch };
}

/**
 * Removes the one database file. Only an explicit reset calls it.
 *
 * On the OPFS lane this removes `db/pedigree_master.sqlite` and the migration marker, and nothing
 * else: the `/db` folder, the OPFS root, `/tmp`, `/backups` and `/cold` are left alone.
 */
export async function clearDatabaseBytes(reason = 'reset'): Promise<void> {
  const finishWrite = beginDatabaseWrite();
  try {
    await clearDatabaseBytesNow(reason);
  } finally {
    finishWrite();
  }
}

async function clearDatabaseBytesNow(reason: string): Promise<void> {
  const onLane = await ensureLane();
  if (onLane === 'indexeddb') {
    // A refused delete is reported, never counted as a reset that did not happen.
    await idbDelete(IDB_PRIMARY_KEY);
  } else {
    const dir = await getOpfsSubdir(DATABASE_OPFS_NAMESPACE, true).catch(() => null);
    if (dir) {
      await removeOpfsEntrySafe(dir, DATABASE_FILE_NAME);
      await removeOpfsEntrySafe(dir, DATABASE_PREVIOUS_FILE_NAME);
      await removeOpfsEntrySafe(dir, DATABASE_MIGRATION_MARKER);
      if (await readOpfsFileBytes(dir, DATABASE_FILE_NAME).catch(() => null)) {
        throw new DatabaseSaveError(
          'write',
          onLane,
          0,
          'The reset could not remove the database file from /db. Your records are still there.'
        );
      }
    }
  }
  emit('clear', 0, reason);
}

/** Test seam: forget the resolved lane so one test cannot leak into the next. */
export function resetDatabaseStoreForTests(): void {
  lane = null;
  epoch = 0;
  migration = 'none';
  opening = null;
}

/** Test seam: pretend the session already resolved a lane without touching a filesystem. */
export function setDatabaseLaneForTests(forLane: DatabaseLane): void {
  lane = forLane;
  opening = null;
}
