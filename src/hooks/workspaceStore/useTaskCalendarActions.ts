/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Saving, ticking off, rescheduling and deleting chores, and sending them to a
 * calendar — either a downloaded .ICS file or Google Calendar.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Task writes plus calendar export and Google Calendar sync, extracted from `useWorkspaceStore`
 * as a sub-hook (Q7 slices: tasks, then calendar export / Google sync).
 *
 * Every write here bumps the revision, writes the adapter, records the field diff and reloads. The
 * calendar surface is a delivery choice, not a second copy of the chores: the store keeps the Google
 * session state and the queued `PendingGoogleCalendarSync`, and this slice only reads the snapshot to
 * build the events it hands to the .ICS builder or the Google client.
 *
 * The .ICS download itself has one implementation, `downloadOfflineIcsForTasksAction` in
 * `useBreedingAndTasks.ts`: the calendar routes and the task lists share it, so the offline message,
 * the share-sheet fallback and the alarm note cannot drift apart between them.
 *
 * The type and action bodies live in `taskCalendarActionDeps.ts`, `taskCalendarUnits.ts` and
 * `taskCalendarUnits.ts`.
 */

import { useCallback, useMemo } from 'react';
import type { WorkspaceTask } from '../../domain/models';
import type { TaskCalendarActionsDeps } from './taskCalendarActionDeps';
import { downloadOfflineIcsForTasksAction } from './useBreedingAndTasks';
import {
  cancelPendingCalendarSyncAction,
  confirmGoogleCalendarSyncAction,
  connectGoogleCalendarAction,
  copyTaskAppLinkAction,
  disconnectGoogleCalendarAction,
  exportTasksToCalendarAction,
  fallbackPendingCalendarSyncToIcsAction,
  refreshGoogleCalendarsAction,
} from './taskCalendarUnits';
import {
  applySmartTaskEscalationsAction,
  deleteTaskAction,
  deleteTasksAction,
  rescheduleTaskAction,
  toggleTaskCompletedAction,
} from './taskCalendarUnits';

export type { TaskCalendarActionsDeps } from './taskCalendarActionDeps';

interface TaskCalendarActions {
  downloadOfflineIcsForTasks: (
    tasks: WorkspaceTask[],
    filenameHint?: string,
    options?: { useExternalShare?: boolean; fallbackPrefix?: string }
  ) => Promise<number>;
  exportTasksToCalendar: (tasks: WorkspaceTask[], filenameHint?: string) => Promise<number>;
  connectGoogleCalendar: (clientId?: string) => Promise<boolean>;
  disconnectGoogleCalendar: () => Promise<void>;
  refreshGoogleCalendars: () => Promise<void>;
  confirmGoogleCalendarSync: () => Promise<void>;
  fallbackPendingCalendarSyncToIcs: () => void;
  cancelPendingCalendarSync: () => void;
  copyTaskAppLink: (task: WorkspaceTask) => Promise<void>;
  toggleTaskCompleted: (task: WorkspaceTask) => Promise<boolean>;
  rescheduleTask: (
    task: WorkspaceTask,
    nextDates: { startDateIso?: string; dueDateIso: string }
  ) => Promise<boolean>;
  applySmartTaskEscalations: (tasks?: WorkspaceTask[]) => Promise<number>;
  deleteTask: (id: string) => Promise<void>;
  /** True when the batch write finished; false when it failed and the banner reported it. */
  deleteTasks: (ids: string[]) => Promise<boolean>;
}

export function useTaskCalendarActions(deps: TaskCalendarActionsDeps): TaskCalendarActions {
  // One dependency per capability: the store builds this object from stable identities, so the
  // memo only recomputes when a capability (or the snapshot it reads) changes.
  const ports = useMemo<typeof deps>(() => deps, Object.values(deps));

  const downloadOfflineIcsForTasks = useCallback(
    (
      tasks: WorkspaceTask[],
      filenameHint?: string,
      options?: { useExternalShare?: boolean; fallbackPrefix?: string }
    ) => downloadOfflineIcsForTasksAction(ports, tasks, filenameHint, options),
    [ports]
  );
  const exportTasksToCalendar = useCallback(
    (tasks: WorkspaceTask[], filenameHint?: string) =>
      exportTasksToCalendarAction(ports, tasks, filenameHint),
    [ports]
  );
  const connectGoogleCalendar = useCallback(
    (clientId?: string) => connectGoogleCalendarAction(ports, clientId),
    [ports]
  );
  const disconnectGoogleCalendar = useCallback(
    () => disconnectGoogleCalendarAction(ports),
    [ports]
  );
  const refreshGoogleCalendars = useCallback(() => refreshGoogleCalendarsAction(ports), [ports]);
  const confirmGoogleCalendarSync = useCallback(
    () => confirmGoogleCalendarSyncAction(ports),
    [ports]
  );
  const fallbackPendingCalendarSyncToIcs = useCallback(
    () => fallbackPendingCalendarSyncToIcsAction(ports),
    [ports]
  );
  const cancelPendingCalendarSync = useCallback(
    () => cancelPendingCalendarSyncAction(ports),
    [ports]
  );
  const copyTaskAppLink = useCallback(
    (task: WorkspaceTask) => copyTaskAppLinkAction(ports, task),
    [ports]
  );
  const toggleTaskCompleted = useCallback(
    (task: WorkspaceTask) => toggleTaskCompletedAction(ports, task),
    [ports]
  );
  const rescheduleTask = useCallback(
    (task: WorkspaceTask, nextDates: { startDateIso?: string; dueDateIso: string }) =>
      rescheduleTaskAction(ports, task, nextDates),
    [ports]
  );
  const applySmartTaskEscalations = useCallback(
    (tasks?: WorkspaceTask[]) => applySmartTaskEscalationsAction(ports, tasks),
    [ports]
  );
  const deleteTask = useCallback((id: string) => deleteTaskAction(ports, id), [ports]);
  const deleteTasks = useCallback(
    (ids: string[]) => deleteTasksAction(ports, ids),
    [ports]
  );

  return {
    downloadOfflineIcsForTasks,
    exportTasksToCalendar,
    connectGoogleCalendar,
    disconnectGoogleCalendar,
    refreshGoogleCalendars,
    confirmGoogleCalendarSync,
    fallbackPendingCalendarSyncToIcs,
    cancelPendingCalendarSync,
    copyTaskAppLink,
    toggleTaskCompleted,
    rescheduleTask,
    applySmartTaskEscalations,
    deleteTask,
    deleteTasks,
  };
}
