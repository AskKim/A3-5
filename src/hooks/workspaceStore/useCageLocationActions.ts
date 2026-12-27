/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Saving and deleting a cage location through the shared CRUD controller.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Cage-location actions for `useEntityAdapters.ts`, kept in their own unit so the adapter hook only
 * joins the animal, photo and cage surfaces.
 */
import { useCallback } from 'react';
import { requireAdapter } from '../../domain/models/helpers';
import type { CageLocation } from '../../domain/models';
import { normalizeCageLabelKey } from '../../domain/alerts';
import { diffEntityFieldsToOperations, STALE_RECORD_SAVE_NOTICE } from '../../domain/syncOutbox';
import {
  deleteEntityRecord,
  saveEntityRecord,
  type EntityCrudPorts,
} from './entityCrudController';
import type { EntityAdaptersDeps } from './entityAdaptersDeps';

export function useCageLocationActions(
  entityCrudPorts: EntityCrudPorts,
  adapterRef: EntityAdaptersDeps['adapterRef']
): {
  saveCage: (
    cageDraft: Omit<CageLocation, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
    baseRev?: number
  ) => Promise<boolean>;
  deleteCage: (id: string) => Promise<void>;
} {
  const saveCage = useCallback(
    async (
      cageDraft: Omit<CageLocation, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
      baseRev?: number
    ): Promise<boolean> => {
      const saved = await saveEntityRecord(
        entityCrudPorts,
        {
          entityType: 'cage',
          readRows: (snap) => snap?.cages,
          build: (draft, base, _snapshot, prev) => {
            if (baseRev != null && prev?._rev !== baseRev) {
              entityCrudPorts.notify(STALE_RECORD_SAVE_NOTICE);
              return null;
            }
            return { ...draft, ...base, label: draft.label.trim() };
          },
          persist: (cage) => requireAdapter(adapterRef).saveCage(cage),
          cascade: async (context) => {
            const oldLabel = context.prev?.label;
            if (!oldLabel) return;
            const oldKey = normalizeCageLabelKey(oldLabel);
            if (!oldKey || oldKey === normalizeCageLabelKey(context.row.label)) return;
            const adapter = requireAdapter(adapterRef);
            const renamed = (context.snapshot?.animals ?? []).filter(
              (animal) => normalizeCageLabelKey(animal.cageLocation) === oldKey
            );
            for (const animal of renamed) {
              const rev = entityCrudPorts.nextEntityRev(animal.id, animal._rev);
              const updated = {
                ...animal,
                cageLocation: context.row.label,
                _rev: rev,
                updatedAt: context.timestamp,
              };
              await adapter.saveAnimal(updated);
              context.ops.push(
                ...diffEntityFieldsToOperations({
                  entityType: 'animal',
                  previous: animal,
                  next: updated,
                  deviceId: entityCrudPorts.deviceId,
                  nextCounter: entityCrudPorts.allocateNextLogicalCounter,
                  timestamp: context.timestamp,
                  recordRev: rev,
                })
              );
            }
          },
          describe: (cage) => `Location ${cage.label} saved.`,
          failureLabel: (cage) => `save location ${cage.label}`,
        },
        cageDraft
      );
      return saved !== null;
    },
    [entityCrudPorts, adapterRef]
  );

  const deleteCage = useCallback(
    async (id: string) =>
      deleteEntityRecord(
        entityCrudPorts,
        {
          entityType: 'cage',
          readRows: (snap) => snap?.cages,
          remove: (cageId) => requireAdapter(adapterRef).deleteCage(cageId),
          message: 'Cage/location removed.',
          failureLabel: 'delete cage location',
        },
        id
      ),
    [entityCrudPorts, adapterRef]
  );

  return { saveCage, deleteCage };
}
