/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one-write path for Admin Quick Add: add the marked rabbits and photos,
 * or clear exactly the marked rows through the open adapter.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Kept out of the component so a test can drive the exact write and delete order. It takes no
 * store key and opens no second connection; `AdminQuickAddPanel` gets the adapter from the existing
 * Storage Stress port, whose `getStorageStressAdapter` is the only reader of the active adapter.
 */

import type { Animal, AnimalPhoto } from '../../domain/models';
import type { AdminQuickAddBatch, AdminQuickAddIds } from '../../domain/adminQuickAdd';

export interface AdminQuickAddWriteAdapter {
  saveAnimalsBatch(rows: Animal[]): Promise<void>;
  saveAnimalPhotosBatch(rows: AnimalPhoto[]): Promise<void>;
  deleteAnimalsBatch(ids: string[]): Promise<void>;
  deleteAnimalPhotosBatch?(ids: string[]): Promise<void>;
  deleteAnimalPhoto?(id: string): Promise<void>;
}

export interface AdminQuickAddWriteCounts {
  readonly animals: number;
  readonly photos: number;
}

/** Writes one generated batch: cheap animal rows first, then photos. */
export async function writeAdminQuickAddBatch(
  adapter: AdminQuickAddWriteAdapter,
  batch: Pick<AdminQuickAddBatch, 'animals' | 'photos'>
): Promise<AdminQuickAddWriteCounts> {
  if (batch.animals.length > 0) {
    await adapter.saveAnimalsBatch([...batch.animals]);
  }
  if (batch.photos.length > 0) {
    await adapter.saveAnimalPhotosBatch([...batch.photos]);
  }
  return { animals: batch.animals.length, photos: batch.photos.length };
}

/** Removes only the supplied qadd row ids: photos first, then animals. */
export async function clearAdminQuickAddIds(
  adapter: AdminQuickAddWriteAdapter,
  ids: AdminQuickAddIds
): Promise<AdminQuickAddWriteCounts> {
  if (ids.photoIds.length > 0) {
    if (adapter.deleteAnimalPhotosBatch) {
      await adapter.deleteAnimalPhotosBatch([...ids.photoIds]);
    } else if (adapter.deleteAnimalPhoto) {
      for (const id of ids.photoIds) await adapter.deleteAnimalPhoto(id);
    }
  }
  if (ids.animalIds.length > 0) {
    await adapter.deleteAnimalsBatch([...ids.animalIds]);
  }
  return { animals: ids.animalIds.length, photos: ids.photoIds.length };
}
