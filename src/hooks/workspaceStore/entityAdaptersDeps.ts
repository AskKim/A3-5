/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The ports the entity-write slice receives from the store.
 * PART 2 — FOR AI / DEVELOPERS: Shared dependency types for `useEntityAdapters.ts` and its
 * conflict-alert and cage-location units.
 */
import type { MutableRefObject } from 'react';
import type {
  Animal,
  AnimalPhoto,
  BreedingRecord,
  CageLocation,
  WorkspaceSnapshot,
} from '../../domain/models';
import type { SliceCorePorts } from './slicePorts';

/**
 * The adapter methods the animal, photo and cage writes call. Narrow on purpose: the store passes
 * its full `StorageAdapter` ref (structurally compatible) while a test passes plain functions.
 */
export interface EntityAdaptersStoragePort {
  saveAnimal(animal: Animal): Promise<void>;
  saveAnimalPhotosBatch(photos: AnimalPhoto[]): Promise<void>;
  saveAnimalsBatch(animals: Animal[]): Promise<void>;
  saveBreeding(breeding: BreedingRecord): Promise<void>;
  deleteAnimalsBatch(ids: string[]): Promise<void>;
  replaceAnimalsWithStubsBatch(stubs: Animal[]): Promise<void>;
  deleteAnimalPhotosBatch?(ids: string[]): Promise<void>;
  syncFromPersistedStorageIfStale?: () => Promise<boolean>;
  saveAnimalPhoto(photo: AnimalPhoto): Promise<void>;
  deleteAnimalPhoto(photoId: string): Promise<void>;
  saveCage(cage: CageLocation): Promise<void>;
  deleteCage(id: string): Promise<void>;
}

/** What the single-row animal writes need: the shared bundle, the adapter and the render snapshot. */
export interface EntityWriteDeps extends SliceCorePorts {
  adapterRef: MutableRefObject<EntityAdaptersStoragePort | null>;
  /** Reactive snapshot, used when the ref has not been filled yet. */
  snapshot: WorkspaceSnapshot | null;
}

export interface EntityAdaptersDeps extends EntityWriteDeps {
  reloadFromAdapterSilently: () => Promise<void>;
  rememberPhoto: (photoId: string, dataUrl: string) => void;
  forgetPhoto: (photoId: string) => void;
  saveSafetyRollingBackup: (snapshot: WorkspaceSnapshot) => Promise<unknown>;
  selectedAnimalId: string | null;
  pedigreeAnimalId: string | null;
  setSelectedAnimalId: (animalId: string | null) => void;
  setPedigreeAnimalId: (animalId: string | null) => void;
  isOpfsSupported: () => boolean;
  /** Late-bound: the offload action is created after this hook, so it is read at call time. */
  getOffloadAnimals: () => ((animalIds: string[]) => Promise<unknown | null>) | null;
}
