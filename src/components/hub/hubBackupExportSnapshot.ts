/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cold-store and sample-data preparation shared by the hub backup export handlers.
 * PART 2 — FOR AI / DEVELOPERS: Extracted module; see parent panel/hook for wiring.
 */
import type { WorkspaceSnapshot } from '../../domain/models';
import {
  mergeColdStoreBundlesIntoExportSnapshot,
  type UnpackedColdStoreBundle,
} from '../../domain/backupVaultMerge';
import { loadOpfsColdBundlesForExport } from '../../app/ports/opfsStorage';
import { stripSampleDataFromSnapshot } from '../../domain/syncAndExports';
import type { useHubBackupActionsParams } from './hubBackupActionTypes';

/** Adds every cold-store bundle to the snapshot an export writes, so nothing offloaded is left out. */
export async function includeColdStoreForExport(
  params: useHubBackupActionsParams,
  base: WorkspaceSnapshot
) {
  const readColdStoreBundles =
    params.loadColdStoreBundlesForExport ?? loadOpfsColdBundlesForExport;
  let loaded: { bundles: UnpackedColdStoreBundle[]; unreadableCount: number };
  try {
    loaded = await readColdStoreBundles(base.settings);
  } catch {
    // A failed cold-store read is counted, not hidden: the export sentence names it.
    loaded = { bundles: [], unreadableCount: 1 };
  }
  const merged = mergeColdStoreBundlesIntoExportSnapshot(base, loaded.bundles);
  return { snapshot: merged.snapshot, unreadableColdCount: loaded.unreadableCount };
}

/** Applies the keeper's sample-data choice after the empty-export guard has run. */
export function applySampleBackupChoice(
  params: useHubBackupActionsParams,
  base: WorkspaceSnapshot
): WorkspaceSnapshot {
  return params.excludeSampleDataFromBackups ? stripSampleDataFromSnapshot(base) : base;
}
