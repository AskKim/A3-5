/**
 * PART 1 — FOR HUMANS: Add/edit task form handlers for the Tasks screen.
 * PART 2 — FOR AI / DEVELOPERS: Add/edit task form handlers for the Tasks screen.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Add/edit task form handlers for the Tasks screen.
 */
import type { Dispatch, FormEvent, SetStateAction } from 'react';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { generateUuid, type TaskCategory, type TaskPriority, type WorkspaceTask } from '../../domain/models';
import { readRecurringChoreDaysMap, setTaskRecurrenceDays } from '../../domain/recurringChore';
import { normalizeTaskZone } from '../../domain/taskZoneFilter';
import type { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { bringSavedTaskBannerIntoView, type TasksScreenProps } from './shared';

export function createTaskFormActions(
  editingTaskId: string | null,
  returnFocusAfterFormRef: { current: { kind: 'edit'; taskId: string } | { kind: 'add' } | null },
  setTaskTitleError: Dispatch<SetStateAction<boolean>>,
  setEditingTaskId: Dispatch<SetStateAction<string | null>>,
  editingTaskRef: { current: WorkspaceTask | null },
  setTaskRecurrenceDaysValue: Dispatch<SetStateAction<number>>,
  setShowForm: Dispatch<SetStateAction<boolean>>,
  setPendingDeleteId: Dispatch<SetStateAction<string | null>>,
  setTaskTitle: Dispatch<SetStateAction<string>>,
  setTaskCategory: Dispatch<SetStateAction<TaskCategory>>,
  setTaskPriority: Dispatch<SetStateAction<TaskPriority>>,
  setTaskDueIso: Dispatch<SetStateAction<string>>,
  setTaskAnimalId: Dispatch<SetStateAction<string>>,
  setTaskZone: Dispatch<SetStateAction<string>>,
  recurrenceDaysByTaskId: Record<string, number>,
  taskTitle: string,
  taskZone: string,
  taskCategory: TaskCategory,
  taskPriority: TaskPriority,
  taskDueIso: string,
  taskAnimalId: string,
  taskRecurrenceDays: number,
  submitLock: ReturnType<typeof useAsyncSubmitLock>,
  activeAnimals: ActiveSpeciesData['activeAnimals'],
  herdById: ActiveSpeciesData['herdById'],
  speciesProfile: ActiveSpeciesData['speciesProfile'],
  onSaveTask: TasksScreenProps['onSaveTask'],
  setRecurrenceDaysByTaskId: Dispatch<SetStateAction<Record<string, number>>>,
  resetTaskDueIso: () => void,
) {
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
  return [closeTaskForm, startEditTask, submitTaskForm] as const;
}
