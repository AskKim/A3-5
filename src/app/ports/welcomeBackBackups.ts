/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Names the backups this browser still holds for the welcome-back door, without
 * promising one that is not there.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Read-only backup summary port for `WelcomeBackPanel`. It reads the OPFS vault and cold-store
 * index files directly so the Getting Started route chunk never statically imports the OPFS storage
 * singleton (which would split a new `opfsStorage` chunk out of boot). Rolling snapshots use the
 * existing `@app` storageProtection port. Every read catches to an empty list, and a missing or
 * unreadable index falls back to naming the backup files on disk without inventing counts.
 */

import { listRollingSnapshotBackups } from './storageProtection';
import { formatLocalDate } from '../../domain/localeFormatter';

export interface BrowserBackupSummary {
  key: string;
  label: string;
  detail: string;
  /** ISO save time when the browser recorded one, so the panel can show the age. */
  savedAtIso?: string;
}

function formatSavedDate(iso: string): string {
  return formatLocalDate(iso) || 'saved copy';
}

function savedAtOrUndefined(value: unknown): string | undefined {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : undefined;
}

/** Plain age line for one backup, or a plain note when the save time was not recorded. */
export function backupAgeLabel(savedAtIso: string | undefined, nowMs: number = Date.now()): string {
  const ts = savedAtIso ? Date.parse(savedAtIso) : Number.NaN;
  if (Number.isNaN(ts)) return 'Save date not recorded.';
  const days = Math.max(0, Math.floor((nowMs - ts) / 86_400_000));
  if (days === 0) return 'Saved today.';
  if (days === 1) return 'Saved 1 day ago.';
  if (days >= 7) return `Saved ${days} days ago. This backup is old.`;
  return `Saved ${days} days ago.`;
}

async function openOpfsDirectory(name: string): Promise<FileSystemDirectoryHandle | null> {
  try {
    const storage = navigator.storage as StorageManager & {
      getDirectory?: () => Promise<FileSystemDirectoryHandle>;
    };
    if (typeof storage?.getDirectory !== 'function') return null;
    const root = await storage.getDirectory();
    return await root.getDirectoryHandle(name, { create: false });
  } catch {
    // Missing or blocked OPFS is an empty backup list, not an error for the keeper.
    return null;
  }
}

async function readOpfsJson(
  dir: FileSystemDirectoryHandle,
  fileName: string
): Promise<unknown | null> {
  try {
    const handle = await dir.getFileHandle(fileName, { create: false });
    const file = await handle.getFile();
    return JSON.parse(await file.text()) as unknown;
  } catch {
    // A missing or unreadable index is handled by the directory fallback, never a guessed list.
    return null;
  }
}

async function listOpfsFiles(
  dir: FileSystemDirectoryHandle,
  suffix: string,
  prefix: string
): Promise<BrowserBackupSummary[]> {
  const items: BrowserBackupSummary[] = [];
  try {
    const entries = (
      dir as unknown as { entries?: () => AsyncIterable<[string, FileSystemHandle]> }
    ).entries;
    if (typeof entries !== 'function') return items;
    for await (const [name, handle] of entries.call(dir)) {
      if (handle.kind === 'file' && name.endsWith(suffix)) {
        items.push({
          key: `${prefix}:${name}`,
          label: name,
          detail: 'backup file in this browser',
        });
      }
    }
  } catch {
    // A directory that cannot be listed is an empty list, not a guessed backup.
  }
  return items;
}

async function listOpfsIndexedBackups(options: {
  dirName: string;
  indexFile: string;
  fileSuffix: string;
  prefix: string;
  fallbackLabel: string;
}): Promise<BrowserBackupSummary[]> {
  const dir = await openOpfsDirectory(options.dirName);
  if (!dir) return [];
  const parsed = await readOpfsJson(dir, options.indexFile);
  if (!Array.isArray(parsed)) return listOpfsFiles(dir, options.fileSuffix, options.prefix);
  const items: BrowserBackupSummary[] = [];
  for (const row of parsed) {
    if (!row || typeof row !== 'object') continue;
    const record = row as Record<string, unknown>;
    const fileName = typeof record.fileName === 'string' ? record.fileName : '';
    const fallbackKey = typeof record.key === 'string' ? record.key : '';
    if (!fileName && !fallbackKey) continue;
    const animalCount = typeof record.animalCount === 'number' ? record.animalCount : 0;
    const photoCount = typeof record.photoCount === 'number' ? record.photoCount : 0;
    items.push({
      key: `${options.prefix}:${fileName || fallbackKey}`,
      label: fileName || options.fallbackLabel,
      detail: `${animalCount} animal${animalCount === 1 ? '' : 's'} · ${photoCount} photo${photoCount === 1 ? '' : 's'}`,
      ...(savedAtOrUndefined(record.createdAtIso) ? { savedAtIso: savedAtOrUndefined(record.createdAtIso) } : {}),
    });
  }
  return items;
}

/**
 * The backups this browser still holds, in the order a keeper would look for them: named vault
 * files first, then rolling mirrors, then cold-store bundles. A failed read is an empty list, not a
 * guessed one.
 */
export async function loadBrowserBackups(): Promise<BrowserBackupSummary[]> {
  const [vaults, rolling, cold] = await Promise.all([
    listOpfsIndexedBackups({
      dirName: 'backups',
      indexFile: 'vault-index.json',
      fileSuffix: '.vault.zip',
      prefix: 'vault',
      fallbackLabel: 'Browser backup',
    }).catch(() => []),
    listRollingSnapshotBackups().catch(() => []),
    listOpfsIndexedBackups({
      dirName: 'cold',
      indexFile: 'cold-index.json',
      fileSuffix: '.cold.zip',
      prefix: 'cold',
      fallbackLabel: 'Cold-store bundle',
    }).catch(() => []),
  ]);
  const items: BrowserBackupSummary[] = [...vaults];
  for (const backup of rolling) {
    if (backup.animalCount <= 0 && backup.speciesCount <= 0) continue;
    items.push({
      key: `rolling:${backup.key}`,
      label: `Rolling backup · ${formatSavedDate(backup.savedAtIso)}`,
      detail: `${backup.animalCount} animal${backup.animalCount === 1 ? '' : 's'} · ${backup.photoCount} photo${backup.photoCount === 1 ? '' : 's'}`,
      ...(savedAtOrUndefined(backup.savedAtIso) ? { savedAtIso: backup.savedAtIso } : {}),
    });
  }
  for (const bundle of cold) items.push(bundle);
  return items;
}
