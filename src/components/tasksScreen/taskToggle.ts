/**
 * PART 1 — FOR HUMANS: Task completion handler for the Tasks screen.
 * PART 2 — FOR AI / DEVELOPERS: Task completion handler for the Tasks screen.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Task completion handler for the Tasks screen.
 */
import type { Dispatch, SetStateAction } from 'react';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { formatReadableDate, generateUuid, type WorkspaceTask } from '../../domain/models';
import {
  computeNextChoreDueIso,
  readRecurringChoreDaysMap,
  setTaskRecurrenceDays,
  shouldQueueNextChore,
} from '../../domain/recurringChore';
import { normalizeTaskZone } from '../../domain/taskZoneFilter';
import { localSaveNotice } from '../../app/localSaveNotice';
import type { useActionNotice } from '@utils/useActionNotice';
import { addFourCalendarMonths, isTidyReminderTask, TIDY_REMINDER_TITLE, type TasksScreenProps } from './shared';

export function createTaskToggle(
  tasks: WorkspaceTask[],
  todayIso: string,
  speciesProfile: ActiveSpeciesData['speciesProfile'],
  recurrenceDaysByTaskId: Record<string, number>,
  queuedRepeatKeysRef: { current: Set<string> },
  actionNotice: ReturnType<typeof useActionNotice>,
  onToggleTaskCompleted: TasksScreenProps['onToggleTaskCompleted'],
  onSaveTask: TasksScreenProps['onSaveTask'],
  setBusyTaskId: Dispatch<SetStateAction<string | null>>,
  setHeldDoneTasks: Dispatch<SetStateAction<Record<string, WorkspaceTask>>>,
  setReleasedDoneTaskIds: Dispatch<SetStateAction<Set<string>>>,
  setNoticeTaskId: Dispatch<SetStateAction<string | null>>,
  setRecurrenceDaysByTaskId: Dispatch<SetStateAction<Record<string, number>>>,
) {
  return async (task: WorkspaceTask) => {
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
    const failureMessage = `Could not ${wasDone ? 'reopen' : 'mark'} "${task.title}"${wasDone ? '' : ' done'}; it was not saved, so try again.`;
    try {
      const res = await onToggleTaskCompleted(liveTask ?? task);
      if (res === false) {
        setNoticeTaskId(task.id);
        actionNotice.showError(failureMessage);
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
      actionNotice.showError(failureMessage);
    } finally {
      setBusyTaskId(null);
    }
  };
}
