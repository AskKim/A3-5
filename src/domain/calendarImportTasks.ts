/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Works out the chores a calendar breeding implies — the due-date check,
 * palpation, kindling and weaning — and which of them the keeper already has, so the review can say
 * "linked, not added" instead of writing the same chore twice.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The chore plan behind the calendar review.
 *
 * The chores come from `generateCascadedTasksForBreeding`, the same generator the Breeding page uses
 * when a keeper logs a pairing by hand, so the preset milestones and the species' gestation days are
 * the ones the app already trusts. Nothing here invents a date.
 *
 * The no-duplication rule is `findCoveringTask`: a chore already on that animal and that day covers
 * the implied one. The plan splits the implied chores into `create` and `linked`, and the store's
 * cascade applies the same rule when the import writes, so the review's promise and the write agree.
 */
import type { BreedingRecord, SpeciesProfile, WorkspaceTask } from './models';
import { findCoveringTask, generateCascadedTasksForBreeding } from './taskMaster';

/** A chore the keeper already has, which the row links to instead of adding a second. */
export interface CalendarImportLinkedTask {
  title: string;
  dueDateIso: string;
  existingId: string;
}

export interface CalendarImportTaskPlan {
  /** Chores the import will add. */
  create: WorkspaceTask[];
  /** Chores already on that animal and that day. */
  linked: CalendarImportLinkedTask[];
}

export { selectOutdatedTasks } from './taskMaster';

/** Splits the chores a breeding implies into the ones to add and the ones already there. */
export function planCalendarImportTasks(params: {
  breeding: BreedingRecord;
  speciesProfile: SpeciesProfile;
  existingTasks: WorkspaceTask[];
}): CalendarImportTaskPlan {
  const implied = generateCascadedTasksForBreeding(params.breeding, params.speciesProfile);
  const plan: CalendarImportTaskPlan = { create: [], linked: [] };
  for (const task of implied) {
    const cover = findCoveringTask(task, params.existingTasks);
    if (cover) {
      plan.linked.push({ title: task.title, dueDateIso: task.dueDateIso, existingId: cover.id });
      continue;
    }
    plan.create.push(task);
  }
  return plan;
}
