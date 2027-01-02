/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breeding writes, which only succeed when the breeding record and its links agree.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Breeding lifecycle mutations, extracted from `useWorkspaceStore` as a sub-hook.
 *
 * Five writes that all hinge on the same rule: a breeding record and its linked post-birth chores
 * must agree about dates. Logging a pairing cascades chores from the gestation profile; a palpation,
 * miss or birth updates the record and then shifts (or clears) those chores so the workspace never shows
 * chores for a litter that already arrived — or chores that are still pending for one that did not.
 *
 * Ownership split: the store owns the snapshot ref, adapter, calendar queue and toast channel; this
 * slice owns the sequencing.
 */
import { useCallback } from 'react';
import { loadPendingKeeperAction } from './pendingKeeperActionLazy';
import type {
  WorkspaceSnapshot,
  WorkspaceTask,
  BreedingRecord,
  PalpationResult,
  Animal,
} from '../../domain/models';
import type { BreedingOutcomePatch, BreedingTaskOutcomeUndo } from '../../domain/models/breedingOutcomePatch';
import {
  listBreedingLitterKits,
  listBreedingStillbornRecords,
  planLitterKitRecords,
  planLitterStillbornRecords,
} from '../../domain/animalConflicts';
import {
  formatReadableDate,
  normalizeLitterWeightMilestones,
  normalizePalpationResult,
  normalizeServiceFeeDirection,
  normalizeUltrasoundResult,
  resolveSpeciesProfile,
} from '../../domain/models';
import { kindlingBeforeParentBirthMessage, localDayIso } from '../../domain/models/helpers';
import {
  getPendingBreedingCleanupTasks,
  recalculatePostBirthTasksForBreeding,
  resolveEffectiveSpeciesProfileForBreeding,
} from '../../domain/taskMaster';
import type {
  BreedingDeps,
  LogBreedingParams,
} from './breedingTypes';
export type { BreedingAdapter, BreedingDeps, LogBreedingParams } from './breedingTypes';
import {
  buildTaskDeleteOperations,
  createOutboxOperation,
  diffEntityFieldsToOperations,
  type SyncEntityType,
  type SyncOperation,
} from '../../domain/syncOutbox';

function pushEntityDiff<T extends { id: string; _rev?: number }>(
  ops: SyncOperation[],
  deps: BreedingDeps,
  ts: string,
  entityType: SyncEntityType,
  previous: T | undefined,
  next: T,
  recordRev: number
): void {
  ops.push(
    ...diffEntityFieldsToOperations({
      entityType,
      previous,
      next,
      deviceId: deps.deviceId,
      nextCounter: deps.allocateNextLogicalCounter,
      timestamp: ts,
      recordRev,
    })
  );
}

async function saveBreedingWithDiff(
  deps: BreedingDeps,
  ts: string,
  previous: BreedingRecord,
  next: BreedingRecord,
  ops: SyncOperation[]
): Promise<BreedingRecord> {
  const recordRev = deps.nextEntityRev(previous.id, previous._rev);
  const saved: BreedingRecord = { ...next, _rev: recordRev, updatedAt: ts };
  await deps.adapter.saveBreeding(saved);
  pushEntityDiff(ops, deps, ts, 'breeding', previous, saved, recordRev);
  return saved;
}

function outcomeNotes(notes: string, extra?: string): string {
  const trimmed = extra?.trim();
  return trimmed ? [notes, trimmed].filter(Boolean).join(' · ') : notes;
}

function patchOr<T>(value: T | undefined, fallback: T): T {
  return value !== undefined ? value : fallback;
}

function patchCount(value: number | undefined, fallback = 0): number {
  return value === undefined ? fallback : Math.max(0, Math.round(Number(value) || 0));
}

function deleteOutboxOp(
  deps: BreedingDeps,
  ts: string,
  entityType: SyncEntityType,
  entityUuid: string,
  recordRev: number
): SyncOperation {
  return createOutboxOperation({
    entityType,
    entityUuid,
    deviceId: deps.deviceId,
    logicalCounter: deps.allocateNextLogicalCounter(),
    fieldName: '__delete__',
    newValue: true,
    timestamp: ts,
    recordRev,
  });
}
import { localSaveNotice } from '../../app/localSaveNotice';
import { runMutation } from './slicePorts';

