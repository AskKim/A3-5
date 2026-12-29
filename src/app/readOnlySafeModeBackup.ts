/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Writes a full workspace backup while Read-Only Safe Mode is on, using the
 * same backup builder as Import / Export and Admin's Back Up Now action. It never needs the network
 * and never writes workspace data, so the keeper can rescue their records before making changes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * App-layer export action for the Read-Only Safe Mode banner. It mirrors `saveBackupNowAction`:
 * hydrate photos, merge OPFS cold-store bundles (counting an unreadable store instead of failing the
 * rescue), refuse an empty export over a non-empty live herd, then stream the existing
 * `generateWorkspaceBackupJsonChunks` output through the local `downloadTextChunks` save. Kept as its
 * own app module so the banner imports a port, not a storage singleton, and the banner's lazy chunk
 * needs no shared backup action chunk.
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
import { downloadTextChunks } from '@utils/webFileActions';

interface SafeModeBackupDeps {
  liveSnapshot: WorkspaceSnapshot;
  hydrateSnapshotForExport?: (() => Promise<WorkspaceSnapshot>) | undefined;
}

interface SafeModeBackupResult {
  filename: string;
}

export async function saveReadOnlySafeModeBackup(
  deps: SafeModeBackupDeps
): Promise<SafeModeBackupResult> {
  const hydrated = (await deps.hydrateSnapshotForExport?.()) ?? deps.liveSnapshot;
  const bundles: UnpackedColdStoreBundle[] = await loadOpfsColdBundlesForExport(hydrated.settings)
    .then((loaded) => loaded.bundles)
    .catch(() => []);
  const exportSnapshot = mergeColdStoreBundlesIntoExportSnapshot(hydrated, bundles).snapshot;
  if (deps.liveSnapshot.animals.length > 0 && exportSnapshot.animals.length === 0) {
    throw new Error('No backup saved: could not read the herd records. Reload, then try again.');
  }
  const filename = `pedigree-full-backup-${formatTimestampedBackupSlug()}.json`;
  await downloadTextChunks(
    filename,
    generateWorkspaceBackupJsonChunks(exportSnapshot),
    'application/json'
  );
  return { filename };
}
