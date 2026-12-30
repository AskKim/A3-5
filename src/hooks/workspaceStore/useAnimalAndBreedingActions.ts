/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Wires together the store's animal editing actions and its breeding and task
 * actions, so the workspace store gets both from one call.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Composes `useEntityAdapters` and `useBreedingAndTasks` for `useWorkspaceStore`, returning the
 * entity adapter bundle and the breeding/task bundle as a tuple; the store owns the state.
 */
import type { MutableRefObject } from 'react';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { PendingGoogleCalendarSync } from '@askkim/pedigree-calendar/calendarExport';
import type { StorageAdapter } from '../../storage/storageAdapter';
import type { BoundedPhotoDataCache } from '../../storage/photoHydration';
import { getEffectiveOnlineStatus } from '../../storage/storageProtection';
import { isOpfsSupported } from '../../storage/opfsStorage';
import { forgetPhoto, rememberPhoto } from './usePhotoCache';
import type { EntityAdaptersDeps } from './entityAdaptersDeps';
import type { SliceCorePorts } from './slicePorts';
import { useEntityAdapters } from './useEntityAdapters';
import { useBreedingAndTasks, type BreedingAndTasksDeps } from './useBreedingAndTasks';

export function useAnimalAndBreedingActions(
  sliceCorePorts: SliceCorePorts,
  adapterRef: MutableRefObject<StorageAdapter | null>,
  snapshot: WorkspaceSnapshot | null,
  activeSpeciesName: string,
  reloadFromAdapterSilently: () => Promise<void>,
  photoCacheRef: MutableRefObject<BoundedPhotoDataCache>,
  saveSafetyRollingBackup: EntityAdaptersDeps['saveSafetyRollingBackup'],
  selectedAnimalId: string | null,
  pedigreeAnimalId: string | null,
  setSelectedAnimalId: (animalId: string | null) => void,
  setPedigreeAnimalId: (animalId: string | null) => void,
  offloadAnimalsRef: MutableRefObject<EntityAdaptersDeps['getOffloadAnimals'] extends () => infer R ? R : never>,
  setPendingCalendarSync: (payload: PendingGoogleCalendarSync | null) => void
) {
  const entity = useEntityAdapters({
    ...sliceCorePorts,
    adapterRef,
    snapshot,
    reloadFromAdapterSilently,
    rememberPhoto: (photoId, dataUrl) => rememberPhoto(photoCacheRef, photoId, dataUrl),
    forgetPhoto: (photoId) => forgetPhoto(photoCacheRef, photoId),
    saveSafetyRollingBackup,
    selectedAnimalId,
    pedigreeAnimalId,
    setSelectedAnimalId,
    setPedigreeAnimalId,
    isOpfsSupported,
    getOffloadAnimals: () => offloadAnimalsRef.current,
  });
  const breeding = useBreedingAndTasks({
    ...sliceCorePorts,
    snapshot,
    activeSpeciesName,
    adapterRef,
    entityCrudPorts: entity.entityCrudPorts,
    isOnline: getEffectiveOnlineStatus,
    setPendingCalendarSync,
  });
  return [entity, breeding] as const;
}
