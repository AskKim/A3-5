/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Moves an older build's offloaded animals into the cold store, once, so a
 * keeper's photos and logs are never left behind. Nothing is deleted until the move is done.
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
 * The old folder name lives in `LEGACY_COLD_DIR` and nowhere else; `verify:cold-store` exempts this
 * file for exactly that reason. It imports only the engine OPFS helpers, so its chunk adds no edges
 * to the boot closure and the startup call loads it on demand.
 */
import {
  getOpfsRoot,
  getOpfsSubdir,
  readOpfsFileBytes,
  readOpfsFileText,
  removeOpfsEntrySafe,
  writeFileToOpfsDir,
} from '@engine/storage/opfsStream';

/** The one place the old storage folder is named. Every other file says the cold store. */
export const LEGACY_COLD_DIR = 'archives';

/** Derived from the constant above, so the old index name is not a second spelling of the word. */
const LEGACY_COLD_INDEX_FILE = `${LEGACY_COLD_DIR}-index.json`;

const COLD_INDEX_FILE = 'cold-index.json';

/** The one plain line a keeper sees when the move did not finish. Names the cold store; says nothing was deleted. */
export const COLD_STORE_MIGRATION_FAILED_NOTICE =
  'Saved photos and logs from the old version could not be moved into the cold store. Nothing was deleted; the app will try again on the next start.';

export type ColdStoreMigrationResult =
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
    return { status: 'none' };
  }

  const indexText = await readOpfsFileText(legacyDir, LEGACY_COLD_INDEX_FILE);
  if (!indexText) return { status: 'none' };
  const rows = readLegacyRows(indexText);
  if (!rows) return { status: 'none' };

  const written: string[] = [];
  try {
    for (const row of rows) {
      const bytes = await readOpfsFileBytes(legacyDir, row.legacyFileName);
      if (!bytes || bytes.byteLength === 0) throw new Error('saved bundle could not be read');
      const nextFileName = `${row.coldKey}.cold.zip`;
      await writeFileToOpfsDir(coldDir, nextFileName, bytes);
      written.push(nextFileName);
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