const PALPATION_RECORDED = 'palpation_recorded';

export type BreedingTaskCheckoffAction = (
  | { kind: 'palpated_positive' }
  | { kind: 'palpation_recorded'; result: Exclude<PalpationResult, ''>; dateIso?: string }
  | { kind: 'missed'; notes?: string }
  | {
      kind: 'birth_recorded';
      actualBirthDateIso: string;
      liveCount: number;
      stillbornCount: number;
      fosteredCount?: number;
      shiftPostBirthTasks?: boolean;
      notes?: string;
    }
  | {
      kind: 'weaned';
      weaningDateIso: string;
      weanedCount: number;
      notes?: string;
    }
  | { kind: 'undo_recorded'; previous: BreedingTaskOutcomeUndo }
) & {
  /** The screen shows its own placed notice, so the page-wide banner stays quiet. */
  suppressStatusMessage?: boolean;
};

/** Log a pairing; the pairing body is lazy so it stays out of the boot closure. */
export async function logBreedingAction(
  deps: BreedingDeps,
  params: LogBreedingParams
): Promise<boolean> {
  const { lazyBreeding } = await import('./logBreedingActionLazy');
  return lazyBreeding(deps, params);
}

/** Lazy-load the kindling-chore closer so its code stays out of the boot closure. */
async function closeKindlingChores(
  deps: BreedingDeps,
  snapshot: WorkspaceSnapshot,
  breeding: BreedingRecord,
  ts: string,
  ops: SyncOperation[],
  skipTaskId?: string
): Promise<number> {
  return (await import('./closeKindlingCheckChoresLazy')).closeKindlingCheckChoresForPairing(deps, snapshot, breeding, ts, ops, skipTaskId);
}

