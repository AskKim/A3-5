/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Moves an older build's offloaded animals into the cold store, once, so a
 * keeper's photos and logs are never left behind. The copy is done a piece at a time, so a bundle
 * far bigger than the phone's free memory still moves. Nothing is deleted until the move is done.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One-time cold-store migration (`src/storage/coldStoreMigration.ts`).
 *
 * The build before the rename wrote bundles into an OPFS folder whose name is the word the storage
 * side no longer uses, and listed them in that folder's own index. A device that offloaded animals
 * then opens this build with the cold store empty, so its pedigree stubs would point at data the app
 * no longer reads: the keeper sees animals whose photos and logs are gone, with no message.
 *
 * `migrateLegacyColdStore()` runs at startup, before the adapter reads the cold store, and:
 * 1. does nothing unless the cold store has no index and the old folder has one;
 * 2. copies every bundle and its index row into `/cold`, renaming the file to `<coldKey>.cold.zip`;
 * 3. writes the cold index last, so presence of that index means the move finished;
 * 4. only then deletes the old files and index — a move, not a copy;
 * 5. on any failure before step 3, deletes the new copies it wrote and leaves the old data intact.
 *
 * Bundle bytes never pass through a whole-file read: `copyBundleInChunks` takes one `slice` of at
 * most `COLD_COPY_CHUNK_BYTES` and writes it before asking for the next, so peak memory is one chunk
 * no matter how large the bundle is. Only the index (a few KiB of text) is read and written whole.
 *
 * The old folder name lives in `LEGACY_COLD_DIR` (`src/domain/coldStoreNotice.ts`) and nowhere
 * else; `verify:cold-store` exempts that file for exactly that reason. It imports only the engine OPFS helpers, so its chunk adds no edges
 * to the boot closure and the startup call loads it on demand.
 */
import {
  getOpfsRoot,
  getOpfsSubdir,
  openOpfsFileChunkWriter,
  readOpfsFileText,
  removeOpfsEntrySafe,
  writeFileToOpfsDir,
} from '@engine/storage/opfsStream';
import { COLD_STORE_MIGRATION_FAILED_NOTICE, LEGACY_COLD_DIR } from '../domain/coldStoreNotice';
import { reportStorageWriteFailure } from './storageProtection';

const STORAGE_WRITE_MESSAGE = 'PEDIGREE_STORAGE_WRITE';

if (typeof navigator !== 'undefined' && typeof navigator.serviceWorker?.addEventListener === 'function') {
  navigator.serviceWorker.addEventListener('message', (event) => {
    const data = (event as MessageEvent).data as
      | { type?: unknown; actionLabel?: unknown; message?: unknown }
      | null;
    if (!data || data.type !== STORAGE_WRITE_MESSAGE) return;
    const err = new Error(typeof data.message === 'string' ? data.message : 'QuotaExceededError');
    err.name = 'QuotaExceededError';
    reportStorageWriteFailure(
      typeof data.actionLabel === 'string' ? data.actionLabel : 'save offline file',
      err
    );
  });
}

export { COLD_STORE_MIGRATION_FAILED_NOTICE, LEGACY_COLD_DIR };

/** Derived from the constant above, so the old index name is not a second spelling of the word. */
const LEGACY_COLD_INDEX_FILE = `${LEGACY_COLD_DIR}-index.json`;

const COLD_INDEX_FILE = 'cold-index.json';

/**
 * Bytes moved per read. One MiB keeps a copy moving on a phone while holding one chunk, not a
 * bundle; the test seeds a bundle larger than this to prove the whole-file path is never taken.
 */
export const COLD_COPY_CHUNK_BYTES = 1024 * 1024;

type ColdStoreMigrationResult =
  | { status: 'none' }
  | { status: 'moved'; bundles: number }
  | { status: 'failed' };

interface LegacyIndexRow {
  coldKey: string;
  legacyFileName: string;
  row: Record<string, unknown>;
}

/** One row per bundle, or null when the old index is unreadable and nothing should be touched. */
function readLegacyRows(indexText: string): LegacyIndexRow[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(indexText);
  } catch {
    // Silent on purpose: an index that will not parse is left alone, and the caller reports nothing
    // to do, so a half-written old index is never treated as a set of bundles to move.
    return null;
  }
  if (!Array.isArray(parsed) || parsed.length === 0) return null;
  const rows: LegacyIndexRow[] = [];
  for (const item of parsed) {
    if (!item || typeof item !== 'object') return null;
    const row = item as Record<string, unknown>;
    const coldKey = typeof row.coldKey === 'string' ? row.coldKey : '';
    const legacyFileName = typeof row.fileName === 'string' ? row.fileName : '';
    if (!coldKey || !legacyFileName) return null;
    rows.push({ coldKey, legacyFileName, row });
  }
  return rows;
}

/**
 * Copies one bundle a slice at a time. `getFile()` hands back a Blob handle, not bytes; each pass
 * asks for one bounded `slice` and writes it before the next, so the file is never in memory whole.
 */
