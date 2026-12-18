/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The three device facts the Storage Stress page needs — a local backup, the
 * bytes on disk, and the device line — reached through one small door instead of the page touching
 * storage code directly.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * App port for `src/components/StorageStressPage.tsx` (`@app/ports/storageStress`).
 *
 * `verify:layers` refuses a component that imports a storage singleton, so the page takes this port
 * instead. Everything here is a thin forwarder to the modules the app already uses: the rolling
 * backup vault (`storageProtection`), the safe IndexedDB probe (`storageProbes`) and the one device
 * detector (`deviceCapabilityDetector`). Kept out of boot: only the Admin storage-stress chunk
 * imports it.
 *
 * The write half is `getStorageStressAdapter`: the one open adapter, published by `useWorkspaceStore`
 * in `src/storage/activeWorkspaceAdapter` and read here, which is the second and last importer of
 * that module (`npm run verify:active-adapter`). It is a handle rather than a store key so the boot
 * store stays the size it was; the page still reaches it through this port, never the storage layer.
 */

import type { Animal, AnimalPhoto, BreedingRecord, SpeciesProfile, WorkspaceSnapshot } from '../../domain/models';
import { formatDeviceLine } from '../../domain/storageStress';
import { detectCurrentDeviceCapability } from '../../storage/deviceCapabilityDetector';
import { getSafeIndexedDb } from '../../storage/storageProbes';
import { saveRollingSnapshotBackup } from '../../storage/storageProtection';
import { getActiveWorkspaceAdapter } from '../../storage/activeWorkspaceAdapter';
import { purgeOpfsTmp } from '../../storage/opfsTempStream';
import { readDatabaseBytesWritten, resetDatabaseBytesWritten } from '../../storage/writeAccounting';

/** The storage facts the Storage Stress page is allowed to ask for. */
export interface StorageStressStoragePort {
  /** True when this browser has the local backup store the pre-run backup needs. */
  hasLocalBackupStore(): boolean;
  /** Writes one rolling backup through the app's own vault path. */
  saveRollingBackup(snapshot: WorkspaceSnapshot): Promise<void>;
  /** Bytes on disk from `navigator.storage.estimate()`, or `null` when the browser will not say. */
  readUsageBytes(): Promise<number | null>;
  /** Usage and quota together, for the free-space refusal. `null` when the browser will not say. */
  readStorageEstimate(): Promise<{ usageBytes: number; quotaBytes: number } | null>;
  /** Bytes the database wrote since this call, counted at the adapter's one persistence seam. */
  resetRunBytesWritten(): void;
  readRunBytesWritten(): number;
  /**
   * Deletes the app's own duplicate copy of the workspace (the JSON fallback mirror). It holds the
   * stress rows' photo text until the next write replaces it, which is why Clear alone freed so
   * little: the rows left the database, the mirror still held the bytes.
   */
  releaseStressCopies(): Promise<void>;
  /** The line the capability card shows: form factor, memory and threads. */
  describeDevice(): string;
}

/**
 * The adapter methods the page calls, narrowed to the rows it owns. The store's domain adapter
 * satisfies this structurally; naming it here keeps the page off the storage module's types.
 */
export interface StorageStressAdapterPort {
  saveSpeciesProfile(profile: SpeciesProfile): Promise<void>;
  deleteSpeciesProfile(id: string): Promise<void>;
  saveAnimalsBatch(rows: Animal[]): Promise<void>;
  saveBreeding(row: BreedingRecord): Promise<void>;
  /** One write for the whole list. Optional so an older host still works, one row at a time. */
  saveBreedingsBatch?(rows: BreedingRecord[]): Promise<void>;
  saveAnimalPhotosBatch(rows: AnimalPhoto[]): Promise<void>;
  deleteAnimalsBatch(ids: string[]): Promise<void>;
  deleteBreeding(id: string): Promise<void>;
  deleteBreedingsBatch?(ids: string[]): Promise<void>;
  deleteAnimalPhoto(id: string): Promise<void>;
  deleteAnimalPhotosBatch?(ids: string[]): Promise<void>;
  /** One generated care log removed by Admin Quick Add Clear. */
  deleteCareLog?(id: string): Promise<void>;
  /** Deletes the app's duplicate whole-workspace mirror, which holds the stress photos' text. */
  releaseDuplicateMirror?(): Promise<void>;
}

/**
 * The one open adapter, or `null` before the store has opened it.
 *
 * The page writes and clears its own marked rows through this, so no write passthrough and no
 * second database connection sits in the app. The handle adds no key to the boot store.
 */
export function getStorageStressAdapter(): StorageStressAdapterPort | null {
  return getActiveWorkspaceAdapter<StorageStressAdapterPort>();
}

export const STORAGE_STRESS_STORAGE_PORT: StorageStressStoragePort = {
  hasLocalBackupStore: () => Boolean(getSafeIndexedDb()),
  saveRollingBackup: (snapshot) => saveRollingSnapshotBackup(snapshot, { maxRollingBackups: 1 }),
  readUsageBytes: async () => {
    try {
      const storage =
        typeof navigator !== 'undefined' && navigator.storage ? navigator.storage : null;
      if (!storage || typeof storage.estimate !== 'function') return null;
      const estimate = await storage.estimate();
      return typeof estimate.usage === 'number' && Number.isFinite(estimate.usage)
        ? estimate.usage
        : null;
    } catch {
      // A browser that refuses the estimate is reported as "not reported", never as zero.
      return null;
    }
  },
  readStorageEstimate: async () => {
    try {
      const storage =
        typeof navigator !== 'undefined' && navigator.storage ? navigator.storage : null;
      if (!storage || typeof storage.estimate !== 'function') return null;
      const estimate = await storage.estimate();
      const usageBytes = estimate.usage;
      const quotaBytes = estimate.quota;
      if (typeof usageBytes !== 'number' || typeof quotaBytes !== 'number') return null;
      if (!Number.isFinite(usageBytes) || !Number.isFinite(quotaBytes)) return null;
      return { usageBytes, quotaBytes };
    } catch {
      // A browser that refuses the estimate is "not reported": the page then skips the refusal
      // rather than guessing free space and blocking a run it cannot justify.
      return null;
    }
  },
  resetRunBytesWritten: () => resetDatabaseBytesWritten(),
  readRunBytesWritten: () => readDatabaseBytesWritten(),
  releaseStressCopies: async () => {
    // The duplicate whole-workspace mirror, photo text included, and any scratch file a photo write
    // left behind. Both are regenerable; the keeper's own database and recovery points are not
    // touched. Cold-store bundles hold no stress rows: this tool never offloads to the cold store.
    // The delete goes through the open adapter, so this port stays off the SQLite chunk (an import
    // of it here put `pedigreeAppWiring` and `storage-sqlite` in a static cycle).
    const adapter = getActiveWorkspaceAdapter<StorageStressAdapterPort>();
    await adapter?.releaseDuplicateMirror?.();
    await purgeOpfsTmp().catch(() => {
      // Scratch files only: a purge that fails must not fail a Clear whose rows are already gone.
    });
  },
  describeDevice: () => {
    const assessment = detectCurrentDeviceCapability();
    return formatDeviceLine(assessment.definition.shortLabel, assessment.signalSummary);
  },
};
