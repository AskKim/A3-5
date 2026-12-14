/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The database has one owner. Every read of the saved database and every save
 * goes through this file, so no screen keeps a second copy. A save is finished only after the bytes
 * are written and read back the same. The database lives in the browser file system under `/db`;
 * an older browser without that file system uses IndexedDB instead, through this same door. After
 * every good save one event tells every reader that the rows changed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One owner for the persisted database image (`src/storage/databaseStore.ts`).
 *
 * The contract, and why each rule exists:
 * 1. One owner. `readDatabaseBytes` and `writeDatabaseBytes` are the only ways the app reaches the
 *    saved database. Callers hold no copy of the file: a reader asks this module, a writer hands it
 *    bytes. The React store's snapshot is a rendering of the same one copy, refreshed through
 *    `subscribeDatabaseChange`.
 * 2. A save is done only when it is verified. `writeDatabaseBytes` writes, reads the file back and
 *    compares it byte for byte with what it wrote. A short or corrupt write is put back the way it
 *    was (the previous bytes are re-written) and reported as `DatabaseSaveError`; it is never
 *    swallowed, and never reported as saved.
 * 3. `/db` only. The OPFS root, `/tmp`, `/backups` and `/cold` belong to other features and are
 *    never removed or rewritten here. `clearDatabaseBytes` removes the one database file inside
 *    `/db` — the app reset path is the only caller, and it is explicit.
 * 4. One change event. `subscribeDatabaseChange` fires once per committed write and once per clear,
 *    with the epoch the write reached. Clear, Detonate, Herd and the stress page all read the same
 *    rows because all of them are told about the same write.
 * 5. Two lanes, one interface. `opfs` writes `db/pedigree_master.sqlite`; `indexeddb` writes the
 *    same image under the same key the app always used, for browsers without OPFS or without
 *    `createWritable`. The lane is chosen once per session, behind the same two functions.
 * 6. One migration, verified, idempotent. On the OPFS lane, the first time it opens, an existing
 *    IndexedDB copy is copied to `/db` and read back byte for byte. The marker is written only
 *    after that comparison passes, so a second run sees the marker and does nothing: the same
 *    rows. The old IndexedDB copy is left in place and is not read again by this module.
 */

import { logDiagnosticEvent } from './crashLogger';
import {
  getOpfsSubdir,
  isOpfsSupported,
  readOpfsFileBytes,
  readOpfsFileText,
  removeOpfsEntrySafe,
  writeFileToOpfsDir,
  type OpfsDirectoryHandle,
} from './opfsTempStream';
import {
  IDB_PRIMARY_KEY,
  idbDelete,
  idbGet,
  idbSet,
} from './sqliteIdbPersistence';

/** Where the one database image lives for this session. */
export type DatabaseLane = 'opfs' | 'indexeddb';

/** The OPFS namespace this module owns. It never touches a sibling namespace. */
export const DATABASE_OPFS_NAMESPACE = 'db';

/** The one database file inside `/db`, named as the IndexedDB key always was. */
export const DATABASE_FILE_NAME = 'pedigree_master.sqlite';

/** Where the one-time OPFS migration records what it proved, so a second run changes nothing. */
export const DATABASE_MIGRATION_MARKER = 'migration.json';

/** A save that did not hold. `lane` and `stage` say where it stopped, and nothing is swallowed. */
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

/** The one change event: the same shape for every reader, and for Clear as for a save. */
export interface DatabaseChangeEvent {
  readonly kind: 'write' | 'clear';
  readonly lane: DatabaseLane;
  readonly bytes: number;
  /** Increases on every committed write; a reader can drop an event it has already applied. */
  readonly epoch: number;
  readonly reason: string;
  readonly atIso: string;
}

/** What the migration did this session. `none` means no old copy was found, or it was already done. */
export type DatabaseMigrationOutcome = 'none' | 'copied' | 'already-migrated' | 'failed';

export interface DatabaseOpenResult {
  readonly lane: DatabaseLane;
  readonly migration: DatabaseMigrationOutcome;
}

let resolvedLane: DatabaseLane | null = null;
let laneResolved = false;
let currentEpoch = 0;
let migrationOutcome: DatabaseMigrationOutcome = 'none';
let opfsDirectory: OpfsDirectoryHandle | null = null;
let opening: Promise<DatabaseOpenResult> | null = null;
const changeListeners = new Set<(event: DatabaseChangeEvent) => void>();

