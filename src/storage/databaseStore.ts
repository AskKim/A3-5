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
 *    never removed or rewritten here. `clearDatabaseBytes` removes the database image from both
 *    lanes, and only an explicit reset calls it.
 * 4. One change event: `subscribeDatabaseChange` fires once per committed write and once per clear.
 * 5. Two lanes, one interface. `opfs` writes `db/pedigree_master.sqlite`; `indexeddb` writes the
 *    same image under the key the app always used, for a browser without OPFS.
 * 6. One migration, verified, idempotent: an existing IndexedDB copy is copied to `/db` and read
 *    back byte for byte. The marker is written only after that passes, so a second run does nothing.
 *    The old copy stays in place.
 * 7. Freshness is stamped, never guessed. Every committed save stamps its lane with a signed
 *    write epoch higher than any stamp either lane (or the adapter's persisted epoch) has seen,
 *    and mirrors it negative to the other lane when it is reachable. At open the stamps are compared:
 *    a newer IndexedDB image is copied into `/db` and verified before it is read, and a reset
 *    tombstone newer than the other lane's image removes that image instead of resurrecting it.
 *    A session that could not reach OPFS therefore cannot be rolled back by the stale OPFS copy
 *    when OPFS returns, and a reset clears both lanes even when one was unreachable at reset time.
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
import {
  IDB_PRIMARY_KEY,
  IDB_WRITE_EPOCH_KEY,
  idbDelete,
  idbGet,
  idbSet,
} from './sqliteIdbPersistence';
import { validateSqliteFileHeader } from '../domain/inputSanitization';
import { beginDatabaseWrite, publishDatabaseChange, type DatabaseLane } from './databaseChange';
import { clearStorageFullKnown } from './storageProtection';

// A reader imports the event from `./databaseChange` directly, so this module stays out of the
// boot chunk; this re-export keeps one name for every caller.
export { subscribeDatabaseChange } from './databaseChange';
export type { DatabaseChangeEvent, DatabaseLane } from './databaseChange';

/** This module's diagnostic line; every event here is storage, so only level and words vary. */
const log = (level: 'warn' | 'error', message: string, error?: unknown) =>
  logDiagnosticEvent({ level, category: 'storage', message, error });

/** Runs one open, save or clear marked as a database write in flight. */
async function underWrite<T>(task: () => Promise<T>): Promise<T> {
  const finishWrite = beginDatabaseWrite();
  try {
    return await task();
  } finally {
    finishWrite();
  }
}

/** The one database file inside `/db`. */
export const DATABASE_FILE_NAME = 'pedigree_master.sqlite';

/** A swap file left in `/db` by an interrupted write. Kept only when the primary is unreadable. */
const DATABASE_SWAP_FILE_NAME = `${DATABASE_FILE_NAME}.crswap`;

/**
 * The last complete image, kept beside the file on a browser whose OPFS write truncates in place.
 * It is read only when the primary is missing its tail, so a kill mid-save shows the old rows.
 */
const DATABASE_PREVIOUS_FILE_NAME = `${DATABASE_FILE_NAME}.previous`;

/** The one-time migration's record, so a second open changes nothing. */
export const DATABASE_MIGRATION_MARKER = 'migration.json';

/** A save that did not hold. `stage` says where it stopped. Never swallowed. */
type DatabaseSaveStage = 'write' | 'verify' | 'restore';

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

/**
 * A write-stage failure, the stage every refusal below shares; the verify/restore failure is
 * built where its stage is known.
 */
function writeError(
  onLane: DatabaseLane,
  bytesWritten: number,
  message: string,
  cause?: unknown
): DatabaseSaveError {
  return new DatabaseSaveError('write', onLane, bytesWritten, message, { cause });
}

/** What one committed save reports. */
interface DatabaseWriteReceipt {
  readonly lane: DatabaseLane;
  readonly bytes: number;
  readonly reason: string;
  readonly epoch: number;
}

/** What the migration did this session. */
type DatabaseMigrationOutcome = 'none' | 'copied' | 'already-migrated' | 'failed';

interface DatabaseOpenResult {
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

/** The write epoch this session has reached, or 0 before the first committed write. */
export function getDatabaseWriteEpoch(): number {
  return epoch;
}

/** The device card's line, so an old device is never a surprise. */
export function describeDatabaseLane(forLane: DatabaseLane | null = lane): string {
  return forLane === 'opfs'
    ? 'Database lane: OPFS /db'
    : forLane === 'indexeddb'
      ? 'Database lane: IndexedDB (this browser has no usable OPFS)'
      : 'Database lane: not opened yet';
}

/** Sends the one change event after a committed write or a clear. */
function emit(kind: 'write' | 'clear', bytes: number, reason: string): void {
  if (!lane) return;
  epoch += 1;
  publishDatabaseChange({ kind, lane, bytes, epoch, reason, atIso: new Date().toISOString() });
}

/**
 * The write epoch stamped in the SQLite image header (`application_id`), or 0 when absent.
 * On load this heals an epoch marker left behind by a crash between the image and its marker.
 */
export function readDatabaseImageEpoch(bytes: Uint8Array | null | undefined): number {
  if (!bytes || bytes.byteLength < 72 || bytes[0] !== 0x53) return 0;
  const id = ((bytes[68] << 24) | (bytes[69] << 16) | (bytes[70] << 8) | bytes[71]) >>> 0;
  return id > 0 ? id : 0;
}

/**
 * Byte-for-byte comparison; the whole test of a save and of the migration.
 *
 * Exact, but word-wise: a per-byte callback over a photo-bearing image cost
 * ~0.5 s per save at 42 MB (batch 11 measurement), the largest single slice of
 * an edit. Length first, then 32-bit words over the aligned body, then the
 * tail bytes. No hash, so no collision can ever call a short write saved.
 */

export function areDatabaseBytesEqual(
  left: Uint8Array | null | undefined,
  right: Uint8Array | null | undefined
): boolean {
  if (!left || !right || left.byteLength !== right.byteLength) return false;
  const length = left.byteLength;
  // Word views need 4-byte-aligned offsets; unaligned views compare byte-wise
  // only until both sides reach a word boundary in their own buffers.
  let i = 0;
  while (i < length && ((left.byteOffset + i) % 4 !== 0 || (right.byteOffset + i) % 4 !== 0)) {
    if (left[i] !== right[i]) return false;
    i += 1;
  }
  const wordCount = Math.floor((length - i) / 4);
  if (wordCount > 0) {
    const leftWords = new Uint32Array(left.buffer, left.byteOffset + i, wordCount);
    const rightWords = new Uint32Array(right.buffer, right.byteOffset + i, wordCount);
    for (let w = 0; w < wordCount; w += 1) {
      if (leftWords[w] !== rightWords[w]) return false;
    }
    i += wordCount * 4;
  }
  for (; i < length; i += 1) {
    if (left[i] !== right[i]) return false;
  }
  return true;
}

/** The IndexedDB lane's read, and the migration's source copy. */
async function readIndexedDbCopy(): Promise<Uint8Array | null> {
  const stored = await idbGet<Uint8Array>(IDB_PRIMARY_KEY).catch(() => undefined);
  return stored instanceof Uint8Array ? stored : null;
}

/**
 * One lane's freshness stamp: a single signed number. Positive is the write epoch of the image
 * in that lane; negative means that lane holds no current image at that epoch — a reset
 * tombstone, or the mirror of the other lane's newer save, which superseded this lane's copy.
 * The absolute value is the high-water mark: the highest epoch that lane has seen, so a lane
 * that was unreachable for a while still stamps above the copy it could not see. Images written
 * before stamps existed read as 0, the legacy state.
 */
const DATABASE_LANE_EPOCH_FILE_NAME = 'lane-epoch.json';

const IDB_LANE_EPOCH_KEY = 'pedigree_lane_epoch';

type OpfsDir = NonNullable<Awaited<ReturnType<typeof getOpfsSubdir>>>;

/** A stored stamp as a number; anything unreadable proves nothing and reads as legacy 0. */
function stampOf(raw: unknown): number {
  const value = Number(raw);
  return Number.isFinite(value) ? value : 0;
}

/** Opens `/db`, the one OPFS folder this module owns; it never touches a sibling folder. */
async function openDatabaseDir(): Promise<OpfsDir | null> {
  return isOpfsSupported() ? getOpfsSubdir('db', true).catch(() => null) : null;
}

async function readOpfsStamp(dir: OpfsDir): Promise<number> {
  return stampOf(await readOpfsFileText(dir, DATABASE_LANE_EPOCH_FILE_NAME).catch(() => null));
}

async function readIdbStamp(): Promise<number> {
  return stampOf(await idbGet(IDB_LANE_EPOCH_KEY).catch(() => undefined));
}

function writeOpfsStamp(dir: OpfsDir, stamp: number): Promise<void> {
  return writeFileToOpfsDir(dir, DATABASE_LANE_EPOCH_FILE_NAME, String(stamp));
}

/**
 * The next stamp: above both lanes' high-water marks and the adapter's persisted cross-tab
 * epoch, which bumps on every save whichever lane held the image, so a first stamped save
 * after unstamped saves still lands above every epoch the old code issued.
 */
async function nextStamp(dir: OpfsDir | null): Promise<number> {
  const [opfsStamp, idbStamp, adapter] = await Promise.all([
    dir ? readOpfsStamp(dir) : 0,
    readIdbStamp(),
    idbGet<{ epoch?: unknown }>(IDB_WRITE_EPOCH_KEY).catch(() => undefined),
  ]);
  return Math.max(Math.abs(opfsStamp), Math.abs(idbStamp), stampOf(adapter?.epoch)) + 1;
}

/**
 * Stamps a committed save: its own lane positive, the other lane mirrored negative at the same
 * epoch so its stale copy can never look current and its next stamp lands above this save. The
 * image is already written and verified, so a stamp failure is logged, never reported as a
 * failed save: the rows are saved, only the freshness proof is missing.
 */
async function stampLaneWrite(onLane: DatabaseLane, dir: OpfsDir | null): Promise<void> {
  try {
    const stamp = await nextStamp(dir);
    const onOpfs = onLane === 'opfs' && dir;
    await (onOpfs ? writeOpfsStamp(dir, stamp) : idbSet(IDB_LANE_EPOCH_KEY, stamp));
    if (onOpfs) await idbSet(IDB_LANE_EPOCH_KEY, -stamp);
    else if (dir) await writeOpfsStamp(dir, -stamp);
  } catch (error) {
    // Recorded, not swallowed: the save held, only its freshness stamp is missing.
    log('warn', 'lane stamp failed', error);
  }
}

/** Removes the database image and its companions from `/db`, and nothing else there. */
async function removeOpfsDatabaseFiles(dir: OpfsDir): Promise<void> {
  for (const name of [
    DATABASE_FILE_NAME,
    DATABASE_PREVIOUS_FILE_NAME,
    DATABASE_SWAP_FILE_NAME,
    DATABASE_MIGRATION_MARKER,
  ]) {
    await removeOpfsEntrySafe(dir, name);
  }
}

/**
 * Copies an IndexedDB image into `/db`, verified byte for byte, and stamps the OPFS lane with
 * the epoch that image already carries. Shared by the one-time migration and by healing a lane
 * that fell behind while OPFS was unavailable. Returns false when the copy did not hold; the
 * half copy is removed so a stale image is never read as current.
 */
async function copyIndexedDbImageToOpfs(
  dir: OpfsDir,
  image: Uint8Array,
  imageEpoch: number
): Promise<boolean> {
  try {
    await writeFileToOpfsDir(dir, DATABASE_FILE_NAME, image);
    if (areDatabaseBytesEqual(await readOpfsFileBytes(dir, DATABASE_FILE_NAME), image)) {
      await writeOpfsStamp(dir, imageEpoch);
      await writeFileToOpfsDir(
        dir,
        DATABASE_MIGRATION_MARKER,
        JSON.stringify({ bytes: image.byteLength })
      );
      return true;
    }
  } catch (error) {
    // Recorded, not swallowed: the false return below keeps the session on the newer lane.
    log('error', 'lane copy failed', error);
  }
  await removeOpfsEntrySafe(dir, DATABASE_FILE_NAME);
  return false;
}

/**
 * Opens the store once per session: picks the lane and reconciles the two copies by stamp.
 *
 * OPFS is the preferred lane when reachable. A newer IndexedDB image is copied into `/db`
 * first; if that copy cannot be made, the session stays on IndexedDB rather than reading the
 * stale copy. A reset tombstone newer than the OPFS copy removes that copy instead of
 * resurrecting it. Two legacy stamps (0) keep the old behaviour: an existing `/db` image wins,
 * otherwise the IndexedDB image migrates once.
 */
async function reconcileLanes(): Promise<DatabaseOpenResult> {
  const dir = await openDatabaseDir();
  if (!dir) {
    lane = 'indexeddb';
    migration = 'none';
    return { lane, migration };
  }
  lane = 'opfs';
  migration = 'none';
  const [opfsStamp, idbStamp] = await Promise.all([readOpfsStamp(dir), readIdbStamp()]);
  const opfsSeen = Math.abs(opfsStamp);

  if (idbStamp > 0 && idbStamp >= opfsSeen && idbStamp !== opfsStamp) {
    const newerImage = await readIndexedDbCopy();
    if (newerImage && newerImage.byteLength > 0) {
      migration = (await copyIndexedDbImageToOpfs(dir, newerImage, idbStamp)) ? 'copied' : 'failed';
      // Reading the stale OPFS copy would roll the herd back; stay on the newer lane.
      if (migration === 'failed') lane = 'indexeddb';
    } else {
      log('warn', 'IndexedDB newer, no image; keeping /db');
    }
  } else if (idbStamp < 0 && -idbStamp > opfsSeen) {
    // A reset made while OPFS was unreachable: its tombstone outranks the stale image here.
    await removeOpfsDatabaseFiles(dir);
    await writeOpfsStamp(dir, idbStamp).catch(() => undefined);
  } else if (opfsStamp !== 0 || idbStamp !== 0) {
    // The stamps already decide; the OPFS copy is current, cleared or superseded.
  } else if (
    // Both legacy: the one-time migration's ground.
    (await readOpfsFileText(dir, DATABASE_MIGRATION_MARKER).catch(() => null)) ||
    (await readOpfsFileBytes(dir, DATABASE_FILE_NAME).catch(() => null))
  ) {
    migration = 'already-migrated';
  } else {
    const oldBytes = await readIndexedDbCopy();
    migration =
      oldBytes && oldBytes.byteLength > 0
        ? (await copyIndexedDbImageToOpfs(dir, oldBytes, 0))
          ? 'copied'
          : 'failed'
        : 'none';
    if (migration === 'failed') lane = 'indexeddb';
  }
  return { lane, migration };
}

/** Opens the one store: reconciles the lanes by freshness stamp. Once per session. */
export function openDatabaseStore(): Promise<DatabaseOpenResult> {
  opening ??= underWrite(async () => {
    try {
      return await reconcileLanes();
    } catch (error) {
      // Reconcile must never block boot: fall back to the lane availability alone decides.
      log('error', 'lane reconcile failed', error);
      lane = lane ?? 'indexeddb';
      migration = 'failed';
      return { lane, migration };
    }
  });
  return opening;
}

/** The session lane, reconciling first when no caller has opened the store yet. */
async function resolveDatabaseLane(): Promise<DatabaseLane> {
  return lane ?? (await openDatabaseStore()).lane;
}

/** Every read of the one database image goes here. */
export async function readDatabaseBytes(): Promise<Uint8Array | null> {
  if ((await resolveDatabaseLane()) === 'indexeddb') return readIndexedDbCopy();
  const dir = await openDatabaseDir();
  if (!dir) return null;
  const primary = await readOpfsFileBytes(dir, DATABASE_FILE_NAME).catch(() => null);
  if (primary && validateSqliteFileHeader(primary).ok) return primary;
  const previous = await readOpfsFileBytes(dir, DATABASE_PREVIOUS_FILE_NAME).catch(() => null);
  if (previous && validateSqliteFileHeader(previous).ok) {
    log('warn', 'database cut short; reading previous image');
    return previous;
  }
  return primary;
}

/**
 * Removes a stale swap file after the primary image opened, migrated and loaded fine. The primary
 * on disk must still match the bytes the boot read, so a missing, truncated or unreadable primary
 * leaves the swap file alone.
 */
export async function clearStaleDatabaseSwapFile(): Promise<void> {
  const dir = await openDatabaseDir();
  if (!dir) return;
  const primary = await readOpfsFileBytes(dir, DATABASE_FILE_NAME);
  if (primary && validateSqliteFileHeader(primary).ok) {
    await removeOpfsEntrySafe(dir, DATABASE_SWAP_FILE_NAME);
  }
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
          saveFault?: (lane: string, byteLength: number) => void;
        };
      }
    ).__PEDIGREE_SIMULATED_FAULTS__;
    bridge?.saveFault?.(lane ?? 'indexeddb', bytes?.byteLength ?? 0);
  }
  return underWrite(() => writeDatabaseBytesNow(bytes, reason));
}

