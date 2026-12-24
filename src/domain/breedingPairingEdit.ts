/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Saving an edited pairing updates the same breeding record and its chores.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Loaded on demand from `useBreeding` so pairing-edit code stays out of the entry chunk.
 */
import type { Animal, BreedingRecord, WorkspaceSnapshot, WorkspaceTask } from './models';
import {
  addDaysIso,
  createEmptyAnimal,
  generateUuid,
  normalizeServiceFeeDirection,
  resolveSpeciesProfile,
} from './models';
import {
  generateCascadedTasksForBreeding,
  resolveEffectiveSpeciesProfileForBreeding,
} from './taskMaster';
import { buildSpeciesHerdMap, calculatePairingCoi } from './pedigreeCalculator';
import {
  createOutboxOperation,
  diffEntityFieldsToOperations,
  type SyncOperation,
} from './syncOutbox';

interface UpdateBreedingPairingParams {
  sire?: Animal;
  quickSireName?: string;
  dam?: Animal;
  quickDamName?: string;
  bredDateIso: string;
  status: BreedingRecord['status'];
  serviceFeeCents?: number;
  serviceFeeDirection?: BreedingRecord['serviceFeeDirection'];
  notes: string;
  autoScheduleChores: boolean;
  suppressStatusMessage?: boolean;
}

interface BreedingPairingEditDeps {
  snapshot: WorkspaceSnapshot | null;
  snapshotRef: { current: WorkspaceSnapshot | null };
  activeSpeciesName: string;
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  adapter: {
    saveAnimalsBatch(animals: Animal[]): Promise<void>;
    saveBreeding(breeding: BreedingRecord): Promise<void>;
    saveTasksBatch(tasks: WorkspaceTask[]): Promise<void>;
    deleteTasksBatch(taskIds: string[]): Promise<void>;
  };
  deviceId: string;
  nextEntityRev: (entityUuid: string, currentRev?: number) => number;
  allocateNextLogicalCounter: () => number;
  nowIsoUtc: () => string;
  recordOutboxOps: (operations: SyncOperation[]) => Promise<void>;
  reloadFromAdapter: () => Promise<void>;
  notify: (message: string) => void;
  reportPersistenceFailure: (action: string, error: unknown) => void;
}

/**
 * A stable identity for a cascaded chore across title edits: its category plus the label before the
 * first colon. Editing a pairing can rename its parents, while the label ("Palpation", "Wean Kits")
 * still names the same chore.
 */
function breedingChoreIdentity(task: Pick<WorkspaceTask, 'category' | 'title'>): string {
  const category = (task.category || '').trim().toLowerCase();
  const title = (task.title || '').trim();
  const colon = title.indexOf(':');
  const label = (colon >= 0 ? title.slice(0, colon) : title).trim().toLowerCase();
  return `${category}|${label}`;
}

/**
 * Reconciles the chores linked to one breeding with the chores its current dates should produce.
 * Pending linked chores are shifted and retitled in place, never recreated, so an edit never doubles
 * them. Completed linked chores stay as history. A pending chore with no generated counterpart (a
 * quick-added keeper chore linked to the pairing) moves with the pairing's date shift; when the
 * pairing no longer schedules any chores, that chore is returned for removal so no stale chore is
 * left behind.
 */