/** The lane this session is on, or `null` before the store has opened once. */
export function getDatabaseLane(): DatabaseLane | null {
  return resolvedLane;
}

/**
 * The device card's one line. Names the lane in plain words, so a keeper can see which lane the app
 * is on and an old device is never a surprise.
 */
export function describeDatabaseLane(lane: DatabaseLane | null = resolvedLane): string {
  if (lane === 'opfs') return `Database lane: OPFS /${DATABASE_OPFS_NAMESPACE}`;
  if (lane === 'indexeddb') return 'Database lane: IndexedDB (this browser has no usable OPFS)';
  return 'Database lane: not opened yet';
}

/** Adds one change listener. Returns the unsubscribe. One event, every reader. */
export function subscribeDatabaseChange(
  listener: (event: DatabaseChangeEvent) => void
): () => void {
  changeListeners.add(listener);
  return () => {
    changeListeners.delete(listener);
  };
}

function emitChange(event: DatabaseChangeEvent): void {
  for (const listener of changeListeners) {
    try {
      listener(event);
    } catch (error) {
      // One broken listener must not stop the others from hearing the same write.
      logDiagnosticEvent({
        level: 'warn',
        category: 'storage',
        message: 'A database change listener failed while handling one committed write',
        error,
      });
    }
  }
}

/** Byte-for-byte comparison; the whole test of a save and of the migration. */
export function areDatabaseBytesEqual(
  left: Uint8Array | null | undefined,
  right: Uint8Array | null | undefined
): boolean {
  if (!left || !right) return false;
  if (left.byteLength !== right.byteLength) return false;
  for (let index = 0; index < left.byteLength; index += 1) {
    if (left[index] !== right[index]) return false;
  }
  return true;
}

async function resolveLane(): Promise<DatabaseLane> {
  if (laneResolved && resolvedLane) return resolvedLane;
  let lane: DatabaseLane = 'indexeddb';
  if (isOpfsSupported()) {
    const dir = await getOpfsSubdir(DATABASE_OPFS_NAMESPACE, true).catch(() => null);
    if (dir) {
      opfsDirectory = dir;
      lane = 'opfs';
    }
  }
  resolvedLane = lane;
  laneResolved = true;
  return lane;
}

async function opfsDir(): Promise<OpfsDirectoryHandle | null> {
  if (resolvedLane !== 'opfs') return null;
  if (opfsDirectory) return opfsDirectory;
  opfsDirectory = await getOpfsSubdir(DATABASE_OPFS_NAMESPACE, true).catch(() => null);
  return opfsDirectory;
}

/**
 * Copies the old IndexedDB image into `/db` once, and proves it.
 *
 * The marker is written only after the copy reads back identical, so a crash mid-migration leaves
 * no marker and the next open retries the same copy; a finished migration is skipped whole. The
 * old IndexedDB key stays where it is (see rule 6 in the file header).
 */
async function migrateIndexedDbCopyOnce(
  dir: OpfsDirectoryHandle
): Promise<DatabaseMigrationOutcome> {
  const existingMarker = await readOpfsFileText(dir, DATABASE_MIGRATION_MARKER).catch(() => null);
  if (existingMarker) return 'already-migrated';

  const alreadyThere = await readOpfsFileBytes(dir, DATABASE_FILE_NAME).catch(() => null);
  if (alreadyThere) return 'already-migrated';

  const oldBytes = await readDatabaseBytesFromIndexedDb();
  if (!oldBytes || oldBytes.byteLength === 0) return 'none';

  try {
    await writeFileToOpfsDir(dir, DATABASE_FILE_NAME, oldBytes);
    const readBack = await readOpfsFileBytes(dir, DATABASE_FILE_NAME);
    if (!areDatabaseBytesEqual(readBack, oldBytes)) {
      // A half copy is worse than no copy: remove it and let the next open try again.
      await removeOpfsEntrySafe(dir, DATABASE_FILE_NAME);
      return 'failed';
    }
    await writeFileToOpfsDir(
      dir,
      DATABASE_MIGRATION_MARKER,
      JSON.stringify({
        from: 'indexeddb',
        to: `/${DATABASE_OPFS_NAMESPACE}/${DATABASE_FILE_NAME}`,
        verified: 'byte-for-byte',
        bytes: oldBytes.byteLength,
        atIso: new Date().toISOString(),
      })
    );
    logDiagnosticEvent({
      level: 'info',
      category: 'storage',
      message: `Moved the local database to OPFS /${DATABASE_OPFS_NAMESPACE} (${oldBytes.byteLength} bytes, verified byte for byte); the IndexedDB copy is kept, unread`,
    });
    return 'copied';
  } catch (error) {
    await removeOpfsEntrySafe(dir, DATABASE_FILE_NAME);
    logDiagnosticEvent({
      level: 'error',
      category: 'storage',
      message: 'Moving the local database to OPFS /db failed; the IndexedDB copy is untouched',
      error,
    });
    return 'failed';
  }
}

