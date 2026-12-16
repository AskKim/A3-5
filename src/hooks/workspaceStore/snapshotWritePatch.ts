/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Puts the rows a save just changed into the open workspace copy, without re-reading every saved row from the database.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * A save knows the exact rows it persisted, so the store applies them to its current snapshot
 * instead of paying a full `loadSnapshot` when the workspace holds tens of thousands of rows.
 * The row values and collection order follow the SQLite readers: animals by name, care logs and
 * breedings newest first, chores by completed then due date. Any other collection is returned
 * unchanged by reference so downstream memoisation keeps its identity.
 */
import type {
  Animal,
  BreedingRecord,
  CareLog,
  WorkspaceSnapshot,
  WorkspaceTask,
} from '../../domain/models';

/** The saved rows one write changed, keyed by the snapshot collection they belong to. */
export interface SnapshotWritePatch {
  animals?: Animal[];
  careLogs?: CareLog[];
  breedings?: BreedingRecord[];
  tasks?: WorkspaceTask[];
}

function binaryCompare(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function upsertInOrder<T extends { id: string }>(
  rows: readonly T[],
  incoming: readonly T[],
  compare: (left: T, right: T) => number
): T[] {
  if (incoming.length === 0) return rows as T[];
  const next = [...rows];
  for (const row of incoming) {
    const existingIndex = next.findIndex((candidate) => candidate.id === row.id);
    if (existingIndex >= 0) {
      next[existingIndex] = row;
      continue;
    }
    let insertAt = next.findIndex((candidate) => compare(row, candidate) < 0);
    if (insertAt < 0) insertAt = next.length;
    next.splice(insertAt, 0, row);
  }
  return next;
}

export function applySnapshotWritePatch(
  snapshot: WorkspaceSnapshot,
  patch: SnapshotWritePatch
): WorkspaceSnapshot {
  return {
    ...snapshot,
    animals: patch.animals?.length
      ? upsertInOrder(snapshot.animals, patch.animals, (a, b) =>
          binaryCompare(a.name || '', b.name || '')
        )
      : snapshot.animals,
    careLogs: patch.careLogs?.length
      ? upsertInOrder(snapshot.careLogs, patch.careLogs, (a, b) =>
          binaryCompare(b.dateIso || '', a.dateIso || '')
        )
      : snapshot.careLogs,
    breedings: patch.breedings?.length
      ? upsertInOrder(snapshot.breedings, patch.breedings, (a, b) =>
          binaryCompare(b.bredDateIso || '', a.bredDateIso || '')
        )
      : snapshot.breedings,
    tasks: patch.tasks?.length
      ? upsertInOrder(snapshot.tasks, patch.tasks, (a, b) => {
          if (a.completed !== b.completed) return a.completed ? 1 : -1;
          return binaryCompare(a.dueDateIso || '', b.dueDateIso || '');
        })
      : snapshot.tasks,
  };
}
