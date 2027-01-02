/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The task list: every chore for the species in one place, overdue first, with
 * add, tick off and delete, and a link back to the animal a chore belongs to.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Tasks screen (`src/components/TasksScreen.tsx`), mounted by `src/components/routes/tasks.tsx` as
 * the `tasks` route.
 *
 * Tasks were a hub block and a home-screen alert with no screen and no module id. The `tasks` module
 * needed a surface of its own — like genetics, an id with no route hides nothing — so this screen is
 * that surface: the hub block and this route are what the switch removes.
 *
 * It owns no records: the list is `activeData.tasks`, and every write goes through the store actions
 * the hub block already uses (`saveTask`, `toggleTaskCompleted`, `deleteTask`). The add form is the
 * shared `NewTaskForm` the hub opens, with its field state held here so cancelling and reopening
 * keeps the last category and priority.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { countOpenTasks, formatReadableDate, generateUuid, isTaskOpen, linkedAnimalStatusLabel, type TaskCategory, type TaskPriority, type WorkspaceSettings, type WorkspaceTask } from '../../domain/models';
import { computeNextChoreDueIso, readRecurringChoreDaysMap, setTaskRecurrenceDays, shouldQueueNextChore } from '../../domain/recurringChore';
import { selectOutdatedTasks } from '../../domain/taskMaster';
import { addLocalIsoDays, listOverdueTasks } from '../../domain/taskSnooze';
import { formatPairingLabel } from '../../domain/pairingLabel';
import { useDefaultDateIso, useTodayDateIso } from '../../hooks/useTodayDateIso';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { useVirtualWindow } from '@utils/useVirtualWindow';
import { useActionNotice } from '@utils/useActionNotice';
import { localSaveNotice } from '../../app/localSaveNotice';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import {
  SEASONAL_TASK_PACKS,
  planSeasonalPackTasks,
  type SeasonalPackId,
} from '../../domain/seasonalTaskPacks';
import {
  collectDistinctZones,
  filterTasksByZone,
  normalizeTaskZone,
  TASK_ZONE_ALL,
  TASK_ZONE_UNASSIGNED,
} from '../../domain/taskZoneFilter';

import { TaskFilter, TasksScreenProps, TIDY_REMINDER_TITLE, isTidyReminderTask, addFourCalendarMonths, FILTERS, bringSavedTaskBannerIntoView } from './shared';
import { TasksHeaderSection } from './TasksHeaderSection';
import { TaskFormSection } from './TaskFormSection';
import { TaskListPanel } from './TaskListPanel';
import { TasksToolbar } from './TasksToolbar';
import { TaskZoneFilter } from './TaskZoneFilter';
import { SeasonalChecklistPanel } from './SeasonalChecklistPanel';
import { OverdueTasksPanel } from './OverdueTasksPanel';

