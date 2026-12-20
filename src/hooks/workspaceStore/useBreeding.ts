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
import type {
  Animal,
  WorkspaceSnapshot,
  WorkspaceTask,
  BreedingRecord,
  LitterWeightMilestone,
  PalpationResult,
  ServiceFeeDirection,
  UltrasoundResult,
} from '../../domain/models';
import {
  listBreedingLitterKits,
  listBreedingStillbornRecords,
  planLitterKitRecords,
  planLitterStillbornRecords,
  type LitterOffspringDraft,
} from '../../domain/animalConflicts';
import {
  normalizeLitterWeightMilestones,
  normalizePalpationResult,
  normalizeServiceFeeDirection,
  normalizeUltrasoundResult,
  resolveSpeciesProfile,
} from '../../domain/models';
import { kindlingBeforeParentBirthMessage } from '../../domain/models/helpers';
import {
  getPendingBreedingCleanupTasks,
  recalculatePostBirthTasksForBreeding,
  resolveEffectiveSpeciesProfileForBreeding,
} from '../../domain/taskMaster';
import type { SnapshotWritePatch } from './snapshotWritePatch';
import {
  createOutboxOperation,
  diffEntityFieldsToOperations,
  type SyncOperation,
} from '../../domain/syncOutbox';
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
) & {
  /** The screen shows its own placed notice, so the page-wide banner stays quiet. */
  suppressStatusMessage?: boolean;
};

export interface LogBreedingParams {
  sire?: Animal;
  quickSireName?: string;
  dam?: Animal;
  quickDamName?: string;
  bredDateIso: string;
  status: BreedingRecord['status'];
  serviceFeeCents?: number;
  serviceFeeDirection?: ServiceFeeDirection;
  notes: string;
  autoScheduleChores: boolean;
  editBreeding?: BreedingRecord;
  /**
   * Skip a cascaded chore an existing task already covers (same animal, same day). The calendar
   * import turns this on, so a chore the keeper already has is linked, never doubled.
   */
  dedupeCascadedTasks?: boolean;
  /** The screen shows its own placed notice, so the page-wide banner stays quiet. */
  suppressStatusMessage?: boolean;
}

export interface BreedingAdapter {
  saveAnimalsBatch(animals: Animal[]): Promise<void>;
  saveBreeding(breeding: BreedingRecord): Promise<void>;
  /** Optional: one verified write for the pairing, its new quick parents and its cascaded chores. */
  saveBreedingWithTasks?(
    breeding: BreedingRecord,
    animals: Animal[],
    tasks: WorkspaceTask[],
    mirrorSnapshot?: WorkspaceSnapshot
  ): Promise<void>;
  saveTasksBatch(tasks: WorkspaceTask[]): Promise<void>;
  saveTask(task: WorkspaceTask): Promise<void>;
  deleteTasksBatch(taskIds: string[]): Promise<void>;
  deleteBreeding(breedingId: string): Promise<void>;
}

export interface BreedingDeps {
  snapshot: WorkspaceSnapshot | null;
  snapshotRef: { current: WorkspaceSnapshot | null };
  activeSpeciesName: string;
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  adapter: BreedingAdapter;
  deviceId: string;
  nextEntityRev: (entityUuid: string, currentRev?: number) => number;
  allocateNextLogicalCounter: () => number;
  nowIsoUtc: () => string;
  recordOutboxOps: (operations: SyncOperation[]) => Promise<void>;
  reloadFromAdapter: (patch?: SnapshotWritePatch) => Promise<void>;
  notify: (message: string) => void;
  reportPersistenceFailure: (action: string, error: unknown) => void;
  isOnline: () => boolean;
  setPendingCalendarSync: (payload: { tasks: WorkspaceTask[]; filenameHint: string }) => void;
}

