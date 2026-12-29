/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The add and edit task form and the save-failure notice under it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved out of `TasksScreen.tsx` unchanged; presentational, driven by the screen's state and handlers.
 */
import type { Dispatch, FormEvent, RefObject, SetStateAction } from 'react';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { Animal, TaskCategory, TaskPriority } from '../../domain/models';
import { NewTaskForm } from '../speciesDashboard/NewTaskForm';
import { SaveFailureNotice } from '../SaveFailureNotice';
interface TaskFormSectionProps {
  showForm: boolean;
  speciesProfile: ActiveSpeciesData['speciesProfile'];
  formAnimals: Animal[];
  taskTitle: string;
  taskTitleError: boolean;
  setTaskTitleError: Dispatch<SetStateAction<boolean>>;
  taskTitleInputRef: RefObject<HTMLInputElement | null>;
  setTaskTitle: Dispatch<SetStateAction<string>>;
  taskCategory: TaskCategory;
  setTaskCategory: Dispatch<SetStateAction<TaskCategory>>;
  taskPriority: TaskPriority;
  setTaskPriority: Dispatch<SetStateAction<TaskPriority>>;
  taskDueIso: string;
  setTaskDueIso: Dispatch<SetStateAction<string>>;
  taskAnimalId: string;
  setTaskAnimalId: Dispatch<SetStateAction<string>>;
  taskZone: string;
  setTaskZone: Dispatch<SetStateAction<string>>;
  taskRecurrenceDays?: number;
  setTaskRecurrenceDays?: (days: number) => void;
  distinctZones: string[];
  submitTaskForm: (event: FormEvent) => void;
  isSubmitting: boolean;
  closeTaskForm: () => void;
}

export function TaskFormSection({
  showForm,
  speciesProfile,
  formAnimals,
  taskTitle,
  taskTitleError,
  setTaskTitleError,
  taskTitleInputRef,
  setTaskTitle,
  taskCategory,
  setTaskCategory,
  taskPriority,
  setTaskPriority,
  taskDueIso,
  setTaskDueIso,
  taskAnimalId,
  setTaskAnimalId,
  taskZone,
  setTaskZone,
  taskRecurrenceDays,
  setTaskRecurrenceDays,
  distinctZones,
  submitTaskForm,
  isSubmitting,
  closeTaskForm,
}: TaskFormSectionProps) {
  return (
    <>
    {showForm && (
      <NewTaskForm
        speciesProfile={speciesProfile}
        activeAnimals={formAnimals}
        taskTitle={taskTitle}
        err={[taskTitleError, setTaskTitleError]}
        titleInputRef={taskTitleInputRef}
        setTaskTitle={setTaskTitle}
        taskCategory={taskCategory}
        setTaskCategory={setTaskCategory}
        taskPriority={taskPriority}
        setTaskPriority={setTaskPriority}
        taskDueIso={taskDueIso}
        setTaskDueIso={setTaskDueIso}
        taskAnimalId={taskAnimalId}
        setTaskAnimalId={setTaskAnimalId}
        assigneeZone={taskZone}
        setAssigneeZone={setTaskZone}
        taskRecurrenceDays={taskRecurrenceDays}
        setTaskRecurrenceDays={setTaskRecurrenceDays}
        zoneSuggestions={distinctZones}
        submitTask={submitTaskForm}
        isSubmitting={isSubmitting}
        onCancel={closeTaskForm}
      />
    )}

    <SaveFailureNotice scope="tasks" />
    </>
  );
}