function reconcileBreedingLinkedTasks(args: {
  tasks: WorkspaceTask[];
  breedingId: string;
  desiredTasks: WorkspaceTask[];
  timestampIso: string;
  createMissing: boolean;
  shiftDays?: number;
}): {
  updatedTasks: WorkspaceTask[];
  createdTasks: WorkspaceTask[];
  removedTaskIds: string[];
  shiftedCount: number;
} {
  const {
    tasks,
    breedingId,
    desiredTasks,
    timestampIso,
    createMissing,
    shiftDays = 0,
  } = args;
  if (!breedingId) {
    return { updatedTasks: [], createdTasks: [], removedTaskIds: [], shiftedCount: 0 };
  }

  const desiredByKey = new Map<string, WorkspaceTask[]>();
  for (const desired of desiredTasks) {
    const key = breedingChoreIdentity(desired);
    const queue = desiredByKey.get(key) ?? [];
    queue.push(desired);
    desiredByKey.set(key, queue);
  }

  const updatedTasks: WorkspaceTask[] = [];
  const removedTaskIds: string[] = [];
  let shiftedCount = 0;

  for (const task of tasks) {
    if (task.linkedBreedingId !== breedingId) continue;
    const key = breedingChoreIdentity(task);
    const queue = desiredByKey.get(key);
    if (task.completed) {
      // A finished chore already stands for this generated one: consume the match so the edit
      // does not add a second pending copy beside it.
      queue?.shift();
      continue;
    }
    const match = queue?.shift();
    const prevRev =
      typeof task._rev === 'number' && Number.isFinite(task._rev) && task._rev >= 0
        ? Math.floor(task._rev)
        : 0;
    if (!match) {
      if (desiredTasks.length === 0) {
        removedTaskIds.push(task.id);
        continue;
      }
      const nextDueIso =
        shiftDays !== 0 && task.dueDateIso ? addDaysIso(task.dueDateIso, shiftDays) : task.dueDateIso;
      if (nextDueIso && nextDueIso !== task.dueDateIso) {
        updatedTasks.push({
          ...task,
          dueDateIso: nextDueIso,
          _rev: prevRev + 1,
          updatedAt: timestampIso,
        });
        shiftedCount += 1;
      }
      continue;
    }
    const changed =
      task.title !== match.title ||
      task.dueDateIso !== match.dueDateIso ||
      task.category !== match.category ||
      task.priority !== match.priority ||
      task.linkedAnimalId !== match.linkedAnimalId ||
      task.linkedAnimalName !== match.linkedAnimalName ||
      task.species !== match.species;
    if (!changed) continue;
    updatedTasks.push({
      ...task,
      species: match.species,
      title: match.title,
      category: match.category,
      priority: match.priority,
      dueDateIso: match.dueDateIso,
      linkedAnimalId: match.linkedAnimalId,
      linkedAnimalName: match.linkedAnimalName,
      _rev: prevRev + 1,
      updatedAt: timestampIso,
    });
    if (task.dueDateIso !== match.dueDateIso) shiftedCount += 1;
  }

  const createdTasks: WorkspaceTask[] = [];
  if (createMissing) {
    for (const queue of desiredByKey.values()) {
      for (const remaining of queue) {
        createdTasks.push({ ...remaining, _rev: 1 });
      }
    }
  }

  return { updatedTasks, createdTasks, removedTaskIds, shiftedCount };
}

export function buildQuickParentAnimal(
  rawName: string,
  sex: 'Male' | 'Female',
  speciesName: string,
  ts: string
): Animal {
  return {
    ...createEmptyAnimal({
      id: generateUuid(),
      name: rawName.trim(),
      species: speciesName,
      sex,
      needsAttention: true,
      notes: 'Quick-added during breeding entry — review and complete record details.',
      _rev: 1,
      createdAt: ts,
      updatedAt: ts,
    }),
  };
}

/**
 * Edit an existing pairing: same record id, recomputed due date and COI, and its pending linked
 * chores shifted in place. Never creates a second breeding record and never duplicates a chore.
 */
export default async function updateBreedingPairingAction(
  deps: BreedingPairingEditDeps,
  existing: BreedingRecord,
  params: UpdateBreedingPairingParams
): Promise<boolean> {
  return deps.enqueueStoreMutation(async () => {
    const currentSnapshot = deps.snapshotRef.current ?? deps.snapshot;
    if (!currentSnapshot) return false;
    const stored = currentSnapshot.breedings.find((b) => b.id === existing.id) ?? existing;
    const targetSpeciesName =
      params.dam?.species || params.sire?.species || stored.species || deps.activeSpeciesName;
    const sp = resolveSpeciesProfile(targetSpeciesName, currentSnapshot.speciesProfiles);
    const ts = deps.nowIsoUtc();

    const newlyCreatedParents: Animal[] = [];
    let resolvedSire = params.sire;
    if (!resolvedSire && params.quickSireName?.trim()) {
      resolvedSire = buildQuickParentAnimal(params.quickSireName, 'Male', sp.name, ts);
      newlyCreatedParents.push(resolvedSire);
    }
    let resolvedDam = params.dam;
    if (!resolvedDam && params.quickDamName?.trim()) {
      resolvedDam = buildQuickParentAnimal(params.quickDamName, 'Female', sp.name, ts);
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
            `shifted ${choreSync.shiftedCount} task${choreSync.shiftedCount === 1 ? '' : 's'}`
          );
        }
        if (choreSync.createdTasks.length > 0) {
          changes.push(
            `added ${choreSync.createdTasks.length} task${choreSync.createdTasks.length === 1 ? '' : 's'}`
          );
        }
        if (choreSync.removedTaskIds.length > 0) {
          changes.push(
            `removed ${choreSync.removedTaskIds.length} task${choreSync.removedTaskIds.length === 1 ? '' : 's'}`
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
