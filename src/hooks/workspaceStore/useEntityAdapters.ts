/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal, photo and cage writes, plus the two conflict-alert acknowledgments.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Entity adapters and the shared CRUD actions, extracted from `useWorkspaceStore` as a sub-hook.
 *
 * This is the one place the store's `StorageAdapter` is narrowed into the three facades the write
 * paths use: `animalsCrudAdapter`, `photoMutationAdapter` and the generic `entityCrudPorts`. Keeping
 * the facades next to the actions they serve is what makes their `useMemo(() => …, [])` safe — they
 * only forward to `adapterRef.current`, so their identity must not move when the adapter instance
 * changes on a reload.
 *
 * The two conflict-alert actions (`ignoreAnimalConflicts`, `restoreAnimalConflictAlert`) live here
 * because they are ordinary animal writes that also recompute the conflict summary for the row, so
 * they share the same adapter and outbox path. Cage save/delete go through `entityCrudController`;
 * assigning an animal to a location is a plain animal write like the conflict ones.
 *
 * Ownership split: the store keeps the snapshot ref, the adapter instance, the mutation queue, the
 * selection state and the photo cache; this slice receives them as ports and returns the callbacks.
 * The action bodies live in `entityWriteActions.ts` and the cage actions in
 * `useCageLocationActions.ts`.
 */

import { useCallback, useMemo } from 'react';
import { requireAdapter } from '../../domain/models/helpers';
import {
  type AnimalConflictKind,
  type CageLocation,
  generateUuid,
} from '../../domain/models';
import type { EntityCrudPorts } from './entityCrudController';
import type { EntityAdaptersDeps } from './entityAdaptersDeps';
import {
  assignAnimalToCageAction,
  ignoreAnimalConflictsAction,
  restoreAnimalConflictAlertAction,
} from './entityWriteActions';
import { useCageLocationActions } from './useCageLocationActions';
import {
  useAnimalsCrud,
  type AnimalsCrud,
  type AnimalsCrudAdapter,
} from './useAnimalsCrud';
import {
  usePhotoMutations,
  type PhotoMutationAdapter,
  type PhotoMutations,
} from './usePhotoMutations';

export type {
  EntityAdaptersDeps,
  EntityAdaptersStoragePort,
  EntityWriteDeps,
} from './entityAdaptersDeps';
export {
  assignAnimalToCageAction,
  ignoreAnimalConflictsAction,
  restoreAnimalConflictAlertAction,
} from './entityWriteActions';

interface EntityAdapters extends AnimalsCrud, PhotoMutations, AnimalConflictActions {
  animalsCrudAdapter: AnimalsCrudAdapter;
  photoMutationAdapter: PhotoMutationAdapter;
  entityCrudPorts: EntityCrudPorts;
  /** The cage collection: one save and one delete through the shared CRUD controller. */
  saveCage: (
    cageDraft: Omit<CageLocation, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
    baseRev?: number
  ) => Promise<boolean>;
  deleteCage: (id: string) => Promise<void>;
  assignAnimalToCage: (animalId: string, nextCageLabel: string) => Promise<boolean>;
}

/** The two conflict-alert acknowledgments the animal screens call. */
interface AnimalConflictActions {
  ignoreAnimalConflicts: (animalId: string, kinds: AnimalConflictKind[]) => Promise<void>;
  restoreAnimalConflictAlert: (animalId: string, kinds?: AnimalConflictKind[]) => Promise<void>;
}

