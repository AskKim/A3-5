/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One press writes a full workspace backup file from the data already on
 * this device, using the same full-backup builder as the Import / Export Hub. It never needs the
 * network, so it can rescue a keeper after an offline start or a failed update.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Rescue action for the Admin screen (BACKUP-NOW-1). It mirrors the Hub's full-backup path:
 * hydrate photos, merge cold-store bundles, block an empty export over a non-empty live herd, then
 * stream the existing `generateWorkspaceBackupJsonChunks` output through the local file save.
 * No new backup format and no network call.
 */

import type { WorkspaceSnapshot } from '../domain/models';
import {
  formatTimestampedBackupSlug,
  generateWorkspaceBackupJsonChunks,
} from '../domain/syncAndExports';
import {
  mergeColdStoreBundlesIntoExportSnapshot,
  type UnpackedColdStoreBundle,
} from '../domain/backupVaultMerge';
import { loadOpfsColdBundlesForExport } from '../storage/opfsStorage';
import { downloadTextChunks } from '../utils/webFileActions';

export interface BackupNowDeps {
  liveSnapshot: WorkspaceSnapshot;
  hydrateSnapshotForExport?: (() => Promise<WorkspaceSnapshot>) | undefined;
  loadColdStoreBundles?:
    | ((
        settings: WorkspaceSnapshot['settings']
      ) => Promise<{ bundles: UnpackedColdStoreBundle[]; unreadableCount: number }>)
    | undefined;
  saveChunks?:
    | ((
        filename: string,
        chunks: Iterable<string | Uint8Array> | AsyncIterable<string | Uint8Array>,
        mimeType: string
      ) => Promise<void>)
    | undefined;
}

export interface BackupNowResult {
  filename: string;
  animals: number;
  photos: number;
  unreadableColdCount: number;
}

export async function saveBackupNowAction(deps: BackupNowDeps): Promise<BackupNowResult> {
  const hydrated = deps.hydrateSnapshotForExport
    ? await deps.hydrateSnapshotForExport()
    : deps.liveSnapshot;
  let loaded: { bundles: UnpackedColdStoreBundle[]; unreadableCount: number };
  try {
    const readColdStoreBundles = deps.loadColdStoreBundles ?? loadOpfsColdBundlesForExport;
    loaded = await readColdStoreBundles(hydrated.settings);
  } catch {
    // Count an unreadable cold store instead of hiding or failing the local rescue backup.
    loaded = { bundles: [], unreadableCount: 1 };
  }
  const merged = mergeColdStoreBundlesIntoExportSnapshot(hydrated, loaded.bundles);
  const exportSnapshot = merged.snapshot;
  if (deps.liveSnapshot.animals.length > 0 && exportSnapshot.animals.length === 0) {
    throw new Error(
      `Blocked empty backup export: serialized snapshot contained 0 animals while ${deps.liveSnapshot.animals.length} animal(s) are loaded in memory. Please wait for pending saves or reload the page.`
    );
  }
  const filename = `pedigree-full-backup-${formatTimestampedBackupSlug()}.json`;
  const saveChunks = deps.saveChunks ?? downloadTextChunks;
  await saveChunks(filename, generateWorkspaceBackupJsonChunks(exportSnapshot), 'application/json');
  return {
    filename,
    animals: exportSnapshot.animals.length,
    photos: (exportSnapshot.animalPhotos ?? []).length,
    unreadableColdCount: loaded.unreadableCount,
  };
}
