/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: What the Tidy step removes and what it keeps, and the four-month chore that
 * reminds a keeper to run it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure rules for DB-TIDY-1. Tidy removes only old finished chores (completed more than 12 months
 * before the given day) and task reminder ids that no longer match a task. It never reads or
 * changes animals, breedings, care logs, photos, shows, feed, ledger or journal records. The
 * repeating reminder is an ordinary chore in the task list, due four calendar months out.
 */
import { isTaskOpen, type WorkspaceSnapshot, type WorkspaceTask } from './models';

export const TIDY_TASK_TITLE = 'Tidy app data';
export const TIDY_RETENTION_MONTHS = 12;
export const TIDY_REPEAT_MONTHS = 4;

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})/;

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

/** Adds calendar months to a `YYYY-MM-DD` day and clamps to the last day of the target month. */
export function addMonthsToIsoDate(isoDate: string, months: number): string {
  const match = ISO_DAY.exec(isoDate);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const totalMonths = year * 12 + monthIndex + months;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonth = ((totalMonths % 12) + 12) % 12;
  const clampedDay = Math.min(day, daysInMonth(nextYear, nextMonth));
  return `${String(nextYear).padStart(4, '0')}-${String(nextMonth + 1).padStart(2, '0')}-${String(
    clampedDay
  ).padStart(2, '0')}`;
}

/** The day a finished chore is dated by: its due day, else the day it was last changed. */
function completedTaskDay(task: WorkspaceTask): string {
  const due = ISO_DAY.exec(task.dueDateIso || '');
  if (due) return `${due[1]}-${due[2]}-${due[3]}`;
  const stamp = task.updatedAt || task.createdAt || '';
  const changed = ISO_DAY.exec(stamp);
  return changed ? `${changed[1]}-${changed[2]}-${changed[3]}` : '';
}

export interface TidyPlan {
  removeTaskIds: string[];
  removedTasks: WorkspaceTask[];
  removedCount: number;
  keptTaskCount: number;
  nextIgnoredTaskIds: string[];
  ignoredTaskIdsChanged: boolean;
  keepCounts: {
    animals: number;
    breedings: number;
    careLogs: number;
    photos: number;
  };
}

/**
 * Plans one tidy pass over a snapshot. Pure: the caller saves the task deletes and reminder patch.
 */
export function planWorkspaceTidy(
  snapshot: WorkspaceSnapshot,
  todayIso: string
): TidyPlan {
  const cutoff = addMonthsToIsoDate(todayIso, -TIDY_RETENTION_MONTHS);
  const tasks = snapshot.tasks ?? [];
  const removedTasks = tasks.filter((task) => {
    if (isTaskOpen(task)) return false;
    const day = completedTaskDay(task);
    return Boolean(day) && day < cutoff;
  });
  const removeSet = new Set(removedTasks.map((task) => task.id));
  const existingIds = new Set(tasks.map((task) => task.id));
  const currentIgnored = snapshot.settings?.ignoredTaskIds ?? [];
  const nextIgnoredTaskIds = currentIgnored.filter(
    (id) => existingIds.has(id) && !removeSet.has(id)
  );
  const ignoredTaskIdsChanged =
    nextIgnoredTaskIds.length !== currentIgnored.length ||
    nextIgnoredTaskIds.some((id, index) => id !== currentIgnored[index]);

  return {
    removeTaskIds: removedTasks.map((task) => task.id),
    removedTasks,
    removedCount: removedTasks.length,
    keptTaskCount: tasks.length - removedTasks.length,
    nextIgnoredTaskIds,
    ignoredTaskIdsChanged,
    keepCounts: {
      animals: snapshot.animals?.length ?? 0,
      breedings: snapshot.breedings?.length ?? 0,
      careLogs: snapshot.careLogs?.length ?? 0,
      photos: snapshot.animalPhotos?.length ?? 0,
    },
  };
}

/** True for the four-month tidy reminder chore. */
export function isTidyTask(task: Pick<WorkspaceTask, 'title'>): boolean {
  return task.title.trim().toLowerCase() === TIDY_TASK_TITLE.toLowerCase();
}

/** Builds the next four-month tidy chore for one species. */
export function buildTidyTaskDraft(
  species: string,
  todayIso: string
): Omit<WorkspaceTask, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    species,
    title: TIDY_TASK_TITLE,
    category: 'Care',
    priority: 'Normal',
    startDateIso: '',
    dueDateIso: addMonthsToIsoDate(todayIso, TIDY_REPEAT_MONTHS),
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
  };
}

/** Returns the next tidy chore only when no open tidy chore exists for that species. */
export function nextTidyTaskDraftIfMissing(
  tasks: readonly WorkspaceTask[],
  species: string,
  todayIso: string
): Omit<WorkspaceTask, 'id' | 'createdAt' | 'updatedAt'> | null {
  const cleanSpecies = species.trim().toLowerCase();
  const hasOpenTidy = tasks.some(
    (task) =>
      isTaskOpen(task) &&
      isTidyTask(task) &&
      task.species.trim().toLowerCase() === cleanSpecies
  );
  if (hasOpenTidy) return null;
  return buildTidyTaskDraft(species, todayIso);
}