/** Save a litter outcome, optionally registering junior records and shifting post-birth chores. */
export async function updateBreedingOutcomeAction(
  deps: BreedingDeps,
  existing: BreedingRecord,
  patch: BreedingOutcomePatch
): Promise<boolean> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current ?? deps.snapshot;
    if (!currentSnapshot) return false;
    const ts = deps.nowIsoUtc();
    const sp = resolveSpeciesProfile(existing.species, currentSnapshot.speciesProfiles);
    const sire = currentSnapshot.animals.find((a) => a.id === existing.sireId);
    const dam = currentSnapshot.animals.find((a) => a.id === existing.damId);
    const { profile: effectiveSp } = resolveEffectiveSpeciesProfileForBreeding(sp, dam, sire);
    const parentBirthRefusal = kindlingBeforeParentBirthMessage(
      patch.actualBirthDateIso,
      currentSnapshot.animals,
      existing
    );
    if (parentBirthRefusal) {
      deps.notify(parentBirthRefusal);
      return false;
    }
    const ops: SyncOperation[] = [];

    let pending: Awaited<ReturnType<typeof loadPendingKeeperAction>> | null = null;
    try {
      pending = await loadPendingKeeperAction();
      await pending.b('save', currentSnapshot);
      let createdAny = existing.offspringCreated;
      const requestedDrafts = patch.offspringDrafts;
      const existingKits = listBreedingLitterKits(
        existing,
        currentSnapshot.animals,
        patch.actualBirthDateIso
      );
      // One rule decides the kit record count: live born minus stillborn, then the keeper's
      // weaning, death and foster-out records must account for every kit that remains here.
      const { litterKitCount, litterKitCountMessage } = await import('../../domain/litterKitCount');
      const litterCount = litterKitCount(
        patch.liveCount,
        patch.stillbornCount,
        patch.weanedCount,
        patch.fosteredCount,
        existingKits
      );
      if (litterCount.needsAnswer) {
        deps.notify(
          litterKitCountMessage(litterCount, sp.offspringLabel.toLowerCase() || 'kit')
        );
        return false;
      }
      const askedFor = requestedDrafts
        ? requestedDrafts.length
        : Math.max(0, patch.registerWeanedKitCount ?? patch.registerJuniorCount);
      const effectiveCount = Math.min(16, litterCount.recordCount ?? 0, askedFor);
      const existingStillborn = listBreedingStillbornRecords(
        existing,
        currentSnapshot.animals,
        patch.actualBirthDateIso
      );
      const plan = planLitterKitRecords({
        breeding: existing,
        existingKits,
        drafts: requestedDrafts,
        effectiveCount,
        animals: currentSnapshot.animals,
        speciesName: sp.name,
        offspringLabel: sp.offspringLabel,
        defaultAnimalPrefix: sp.defaultAnimalPrefix,
        dam,
        sire,
        ownerName: currentSnapshot.settings.workspaceName || '',
        breederName: currentSnapshot.settings.breederName || dam?.breederName || '',
        birthDateIso: patch.actualBirthDateIso,
        weanedDateIso: patchOr(patch.weanedDateIso, existing.weanedDateIso || ''),
        ts,
        nextRev: deps.nextEntityRev,
      });
      const createdCount = plan.createdCount;
      const updatedCount = plan.updatedCount;
      const stillbornPlan = sp.recordStillbornOffspring
        ? planLitterStillbornRecords({
            breeding: existing,
            existingStillborn,
            stillbornCount: patch.stillbornCount,
            animals: currentSnapshot.animals,
            speciesName: sp.name,
            offspringLabel: sp.offspringLabel,
            defaultAnimalPrefix: sp.defaultAnimalPrefix,
            dam,
            sire,
            ownerName: currentSnapshot.settings.workspaceName || '',
            breederName: currentSnapshot.settings.breederName || dam?.breederName || '',
            birthDateIso: patch.actualBirthDateIso,
            ts,
          })
        : { kits: [], createdCount: 0 };
      const allKits = [...plan.kits, ...stillbornPlan.kits];
      if (allKits.length > 0) {
        await deps.adapter.saveAnimalsBatch(allKits);
        const previousById = new Map(
          [...existingKits, ...existingStillborn].map((kit) => [kit.id, kit])
        );
        for (const kit of allKits) {
          pushEntityDiff(ops, deps, ts, 'animal', previousById.get(kit.id), kit, kit._rev ?? 1);
        }
        createdAny = createdAny || createdCount > 0 || updatedCount > 0 || stillbornPlan.createdCount > 0;
      }

      const updated: BreedingRecord = {
        ...existing,
        status: patch.status,
        actualBirthDateIso: patch.actualBirthDateIso,
        liveCount: patch.liveCount,
        stillbornCount: patch.stillbornCount,
        fosteredCount: patch.fosteredCount,
        weanedCount: patch.weanedCount,
        weanedDateIso: patchOr(patch.weanedDateIso, existing.weanedDateIso || ''),
        offspringCreated: createdAny,
        serviceFeeCents: patchCount(patch.serviceFeeCents, existing.serviceFeeCents ?? 0),
        serviceFeeDirection: normalizeServiceFeeDirection(
          patch.serviceFeeDirection ?? existing.serviceFeeDirection
        ),
        ultrasoundDateIso: patchOr(patch.ultrasoundDateIso, existing.ultrasoundDateIso || ''),
        ultrasoundResult: normalizeUltrasoundResult(
          patchOr(patch.ultrasoundResult, existing.ultrasoundResult)
        ),
        ultrasoundFetalCount: patchCount(
          patch.ultrasoundFetalCount,
          existing.ultrasoundFetalCount ?? 0
        ),
        ultrasoundProjectedDueIso: patchOr(
          patch.ultrasoundProjectedDueIso,
          existing.ultrasoundProjectedDueIso || ''
        ),
        litterWeightMilestones: normalizeLitterWeightMilestones(
          patchOr(patch.litterWeightMilestones, existing.litterWeightMilestones)
        ),
        notes: patch.notes,
      };

      const saved = await saveBreedingWithDiff(deps, ts, existing, updated, ops);

      let clearedTaskCount = 0;
      let shiftedTaskCount = 0;

      if (patch.status === 'Missed') {
        const pendingCleanup = getPendingBreedingCleanupTasks(
          currentSnapshot.tasks,
          existing.id,
          effectiveSp
        );
        if (pendingCleanup.length > 0) {
          await deps.adapter.deleteTasksBatch(pendingCleanup.map((t) => t.id));
          clearedTaskCount = pendingCleanup.length;
          ops.push(...buildTaskDeleteOperations(pendingCleanup, deps, ts));
        }
      } else if (patch.status === 'Born' || patch.status === 'Weaned') {
        shiftedTaskCount = await syncBirthTasks(
          deps,
          currentSnapshot.tasks,
          saved,
          effectiveSp,
          ts,
          Boolean(patch.shiftPostBirthTasksToActualDate && patch.actualBirthDateIso),
          patch.actualBirthDateIso,
          ops
        );
      }

      await closeKindlingChores(deps, currentSnapshot, saved, ts, ops);

      await deps.recordOutboxOps(ops);
      await deps.reloadFromAdapter();
      const extraNotes: string[] = [];
      if (clearedTaskCount > 0) {
        extraNotes.push(
          `cleared ${clearedTaskCount} pending task${clearedTaskCount === 1 ? '' : 's'}`
        );
      }
      if (shiftedTaskCount > 0) {
        extraNotes.push(
          `shifted ${shiftedTaskCount} post-birth task${shiftedTaskCount === 1 ? '' : 's'} to ${formatReadableDate(patch.actualBirthDateIso)}`
        );
      }
      const kitWord = sp.offspringLabel.toLowerCase();
      const kitParts: string[] = [];
      if (createdCount > 0) {
        kitParts.push(`${createdCount} ${kitWord} record${createdCount === 1 ? '' : 's'} created`);
      }
      if (updatedCount > 0) {
        kitParts.push(`${updatedCount} ${kitWord} record${updatedCount === 1 ? '' : 's'} updated`);
      }
      if (stillbornPlan.createdCount > 0) {
        kitParts.push(
          `${stillbornPlan.createdCount} stillborn record${stillbornPlan.createdCount === 1 ? '' : 's'} created`
        );
      }
      const baseMsg =
        kitParts.length > 0 ? `Litter updated & ${kitParts.join(', ')}` : 'Litter outcome saved';
      deps.notify(
        localSaveNotice(
          extraNotes.length > 0 ? `${baseMsg} (${extraNotes.join('; ')}).` : `${baseMsg}.`
        )
      );
      return true;
    } catch (err) {
      deps.reportPersistenceFailure('save litter outcome', err);
      return false;
    } finally {
      if (pending) await pending.c();
    }
  });
}

