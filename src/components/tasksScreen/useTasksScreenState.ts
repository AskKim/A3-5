/**
 * PART 1 — FOR HUMANS: State, refs and effects for the Tasks screen.
 * PART 2 — FOR AI / DEVELOPERS: State, refs and effects for the Tasks screen.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * State, refs and effects for the Tasks screen.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { countOpenTasks, type TaskCategory, type TaskPriority, type WorkspaceTask } from '../../domain/models';
import { readRecurringChoreDaysMap } from '../../domain/recurringChore';
import { useDefaultDateIso, useTodayDateIso } from '../../hooks/useTodayDateIso';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { useActionNotice } from '@utils/useActionNotice';
import {
  collectDistinctZones,
  normalizeTaskZone,
  TASK_ZONE_ALL,
  TASK_ZONE_UNASSIGNED,
} from '../../domain/taskZoneFilter';
import type { TaskFilter } from './shared';

export function useTasksScreenState(activeData: ActiveSpeciesData) {
  const { speciesProfile, tasks, activeAnimals, breedings, herdById } = activeData;
  const todayIso = useTodayDateIso();
  const [filter, setFilter] = useState<TaskFilter>('open');
  const [heldDoneTasks, setHeldDoneTasks] = useState<Record<string, WorkspaceTask>>({});
  const [releasedDoneTaskIds, setReleasedDoneTaskIds] = useState<Set<string>>(new Set());
  const [noticeTaskId, setNoticeTaskId] = useState<string | null>(null);
  const heldDoneTasksRef = useRef(heldDoneTasks);
  heldDoneTasksRef.current = heldDoneTasks;
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const actionNotice = useActionNotice({
    paused: busyTaskId !== null && busyTaskId === noticeTaskId,
  });
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);
  const deleteTriggerRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const editTriggerRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const addTaskButtonRef = useRef<HTMLButtonElement | null>(null);
  const taskTitleInputRef = useRef<HTMLInputElement | null>(null);
  const returnFocusAfterFormRef = useRef<
    { kind: 'edit'; taskId: string } | { kind: 'add' } | null
  >(null);
  const keepDeleteButtonRef = useRef<HTMLButtonElement | null>(null);
  const taskListRef = useRef<HTMLElement | null>(null);
  const returnFocusTaskIdRef = useRef<string | null>(null);

  // Deleting swaps the row's Delete button for its inline confirmation: keep focus inside the
  // confirmation while it is open, and return it to the Delete button when the keeper backs out.
  useEffect(() => {
    if (pendingDeleteId) {
      keepDeleteButtonRef.current?.focus();
      return;
    }
    const returnToTaskId = returnFocusTaskIdRef.current;
    if (returnToTaskId) {
      returnFocusTaskIdRef.current = null;
      deleteTriggerRefs.current.get(returnToTaskId)?.focus();
    }
  }, [pendingDeleteId]);
  const [showForm, setShowForm] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const editingTaskRef = useRef<WorkspaceTask | null>(null);
  // An opened edit form sits above the list, so scrollTaskBannerIntoView focus into its first field; when the form
  // closes, put focus back on the button that opened it (the row Edit or Add Task).
  useEffect(() => {
    if (showForm && editingTaskId) taskTitleInputRef.current?.focus();
  }, [showForm, editingTaskId]);
  useEffect(() => {
    if (showForm) return;
    const target = returnFocusAfterFormRef.current;
    if (!target) return;
    returnFocusAfterFormRef.current = null;
    if (target.kind === 'edit') editTriggerRefs.current.get(target.taskId)?.focus();
    else addTaskButtonRef.current?.focus();
  }, [showForm]);
  // A ref-based lock, so a same-frame double tap cannot add the same chore twice.
  const submitLock = useAsyncSubmitLock();
  const isSubmitting = submitLock.isSubmitting;
  const [taskTitle, setTaskTitle] = useState('');
  const [taskTitleError, setTaskTitleError] = useState(false);
  const [taskCategory, setTaskCategory] = useState<TaskCategory>('Care');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('Normal');
  const [taskDueIso, setTaskDueIso, resetTaskDueIso] = useDefaultDateIso(todayIso);
  const [taskAnimalId, setTaskAnimalId] = useState('');
  const [taskZone, setTaskZone] = useState('');
  // WO-83: the repeat interval is kept off the task row in a sidecar map keyed by task id.
  const [taskRecurrenceDays, setTaskRecurrenceDaysValue] = useState(0);
  const [recurrenceDaysByTaskId, setRecurrenceDaysByTaskId] = useState<Record<string, number>>(
    () => readRecurringChoreDaysMap()
  );
  const queuedRepeatKeysRef = useRef<Set<string>>(new Set());
  const [zoneFilter, setZoneFilter] = useState<string>(TASK_ZONE_ALL);

  const distinctZones = useMemo(() => collectDistinctZones(tasks), [tasks]);
  const hasUnassignedTasks = useMemo(
    () => tasks.some((task) => !normalizeTaskZone(task.assigneeZone)),
    [tasks]
  );

  useEffect(() => {
    setZoneFilter(TASK_ZONE_ALL);
  }, [speciesProfile.name]);

  useEffect(() => {
    if (distinctZones.length === 0) {
      if (zoneFilter !== TASK_ZONE_ALL) setZoneFilter(TASK_ZONE_ALL);
      return;
    }
    if (zoneFilter === TASK_ZONE_ALL) return;
    if (zoneFilter === TASK_ZONE_UNASSIGNED) {
      if (!hasUnassignedTasks) setZoneFilter(TASK_ZONE_ALL);
      return;
    }
    const stillExists = distinctZones.some(
      (zone) => zone.toLowerCase() === zoneFilter.toLowerCase()
    );
    if (!stillExists) setZoneFilter(TASK_ZONE_ALL);
  }, [distinctZones, hasUnassignedTasks, zoneFilter]);

  const sorted = useMemo(
    () =>
      [...tasks].sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return (a.dueDateIso || '9999-12-31').localeCompare(b.dueDateIso || '9999-12-31');
      }),
    [tasks]
  );
  const openCount = countOpenTasks(sorted);
  const doneCount = sorted.length - openCount;

  return [
    speciesProfile, tasks, activeAnimals, breedings,
    herdById, todayIso, filter, setFilter,
    heldDoneTasks, setHeldDoneTasks, releasedDoneTaskIds, setReleasedDoneTaskIds,
    noticeTaskId, setNoticeTaskId, heldDoneTasksRef, busyTaskId,
    setBusyTaskId, actionNotice, pendingDeleteId, setPendingDeleteId,
    deletingTaskId, setDeletingTaskId, deleteTriggerRefs, editTriggerRefs,
    addTaskButtonRef, taskTitleInputRef, returnFocusAfterFormRef, keepDeleteButtonRef,
    taskListRef, returnFocusTaskIdRef, showForm, setShowForm,
    editingTaskId, setEditingTaskId, editingTaskRef, submitLock,
    isSubmitting, taskTitle, setTaskTitle, taskTitleError,
    setTaskTitleError, taskCategory, setTaskCategory, taskPriority,
    setTaskPriority, taskDueIso, setTaskDueIso, resetTaskDueIso,
    taskAnimalId, setTaskAnimalId, taskZone, setTaskZone,
    taskRecurrenceDays, setTaskRecurrenceDaysValue, recurrenceDaysByTaskId, setRecurrenceDaysByTaskId,
    queuedRepeatKeysRef, zoneFilter, setZoneFilter, distinctZones,
    hasUnassignedTasks, sorted, openCount, doneCount,
  ] as const;
}
