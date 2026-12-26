/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The ports the animal write slice receives from the store.
 * PART 2 — FOR AI / DEVELOPERS: Shared dependency types for `useAnimalsCrud.ts` and its save and
 * archive/delete action units.
 */
import type {
  Animal,
  AnimalPhoto,
  BreedingRecord,
  WorkspaceSnapshot,
} from '../../domain/models';
import type { SyncOperation } from '../../domain/syncOutbox';

/** The adapter methods animal mutations use. */
export interface AnimalsCrudAdapter {
  saveAnimal(animal: Animal): Promise<void>;
  saveAnimalPhotosBatch(photos: AnimalPhoto[]): Promise<void>;
  saveAnimalsBatch(animals: Animal[]): Promise<void>;
  saveBreeding(breeding: BreedingRecord): Promise<void>;
  deleteAnimalsBatch(ids: string[]): Promise<void>;
  /** One write: stubs replace the rows and their photos/care/wool/reservations go with them. */
  replaceAnimalsWithStubsBatch(stubs: Animal[]): Promise<void>;
  deleteAnimalPhoto?(id: string): Promise<void>;
  deleteAnimalPhotosBatch?(ids: string[]): Promise<void>;
  syncFromPersistedStorageIfStale?: () => Promise<boolean>;
}

export interface AnimalsCrudDeps {
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  snapshotRef: { current: WorkspaceSnapshot | null };
  /** React-state snapshot; only a fallback for when `snapshotRef.current` is still empty. */
  fallbackSnapshot: WorkspaceSnapshot | null;
  adapter: AnimalsCrudAdapter;
  deviceId: string;
  nextEntityRev: (entityUuid: string, currentRev?: number) => number;
  allocateNextLogicalCounter: () => number;
  nowIsoUtc: () => string;
  recordOutboxOps: (operations: SyncOperation[]) => Promise<void>;
  reloadFromAdapter: () => Promise<void>;
  reloadFromAdapterSilently: () => Promise<void>;
  notify: (message: string) => void;
  reportPersistenceFailure: (action: string, error: unknown, options?: { partial?: boolean }) => void;
  rememberPhoto: (photoId: string, dataUrl: string) => void;
  forgetPhoto: (photoId: string) => void;
  saveSafetyRollingBackup: (snapshot: WorkspaceSnapshot) => Promise<unknown>;
  selectedAnimalId: string | null;
  pedigreeAnimalId: string | null;
  clearSelectedAnimal: () => void;
  clearPedigreeAnimal: () => void;
  isOpfsSupported: () => boolean;
  /** Late-bound: the offload action is created after this hook, so it is read at call time. */
  getOffloadAnimals: () => ((animalIds: string[]) => Promise<unknown | null>) | null;
}
