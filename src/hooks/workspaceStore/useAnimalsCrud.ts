/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Adding, editing, archiving and deleting animals, all written through one queue.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Animal create/update/archive/delete, extracted from `useWorkspaceStore` as a sub-hook.
 *
 * These four actions share one shape: serialize through `enqueueStoreMutation`, read the committed
 * snapshot, build revisioned rows, write rows and outbox operations together, reload, then toast.
 * Keeping them together is what makes the invariants visible — every animal row that changes gets a
 * `_rev` bump and a matching outbox operation, and a destructive delete writes a safety snapshot
 * before it unlinks or removes anything.
 *
 * Ownership split: the store keeps the snapshot ref, the adapter instance, the mutation queue and
 * the selection state; this slice receives them as narrow functions and never reads React state
 * except through the documented fallback. The action bodies live in `animalCrudUnits.ts` and
 * `animalCrudUnits.ts`.
 */
import { useCallback } from 'react';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';
import type { OptimizedImagePayload } from '../../domain/imageOptimizationSpec';
import type { Animal } from '../../domain/models';
import type { AnimalsCrudAdapter, AnimalsCrudDeps } from './animalsCrudDeps';
import { saveAnimalAction } from './animalCrudUnits';
import {
  archiveAnimalsAction,
  deleteAnimalAction,
  deleteAnimalsBatchAction,
  restoreAnimalsForUndoAction,
} from './animalCrudUnits';
import type { ArchiveUndoRecord, UndoRestoreResult } from './animalCrudUnits';

export type { AnimalsCrudAdapter, AnimalsCrudDeps } from './animalsCrudDeps';
export { saveAnimalAction } from './animalCrudUnits';
export {
  archiveAnimalsAction,
  deleteAnimalAction,
  deleteAnimalsBatchAction,
  restoreAnimalsForUndoAction,
} from './animalCrudUnits';
export type { ArchiveUndoRecord, UndoRestoreResult } from './animalCrudUnits';

export interface AnimalsCrud {
  saveAnimal: (
    draft: AnimalSaveDraft,
    linkParentTarget?: { childId: string; asSire: boolean },
    initialPhotos?: Array<OptimizedImagePayload & { caption?: string }>
  ) => Promise<string | null>;
  archiveAnimals: (
    animalIds: string[],
    archived: boolean,
    onUndoRecords?: (records: ArchiveUndoRecord[]) => void
  ) => Promise<void>;
  restoreAnimalsForUndo: (records: ArchiveUndoRecord[]) => Promise<UndoRestoreResult>;
  deleteAnimalsBatch: (animalIds: string[]) => Promise<boolean>;
  deleteAnimal: (animal: Animal) => Promise<boolean>;
}

/** Actions are plain functions, so the hook only supplies stable, dependency-tracked wrappers. */
export function useAnimalsCrud(deps: AnimalsCrudDeps): AnimalsCrud {
  const { adapter, deviceId, enqueueStoreMutation, nextEntityRev, notify, recordOutboxOps, reloadFromAdapter, reportPersistenceFailure } = deps;
  const saveAnimal = useCallback(
    (
      draft: AnimalSaveDraft,
      linkParentTarget?: { childId: string; asSire: boolean },
      initialPhotos?: Array<OptimizedImagePayload & { caption?: string }>
    ) => saveAnimalAction(deps, draft, linkParentTarget, initialPhotos),
    [
      deps.fallbackSnapshot,
      deviceId,
      nextEntityRev,
      enqueueStoreMutation,
      recordOutboxOps,
      reloadFromAdapter,
      deps.reloadFromAdapterSilently,
      notify,
      reportPersistenceFailure,
      adapter,
    ]
  );

  const archiveAnimals = useCallback(
    (
      animalIds: string[],
      archived: boolean,
      onUndoRecords?: (records: ArchiveUndoRecord[]) => void
    ) => archiveAnimalsAction(deps, animalIds, archived, onUndoRecords),
    [enqueueStoreMutation, deviceId, nextEntityRev, recordOutboxOps, reloadFromAdapter, notify, reportPersistenceFailure, adapter, deps.getOffloadAnimals, deps.isOpfsSupported]
  );

  const restoreAnimalsForUndo = useCallback(
    (records: ArchiveUndoRecord[]) => restoreAnimalsForUndoAction(deps, records),
    [enqueueStoreMutation, deviceId, nextEntityRev, recordOutboxOps, reloadFromAdapter, notify, reportPersistenceFailure, adapter]
  );

  const deleteAnimalsBatch = useCallback(
    (animalIds: string[]) => deleteAnimalsBatchAction(deps, animalIds),
    [enqueueStoreMutation, deps.saveSafetyRollingBackup, deps.selectedAnimalId, deps.pedigreeAnimalId, deviceId, nextEntityRev, recordOutboxOps, reloadFromAdapter, notify, reportPersistenceFailure, adapter, deps.forgetPhoto]
  );

  const deleteAnimal = useCallback(
    (animal: Animal) => deleteAnimalAction(deps, animal),
    [deleteAnimalsBatch, deps]
  );

  return { saveAnimal, archiveAnimals, restoreAnimalsForUndo, deleteAnimalsBatch, deleteAnimal };
}
