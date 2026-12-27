/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the sync outbox operations that tell other devices a task was deleted.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One home for the task `__delete__` operation. The breeding save and pairing-edit paths delete
 * tasks through the adapter and queue the same operation for each deleted task; they call this
 * helper so the literal fields stay in one place. `syncOutbox.ts` re-exports it beside the other
 * outbox builders.
 */
import type { SyncOperation } from '../inputSanitization';
import { createOutboxOperation } from './diffing';

export interface TaskDeleteOperationDeps {
  deviceId: string;
  allocateNextLogicalCounter: () => number;
  nextEntityRev: (entityUuid: string, currentRev?: number) => number;
}

/** Returns one task `__delete__` outbox operation per task, in the order the tasks arrive. */
export function buildTaskDeleteOperations(
  tasks: ReadonlyArray<{ id: string; _rev?: number }>,
  deps: TaskDeleteOperationDeps,
  timestamp: string
): SyncOperation[] {
  return tasks.map((task) =>
    createOutboxOperation({
      entityType: 'task',
      entityUuid: task.id,
      deviceId: deps.deviceId,
      logicalCounter: deps.allocateNextLogicalCounter(),
      fieldName: '__delete__',
      newValue: true,
      timestamp,
      recordRev: deps.nextEntityRev(task.id, task._rev),
    })
  );
}