/** Shift post-birth chores to the recorded birth date. */
export async function recalculateBreedingPostBirthTasksAction(
  deps: BreedingDeps,
  breedingId: string
): Promise<boolean> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current ?? deps.snapshot;
    if (!currentSnapshot) return false;
    const breeding = currentSnapshot.breedings.find((b) => b.id === breedingId);
    if (!breeding || !breeding.actualBirthDateIso || breeding.status === 'Missed') {
      deps.notify('Record an actual birth date before recalculating post-birth tasks.');
      return false;
    }
    const ts = deps.nowIsoUtc();
    const sp = resolveSpeciesProfile(breeding.species, currentSnapshot.speciesProfiles);
    const sire = currentSnapshot.animals.find((a) => a.id === breeding.sireId);
    const dam = currentSnapshot.animals.find((a) => a.id === breeding.damId);
    const { profile: effectiveSp } = resolveEffectiveSpeciesProfileForBreeding(sp, dam, sire);

    const prevTaskById = new Map(currentSnapshot.tasks.map((t) => [t.id, t]));
    const { updatedTasks } = recalculatePostBirthTasksForBreeding(
      currentSnapshot.tasks,
      breeding,
      effectiveSp,
      ts
    );
    if (updatedTasks.length === 0) {
      deps.notify('Post-birth tasks already match the actual birth date.');
      return true;
    }

    let pending: Awaited<ReturnType<typeof loadPendingKeeperAction>> | null = null;
    try {
      pending = await loadPendingKeeperAction();
      await pending.b('save', currentSnapshot);
      const ops: SyncOperation[] = [];
      await persistTaskBatch(deps, prevTaskById, updatedTasks, ts, ops);
      await deps.recordOutboxOps(ops);
      await deps.reloadFromAdapter();
      deps.notify(
        localSaveNotice(
          `Shifted ${updatedTasks.length} post-birth task${
            updatedTasks.length === 1 ? '' : 's'
          } to ${breeding.actualBirthDateIso}.`
        )
      );
      return true;
    } catch (err) {
      deps.reportPersistenceFailure('recalculate post-birth tasks', err);
      return false;
    } finally {
      if (pending) await pending.c();
    }
  });
}

