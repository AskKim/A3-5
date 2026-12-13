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

/** The storage facts the Storage Stress page is allowed to ask for. */
export interface StorageStressStoragePort {
  /** True when this browser has the local backup store the pre-run backup needs. */
  hasLocalBackupStore(): boolean;
  /** Writes one rolling backup through the app's own vault path. */
  saveRollingBackup(snapshot: WorkspaceSnapshot): Promise<void>;
  /** Bytes on disk from `navigator.storage.estimate()`, or `null` when the browser will not say. */
  readUsageBytes(): Promise<number | null>;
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
  saveAnimalPhotosBatch(rows: AnimalPhoto[]): Promise<void>;
  deleteAnimalsBatch(ids: string[]): Promise<void>;
  deleteBreeding(id: string): Promise<void>;
  deleteAnimalPhoto(id: string): Promise<void>;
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
  describeDevice: () => {
    const assessment = detectCurrentDeviceCapability();
    return formatDeviceLine(assessment.definition.shortLabel, assessment.signalSummary);
  },
};