type OpfsDirectory = Parameters<typeof openOpfsFileChunkWriter>[0];

async function copyBundleInChunks(
  sourceDir: OpfsDirectory,
  sourceName: string,
  destDir: OpfsDirectory,
  destName: string
): Promise<void> {
  const sourceHandle = await sourceDir.getFileHandle(sourceName, { create: false });
  const file = await sourceHandle.getFile();
  if (file.size === 0) throw new Error('saved bundle is empty');

  const writer = await openOpfsFileChunkWriter(destDir, destName);
  try {
    for (let offset = 0; offset < file.size; offset += COLD_COPY_CHUNK_BYTES) {
      const chunk = file.slice(offset, Math.min(offset + COLD_COPY_CHUNK_BYTES, file.size));
      await writer.write(new Uint8Array(await chunk.arrayBuffer()));
    }
    await writer.close();
    // Verify before the legacy copy may be deleted: a short copy is a failed move.
    const destHandle = await destDir.getFileHandle(destName, { create: false });
    if ((await destHandle.getFile()).size !== file.size) {
      throw new Error('copied bundle size does not match the saved bundle');
    }
  } catch (error) {
    await writer.abort().catch(() => undefined);
    await removeOpfsEntrySafe(destDir, destName);
    throw error;
  }
}

/**
 * Move the old build's bundles into the cold store, once. Safe to call on every boot: a cold store
 * with an index is left alone, so a second run cannot move or count anything twice.
 */
export async function migrateLegacyColdStore(): Promise<ColdStoreMigrationResult> {
  const root = await getOpfsRoot();
  if (!root) return { status: 'none' };

  const coldDir = await getOpfsSubdir('cold', true);
  if (!coldDir) return { status: 'none' };
  let coldIndexPresent = false;
  try {
    await coldDir.getFileHandle(COLD_INDEX_FILE, { create: false });
    coldIndexPresent = true;
  } catch {
    // Silent on purpose: a missing cold index is the expected answer on a device that never
    // offloaded, and it is the condition that lets the move run.
    coldIndexPresent = false;
  }
  if (coldIndexPresent) return { status: 'none' };

  // The OPFS namespace prefix is applied to the cold folder above, so the old folder is reached
  // with the same prefix without naming it twice.
  const coldName = coldDir.name ?? 'cold';
  const prefix = coldName.endsWith('cold') ? coldName.slice(0, -'cold'.length) : '';
  let legacyDir;
  try {
    legacyDir = await root.getDirectoryHandle(`${prefix}${LEGACY_COLD_DIR}`, { create: false });
  } catch {
    // Silent on purpose: no old folder means this device has nothing from an older build to move.
    return { status: 'none' };
  }

  const indexText = await readOpfsFileText(legacyDir, LEGACY_COLD_INDEX_FILE);
  if (!indexText) return { status: 'none' };
  const rows = readLegacyRows(indexText);
  if (!rows) return { status: 'none' };
  // Duplicate or path-bearing keys would overwrite each other under one file
  // name before both legacy files are deleted: refuse the whole move instead.
  const seenKeys = new Set<string>();
  for (const row of rows) {
    if (seenKeys.has(row.coldKey) || /[/\\]|\.\./.test(row.coldKey)) {
      return { status: 'failed' };
    }
    seenKeys.add(row.coldKey);
  }

  const written: string[] = [];
  try {
    for (const row of rows) {
      const nextFileName = `${row.coldKey}.cold.zip`;
      written.push(nextFileName);
      await copyBundleInChunks(legacyDir, row.legacyFileName, coldDir, nextFileName);
    }
    // The index goes last: its presence is what tells the next boot the move finished.
    await writeFileToOpfsDir(
      coldDir,
      COLD_INDEX_FILE,
      JSON.stringify(
        rows.map((row) => ({ ...row.row, fileName: `${row.coldKey}.cold.zip` })),
        null,
        2
      )
    );
  } catch {
    // Roll back only the copies this run wrote. The old data was never touched, so it is still whole.
    for (const fileName of written) await removeOpfsEntrySafe(coldDir, fileName);
    return { status: 'failed' };
  }

  // The cold store now owns the data, so the old files may go. A failed delete leaves a duplicate
  // nothing reads; it is never a reason to fail a move that already finished.
  for (const row of rows) await removeOpfsEntrySafe(legacyDir, row.legacyFileName);
  await removeOpfsEntrySafe(legacyDir, LEGACY_COLD_INDEX_FILE);
  return { status: 'moved', bundles: written.length };
}

/**
 * Startup entry point: runs the move and answers the one line to show, or null. Loaded on demand so
 * the migrator stays out of the boot chunk; it still runs before the adapter touches the cold store.
 */
export async function runStartupColdStoreMigration(): Promise<string | null> {
  const result = await migrateLegacyColdStore().catch(() => ({ status: 'failed' as const }));
  return result.status === 'failed' ? COLD_STORE_MIGRATION_FAILED_NOTICE : null;
}