export function useEntityAdapters(deps: EntityAdaptersDeps): EntityAdapters {
  const { allocateNextLogicalCounter, deviceId, enqueueStoreMutation, nextEntityRev, notify, nowIsoUtc, recordOutboxOps, reloadFromAdapter, reportPersistenceFailure, snapshotRef } = deps;
  const { adapterRef, snapshot, setSelectedAnimalId, setPedigreeAnimalId } = deps;
  const { reloadFromAdapterSilently, rememberPhoto, forgetPhoto } = deps;
  const { saveSafetyRollingBackup, selectedAnimalId, pedigreeAnimalId } = deps;
  const { isOpfsSupported, getOffloadAnimals } = deps;

  // One bundle identity for every returned action, so each callback depends on `ports` rather than
  // repeating the whole port list four times.
  const ports = useMemo<EntityAdaptersDeps>(
    () => ({
      enqueueStoreMutation: enqueueStoreMutation,
      snapshotRef: snapshotRef,
      deviceId: deviceId,
      nextEntityRev: nextEntityRev,
      allocateNextLogicalCounter: allocateNextLogicalCounter,
      nowIsoUtc: nowIsoUtc,
      recordOutboxOps: recordOutboxOps,
      reloadFromAdapter: reloadFromAdapter,
      notify: notify,
      reportPersistenceFailure: reportPersistenceFailure,
      adapterRef,
      snapshot,
      reloadFromAdapterSilently,
      rememberPhoto,
      forgetPhoto,
      saveSafetyRollingBackup,
      selectedAnimalId,
      pedigreeAnimalId,
      setSelectedAnimalId,
      setPedigreeAnimalId,
      isOpfsSupported,
      getOffloadAnimals,
    }),
    [
      enqueueStoreMutation,
      snapshotRef,
      deviceId,
      nextEntityRev,
      allocateNextLogicalCounter,
      nowIsoUtc,
      recordOutboxOps,
      reloadFromAdapter,
      notify,
      reportPersistenceFailure,
      adapterRef,
      snapshot,
      reloadFromAdapterSilently,
      rememberPhoto,
      forgetPhoto,
      saveSafetyRollingBackup,
      selectedAnimalId,
      pedigreeAnimalId,
      setSelectedAnimalId,
      setPedigreeAnimalId,
      isOpfsSupported,
      getOffloadAnimals,
    ]
  );

  // Stable adapter façades so the CRUD callbacks keep their identity across renders.
  const animalsCrudAdapter = useMemo<AnimalsCrudAdapter>(
    () => ({
      saveAnimal: (animal) => requireAdapter(adapterRef).saveAnimal(animal),
      saveAnimalPhotosBatch: (photos) => requireAdapter(adapterRef).saveAnimalPhotosBatch(photos),
      saveAnimalsBatch: (animals) => requireAdapter(adapterRef).saveAnimalsBatch(animals),
      saveBreeding: (breeding) => requireAdapter(adapterRef).saveBreeding(breeding),
      deleteAnimalsBatch: (ids) => requireAdapter(adapterRef).deleteAnimalsBatch(ids),
      replaceAnimalsWithStubsBatch: (stubs) =>
        requireAdapter(adapterRef).replaceAnimalsWithStubsBatch(stubs),
      deleteAnimalPhotosBatch: (ids) =>
        requireAdapter(adapterRef).deleteAnimalPhotosBatch?.(ids) ?? Promise.resolve(),
      syncFromPersistedStorageIfStale: () =>
        adapterRef.current?.syncFromPersistedStorageIfStale?.() ?? Promise.resolve(false),
    }),
    [adapterRef]
  );

  const photoMutationAdapter = useMemo<PhotoMutationAdapter>(
    () => ({
      saveAnimalPhotosBatch: (photos) => requireAdapter(adapterRef).saveAnimalPhotosBatch(photos),
      saveAnimalPhoto: (photo) => requireAdapter(adapterRef).saveAnimalPhoto(photo),
      deleteAnimalPhoto: (photoId) => requireAdapter(adapterRef).deleteAnimalPhoto(photoId),
    }),
    [adapterRef]
  );

  const { saveAnimal, archiveAnimals, deleteAnimalsBatch, deleteAnimal } = useAnimalsCrud({
    ...ports,
    fallbackSnapshot: snapshot,
    adapter: animalsCrudAdapter,
    clearSelectedAnimal: () => setSelectedAnimalId(null),
    clearPedigreeAnimal: () => setPedigreeAnimalId(null),
    reloadFromAdapterSilently,
    rememberPhoto,
    forgetPhoto,
    saveSafetyRollingBackup,
    selectedAnimalId,
    pedigreeAnimalId,
    isOpfsSupported,
    getOffloadAnimals,
  });

  const {
    addOptimizedAnimalPhotos,
    setPrimaryAnimalPhoto,
    updateAnimalPhotoCaption,
    deleteAnimalPhoto,
  } = usePhotoMutations({
    ...ports,
    adapter: photoMutationAdapter,
    rememberPhoto,
    forgetPhoto,
  });

  /**
   * Shared entity write path: the collections below differ only in their builder, adapter method
   * and copy, so the queue/revision/outbox/reload order lives in `entityCrudController`.
   */
  const entityCrudPorts = useMemo<EntityCrudPorts>(
    () => ({ ...ports, fallbackSnapshot: () => snapshot, generateId: generateUuid }),
    [ports, snapshot]
  );

  const { saveCage, deleteCage } = useCageLocationActions(entityCrudPorts, adapterRef);

  const ignoreAnimalConflicts = useCallback(
    (animalId: string, kinds: AnimalConflictKind[]) =>
      ignoreAnimalConflictsAction(ports, animalId, kinds),
    [ports]
  );

  const restoreAnimalConflictAlert = useCallback(
    (animalId: string, kinds?: AnimalConflictKind[]) =>
      restoreAnimalConflictAlertAction(ports, animalId, kinds),
    [ports]
  );

  const assignAnimalToCage = useCallback(
    (animalId: string, nextCageLabel: string) =>
      assignAnimalToCageAction(ports, animalId, nextCageLabel),
    [ports]
  );

  return {
    animalsCrudAdapter,
    photoMutationAdapter,
    entityCrudPorts,
    saveAnimal,
    archiveAnimals,
    deleteAnimalsBatch,
    deleteAnimal,
    addOptimizedAnimalPhotos,
    setPrimaryAnimalPhoto,
    updateAnimalPhotoCaption,
    deleteAnimalPhoto,
    saveCage,
    deleteCage,
    assignAnimalToCage,
    ignoreAnimalConflicts,
    restoreAnimalConflictAlert,
  };
}