/** Complete a breeding-linked chore and apply its palpation / miss / birth outcome. */
export async function completeBreedingTaskWithOutcomeAction(
  deps: BreedingDeps,
  task: WorkspaceTask,
  outcome: BreedingTaskCheckoffAction
): Promise<boolean> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current ?? deps.snapshot;
    if (!currentSnapshot) return false;
    if (outcome.kind === PALPATION_RECORDED && !normalizePalpationResult(outcome.result)) {
      return false;
    }
    const ts = deps.nowIsoUtc();
    const ops: SyncOperation[] = [];
    const notify = (message: string) => {
      if (!outcome.suppressStatusMessage) deps.notify(message);
    };

    if (outcome.kind === 'undo_recorded') {
      const currentTask = currentSnapshot.tasks.find((row) => row.id === task.id);
      if (!currentTask) return true;
      let pendingUndo: Awaited<ReturnType<typeof loadPendingKeeperAction>> | null = null;
      try {
        pendingUndo = await loadPendingKeeperAction();
        await pendingUndo.b('save', currentSnapshot);
        const taskRev = deps.nextEntityRev(currentTask.id, currentTask._rev);
        const reopenedTask: WorkspaceTask = {
          ...currentTask,
          completed: false,
          _rev: taskRev,
          updatedAt: ts,
        };
        await deps.adapter.saveTask(reopenedTask);
        pushEntityDiff(ops, deps, ts, 'task', currentTask, reopenedTask, taskRev);
        const linkedBreeding = currentTask.linkedBreedingId
          ? currentSnapshot.breedings.find((b) => b.id === currentTask.linkedBreedingId)
          : undefined;
        if (linkedBreeding) {
          await saveBreedingWithDiff(
            deps,
            ts,
            linkedBreeding,
            { ...linkedBreeding, ...outcome.previous },
            ops
          );
        }
        await deps.recordOutboxOps(ops);
        await deps.reloadFromAdapter();
        notify(localSaveNotice('Task reopened.'));
        return true;
      } catch (err) {
        deps.reportPersistenceFailure('revert breeding outcome task', err);
        return false;
      } finally {
        if (pendingUndo) await pendingUndo.c();
      }
    }

    let pending: Awaited<ReturnType<typeof loadPendingKeeperAction>> | null = null;
    try {
      pending = await loadPendingKeeperAction();
      await pending.b('save', currentSnapshot);
      const breeding = task.linkedBreedingId
        ? currentSnapshot.breedings.find((b) => b.id === task.linkedBreedingId)
        : undefined;

      if (outcome.kind === 'birth_recorded' && breeding) {
        const birthDateIso =
          outcome.actualBirthDateIso ||
          breeding.actualBirthDateIso ||
          breeding.expectedDueDateIso;
        const parentBirthRefusal = kindlingBeforeParentBirthMessage(
          birthDateIso,
          currentSnapshot.animals,
          breeding
        );
        if (parentBirthRefusal) {
          notify(parentBirthRefusal);
          return false;
        }
      }

      const taskRev = deps.nextEntityRev(task.id, task._rev);
      const completedTask: WorkspaceTask = {
        ...task,
        completed: true,
        _rev: taskRev,
        updatedAt: ts,
      };
      await deps.adapter.saveTask(completedTask);
      pushEntityDiff(ops, deps, ts, 'task', task, completedTask, taskRev);

      if (!breeding) {
        await deps.recordOutboxOps(ops);
        await deps.reloadFromAdapter();
        notify(localSaveNotice('Task marked complete.'));
        return true;
      }

      const sp = resolveSpeciesProfile(breeding.species, currentSnapshot.speciesProfiles);
      const sire = currentSnapshot.animals.find((a) => a.id === breeding.sireId);
      const dam = currentSnapshot.animals.find((a) => a.id === breeding.damId);
      const { profile: effectiveSp } = resolveEffectiveSpeciesProfileForBreeding(sp, dam, sire);

      if (outcome.kind === 'palpated_positive' || outcome.kind === PALPATION_RECORDED) {
        const palpationResult: PalpationResult =
          outcome.kind === PALPATION_RECORDED
            ? normalizePalpationResult(outcome.result)
            : 'Probably pregnant';
        const palpationDateIso =
          (outcome.kind === PALPATION_RECORDED ? outcome.dateIso : undefined) ||
          localDayIso(ts);
        const previousResult = normalizePalpationResult(breeding.palpationResult);
        const nextStatus: BreedingRecord['status'] =
          palpationResult === 'Probably pregnant'
            ? breeding.status === 'Planned' || breeding.status === 'Bred'
              ? 'Palpated Positive'
              : breeding.status
            : breeding.status === 'Palpated Positive'
              ? 'Bred'
              : breeding.status;
        const updatedBreeding = await saveBreedingWithDiff(
          deps,
          ts,
          breeding,
          { ...breeding, status: nextStatus, palpationResult, palpationDateIso },
          ops
        );
        await deps.recordOutboxOps(ops);
        await deps.reloadFromAdapter();
        const priorNote =
          previousResult && previousResult !== palpationResult ? ` (was ${previousResult})` : '';
        notify(
          localSaveNotice(
            `Palpation for ${breeding.damName} × ${breeding.sireName}: ${palpationResult} on ${palpationDateIso}${priorNote}.`
          )
        );
        return true;
      }

      if (outcome.kind === 'missed') {
        const updatedBreeding = await saveBreedingWithDiff(
          deps,
          ts,
          breeding,
          { ...breeding, status: 'Missed', notes: outcomeNotes(breeding.notes, outcome.notes) },
          ops
        );

        const pendingCleanup = getPendingBreedingCleanupTasks(
          currentSnapshot.tasks,
          breeding.id,
          effectiveSp,
          [task.id]
        );
        if (pendingCleanup.length > 0) {
          await deps.adapter.deleteTasksBatch(pendingCleanup.map((t) => t.id));
          ops.push(...buildTaskDeleteOperations(pendingCleanup, deps, ts));
        }
        await deps.recordOutboxOps(ops);
        await deps.reloadFromAdapter();
        notify(
          localSaveNotice(
            pendingCleanup.length > 0
              ? `Marked ${breeding.damName} × ${breeding.sireName} Missed and cleared ${pendingCleanup.length} pending task${pendingCleanup.length === 1 ? '' : 's'}.`
              : `Marked ${breeding.damName} × ${breeding.sireName} Missed.`
          )
        );
        return true;
      }

      if (outcome.kind === 'weaned') {
        const weanedCount = patchCount(outcome.weanedCount);
        const weanedDateIso =
          outcome.weaningDateIso || breeding.weanedDateIso || breeding.actualBirthDateIso || '';
        const updatedBreeding = await saveBreedingWithDiff(
          deps,
          ts,
          breeding,
          {
            ...breeding,
            status: 'Weaned',
            weanedCount,
            weanedDateIso,
            notes: outcomeNotes(breeding.notes, outcome.notes),
          },
          ops
        );
        await deps.recordOutboxOps(ops);
        await deps.reloadFromAdapter();
        notify(localSaveNotice(`Logged ${weanedCount} weaned for ${breeding.damName}.`));
        return true;
      }

      // outcome.kind === 'birth_recorded'
      const updatedBreeding = await saveBreedingWithDiff(
        deps,
        ts,
        breeding,
        {
          ...breeding,
          status: breeding.status === 'Weaned' ? 'Weaned' : 'Born',
          actualBirthDateIso:
            outcome.actualBirthDateIso || breeding.actualBirthDateIso || breeding.expectedDueDateIso,
          liveCount: Math.max(0, Math.round(outcome.liveCount)),
          stillbornCount: Math.max(0, Math.round(outcome.stillbornCount)),
          fosteredCount:
            outcome.fosteredCount !== undefined
              ? Math.round(outcome.fosteredCount)
              : breeding.fosteredCount,
          notes: outcomeNotes(breeding.notes, outcome.notes),
        },
        ops
      );

      const shiftedCount = await syncBirthTasks(
        deps,
        currentSnapshot.tasks.filter((t) => t.id !== task.id),
        updatedBreeding,
        effectiveSp,
        ts,
        Boolean(outcome.shiftPostBirthTasks !== false && updatedBreeding.actualBirthDateIso),
        updatedBreeding.actualBirthDateIso,
        ops
      );

      await closeKindlingChores(deps, currentSnapshot, updatedBreeding, ts, ops, task.id);

      await deps.recordOutboxOps(ops);
      await deps.reloadFromAdapter();
      notify(
        localSaveNotice(
          `Logged ${updatedBreeding.liveCount} live / ${updatedBreeding.stillbornCount} stillborn for ${breeding.damName}` +
            (shiftedCount > 0
              ? ` & shifted ${shiftedCount} post-birth task${shiftedCount === 1 ? '' : 's'}.`
              : '.')
        )
      );
      return true;
    } catch (err) {
      deps.reportPersistenceFailure('complete breeding outcome task', err);
      return false;
    } finally {
      if (pending) await pending.c();
    }
  });
}