async function writeDatabaseBytesNow(
  bytes: Uint8Array,
  reason: string
): Promise<DatabaseWriteReceipt> {
  const onLane = await resolveDatabaseLane();
  if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0) {
    throw writeError(onLane, 0, 'Nothing to save: the database image was empty.');
  }
  const unverified = `The save did not hold: ${bytes.byteLength} bytes written. Your last saved records are kept.`;
  // When the put-back fails, "your last saved records are kept" is not true. The keeper gets the
  // plain truth and the three things they can do, and no mechanism: nothing is retried or copied.
  const unrestored =
    'The save did not hold, and the app could not put the previous copy back. What is saved now may be the new records, or only part of them. Reopen the app and check your herd. If any animal is missing or changed, restore a backup you hold, or import your herd file again.';

  const dir = onLane === 'opfs' ? await openDatabaseDir() : null;
  if (onLane === 'opfs' && !dir) {
    throw writeError(
      onLane,
      bytes.byteLength,
      'The /db folder could not be opened, so nothing was saved. Your last saved records are unchanged.'
    );
  }
  // The two lanes differ only in these three operations; the save, its read-back check and the
  // put-back on failure are one path, so neither lane can drift into reporting a save that did
  // not hold. The previous image is kept for the same reason on both: a save that reports
  // failure must leave the store as it was.
  const put = (data: Uint8Array, keepPrevious = false): Promise<void> =>
    dir
      ? writeFileToOpfsDir(dir, DATABASE_FILE_NAME, data, { keepPrevious })
      : idbSet(IDB_PRIMARY_KEY, data);
  // Unreadable is not absent: a failed pre-read must never be read as "there was no primary",
  // or the put-back below would delete the keeper's only copy after a failed verify.
  let previousUnreadable = false;
  const previous = dir
    ? await readOpfsFileBytes(dir, DATABASE_FILE_NAME, (error) => {
        if ((error as { name?: string } | null)?.name !== 'NotFoundError') previousUnreadable = true;
      }).catch(() => {
        previousUnreadable = true;
        return null;
      })
    : await idbGet<Uint8Array>(IDB_PRIMARY_KEY).then(
        (stored) => {
          if (stored === undefined || stored === null) return null;
          if (stored instanceof Uint8Array) return stored;
          previousUnreadable = true;
          return null;
        },
        () => {
          previousUnreadable = true;
          return null;
        }
      );
  try {
    await put(bytes, true);
  } catch (error) {
    throw writeError(
      onLane,
      bytes.byteLength,
      `The database could not be written to ${dir ? '/db' : 'IndexedDB'} (${error instanceof Error ? error.message : String(error)}). Your last saved records are unchanged.`,
      error
    );
  }
  if (
    !areDatabaseBytesEqual(
      dir ? await readOpfsFileBytes(dir, DATABASE_FILE_NAME) : await readIndexedDbCopy(),
      bytes
    )
  ) {
    // Put the old image back before reporting: the keeper was told nothing was saved, and a
    // reader must not see the half write.
    let stage: DatabaseSaveStage = 'verify';
    try {
      if (previous) await put(previous);
      else if (previousUnreadable) {
        // The old image could not be read before the write, so it cannot be put back — and
        // deleting the primary would turn "maybe the new records" into "certainly nothing".
        stage = 'restore';
      } else if (dir) await removeOpfsEntrySafe(dir, DATABASE_FILE_NAME);
      else await idbDelete(IDB_PRIMARY_KEY);
    } catch {
      // Deliberately silent: the throw below names this step through `stage`, so the keeper
      // reads one honest message instead of a second, nested one.
      stage = 'restore';
    }
    throw new DatabaseSaveError(
      stage,
      onLane,
      bytes.byteLength,
      stage === 'restore' ? unrestored : unverified
    );
  }
  await stampLaneWrite(onLane, dir ?? (await openDatabaseDir()));
  clearStorageFullKnown();
  emit('write', bytes.byteLength, reason);
  return { lane: onLane, bytes: bytes.byteLength, reason, epoch };
}