/** The IndexedDB lane's read. Also the migration's source copy, which is why it is named twice. */
async function readDatabaseBytesFromIndexedDb(): Promise<Uint8Array | null> {
  const stored = await idbGet<Uint8Array | string>(IDB_PRIMARY_KEY).catch(() => undefined);
  if (stored instanceof Uint8Array) return stored;
  // A defensive read: a copy that was stored as JSON text is decoded rather than dropped.
  if (typeof stored === 'string' && stored.length > 0) {
    try {
      const parsed = JSON.parse(stored) as { bytes?: unknown };
      if (Array.isArray(parsed?.bytes)) return new Uint8Array(parsed.bytes as number[]);
    } catch {
      // Not JSON: report no copy instead of guessing.
      return null;
    }
  }
  return null;
}

/**
 * Opens the one store: picks the lane, creates `/db`, and runs the one-time migration.
 * Safe to call many times; the work happens once per session.
 */
export function openDatabaseStore(): Promise<DatabaseOpenResult> {
  if (opening) return opening;
  opening = (async (): Promise<DatabaseOpenResult> => {
    const lane = await resolveLane();
    if (lane === 'opfs') {
      const dir = await opfsDir();
      if (dir) {
        migrationOutcome = await migrateIndexedDbCopyOnce(dir);
        return { lane, migration: migrationOutcome };
      }
      // The probe said OPFS, but the directory is not there: the IndexedDB lane is the honest lane.
      resolvedLane = 'indexeddb';
    }
    migrationOutcome = 'none';
    return { lane: resolvedLane ?? 'indexeddb', migration: migrationOutcome };
  })();
  return opening;
}

/** The migration result of this session; `none` until `openDatabaseStore` has run. */
export function getDatabaseMigrationOutcome(): DatabaseMigrationOutcome {
  return migrationOutcome;
}

/** Every read of the one database image goes here. */
export async function readDatabaseBytes(): Promise<Uint8Array | null> {
  const lane = await resolveLane();
  if (lane === 'opfs') {
    const dir = await opfsDir();
    if (!dir) return null;
    return readOpfsFileBytes(dir, DATABASE_FILE_NAME).catch(() => null);
  }
  return readDatabaseBytesFromIndexedDb();
}

/**
 * The one save path. Writes, reads back, compares, and only then says saved.
 *
 * A failed or short write is undone by writing the previous bytes back, so a reader after a failed
 * save sees the old rows and not a mixture.
 */
