/**
 * PART 1 — FOR HUMANS: Overdue task state, effects and handlers for the Tasks screen.
 * PART 2 — FOR AI / DEVELOPERS: Overdue task state, effects and handlers for the Tasks screen.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Overdue task state, effects and handlers for the Tasks screen.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { formatReadableDate, type WorkspaceTask } from '../../domain/models';
import { localSaveNotice } from '../../app/localSaveNotice';
import { selectOutdatedTasks } from '../../domain/taskMaster';
import { addLocalIsoDays, listOverdueTasks } from '../../domain/taskSnooze';
import { normalizeTaskZone } from '../../domain/taskZoneFilter';
import type { useActionNotice } from '@utils/useActionNotice';
import type { TasksScreenProps } from './shared';

export function useOverdueTaskActions(
  tasks: WorkspaceTask[],
  todayIso: string,
  onSaveTask: TasksScreenProps['onSaveTask'],
  onDeleteTask: TasksScreenProps['onDeleteTask'],
  onDeleteTasks: TasksScreenProps['onDeleteTasks'],
  busyTaskId: string | null,
  setBusyTaskId: Dispatch<SetStateAction<string | null>>,
  setNoticeTaskId: Dispatch<SetStateAction<string | null>>,
  actionNotice: ReturnType<typeof useActionNotice>,
  clearOverdueConfirmOpen: boolean,
  setClearOverdueConfirmOpen: Dispatch<SetStateAction<boolean>>,
  clearOverdueBusy: boolean,
  setClearOverdueBusy: Dispatch<SetStateAction<boolean>>,
  clearOverdueMessage: string,
  setClearOverdueMessage: Dispatch<SetStateAction<string>>,
) {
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
    const failMessage = `Could not move ${task.title}. Try again.`;
    setPushOverdueMessage('');
    try {
      const ok = await onSaveTask(toTaskDraftWithDue(task, nextDue));
      if (ok) {
        const readable = formatReadableDate(nextDue);
        const movedMessage = `Moved ${task.title} to ${readable}.`;
        actionNotice.showSuccess(localSaveNotice(movedMessage));
        setPushOverdueMessage(movedMessage);
      } else {
        actionNotice.showError(failMessage);
      }
    } catch {
      // The failure is shown to the user in this panel's error message.
      actionNotice.showError(failMessage);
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

  return [
    pushOverdueConfirmOpen, setPushOverdueConfirmOpen, pushOverdueBusy, pushOverdueMessage,
    pushOverdueCancelRef, pushOverdueTriggerRef, returnFocusToPushTriggerRef, outdatedTasks,
    snoozableOverdueTasks, tomorrowIso, tomorrowReadable, outdatedLabel,
    snoozeTask, pushAllOverdueToTomorrow, clearOverdueTasks,
  ] as const;
}