/** Delete a breeding record together with every chore that points at it. */
export async function deleteBreedingAction(deps: BreedingDeps, id: string): Promise<void> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    const target = currentSnapshot?.breedings.find((b) => b.id === id);
    const linkedTasks = (currentSnapshot?.tasks ?? []).filter((t) => t.linkedBreedingId === id);
    const ts = deps.nowIsoUtc();
    try {
      await deps.adapter.deleteBreeding(id);
      const ops: SyncOperation[] = [
        deleteOutboxOp(deps, ts, 'breeding', id, deps.nextEntityRev(id, target?._rev)),
        ...linkedTasks.map((t) =>
          deleteOutboxOp(deps, ts, 'task', t.id, deps.nextEntityRev(t.id, t._rev))
        ),
      ];
      await deps.recordOutboxOps(ops);
      await deps.reloadFromAdapter();
      deps.notify(localSaveNotice('Breeding & linked tasks removed.'));
    } catch (err) {
      deps.reportPersistenceFailure('delete breeding record', err);
    }
  });
}

export interface Breeding {
  logBreedingWithCascade: (params: LogBreedingParams) => Promise<boolean>;
  updateBreedingOutcome: (
    existing: BreedingRecord,
    patch: BreedingOutcomePatch
  ) => Promise<boolean>;
  saveImportedBreedings: (records: BreedingRecord[]) => Promise<void>;
  saveImportedAnimals: (animals: Animal[]) => Promise<void>;
  recalculateBreedingPostBirthTasks: (breedingId: string) => Promise<boolean>;
  completeBreedingTaskWithOutcome: (
    task: WorkspaceTask,
    outcome: BreedingTaskCheckoffAction
  ) => Promise<boolean>;
  deleteBreeding: (id: string) => Promise<void>;
}