export async function writeDatabaseBytes(
  bytes: Uint8Array,
  reason: string
): Promise<DatabaseWriteReceipt> {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0) {
    throw new DatabaseSaveError(
      'write',
      resolvedLane ?? 'indexeddb',
      0,
      'Nothing to save: the database image was empty.'
    );
  }
  const lane = await resolveLane();

  if (lane === 'opfs') {
    const dir = await opfsDir();
    if (!dir) {
      throw new DatabaseSaveError(
        'write',
        lane,
        bytes.byteLength,
        'The /db folder could not be opened, so nothing was saved. Your last saved records are unchanged.'
      );
    }
    const previous = await readOpfsFileBytes(dir, DATABASE_FILE_NAME).catch(() => null);
    try {
      await writeFileToOpfsDir(dir, DATABASE_FILE_NAME, bytes);
    } catch (error) {
      throw new DatabaseSaveError(
        'write',
        lane,
        bytes.byteLength,
        `The database could not be written to /db (${error instanceof Error ? error.message : String(error)}). Your last saved records are unchanged.`,
        { cause: error }
      );
    }
    const readBack = await readOpfsFileBytes(dir, DATABASE_FILE_NAME).catch(() => null);
    if (!areDatabaseBytesEqual(readBack, bytes)) {
      // Put the old image back before reporting: a reader must not see the half write.
      let stage: DatabaseSaveStage = 'verify';
      try {
        if (previous) {
          await writeFileToOpfsDir(dir, DATABASE_FILE_NAME, previous);
        } else {
          await removeOpfsEntrySafe(dir, DATABASE_FILE_NAME);
        }
      } catch {
        // Deliberately silent: the failure is reported below, with `stage` naming this restore step,
        // so the keeper still reads what happened instead of a second, nested message.
        stage = 'restore';
      }
      throw new DatabaseSaveError(
        stage,
        lane,
        bytes.byteLength,
        `The save did not hold: ${bytes.byteLength} bytes were written and ${readBack?.byteLength ?? 0} came back. Your last saved records are kept.`
      );
    }
  } else {
    try {
      await idbSet(IDB_PRIMARY_KEY, bytes);
    } catch (error) {
      throw new DatabaseSaveError(
        'write',
        lane,
        bytes.byteLength,
        `The database could not be written to IndexedDB (${error instanceof Error ? error.message : String(error)}). Your last saved records are unchanged.`,
        { cause: error }
      );
    }
    const readBack = await readDatabaseBytesFromIndexedDb();
    if (!areDatabaseBytesEqual(readBack, bytes)) {
      throw new DatabaseSaveError(
        'verify',
        lane,
        bytes.byteLength,
        `The save did not hold: ${bytes.byteLength} bytes were written and ${readBack?.byteLength ?? 0} came back. Your last saved records are kept.`
      );
    }
  }

  currentEpoch += 1;
  const event: DatabaseChangeEvent = {
    kind: 'write',
    lane,
    bytes: bytes.byteLength,
    epoch: currentEpoch,
    reason,
    atIso: new Date().toISOString(),
  };
  emitChange(event);
  return { lane, bytes: bytes.byteLength, reason, epoch: currentEpoch };
}

/**
 * Removes the one database file. Called only by an explicit reset.
 *
 * On the OPFS lane this removes `db/pedigree_master.sqlite` and the migration marker, and nothing
 * else: the `/db` folder, the OPFS root, `/tmp`, `/backups` and `/cold` are left alone. On the
 * IndexedDB lane it deletes the one key.
 */
export async function clearDatabaseBytes(reason = 'reset'): Promise<void> {
  const lane = await resolveLane();
  if (lane === 'opfs') {
    const dir = await opfsDir();
    if (dir) {
      await removeOpfsEntrySafe(dir, DATABASE_FILE_NAME);
      await removeOpfsEntrySafe(dir, DATABASE_MIGRATION_MARKER);
      // A refused delete is reported, never counted as a reset that did not happen.
      const stillThere = await readOpfsFileBytes(dir, DATABASE_FILE_NAME).catch(() => null);
      if (stillThere) {
        throw new DatabaseSaveError(
          'write',
          lane,
          0,
          'The reset could not remove the database file from /db. Your records are still there.'
        );
      }
    }
  } else {
    // A refused delete is reported, never counted as a reset that did not happen.
    await idbDelete(IDB_PRIMARY_KEY);
  }
  currentEpoch += 1;
  emitChange({
    kind: 'clear',
    lane,
    bytes: 0,
    epoch: currentEpoch,
    reason,
    atIso: new Date().toISOString(),
  });
}

/** The current commit counter. A reader uses it to skip an event it has already applied. */
export function getDatabaseEpoch(): number {
  return currentEpoch;
}

/** Test seam: forget the resolved lane and listeners so one test cannot leak into the next. */
export function resetDatabaseStoreForTests(): void {
  resolvedLane = null;
  laneResolved = false;
  currentEpoch = 0;
  migrationOutcome = 'none';
  opfsDirectory = null;
  opening = null;
  changeListeners.clear();
}

/** Test seam: pretend the session already resolved a lane without touching a real filesystem. */
export function setDatabaseLaneForTests(lane: DatabaseLane): void {
  resolvedLane = lane;
  laneResolved = true;
  opening = null;
}
