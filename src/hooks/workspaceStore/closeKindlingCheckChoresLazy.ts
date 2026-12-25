/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Closes a pairing's Expected Kindling chore once its litter is logged. This code loads only when a litter outcome is saved, so it stays out of the boot closure.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazy helper for `updateBreedingOutcomeAction` and `completeBreedingTaskWithOutcomeAction`.
 * Only uncompleted `Birth Check` chores whose title starts with the expected-kindling milestone
 * label and that are linked to the same breeding are marked completed; other chore kinds and
 * completed rows stay untouched.
 */
import type { BreedingRecord, WorkspaceSnapshot, WorkspaceTask } from '../../domain/models';
import type { SyncOperation } from '../../domain/syncOutbox';
import { diffEntityFieldsToOperations } from '../../domain/syncOutbox';
import type { BreedingDeps } from './breedingTypes';

const KINDLING_CHECK_TASK_PREFIX = 'Expected Kindling Check & Kit Count';

function getOpenKindlingCheckTasksForBreeding(
  tasks: WorkspaceTask[],
  breedingId: string,
  excludeTaskIds: string[] = []
): WorkspaceTask[] {
  if (!breedingId) return [];
  const excluded = new Set(excludeTaskIds);
  return tasks.filter((t) => {
    if (t.completed || t.linkedBreedingId !== breedingId || excluded.has(t.id)) {
      return false;
    }
    return (
      t.category === 'Birth Check' &&
      (t.title || '').trim().startsWith(KINDLING_CHECK_TASK_PREFIX)
    );
  });
}

export async function closeKindlingCheckChoresForPairing(
  deps: BreedingDeps,
  snapshot: WorkspaceSnapshot,
  breeding: BreedingRecord,
  ts: string,
  ops: SyncOperation[],
  skipTaskId?: string
): Promise<number> {
  if ((breeding.status !== 'Born' && breeding.status !== 'Weaned') || !breeding.actualBirthDateIso) {
    return 0;
  }
  const openKindling = getOpenKindlingCheckTasksForBreeding(
    snapshot.tasks,
    breeding.id,
    skipTaskId ? [skipTaskId] : []
  );
  if (openKindling.length === 0) return 0;
  const prevTaskById = new Map(snapshot.tasks.map((t) => [t.id, t]));
  const closed = openKindling.map((task) => ({
    ...task,
    completed: true,
    _rev: deps.nextEntityRev(task.id, task._rev),
    updatedAt: ts,
  }));
  await deps.adapter.saveTasksBatch(closed);
  for (const nextTask of closed) {
    ops.push(
      ...diffEntityFieldsToOperations({
        entityType: 'task',
        previous: prevTaskById.get(nextTask.id),
        next: nextTask,
        deviceId: deps.deviceId,
        nextCounter: deps.allocateNextLogicalCounter,
        timestamp: ts,
        recordRev: nextTask._rev,
      })
    );
  }
  return closed.length;
}
