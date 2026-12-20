/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Add Chore" form that opens under the task board — title, due date,
 * category, priority and the optional animal link — in its own file.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted verbatim from `SpeciesDashboardScreen` (IMP-4xx). It is presentational on purpose: the
 * field state still lives in the screen, so opening, cancelling and reopening the form keeps the
 * category and priority a breeder last picked. Every prop name mirrors the variable the JSX used, so
 * the markup is byte-for-byte the panel that used to sit inline.
 */
import type { FormEvent, Dispatch, SetStateAction, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import {
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  type Animal,
  type SpeciesProfile,
  type TaskCategory,
  type TaskPriority,
} from '../../domain/models';

export interface NewTaskFormProps {
  speciesProfile: SpeciesProfile;
  activeAnimals: Animal[];
  taskTitle: string;
  setTaskTitle: Dispatch<SetStateAction<string>>;
  taskCategory: TaskCategory;
  setTaskCategory: Dispatch<SetStateAction<TaskCategory>>;
  taskPriority: TaskPriority;
  setTaskPriority: Dispatch<SetStateAction<TaskPriority>>;
  taskDueIso: string;
  setTaskDueIso: Dispatch<SetStateAction<string>>;
  taskAnimalId: string;
  setTaskAnimalId: Dispatch<SetStateAction<string>>;
  submitTask: (event: FormEvent) => void;
  isSubmitting: boolean;
  onCancel: () => void;
}

function TaskField({ t, children }: { t: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="block text-[11px] font-medium text-[var(--workspace-muted)]">{t}</span>
      {children}
    </label>
  );
}

export function NewTaskForm({
  speciesProfile,
  activeAnimals,
  taskTitle,
  setTaskTitle,
  taskCategory,
  setTaskCategory,
  taskPriority,
  setTaskPriority,
  taskDueIso,
  setTaskDueIso,
  taskAnimalId,
  setTaskAnimalId,
  submitTask,
  isSubmitting,
  onCancel,
}: NewTaskFormProps) {
  return (
                    <form
                      onSubmit={submitTask}
                      className="border-t border-b border-[var(--workspace-border)] py-4 space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <TaskField t="Task">
                          <input
                            type="text"
                            required
                            aria-label="Task title"
                            placeholder={`e.g. Check water line or ${speciesProfile.femaleLabel.toLowerCase()} condition`}
                            value={taskTitle}
                            onChange={(e) => setTaskTitle(e.target.value)}
                            className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                          />
                        </TaskField>
                        <TaskField t="Due date">
                          <input
                            type="date"
                            aria-label="Task due date"
                            value={taskDueIso}
                            onChange={(e) => setTaskDueIso(e.target.value)}
                            className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono"
                          />
                        </TaskField>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <TaskField t="Category">
                          <select
                            aria-label="Task category"
                            value={taskCategory}
                            onChange={(e) => setTaskCategory(e.target.value as TaskCategory)}
                            className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                          >
                            {TASK_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </TaskField>
                        <TaskField t="Priority">
                          <select
                            aria-label="Task priority"
                            value={taskPriority}
                            onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                            className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                          >
                            {TASK_PRIORITIES.map((p) => (
                              <option key={p} value={p}>
                                {p} Priority
                              </option>
                            ))}
                          </select>
                        </TaskField>
                        <TaskField t="Linked animal">
                          <select
                            aria-label="Linked animal"
                            value={taskAnimalId}
                            onChange={(e) => setTaskAnimalId(e.target.value)}
                            className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                          >
                            <option value="">No linked animal</option>
                            {activeAnimals.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.name} ({a.tattoo})
                              </option>
                            ))}
                          </select>
                        </TaskField>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => onCancel()}
                          className="min-h-[36px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] text-xs disabled:opacity-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          aria-busy={isSubmitting}
                          className="min-h-[36px] px-4 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-65"
                        >
                          {isSubmitting && (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          )}
                          {isSubmitting ? 'Saving...' : 'Save Task'}
                        </button>
                      </div>
                    </form>
  );
}