export function TasksScreen({
  activeData,
  settings,
  snapshot,
  backupStatus,
  hydrateSnapshotForExport,
  recordBackupExport,
  onSnoozeBackupReminder,
  onOpenImportExportHub,
  onBackToHub,
  onOpenAnimal,
  onSaveTask,
  onToggleTaskCompleted,
  onDeleteTask,
  onDeleteTasks,
}: TasksScreenProps) {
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
  const [clearOverdueConfirmOpen, setClearOverdueConfirmOpen] = useState(false);
  const [clearOverdueBusy, setClearOverdueBusy] = useState(false);
  const [clearOverdueMessage, setClearOverdueMessage] = useState('');
  const [seasonalMenuOpen, setSeasonalMenuOpen] = useState(false);
  const [selectedPackId, setSelectedPackId] = useState<SeasonalPackId | null>(null);
  const [seasonalBusy, setSeasonalBusy] = useState(false);
  const [seasonalMessage, setSeasonalMessage] = useState('');
  const seasonalBusyRef = useRef(false);
  const seasonalCancelRef = useRef<HTMLButtonElement | null>(null);
  const seasonalTriggerRef = useRef<HTMLButtonElement | null>(null);
  const showsEnabled = isAppRouteEnabled('shows');
  const visibleSeasonalPacks = useMemo(
    () =>
      SEASONAL_TASK_PACKS.filter((pack) => pack.id !== 'show-season' || showsEnabled),
    [showsEnabled]
  );
  const selectedSeasonalPack = useMemo(
    () => visibleSeasonalPacks.find((pack) => pack.id === selectedPackId) ?? null,
    [visibleSeasonalPacks, selectedPackId]
  );
  const seasonalPlan = useMemo(() => {
    if (!selectedSeasonalPack) return null;
    return planSeasonalPackTasks(
      selectedSeasonalPack.id,
      tasks,
      speciesProfile.name,
      todayIso
    );
  }, [selectedSeasonalPack, tasks, speciesProfile.name, todayIso]);

  useEffect(() => {
    if (!selectedSeasonalPack) return;
    seasonalCancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (seasonalBusyRef.current) return;
        event.preventDefault();
        setSelectedPackId(null);
        seasonalTriggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedSeasonalPack]);

  const confirmAddSeasonalPack = async () => {
    if (!selectedSeasonalPack || !seasonalPlan || seasonalPlan.toCreate.length === 0) return;
    if (seasonalBusyRef.current) return;
    seasonalBusyRef.current = true;
    setSeasonalBusy(true);
    setSeasonalMessage('');
    let okCount = 0;
    const total = seasonalPlan.toCreate.length;
    try {
      for (const item of seasonalPlan.toCreate) {
        try {
          const ok = await onSaveTask({
            species: item.species,
            title: item.title,
            category: item.category,
            priority: item.priority,
            dueDateIso: item.dueDateIso,
            linkedAnimalId: '',
            linkedAnimalName: '',
            linkedBreedingId: '',
            completed: false,
          });
          if (ok) okCount += 1;
        } catch {
          // Count as failed below; keep trying remaining items.
        }
      }
      const failedCount = total - okCount;
      if (failedCount === 0) {
        const msg = `Added ${okCount} ${okCount === 1 ? 'task' : 'tasks'} from ${selectedSeasonalPack.label}.`;
        setSeasonalMessage(msg);
        actionNotice.showSuccess(localSaveNotice(msg));
        setSelectedPackId(null);
        requestAnimationFrame(() => seasonalTriggerRef.current?.focus());
      } else {
        const msg = `Added ${okCount} of ${total} tasks — ${failedCount} failed to save.`;
        setSeasonalMessage(msg);
        actionNotice.showError(msg);
      }
    } finally {
      seasonalBusyRef.current = false;
      setSeasonalBusy(false);
    }
  };
  const [pushOverdueConfirmOpen, setPushOverdueConfirmOpen] = useState(false);
  const [pushOverdueBusy, setPushOverdueBusy] = useState(false);
  const [pushOverdueMessage, setPushOverdueMessage] = useState('');
  const pushOverdueCancelRef = useRef<HTMLButtonElement | null>(null);
  const pushOverdueTriggerRef = useRef<HTMLButtonElement | null>(null);
  const returnFocusToPushTriggerRef = useRef(false);
  const outdatedTasks = useMemo(() => selectOutdatedTasks(tasks, todayIso), [tasks, todayIso]);
  const snoozableOverdueTasks = useMemo(
    () => listOverdueTasks(tasks, todayIso),
    [tasks, todayIso]
  );
  const tomorrowIso = useMemo(() => addLocalIsoDays(todayIso, 1), [todayIso]);
  const tomorrowReadable = tomorrowIso ? formatReadableDate(tomorrowIso) : '';
  const outdatedLabel = `${outdatedTasks.length} overdue ${outdatedTasks.length === 1 ? 'task' : 'tasks'}`;
  useEffect(() => {
    if (pushOverdueConfirmOpen && snoozableOverdueTasks.length < 2) {
      setPushOverdueConfirmOpen(false);
    }
  }, [pushOverdueConfirmOpen, snoozableOverdueTasks.length]);
  useEffect(() => {
    if (!pushOverdueConfirmOpen) {
      if (returnFocusToPushTriggerRef.current) {
        returnFocusToPushTriggerRef.current = false;
        pushOverdueTriggerRef.current?.focus();
      }
      return;
    }
    pushOverdueCancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        returnFocusToPushTriggerRef.current = true;
        setPushOverdueConfirmOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pushOverdueConfirmOpen]);
  const toTaskDraftWithDue = (task: WorkspaceTask, dueDateIso: string) => {
    const assigneeZone = normalizeTaskZone(task.assigneeZone);
    return {
      id: task.id,
      species: task.species,
      title: task.title,
      category: task.category,
      priority: task.priority,
      ...(task.startDateIso !== undefined ? { startDateIso: task.startDateIso } : {}),
      dueDateIso,
      linkedAnimalId: task.linkedAnimalId,
      linkedAnimalName: task.linkedAnimalName,
      linkedBreedingId: task.linkedBreedingId,
      ...(assigneeZone ? { assigneeZone } : {}),
      completed: task.completed,
    };
  };
  const snoozeTask = async (task: WorkspaceTask, days: number) => {
    if (busyTaskId !== null) return;
    const nextDue = addLocalIsoDays(todayIso, days);
    if (!nextDue) return;
    setBusyTaskId(task.id);
    setNoticeTaskId(task.id);
    setPushOverdueMessage('');
    try {
      const ok = await onSaveTask(toTaskDraftWithDue(task, nextDue));
      if (ok) {
        const readable = formatReadableDate(nextDue);
        actionNotice.showSuccess(localSaveNotice(`Moved ${task.title} to ${readable}.`));
        setPushOverdueMessage(`Moved ${task.title} to ${readable}.`);
      } else {
        actionNotice.showError(`Could not move ${task.title}. Try again.`);
      }
    } catch {
      // The failure is shown to the user in this panel's error message.
      actionNotice.showError(`Could not move ${task.title}. Try again.`);
    } finally {
      setBusyTaskId(null);
    }
  };
  const pushAllOverdueToTomorrow = async () => {
    if (!tomorrowIso || snoozableOverdueTasks.length < 2 || pushOverdueBusy) return;
    setPushOverdueBusy(true);
    setPushOverdueMessage('');
    const targets = [...snoozableOverdueTasks];
    let moved = 0;
    try {
      for (const task of targets) {
        const ok = await onSaveTask(toTaskDraftWithDue(task, tomorrowIso));
        if (!ok) {
          setPushOverdueMessage(
            `Moved ${moved} of ${targets.length} tasks to ${tomorrowReadable}. Some could not be updated.`
          );
          return;
        }
        moved += 1;
      }
      setPushOverdueMessage(`Moved ${moved} tasks to ${tomorrowReadable}.`);
    } catch {
      // The failure is shown to the user in this panel's error message.
      setPushOverdueMessage(
        `Moved ${moved} of ${targets.length} tasks. Could not update the remaining tasks.`
      );
    } finally {
      setPushOverdueBusy(false);
      setPushOverdueConfirmOpen(false);
    }
  };
  const clearOverdueTasks = async () => {
    if (outdatedTasks.length === 0 || clearOverdueBusy) return;
    setClearOverdueBusy(true);
    setClearOverdueMessage('');
    const label = outdatedLabel;
    try {
      if (onDeleteTasks) {
        const deleted = await onDeleteTasks(outdatedTasks.map((task) => task.id));
        if (deleted === false) throw new Error('bulk delete failed');
      } else {
        // Hosts without the batch delete: wait for each delete before the next, because the store
        // reloads after each one.
        for (const task of outdatedTasks) await onDeleteTask(task.id);
      }
      setClearOverdueMessage(`Cleared ${label}.`);
    } catch {
      // The message below is this button's own failure report; no store notice is duplicated here.
      setClearOverdueMessage('Could not clear all overdue tasks. Try again.');
    } finally {
      setClearOverdueBusy(false);
      setClearOverdueConfirmOpen(false);
    }
  };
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

  const toggleTask = async (task: WorkspaceTask) => {
    const wasDone = task.completed;
    const liveTask = wasDone ? tasks.find((row) => row.id === task.id) : task;
    if (wasDone && !liveTask) {
      setHeldDoneTasks((prev) => {
        const next = { ...prev };
        delete next[task.id];
        return next;
      });
      setNoticeTaskId(null);
      actionNotice.dismiss();
      return;
    }
    setBusyTaskId(task.id);
    try {
      const res = await onToggleTaskCompleted(liveTask ?? task);
      if (res === false) {
        setNoticeTaskId(task.id);
        actionNotice.showError(
          `Could not ${wasDone ? 'reopen' : 'mark'} "${task.title}"${wasDone ? '' : ' done'}; it was not saved, so try again.`
        );
        return;
      }
      if (wasDone) {
        setHeldDoneTasks((prev) => {
          const next = { ...prev };
          delete next[task.id];
          return next;
        });
        setReleasedDoneTaskIds((prev) => {
          if (!prev.has(task.id)) return prev;
          const next = new Set(prev);
          next.delete(task.id);
          return next;
        });
        setNoticeTaskId(null);
        actionNotice.dismiss();
        return;
      }
      setReleasedDoneTaskIds((prev) => {
        if (!prev.has(task.id)) return prev;
        const next = new Set(prev);
        next.delete(task.id);
        return next;
      });
      let doneMessage = `Done: ${task.title}.`;
      // WO-83: a repeating chore queues its next due date when it is ticked off. The guard checks
      // both the current task list and this session's queued keys, so an uncheck/recheck cannot
      // make a second copy of the same next chore.
      const intervalDays = recurrenceDaysByTaskId[task.id] ?? 0;
      if (intervalDays > 0) {
        const nextDue = computeNextChoreDueIso(task.dueDateIso || todayIso, intervalDays);
        const queueKey = `${task.species.trim().toLowerCase()}::${task.title.trim().toLowerCase()}::${nextDue ?? ''}`;
        if (
          nextDue &&
          !queuedRepeatKeysRef.current.has(queueKey) &&
          shouldQueueNextChore({ title: task.title, dueDateIso: nextDue, completed: false }, tasks)
        ) {
          const nextTaskId = generateUuid();
          const zone = normalizeTaskZone(task.assigneeZone);
          queuedRepeatKeysRef.current.add(queueKey);
          const queued = await onSaveTask({
            id: nextTaskId,
            species: task.species,
            title: task.title,
            category: task.category,
            priority: task.priority,
            ...(task.startDateIso !== undefined ? { startDateIso: task.startDateIso } : {}),
            dueDateIso: nextDue,
            linkedAnimalId: task.linkedAnimalId,
            linkedAnimalName: task.linkedAnimalName,
            linkedBreedingId: task.linkedBreedingId,
            ...(zone ? { assigneeZone: zone } : {}),
            completed: false,
          }).catch(() => false);
          if (queued !== false) {
            setTaskRecurrenceDays(nextTaskId, intervalDays);
            setRecurrenceDaysByTaskId(readRecurringChoreDaysMap());
            doneMessage = `Done: ${task.title}. Next queued for ${formatReadableDate(nextDue)}, repeats every ${intervalDays}d.`;
          } else {
            queuedRepeatKeysRef.current.delete(queueKey);
          }
        }
      }
      setHeldDoneTasks((prev) => ({
        ...prev,
        [task.id]: { ...task, completed: true },
      }));
      setNoticeTaskId(task.id);
      actionNotice.showSuccess(localSaveNotice(doneMessage));
      // The tidy reminder is a repeating chore: finishing it schedules the next one four months
      // out. It never runs the tidy itself, so nothing is deleted without the keeper's agreement.
      // The rule lives in `src/domain/workspaceTidy.ts`; this tiny repeat is kept inline so the
      // Tasks chunk does not share a new chunk with the hub's Tidy panel (chunk budget).
      if (isTidyReminderTask(task)) {
        const species = speciesProfile.name;
        const hasOpen = tasks.some(
          (row) =>
            row.id !== task.id &&
            !row.completed &&
            isTidyReminderTask(row) &&
            row.species.trim().toLowerCase() === species.trim().toLowerCase()
        );
        if (!hasOpen) {
          void onSaveTask({
            species,
            title: TIDY_REMINDER_TITLE,
            category: 'Care',
            priority: 'Normal',
            startDateIso: '',
            dueDateIso: addFourCalendarMonths(todayIso),
            linkedAnimalId: '',
            linkedAnimalName: '',
            linkedBreedingId: '',
            completed: false,
          });
        }
      }
    } catch {
      // The store action reports its own persistence failure; this local notice names the row.
      setNoticeTaskId(task.id);
      actionNotice.showError(
        `Could not ${wasDone ? 'reopen' : 'mark'} "${task.title}"${wasDone ? '' : ' done'}; it was not saved, so try again.`
      );
    } finally {
      setBusyTaskId(null);
    }
  };

  const formAnimals = useMemo(() => {
    const linkedId = editingTaskRef.current?.linkedAnimalId;
    if (!linkedId || activeAnimals.some((animal) => animal.id === linkedId)) {
      return activeAnimals;
    }
    const linked = herdById.get(linkedId);
    return linked ? [...activeAnimals, linked] : activeAnimals;
  }, [activeAnimals, editingTaskId, herdById]);

  const closeTaskForm = () => {
    returnFocusAfterFormRef.current = editingTaskId
      ? { kind: 'edit', taskId: editingTaskId }
      : { kind: 'add' };
    setTaskTitleError(false);
    setEditingTaskId(null);
    editingTaskRef.current = null;
    setTaskRecurrenceDaysValue(0);
    setShowForm(false);
  };

  const startEditTask = (task: WorkspaceTask) => {
    setPendingDeleteId(null);
    setTaskTitleError(false);
    setEditingTaskId(task.id);
    editingTaskRef.current = task;
    setTaskTitle(task.title);
    setTaskCategory(task.category);
    setTaskPriority(task.priority);
    setTaskDueIso(task.dueDateIso || '');
    setTaskAnimalId(task.linkedAnimalId || '');
    setTaskZone(normalizeTaskZone(task.assigneeZone) ?? '');
    setTaskRecurrenceDaysValue(recurrenceDaysByTaskId[task.id] ?? 0);
    setShowForm(true);
  };

  const submitTaskForm = (event: React.FormEvent) => {
    event.preventDefault();
    const title = taskTitle.trim();
    if (!title) {
      setTaskTitleError(true);
      return;
    }
    const normalizedZone = normalizeTaskZone(taskZone);
    void submitLock.runLocked(async () => {
      const editingTask = editingTaskRef.current;
      const linked = taskAnimalId
        ? activeAnimals.find((animal) => animal.id === taskAnimalId) ?? herdById.get(taskAnimalId)
        : undefined;
      const recurrenceDays = taskRecurrenceDays > 0 ? taskRecurrenceDays : 0;
      // Give a new repeating chore its id up front so the sidecar map can be keyed by it.
      const newTaskId = !editingTask && recurrenceDays > 0 ? generateUuid() : undefined;
      const saved = await onSaveTask(
        editingTask
          ? {
              id: editingTask.id,
              _rev: editingTask._rev,
              species: editingTask.species,
              title,
              category: taskCategory,
              priority: taskPriority,
              ...(editingTask.startDateIso !== undefined
                ? { startDateIso: editingTask.startDateIso }
                : {}),
              dueDateIso: taskDueIso,
              linkedAnimalId: linked?.id || '',
              linkedAnimalName: linked?.name || '',
              linkedBreedingId: editingTask.linkedBreedingId,
              assigneeZone: normalizedZone,
              completed: editingTask.completed,
            }
          : {
              ...(newTaskId ? { id: newTaskId } : {}),
              species: speciesProfile.name,
              title,
              category: taskCategory,
              priority: taskPriority,
              dueDateIso: taskDueIso,
              linkedAnimalId: linked?.id || '',
              linkedAnimalName: linked?.name || '',
              linkedBreedingId: '',
              ...(normalizedZone ? { assigneeZone: normalizedZone } : {}),
              completed: false,
            }
      );
      if (saved !== false) {
        if (editingTask) {
          setTaskRecurrenceDays(editingTask.id, recurrenceDays > 0 ? recurrenceDays : null);
          setRecurrenceDaysByTaskId(readRecurringChoreDaysMap());
        } else if (newTaskId) {
          setTaskRecurrenceDays(newTaskId, recurrenceDays);
          setRecurrenceDaysByTaskId(readRecurringChoreDaysMap());
        }
        if (!editingTask) {
          setTaskTitle('');
          setTaskAnimalId('');
          setTaskZone('');
          resetTaskDueIso();
        }
        closeTaskForm();
        bringSavedTaskBannerIntoView(title);
      }
    });
  };

  return (
    <div className="space-y-5">
      <TasksHeaderSection
        speciesProfile={speciesProfile}
        openCount={openCount}
        doneCount={doneCount}
        onBackToHub={onBackToHub}
        onSaveTask={onSaveTask}
        inactiveLinkedOpenCount={inactiveLinkedOpenCount}
      />


      <TasksToolbar
        filter={filter}
        setFilter={setFilter}
        breedings={breedings}
        speciesProfile={speciesProfile}
        settings={settings}
        herdById={herdById}
        printableTasks={printableTasks}
        filterLabel={filterLabel}
        outdatedTasks={outdatedTasks}
        clearOverdueBusy={clearOverdueBusy}
        setClearOverdueConfirmOpen={setClearOverdueConfirmOpen}
        seasonalTriggerRef={seasonalTriggerRef}
        seasonalBusy={seasonalBusy}
        seasonalMenuOpen={seasonalMenuOpen}
        setSeasonalMenuOpen={setSeasonalMenuOpen}
        setSelectedPackId={setSelectedPackId}
        addTaskButtonRef={addTaskButtonRef}
        showForm={showForm}
        closeTaskForm={closeTaskForm}
        setEditingTaskId={setEditingTaskId}
        setTaskTitle={setTaskTitle}
        setTaskAnimalId={setTaskAnimalId}
        setTaskZone={setTaskZone}
        resetTaskDueIso={resetTaskDueIso}
        setShowForm={setShowForm}
      />

      <TaskZoneFilter
        distinctZones={distinctZones}
        zoneFilter={zoneFilter}
        setZoneFilter={setZoneFilter}
        hasUnassignedTasks={hasUnassignedTasks}
      />

      <SeasonalChecklistPanel
        seasonalMenuOpen={seasonalMenuOpen}
        visibleSeasonalPacks={visibleSeasonalPacks}
        selectedPackId={selectedPackId}
        setSelectedPackId={setSelectedPackId}
        seasonalBusy={seasonalBusy}
        selectedSeasonalPack={selectedSeasonalPack}
        seasonalPlan={seasonalPlan}
        speciesProfile={speciesProfile}
        confirmAddSeasonalPack={confirmAddSeasonalPack}
        seasonalCancelRef={seasonalCancelRef}
        seasonalTriggerRef={seasonalTriggerRef}
        setSeasonalMessage={setSeasonalMessage}
        seasonalMessage={seasonalMessage}
      />

      <OverdueTasksPanel
        snoozableOverdueTasks={snoozableOverdueTasks}
        tomorrowIso={tomorrowIso}
        tomorrowReadable={tomorrowReadable}
        pushOverdueTriggerRef={pushOverdueTriggerRef}
        pushOverdueConfirmOpen={pushOverdueConfirmOpen}
        setPushOverdueConfirmOpen={setPushOverdueConfirmOpen}
        pushOverdueBusy={pushOverdueBusy}
        pushAllOverdueToTomorrow={pushAllOverdueToTomorrow}
        pushOverdueCancelRef={pushOverdueCancelRef}
        returnFocusToPushTriggerRef={returnFocusToPushTriggerRef}
        pushOverdueMessage={pushOverdueMessage}
        clearOverdueConfirmOpen={clearOverdueConfirmOpen}
        setClearOverdueConfirmOpen={setClearOverdueConfirmOpen}
        outdatedTasks={outdatedTasks}
        clearOverdueBusy={clearOverdueBusy}
        clearOverdueTasks={clearOverdueTasks}
        clearOverdueMessage={clearOverdueMessage}
      />

      <TaskFormSection
        showForm={showForm}
        speciesProfile={speciesProfile}
        formAnimals={formAnimals}
        taskTitle={taskTitle}
        taskTitleError={taskTitleError}
        setTaskTitleError={setTaskTitleError}
        taskTitleInputRef={taskTitleInputRef}
        setTaskTitle={setTaskTitle}
        taskCategory={taskCategory}
        setTaskCategory={setTaskCategory}
        taskPriority={taskPriority}
        setTaskPriority={setTaskPriority}
        taskDueIso={taskDueIso}
        setTaskDueIso={setTaskDueIso}
        taskAnimalId={taskAnimalId}
        setTaskAnimalId={setTaskAnimalId}
        taskZone={taskZone}
        setTaskZone={setTaskZone}
        taskRecurrenceDays={taskRecurrenceDays}
        setTaskRecurrenceDays={setTaskRecurrenceDaysValue}
        distinctZones={distinctZones}
        submitTaskForm={submitTaskForm}
        isSubmitting={isSubmitting}
        closeTaskForm={closeTaskForm}
      />

      <TaskListPanel
        taskListRef={taskListRef}
        visible={visible}
        filter={filter}
        snapshot={snapshot}
        backupStatus={backupStatus}
        hydrateSnapshotForExport={hydrateSnapshotForExport}
        recordBackupExport={recordBackupExport}
        onSnoozeBackupReminder={onSnoozeBackupReminder}
        onOpenImportExportHub={onOpenImportExportHub}
        tasksVirtual={tasksVirtual}
        windowedTasks={windowedTasks}
        heldDoneTasks={heldDoneTasks}
        linkedStatusFor={linkedStatusFor}
        linkedBreedingLabelFor={linkedBreedingLabelFor}
        todayIso={todayIso}
        recurrenceDaysFor={(task) => recurrenceDaysByTaskId[task.id] ?? null}
        toggleTask={toggleTask}
        onOpenAnimal={onOpenAnimal}
        busyTaskId={busyTaskId}
        pushOverdueBusy={pushOverdueBusy}
        snoozeTask={snoozeTask}
        noticeTaskId={noticeTaskId}
        actionNotice={actionNotice}
        pendingDeleteId={pendingDeleteId}
        setPendingDeleteId={setPendingDeleteId}
        returnFocusTaskIdRef={returnFocusTaskIdRef}
        deletingTaskId={deletingTaskId}
        setDeletingTaskId={setDeletingTaskId}
        onDeleteTask={onDeleteTask}
        keepDeleteButtonRef={keepDeleteButtonRef}
        startEditTask={startEditTask}
        editTriggerRefs={editTriggerRefs}
        deleteTriggerRefs={deleteTriggerRefs}
      />
    </div>
  );
}