/**
 * Removes the database image from both lanes. Only an explicit reset calls it.
 *
 * Clearing only the active lane left the other lane's copy to resurrect the herd the next time
 * lane availability flipped, so both images go, whichever lane this session is on. In `/db` that
 * is the database file, its previous/swap companions and the migration marker, and nothing else:
 * the `/db` folder, the OPFS root, `/tmp`, `/backups` and `/cold` are left alone. Each reachable
 * lane then gets a reset tombstone stamped above every epoch either lane has seen, so a lane that
 * was unreachable during the reset loses to the tombstone at the next open instead of reviving
 * the pre-reset herd.
 */
export async function clearDatabaseBytes(reason = 'reset'): Promise<void> {
  await underWrite(() => clearDatabaseBytesNow(reason));
}

async function clearDatabaseBytesNow(reason: string): Promise<void> {
  const onLane = await resolveDatabaseLane();
  const dir = await openDatabaseDir();
  if (onLane === 'opfs' && !dir) {
    throw writeError(
      onLane,
      0,
      'The reset could not open the /db folder, so nothing was removed. Your records are still there.'
    );
  }
  // A refused delete is reported, never counted as a reset that did not happen.
  try {
    await idbDelete(IDB_PRIMARY_KEY);
  } catch (error) {
    throw writeError(
      onLane,
      0,
      `The reset could not remove the database copy from IndexedDB (${error instanceof Error ? error.message : String(error)}). Your records are still there.`,
      error
    );
  }
  if (dir) {
    await removeOpfsDatabaseFiles(dir);
    if (await readOpfsFileBytes(dir, DATABASE_FILE_NAME).catch(() => null)) {
      throw writeError(
        onLane,
        0,
        'The reset could not remove the database file from /db. Your records are still there.'
      );
    }
  }
  // One landed tombstone is enough: at the next open it outranks the other lane's stale stamp
  // and removes that copy. Both failing means the reset cannot be proven later, so say so.
  const tombstone = -(await nextStamp(dir));
  const landed = await Promise.allSettled([
    idbSet(IDB_LANE_EPOCH_KEY, tombstone),
    ...(dir ? [writeOpfsStamp(dir, tombstone)] : []),
  ]);
  if (!landed.some((result) => result.status === 'fulfilled')) {
    throw writeError(
        onLane,
        0,
        'The reset removed the database copies it could reach, but could not record the reset itself. Reopen the app and check whether your records are gone before adding new ones.',
        (landed[0] as PromiseRejectedResult).reason
      );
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
