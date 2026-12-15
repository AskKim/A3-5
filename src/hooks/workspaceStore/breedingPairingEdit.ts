/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Saving an edited pairing updates the same breeding record and its chores.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Loaded on demand from `useBreeding` so pairing-edit code stays out of the entry chunk.
 */
import type { Animal, BreedingRecord } from '../../domain/models';
import {
  addDaysIso,
  createEmptyAnimal,
  generateUuid,
  normalizeServiceFeeDirection,
  resolveSpeciesProfile,
} from '../../domain/models';
import {
  generateCascadedTasksForBreeding,
  reconcileBreedingLinkedTasks,
  resolveEffectiveSpeciesProfileForBreeding,
} from '../../domain/taskMaster';
import { buildSpeciesHerdMap, calculatePairingCoi } from '../../domain/pedigreeCalculator';
import {
  createOutboxOperation,
  diffEntityFieldsToOperations,
  type SyncOperation,
} from '../../domain/syncOutbox';
import { runMutation } from './slicePorts';
import type { BreedingDeps, UpdateBreedingPairingParams } from './useBreeding';

/**
 * Edit an existing pairing: same record id, recomputed due date and COI, and its pending linked
 * chores shifted in place. Never creates a second breeding record and never duplicates a chore.
 */
export async function updateBreedingPairingAction(
  deps: BreedingDeps,
  existing: BreedingRecord,
  params: UpdateBreedingPairingParams
): Promise<boolean> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current ?? deps.snapshot;
    if (!currentSnapshot) return false;
    const stored = currentSnapshot.breedings.find((b) => b.id === existing.id) ?? existing;
    const targetSpeciesName =
      params.dam?.species || params.sire?.species || stored.species || deps.activeSpeciesName;
    const sp = resolveSpeciesProfile(targetSpeciesName, currentSnapshot.speciesProfiles);
    const ts = deps.nowIsoUtc();

    const buildQuickParent = (rawName: string, sex: 'Male' | 'Female'): Animal => ({
      ...createEmptyAnimal({
        id: generateUuid(),
        name: rawName.trim(),
        species: sp.name,
        sex,
        needsAttention: true,
        notes: 'Quick-added during breeding entry — review and complete record details.',
        _rev: 1,
        createdAt: ts,
        updatedAt: ts,
      }),
    });

    const newlyCreatedParents: Animal[] = [];
    let resolvedSire = params.sire;
    if (!resolvedSire && params.quickSireName?.trim()) {
      resolvedSire = buildQuickParent(params.quickSireName, 'Male');
      newlyCreatedParents.push(resolvedSire);
    }
    let resolvedDam = params.dam;
    if (!resolvedDam && params.quickDamName?.trim()) {
      resolvedDam = buildQuickParent(params.quickDamName, 'Female');
      newlyCreatedParents.push(resolvedDam);
    }
    if (!resolvedSire || !resolvedDam || !params.bredDateIso) return false;

    const herdMap = buildSpeciesHerdMap(
      [...currentSnapshot.animals, ...newlyCreatedParents],
      sp.name
    );
    const coi = calculatePairingCoi(resolvedSire.id, resolvedDam.id, herdMap).coiPercent;
    const { profile: effectiveSp } = resolveEffectiveSpeciesProfileForBreeding(
      sp,
      resolvedDam,
      resolvedSire
    );
    const breedingRev = deps.nextEntityRev(stored.id, stored._rev);
    const updated: BreedingRecord = {
      ...stored,
      species: sp.name,
      sireId: resolvedSire.id,
      damId: resolvedDam.id,
      sireName: resolvedSire.name,
      damName: resolvedDam.name,
      bredDateIso: params.bredDateIso,
      expectedDueDateIso: addDaysIso(params.bredDateIso, effectiveSp.gestationDays),
      projectedCoiPercent: Math.round(coi * 100) / 100,
      status: params.status,
      serviceFeeCents: Math.max(0, Math.round(Number(params.serviceFeeCents) || 0)),
      serviceFeeDirection: normalizeServiceFeeDirection(params.serviceFeeDirection),
      notes: params.notes.trim(),
      _rev: breedingRev,
      updatedAt: ts,
    };

    try {
      const ops: SyncOperation[] = [];
      if (newlyCreatedParents.length > 0) {
        await deps.adapter.saveAnimalsBatch(newlyCreatedParents);
        for (const created of newlyCreatedParents) {
          ops.push(
            ...diffEntityFieldsToOperations({
              entityType: 'animal',
              previous: undefined,
              next: created,
              deviceId: deps.deviceId,
              nextCounter: deps.allocateNextLogicalCounter,
              timestamp: ts,
              recordRev: 1,
            })
          );
        }
      }

      await deps.adapter.saveBreeding(updated);
      ops.push(
        ...diffEntityFieldsToOperations({
          entityType: 'breeding',
          previous: stored,
          next: updated,
          deviceId: deps.deviceId,
          nextCounter: deps.allocateNextLogicalCounter,
          timestamp: ts,
          recordRev: breedingRev,
        })
      );

      const prevTaskById = new Map((currentSnapshot.tasks ?? []).map((t) => [t.id, t]));
      const previousDueMs = stored.expectedDueDateIso
        ? Date.parse(`${stored.expectedDueDateIso}T00:00:00Z`)
        : NaN;
      const nextDueMs = updated.expectedDueDateIso
        ? Date.parse(`${updated.expectedDueDateIso}T00:00:00Z`)
        : NaN;
      const shiftDays =
        Number.isFinite(previousDueMs) && Number.isFinite(nextDueMs)
          ? Math.round((nextDueMs - previousDueMs) / 86_400_000)
          : 0;
      const choreSync = reconcileBreedingLinkedTasks({
        tasks: currentSnapshot.tasks ?? [],
        breedingId: stored.id,
        desiredTasks: generateCascadedTasksForBreeding(updated, effectiveSp),
        timestampIso: ts,
        createMissing: params.autoScheduleChores,
        shiftDays,
      });
      const revAlignedUpdated = choreSync.updatedTasks.map((nextTask) => {
        const prevTask = prevTaskById.get(nextTask.id);
        const rev = deps.nextEntityRev(nextTask.id, prevTask?._rev);
        return { ...nextTask, _rev: rev };
      });
      const tasksToSave = [...revAlignedUpdated, ...choreSync.createdTasks];
      if (tasksToSave.length > 0) {
        await deps.adapter.saveTasksBatch(tasksToSave);
        for (const nextTask of tasksToSave) {
          const prevTask = prevTaskById.get(nextTask.id);
          ops.push(
            ...diffEntityFieldsToOperations({
              entityType: 'task',
              previous: prevTask,
              next: nextTask,
              deviceId: deps.deviceId,
              nextCounter: deps.allocateNextLogicalCounter,
              timestamp: ts,
              recordRev: nextTask._rev ?? 1,
            })
          );
        }
      }
      if (choreSync.removedTaskIds.length > 0) {
        await deps.adapter.deleteTasksBatch(choreSync.removedTaskIds);
        const removedIds = new Set(choreSync.removedTaskIds);
        for (const ct of (currentSnapshot.tasks ?? []).filter((t) => removedIds.has(t.id))) {
          ops.push(
            createOutboxOperation({
              entityType: 'task',
              entityUuid: ct.id,
              deviceId: deps.deviceId,
              logicalCounter: deps.allocateNextLogicalCounter(),
              fieldName: '__delete__',
              newValue: true,
              timestamp: ts,
              recordRev: deps.nextEntityRev(ct.id, ct._rev),
            })
          );
        }
      }

      await deps.recordOutboxOps(ops);
      await deps.reloadFromAdapter();

      if (!params.suppressStatusMessage) {
        const changes: string[] = [];
        if (choreSync.shiftedCount > 0) {
          changes.push(
            `shifted ${choreSync.shiftedCount} chore${choreSync.shiftedCount === 1 ? '' : 's'}`
          );
        }
        if (choreSync.createdTasks.length > 0) {
          changes.push(
            `added ${choreSync.createdTasks.length} chore${choreSync.createdTasks.length === 1 ? '' : 's'}`
          );
        }
        if (choreSync.removedTaskIds.length > 0) {
          changes.push(
            `removed ${choreSync.removedTaskIds.length} chore${choreSync.removedTaskIds.length === 1 ? '' : 's'}`
          );
        }
        deps.notify(
          `Updated ${resolvedSire.name} × ${resolvedDam.name}${
            changes.length > 0 ? ` (${changes.join('; ')})` : ''
          }.`
        );
      }
      return true;
    } catch (err) {
      deps.reportPersistenceFailure('update breeding pairing', err);
      return false;
    }
  });
}