export function useBreeding(deps: BreedingDeps): Breeding {
  const writeDeps = [
    deps.enqueueStoreMutation,
    deps.snapshot,
    deps.snapshotRef,
    deps.adapter,
    deps.deviceId,
    deps.nextEntityRev,
    deps.recordOutboxOps,
    deps.reloadFromAdapter,
    deps.notify,
    deps.reportPersistenceFailure,
    deps.nowIsoUtc,
    deps.allocateNextLogicalCounter,
  ];

  const logBreedingWithCascade = useCallback(
    (params: LogBreedingParams) => logBreedingAction(deps, params),
    [deps.enqueueStoreMutation, deps.snapshot, deps.snapshotRef, deps.activeSpeciesName, deps.adapter, deps.deviceId, deps.recordOutboxOps, deps.reloadFromAdapter, deps.notify, deps.reportPersistenceFailure, deps.isOnline, deps.setPendingCalendarSync, deps.nowIsoUtc, deps.allocateNextLogicalCounter]
  );

  const updateBreedingOutcome = useCallback(
    (existing: BreedingRecord, patch: BreedingOutcomePatch) =>
      updateBreedingOutcomeAction(deps, existing, patch),
    writeDeps
  );

  const recalculateBreedingPostBirthTasks = useCallback(
    (breedingId: string) => recalculateBreedingPostBirthTasksAction(deps, breedingId),
    writeDeps
  );

  const completeBreedingTaskWithOutcome = useCallback(
    (task: WorkspaceTask, outcome: BreedingTaskCheckoffAction) =>
      completeBreedingTaskWithOutcomeAction(deps, task, outcome),
    writeDeps
  );

  const deleteBreeding = useCallback((id: string) => deleteBreedingAction(deps, id), [
    deps.enqueueStoreMutation,
    deps.snapshotRef,
    deps.adapter,
    deps.deviceId,
    deps.nextEntityRev,
    deps.recordOutboxOps,
    deps.reloadFromAdapter,
    deps.notify,
    deps.reportPersistenceFailure,
    deps.nowIsoUtc,
    deps.allocateNextLogicalCounter,
  ]);

  return {
    logBreedingWithCascade,
    updateBreedingOutcome,
    // The Breeding route reads the file; this only writes the litters it planned.
    saveImportedBreedings: async (records: BreedingRecord[]) => {
      if (!records.length) return;
      await runMutation(deps, async () => {
        const currentSnapshot = deps.snapshotRef.current ?? deps.snapshot;
        let pending: Awaited<ReturnType<typeof loadPendingKeeperAction>> | null = null;
        try {
          if (currentSnapshot) {
            pending = await loadPendingKeeperAction();
            await pending.b('save', currentSnapshot);
          }
          // One batch write keeps a failed import from leaving the first rows committed.
          if (deps.adapter.saveBreedingsBatch) {
            await deps.adapter.saveBreedingsBatch(records);
          } else {
            for (const record of records) await deps.adapter.saveBreeding(record);
          }
          void deps.reloadFromAdapter();
        } finally {
          if (pending) await pending.c();
        }
      });
    },
    // The Breeding route reads the file; this only writes the placeholder parents it made.
    saveImportedAnimals: async (animals: Animal[]) => {
      if (!animals.length) return;
      await runMutation(deps, async () => {
        const currentSnapshot = deps.snapshotRef.current ?? deps.snapshot;
        let pending: Awaited<ReturnType<typeof loadPendingKeeperAction>> | null = null;
        try {
          if (currentSnapshot) {
            pending = await loadPendingKeeperAction();
            await pending.b('save', currentSnapshot);
          }
          // One batch write keeps a failed import from leaving the first parents committed.
          await deps.adapter.saveAnimalsBatch(animals);
          void deps.reloadFromAdapter();
        } finally {
          if (pending) await pending.c();
        }
      });
    },
    recalculateBreedingPostBirthTasks,
    completeBreedingTaskWithOutcome,
    deleteBreeding,
  };
}

