/**
 * PART 1 — FOR HUMANS: Task list filtering, virtual window and labels for the Tasks screen.
 * PART 2 — FOR AI / DEVELOPERS: Task list filtering, virtual window and labels for the Tasks screen.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Task list filtering, virtual window and labels for the Tasks screen.
 */
import { useEffect, useMemo } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { isTaskOpen, linkedAnimalStatusLabel, type WorkspaceTask } from '../../domain/models';
import { formatPairingLabel } from '../../domain/pairingLabel';
import { filterTasksByZone, TASK_ZONE_ALL, TASK_ZONE_UNASSIGNED } from '../../domain/taskZoneFilter';
import { useVirtualWindow } from '@utils/useVirtualWindow';
import type { useActionNotice } from '@utils/useActionNotice';
import { FILTERS, type TaskFilter } from './shared';

export function useTaskListWindow(
  sorted: WorkspaceTask[],
  heldDoneTasks: Record<string, WorkspaceTask>,
  setHeldDoneTasks: Dispatch<SetStateAction<Record<string, WorkspaceTask>>>,
  heldDoneTasksRef: { current: Record<string, WorkspaceTask> },
  releasedDoneTaskIds: Set<string>,
  setReleasedDoneTaskIds: Dispatch<SetStateAction<Set<string>>>,
  noticeTaskId: string | null,
  setNoticeTaskId: Dispatch<SetStateAction<string | null>>,
  filter: TaskFilter,
  zoneFilter: string,
  speciesProfile: ActiveSpeciesData['speciesProfile'],
  breedings: ActiveSpeciesData['breedings'],
  herdById: ActiveSpeciesData['herdById'],
  distinctZones: string[],
  actionNotice: ReturnType<typeof useActionNotice>,
) {
  const displayTasks = useMemo(() => {
    const held = Object.values(heldDoneTasks);
    if (filter !== 'open') return sorted;
    const openSorted = sorted.filter((task) => !releasedDoneTaskIds.has(task.id));
    if (held.length === 0) return openSorted;
    const sortedIds = new Set(openSorted.map((task) => task.id));
    return [...openSorted, ...held.filter((task) => !sortedIds.has(task.id))];
  }, [sorted, heldDoneTasks, releasedDoneTaskIds, filter]);
  const statusVisible = displayTasks.filter((task) => {
    if (filter === 'all') return true;
    if (filter === 'done') return !isTaskOpen(task);
    return isTaskOpen(task) || Boolean(heldDoneTasks[task.id]);
  });
  const visible = useMemo(
    () => filterTasksByZone(statusVisible, zoneFilter),
    [statusVisible, zoneFilter]
  );
  // BIG-HERD-1: a 200-animal herd carries hundreds of chores, so draw only the rows in view
  // against the page scroll instead of every row at once. Filter changes reset the window to the
  // top; each row's measured height keeps long wrapped titles from overlapping their neighbours.
  const tasksVirtual = useVirtualWindow({
    itemCount: visible.length,
    estimateSize: 92,
    overscan: 6,
    initialFallbackCount: 20,
    resetKey: `${speciesProfile.name}::${filter}::${zoneFilter}`,
    scrollTarget: 'window',
  });
  const windowedTasks = useMemo(
    () =>
      visible.length > 0 &&
      tasksVirtual.windowRange.endIndex >= tasksVirtual.windowRange.startIndex
        ? visible.slice(
            tasksVirtual.windowRange.startIndex,
            tasksVirtual.windowRange.endIndex + 1
          )
        : [],
    [visible, tasksVirtual.windowRange.startIndex, tasksVirtual.windowRange.endIndex]
  );

  // A filter change re-sorts the list: the held row may leave now.
  useEffect(() => {
    const heldIds = Object.keys(heldDoneTasksRef.current);
    if (heldIds.length > 0) {
      setReleasedDoneTaskIds((prev) => {
        const next = new Set(prev);
        heldIds.forEach((id) => next.add(id));
        return next;
      });
    }
    setHeldDoneTasks({});
    setNoticeTaskId(null);
    actionNotice.dismiss();
    scrollTo(0, 0);
  }, [filter, actionNotice.dismiss]);
  // The row stays until its confirmation has been seen (or dismissed).
  useEffect(() => {
    if (actionNotice.notice || !noticeTaskId) return;
    setHeldDoneTasks((prev) => {
      if (!(noticeTaskId in prev)) return prev;
      const next = { ...prev };
      delete next[noticeTaskId];
      return next;
    });
    setReleasedDoneTaskIds((prev) => {
      if (prev.has(noticeTaskId)) return prev;
      const next = new Set(prev);
      next.add(noticeTaskId);
      return next;
    });
    setNoticeTaskId(null);
  }, [actionNotice.notice, noticeTaskId]);
  const breedingById = useMemo(() => new Map(breedings.map((b) => [b.id, b])), [breedings]);
  const linkedBreedingLabelFor = (task: WorkspaceTask) => {
    if (!task.linkedBreedingId) return '';
    const breeding = breedingById.get(task.linkedBreedingId);
    return breeding ? formatPairingLabel(breeding.damName, breeding.sireName) : task.linkedBreedingId;
  };
  const linkedStatusFor = (task: WorkspaceTask) =>
    linkedAnimalStatusLabel(task.linkedAnimalId ? herdById.get(task.linkedAnimalId) : undefined);
  const inactiveLinkedOpenCount = sorted.filter(
    (task) => isTaskOpen(task) && Boolean(linkedStatusFor(task))
  ).length;
  const baseFilterLabel = FILTERS.find((entry) => entry.id === filter)?.label ?? '';
  const canonicalZoneLabel =
    distinctZones.find((zone) => zone.toLowerCase() === zoneFilter.toLowerCase()) ?? zoneFilter;
  const filterLabel =
    zoneFilter === TASK_ZONE_ALL
      ? baseFilterLabel
      : zoneFilter === TASK_ZONE_UNASSIGNED
        ? `${baseFilterLabel} · Zone: Unassigned`
        : `${baseFilterLabel} · Zone: ${canonicalZoneLabel}`;
  // The paper copy keeps the rows the screen shows, with any ticked row still held for its Undo.
  const printableTasks = visible.map((task) => heldDoneTasks[task.id] ?? task);

  return [
    visible, tasksVirtual, windowedTasks, linkedBreedingLabelFor,
    linkedStatusFor, inactiveLinkedOpenCount, filterLabel, printableTasks,
  ] as const;
}