interface BreedingOutcomePatch {
  status: BreedingRecord['status'];
  actualBirthDateIso: string;
  liveCount: number;
  stillbornCount: number;
  fosteredCount: number;
  weanedCount: number;
  weanedDateIso?: string;
  serviceFeeCents?: number;
  serviceFeeDirection?: ServiceFeeDirection;
  ultrasoundDateIso?: string;
  ultrasoundResult?: UltrasoundResult;
  ultrasoundFetalCount?: number;
  ultrasoundProjectedDueIso?: string;
  litterWeightMilestones?: LitterWeightMilestone[];
  notes: string;
  registerJuniorCount: number;
  /** Total kit records to hold, as decided by survivorCountForLitter. */
  registerWeanedKitCount?: number;
  offspringDrafts?: Array<Pick<LitterOffspringDraft, 'name' | 'tattoo' | 'sex'>>;
  shiftPostBirthTasksToActualDate?: boolean;
}

/** Log a pairing; the pairing body is lazy so it stays out of the boot closure. */
export async function logBreedingAction(
  deps: BreedingDeps,
  params: LogBreedingParams
): Promise<boolean> {
  const { logBreedingAction: runLogBreedingAction } = await import('./logBreedingActionLazy');
  return runLogBreedingAction(deps, params);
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
  return (await import('./closeKindlingCheckChoresLazy')).run(deps, snapshot, breeding, ts, ops, skipTaskId);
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

    try {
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
        weanedDateIso:
          patch.weanedDateIso !== undefined
            ? patch.weanedDateIso
            : existing.weanedDateIso || '',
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
          ops.push(
            ...diffEntityFieldsToOperations({
              entityType: 'animal',
              previous: previousById.get(kit.id),
              next: kit,
              deviceId: deps.deviceId,
              nextCounter: deps.allocateNextLogicalCounter,
              timestamp: ts,
              recordRev: kit._rev ?? 1,
            })
          );
        }
        createdAny = createdAny || createdCount > 0 || updatedCount > 0 || stillbornPlan.createdCount > 0;
      }

      const breedingRev = deps.nextEntityRev(existing.id, existing._rev);
      const updated: BreedingRecord = {
        ...existing,
        status: patch.status,
        actualBirthDateIso: patch.actualBirthDateIso,
        liveCount: patch.liveCount,
        stillbornCount: patch.stillbornCount,
        fosteredCount: patch.fosteredCount,
        weanedCount: patch.weanedCount,
        weanedDateIso:
          patch.weanedDateIso !== undefined
            ? patch.weanedDateIso
            : existing.weanedDateIso || '',
        offspringCreated: createdAny,
        serviceFeeCents:
          patch.serviceFeeCents !== undefined
            ? Math.max(0, Math.round(Number(patch.serviceFeeCents) || 0))
            : existing.serviceFeeCents ?? 0,
        serviceFeeDirection:
          patch.serviceFeeDirection !== undefined
            ? normalizeServiceFeeDirection(patch.serviceFeeDirection)
            : normalizeServiceFeeDirection(existing.serviceFeeDirection),
        ultrasoundDateIso:
          patch.ultrasoundDateIso !== undefined
            ? patch.ultrasoundDateIso
            : existing.ultrasoundDateIso || '',
        ultrasoundResult:
          patch.ultrasoundResult !== undefined
            ? normalizeUltrasoundResult(patch.ultrasoundResult)
            : normalizeUltrasoundResult(existing.ultrasoundResult),
        ultrasoundFetalCount:
          patch.ultrasoundFetalCount !== undefined
            ? Math.max(0, Math.round(Number(patch.ultrasoundFetalCount) || 0))
            : existing.ultrasoundFetalCount ?? 0,
        ultrasoundProjectedDueIso:
          patch.ultrasoundProjectedDueIso !== undefined
            ? patch.ultrasoundProjectedDueIso
            : existing.ultrasoundProjectedDueIso || '',
        litterWeightMilestones:
          patch.litterWeightMilestones !== undefined
            ? normalizeLitterWeightMilestones(patch.litterWeightMilestones)
            : normalizeLitterWeightMilestones(existing.litterWeightMilestones),
        notes: patch.notes,
        _rev: breedingRev,
        updatedAt: ts,
      };

      await deps.adapter.saveBreeding(updated);
      ops.push(
        ...diffEntityFieldsToOperations({
          entityType: 'breeding',
          previous: existing,
          next: updated,
          deviceId: deps.deviceId,
          nextCounter: deps.allocateNextLogicalCounter,
          timestamp: ts,
          recordRev: breedingRev,
        })
      );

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
          for (const ct of pendingCleanup) {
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
      } else if (
        patch.shiftPostBirthTasksToActualDate &&
        (patch.status === 'Born' || patch.status === 'Weaned') &&
        patch.actualBirthDateIso
      ) {
        const prevTaskById = new Map(currentSnapshot.tasks.map((t) => [t.id, t]));
        const { updatedTasks } = recalculatePostBirthTasksForBreeding(
          currentSnapshot.tasks,
          updated,
          effectiveSp,
          ts,
          patch.actualBirthDateIso
        );
        if (updatedTasks.length > 0) {
          const revAligned = updatedTasks.map((nextTask) => {
            const prevTask = prevTaskById.get(nextTask.id);
            const rev = deps.nextEntityRev(nextTask.id, prevTask?._rev);
            return { ...nextTask, _rev: rev };
          });
          await deps.adapter.saveTasksBatch(revAligned);
          shiftedTaskCount = revAligned.length;
          for (const nextTask of revAligned) {
            const prevTask = prevTaskById.get(nextTask.id);
            ops.push(
              ...diffEntityFieldsToOperations({
                entityType: 'task',
                previous: prevTask,
                next: nextTask,
                deviceId: deps.deviceId,
                nextCounter: deps.allocateNextLogicalCounter,
                timestamp: ts,
                recordRev: nextTask._rev,
              })
            );
          }
        }
      }

      await closeKindlingChores(deps, currentSnapshot, updated, ts, ops);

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
          `shifted ${shiftedTaskCount} post-birth task${shiftedTaskCount === 1 ? '' : 's'} to ${patch.actualBirthDateIso}`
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
      deps.notify(extraNotes.length > 0 ? `${baseMsg} (${extraNotes.join('; ')}).` : `${baseMsg}.`);
      return true;
    } catch (err) {
      deps.reportPersistenceFailure('save litter outcome', err);
      return false;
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

    try {
      const revAligned = updatedTasks.map((nextTask) => {
        const prevTask = prevTaskById.get(nextTask.id);
        const rev = deps.nextEntityRev(nextTask.id, prevTask?._rev);
        return { ...nextTask, _rev: rev };
      });
      await deps.adapter.saveTasksBatch(revAligned);
      const ops: SyncOperation[] = [];
      for (const nextTask of revAligned) {
        const prevTask = prevTaskById.get(nextTask.id);
        ops.push(
          ...diffEntityFieldsToOperations({
            entityType: 'task',
            previous: prevTask,
            next: nextTask,
            deviceId: deps.deviceId,
            nextCounter: deps.allocateNextLogicalCounter,
            timestamp: ts,
            recordRev: nextTask._rev,
          })
        );
      }
      await deps.recordOutboxOps(ops);
      await deps.reloadFromAdapter();
      deps.notify(
        `Shifted ${revAligned.length} post-birth task${
          revAligned.length === 1 ? '' : 's'
        } to ${breeding.actualBirthDateIso}.`
      );
      return true;
    } catch (err) {
      deps.reportPersistenceFailure('recalculate post-birth tasks', err);
      return false;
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

    try {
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
      ops.push(
        ...diffEntityFieldsToOperations({
          entityType: 'task',
          previous: task,
          next: completedTask,
          deviceId: deps.deviceId,
          nextCounter: deps.allocateNextLogicalCounter,
          timestamp: ts,
          recordRev: taskRev,
        })
      );

      if (!breeding) {
        await deps.recordOutboxOps(ops);
        await deps.reloadFromAdapter();
        notify('Task marked complete.');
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
          ts.slice(0, 10);
        const previousResult = normalizePalpationResult(breeding.palpationResult);
        const nextStatus: BreedingRecord['status'] =
          palpationResult === 'Probably pregnant'
            ? breeding.status === 'Planned' || breeding.status === 'Bred'
              ? 'Palpated Positive'
              : breeding.status
            : breeding.status === 'Palpated Positive'
              ? 'Bred'
              : breeding.status;
        const breedingRev = deps.nextEntityRev(breeding.id, breeding._rev);
        const updatedBreeding: BreedingRecord = {
          ...breeding,
          status: nextStatus,
          palpationResult,
          palpationDateIso,
          _rev: breedingRev,
          updatedAt: ts,
        };
        await deps.adapter.saveBreeding(updatedBreeding);
        ops.push(
          ...diffEntityFieldsToOperations({
            entityType: 'breeding',
            previous: breeding,
            next: updatedBreeding,
            deviceId: deps.deviceId,
            nextCounter: deps.allocateNextLogicalCounter,
            timestamp: ts,
            recordRev: breedingRev,
          })
        );
        await deps.recordOutboxOps(ops);
        await deps.reloadFromAdapter();
        const priorNote =
          previousResult && previousResult !== palpationResult ? ` (was ${previousResult})` : '';
        notify(
          `Palpation for ${breeding.damName} × ${breeding.sireName}: ${palpationResult} on ${palpationDateIso}${priorNote}.`
        );
        return true;
      }

      if (outcome.kind === 'missed') {
        const breedingRev = deps.nextEntityRev(breeding.id, breeding._rev);
        const nextNotes = outcome.notes?.trim()
          ? [breeding.notes, outcome.notes.trim()].filter(Boolean).join(' · ')
          : breeding.notes;
        const updatedBreeding: BreedingRecord = {
          ...breeding,
          status: 'Missed',
          notes: nextNotes,
          _rev: breedingRev,
          updatedAt: ts,
        };
        await deps.adapter.saveBreeding(updatedBreeding);
        ops.push(
          ...diffEntityFieldsToOperations({
            entityType: 'breeding',
            previous: breeding,
            next: updatedBreeding,
            deviceId: deps.deviceId,
            nextCounter: deps.allocateNextLogicalCounter,
            timestamp: ts,
            recordRev: breedingRev,
          })
        );

        const pendingCleanup = getPendingBreedingCleanupTasks(
          currentSnapshot.tasks,
          breeding.id,
          effectiveSp,
          [task.id]
        );
        if (pendingCleanup.length > 0) {
          await deps.adapter.deleteTasksBatch(pendingCleanup.map((t) => t.id));
          for (const ct of pendingCleanup) {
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
        notify(
          pendingCleanup.length > 0
            ? `Marked ${breeding.damName} × ${breeding.sireName} Missed and cleared ${pendingCleanup.length} pending task${pendingCleanup.length === 1 ? '' : 's'}.`
            : `Marked ${breeding.damName} × ${breeding.sireName} Missed.`
        );
        return true;
      }

      if (outcome.kind === 'weaned') {
        const breedingRev = deps.nextEntityRev(breeding.id, breeding._rev);
        const nextNotes = outcome.notes?.trim()
          ? [breeding.notes, outcome.notes.trim()].filter(Boolean).join(' · ')
          : breeding.notes;
        const weanedCount = Math.max(0, Math.round(Number(outcome.weanedCount) || 0));
        const weanedDateIso =
          outcome.weaningDateIso || breeding.weanedDateIso || breeding.actualBirthDateIso || '';
        const updatedBreeding: BreedingRecord = {
          ...breeding,
          status: 'Weaned',
          weanedCount,
          weanedDateIso,
          notes: nextNotes,
          _rev: breedingRev,
          updatedAt: ts,
        };
        await deps.adapter.saveBreeding(updatedBreeding);
        ops.push(
          ...diffEntityFieldsToOperations({
            entityType: 'breeding',
            previous: breeding,
            next: updatedBreeding,
            deviceId: deps.deviceId,
            nextCounter: deps.allocateNextLogicalCounter,
            timestamp: ts,
            recordRev: breedingRev,
          })
        );
        await deps.recordOutboxOps(ops);
        await deps.reloadFromAdapter();
        notify(`Logged ${weanedCount} weaned for ${breeding.damName}.`);
        return true;
      }

      // outcome.kind === 'birth_recorded'
      const breedingRev = deps.nextEntityRev(breeding.id, breeding._rev);
      const nextNotes = outcome.notes?.trim()
        ? [breeding.notes, outcome.notes.trim()].filter(Boolean).join(' · ')
        : breeding.notes;
      const updatedBreeding: BreedingRecord = {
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
        notes: nextNotes,
        _rev: breedingRev,
        updatedAt: ts,
      };
      await deps.adapter.saveBreeding(updatedBreeding);
      ops.push(
        ...diffEntityFieldsToOperations({
          entityType: 'breeding',
          previous: breeding,
          next: updatedBreeding,
          deviceId: deps.deviceId,
          nextCounter: deps.allocateNextLogicalCounter,
          timestamp: ts,
          recordRev: breedingRev,
        })
      );

      let shiftedCount = 0;
      if (outcome.shiftPostBirthTasks !== false && updatedBreeding.actualBirthDateIso) {
        const prevTaskById = new Map(currentSnapshot.tasks.map((t) => [t.id, t]));
        const tasksWithoutCompleted = currentSnapshot.tasks.filter((t) => t.id !== task.id);
        const { updatedTasks } = recalculatePostBirthTasksForBreeding(
          tasksWithoutCompleted,
          updatedBreeding,
          effectiveSp,
          ts,
          updatedBreeding.actualBirthDateIso
        );
        if (updatedTasks.length > 0) {
          const revAligned = updatedTasks.map((nextTask) => {
            const prevTask = prevTaskById.get(nextTask.id);
            const rev = deps.nextEntityRev(nextTask.id, prevTask?._rev);
            return { ...nextTask, _rev: rev };
          });
          await deps.adapter.saveTasksBatch(revAligned);
          shiftedCount = revAligned.length;
          for (const nextTask of revAligned) {
            const prevTask = prevTaskById.get(nextTask.id);
            ops.push(
              ...diffEntityFieldsToOperations({
                entityType: 'task',
                previous: prevTask,
                next: nextTask,
                deviceId: deps.deviceId,
                nextCounter: deps.allocateNextLogicalCounter,
                timestamp: ts,
                recordRev: nextTask._rev,
              })
            );
          }
        }
      }

      await closeKindlingChores(deps, currentSnapshot, updatedBreeding, ts, ops, task.id);

      await deps.recordOutboxOps(ops);
      await deps.reloadFromAdapter();
      notify(
        `Logged ${updatedBreeding.liveCount} live / ${updatedBreeding.stillbornCount} stillborn for ${breeding.damName}` +
          (shiftedCount > 0
            ? ` & shifted ${shiftedCount} post-birth task${shiftedCount === 1 ? '' : 's'}.`
            : '.')
      );
      return true;
    } catch (err) {
      deps.reportPersistenceFailure('complete breeding outcome task', err);
      return false;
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
        createOutboxOperation({
          entityType: 'breeding',
          entityUuid: id,
          deviceId: deps.deviceId,
          logicalCounter: deps.allocateNextLogicalCounter(),
          fieldName: '__delete__',
          newValue: true,
          timestamp: ts,
          recordRev: deps.nextEntityRev(id, target?._rev),
        }),
        ...linkedTasks.map((t) =>
          createOutboxOperation({
            entityType: 'task',
            entityUuid: t.id,
            deviceId: deps.deviceId,
            logicalCounter: deps.allocateNextLogicalCounter(),
            fieldName: '__delete__',
            newValue: true,
            timestamp: ts,
            recordRev: deps.nextEntityRev(t.id, t._rev),
          })
        ),
      ];
      await deps.recordOutboxOps(ops);
      await deps.reloadFromAdapter();
      deps.notify('Breeding & linked tasks removed.');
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
        for (const record of records) await deps.adapter.saveBreeding(record);
        void deps.reloadFromAdapter();
      });
    },
    recalculateBreedingPostBirthTasks,
    completeBreedingTaskWithOutcome,
    deleteBreeding,
  };
}