async function syncBirthTasks(
  deps: BreedingDeps,
  tasks: WorkspaceTask[],
  breeding: BreedingRecord,
  effectiveSp: Parameters<typeof recalculatePostBirthTasksForBreeding>[2],
  ts: string,
  shouldShift: boolean,
  birthDateIso: string | undefined,
  ops: SyncOperation[]
): Promise<number> {
  if (!shouldShift || !birthDateIso) return 0;
  const prevById = new Map(tasks.map((t) => [t.id, t]));
  const { updatedTasks } = recalculatePostBirthTasksForBreeding(
    tasks,
    breeding,
    effectiveSp,
    ts,
    birthDateIso
  );
  if (!updatedTasks.length) return 0;
  await persistTaskBatch(deps, prevById, updatedTasks, ts, ops);
  return updatedTasks.length;
}

async function persistTaskBatch(
  deps: BreedingDeps,
  prevById: Map<string, WorkspaceTask>,
  tasks: WorkspaceTask[],
  ts: string,
  ops: SyncOperation[]
): Promise<void> {
  const aligned = tasks.map((t) => ({ ...t, _rev: deps.nextEntityRev(t.id, prevById.get(t.id)?._rev) }));
  await deps.adapter.saveTasksBatch(aligned);
  for (const t of aligned) {
    pushEntityDiff(ops, deps, ts, 'task', prevById.get(t.id), t, t._rev);
  }
}
