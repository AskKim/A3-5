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
 */
import { useCallback, useMemo, type MutableRefObject } from 'react';
import {
  normalizeCalendarSyncSettings,
  todayDateIso,
  type WorkspaceSnapshot,
  type WorkspaceTask,
} from '../../domain/models';
import {
  buildIcsCalendarForTasks,
  buildTaskAppDeepLink,
  formatSystemTaskTitle,
} from '../../domain/calendarExport';
import type { PendingGoogleCalendarSync } from '../../domain/calendarExport';
import {
  diffEntityFieldsToOperations,
  type SyncOperation,
} from '../../domain/syncOutbox';
import { getEffectiveOnlineStatus } from '../../storage/storageProtection';
import {
  copyTextWithFallback,
  downloadTextFile,
  shareTextFileOrDownload,
} from '../../utils/webFileActions';
import type { GoogleCalendarOption } from '../../app/pedigreeCalendarClient';
import { deleteEntityRecord, saveEntityRecord, type EntityCrudPorts } from './entityCrudController';
import type { SliceCorePorts } from './slicePorts';

/** The task calls these actions need; the store's full `StorageAdapter` satisfies them. */
export interface TaskCalendarAdapterPort {
  saveTask(task: WorkspaceTask): Promise<void>;
  saveTasksBatch(tasks: WorkspaceTask[]): Promise<void>;
  deleteTask(taskId: string): Promise<void>;
}

export interface TaskCalendarActionsDeps extends SliceCorePorts {
  entityCrudPorts: EntityCrudPorts;
  adapterRef: MutableRefObject<TaskCalendarAdapterPort | null>;
  snapshot: WorkspaceSnapshot | null;
  pendingCalendarSync: PendingGoogleCalendarSync | null;
  setPendingCalendarSync: (pending: PendingGoogleCalendarSync | null) => void;
  setGoogleSyncBusy: (busy: boolean) => void;
  setGoogleAuthConnected: (connected: boolean) => void;
  setGoogleUserEmail: (email: string | null) => void;
  setGoogleCalendars: (calendars: GoogleCalendarOption[]) => void;
  setErrorMessage: (message: string | null) => void;
}

/** The app's own origin, embedded in .ICS events and copied task links. */
function appBaseUrl(): string {
  return typeof window !== 'undefined'
    ? `${window.location.origin}${window.location.pathname}`
    : '';
}

export async function saveTaskAction(
  deps: TaskCalendarActionsDeps,
  taskDraft: Omit<WorkspaceTask, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<boolean> {
  const { snapshot, setPendingCalendarSync, notify } = deps;
  const saved = await saveEntityRecord(
    deps.entityCrudPorts,
    {
      entityType: 'task',
      readRows: (snap) => snap?.tasks,
      build: (task, base) => ({ ...task, ...base, title: task.title.trim() }),
      persist: (task) => deps.adapterRef.current!.saveTask(task),
      describe: () => 'Chore saved.',
      failureLabel: () => 'save chore',
      afterSave: async ({ row: task, prev, snapshot: currentSnapshot }) => {
        if (prev || !task.dueDateIso) return undefined;
        const calConfig = normalizeCalendarSyncSettings(currentSnapshot?.settings.calendarSync);
        if (!calConfig.autoAddNewTasks || !calConfig.includeManualTasks) return undefined;
        const isOnline = getEffectiveOnlineStatus();
        if (calConfig.deliveryMode === 'google_calendar' && isOnline) {
          setPendingCalendarSync({
            tasks: [task],
            filenameHint: formatSystemTaskTitle(task, calConfig, currentSnapshot ?? undefined),
          });
          return 'Ready to add to Google Calendar.';
        }
        const ics = buildIcsCalendarForTasks(
          [task],
          calConfig,
          currentSnapshot?.settings.workspaceName,
          undefined,
          {
            animals: currentSnapshot?.animals,
            breedings: currentSnapshot?.breedings,
            speciesProfiles: currentSnapshot?.speciesProfiles,
            appBaseUrl: appBaseUrl(),
          }
        );
        if (!ics) return undefined;
        await downloadTextFile(ics.filename, ics.icsContent, 'text/calendar');
        return calConfig.deliveryMode === 'google_calendar' && !isOnline
          ? 'Offline — downloaded .ICS fallback.'
          : 'Exported to calendar (.ICS).';
      },
    },
    taskDraft
  );
  void snapshot;
  void notify;
  return saved !== null;
}

export function downloadOfflineIcsForTasksAction(
  deps: TaskCalendarActionsDeps,
  tasksToExport: WorkspaceTask[],
  filenameHint?: string,
  options?: { useExternalShare?: boolean; fallbackPrefix?: string }
): number {
  const { snapshot, notify, reportPersistenceFailure } = deps;
  if (!snapshot) return 0;
  const calConfig = normalizeCalendarSyncSettings(snapshot.settings.calendarSync);
  const ics = buildIcsCalendarForTasks(
    tasksToExport,
    calConfig,
    snapshot.settings.workspaceName,
    filenameHint,
    {
      animals: snapshot.animals,
      breedings: snapshot.breedings,
      speciesProfiles: snapshot.speciesProfiles,
      appBaseUrl: appBaseUrl(),
    }
  );
  if (!ics) {
    notify('Selected chore(s) have no due date to add to calendar.');
    return 0;
  }

  if (options?.useExternalShare) {
    void shareTextFileOrDownload({
      filename: ics.filename,
      content: ics.icsContent,
      mimeType: 'text/calendar',
      title: filenameHint || `${snapshot.settings.workspaceName} Chores`,
      text: 'Import chore into your calendar app',
    })
      .then((outcome) => {
        if (outcome === 'cancelled') {
          notify('Calendar share cancelled.');
          return;
        }
        notify(
          outcome === 'shared'
            ? `Opened external calendar handoff for ${ics.eventCount} event${
                ics.eventCount === 1 ? '' : 's'
              }.`
            : `Saved ${ics.eventCount} event${
                ics.eventCount === 1 ? '' : 's'
              } (.ICS) — open file to add to Outlook, Apple, or system calendar.`
        );
      })
      .catch((err) => {
        reportPersistenceFailure('share .ICS calendar file', err);
      });
    return ics.eventCount;
  }

  void downloadTextFile(ics.filename, ics.icsContent, 'text/calendar').catch((err) => {
    reportPersistenceFailure('download .ICS calendar file', err);
  });
  const prefix = options?.fallbackPrefix ? `${options.fallbackPrefix} ` : '';
  notify(
    `${prefix}Downloaded ${ics.eventCount} calendar event${
      ics.eventCount === 1 ? '' : 's'
    } (.ICS)${calConfig.alarmEnabled ? ' with alarm' : ''}.`
  );
  return ics.eventCount;
}

export function exportTasksToCalendarAction(
  deps: TaskCalendarActionsDeps,
  tasksToExport: WorkspaceTask[],
  filenameHint?: string
): number {
  const { snapshot, notify, setPendingCalendarSync } = deps;
  if (!snapshot) return 0;
  const dated = tasksToExport.filter((t) => /^\d{4}-\d{2}-\d{2}$/.test(t.dueDateIso || ''));
  if (dated.length === 0) {
    notify('Selected chore(s) have no due date to add to calendar.');
    return 0;
  }

  const calConfig = normalizeCalendarSyncSettings(snapshot.settings.calendarSync);
  const isOnline = getEffectiveOnlineStatus();

  if (calConfig.deliveryMode === 'google_calendar') {
    if (!isOnline) {
      return downloadOfflineIcsForTasksAction(deps, dated, filenameHint, {
        fallbackPrefix: 'Device is offline —',
      });
    }
    setPendingCalendarSync({ tasks: dated, filenameHint });
    return dated.length;
  }

  if (calConfig.deliveryMode === 'external_app_or_ics') {
    return downloadOfflineIcsForTasksAction(deps, dated, filenameHint, {
      useExternalShare: true,
    });
  }

  return downloadOfflineIcsForTasksAction(deps, dated, filenameHint);
}

export async function connectGoogleCalendarAction(deps: TaskCalendarActionsDeps): Promise<boolean> {
  deps.setGoogleSyncBusy(true);
  try {
    const { listWritableGoogleCalendars, signInGoogleCalendar } = await import(
      '../../app/pedigreeCalendarClient'
    );
    const { user, accessToken } = await signInGoogleCalendar();
    deps.setGoogleAuthConnected(true);
    deps.setGoogleUserEmail(user.email || user.displayName || 'Google Account');
    const cals = await listWritableGoogleCalendars(accessToken);
    deps.setGoogleCalendars(cals);
    deps.notify(`Connected Google Calendar${user.email ? ` (${user.email})` : ''}.`);
    return true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Google Calendar sign-in cancelled.';
    deps.setErrorMessage(`Could not connect Google Calendar: ${msg}`);
    return false;
  } finally {
    deps.setGoogleSyncBusy(false);
  }
}

export async function disconnectGoogleCalendarAction(
  deps: TaskCalendarActionsDeps
): Promise<void> {
  const { signOutGoogleCalendar } = await import('../../app/pedigreeCalendarClient');
  await signOutGoogleCalendar();
  deps.setGoogleAuthConnected(false);
  deps.setGoogleUserEmail(null);
  deps.setGoogleCalendars([]);
  deps.notify('Signed out of Google Calendar.');
}

export async function refreshGoogleCalendarsAction(
  deps: TaskCalendarActionsDeps
): Promise<void> {
  const { getGoogleCalendarAccessToken, listWritableGoogleCalendars } = await import(
    '../../app/pedigreeCalendarClient'
  );
  const token = getGoogleCalendarAccessToken();
  if (!token) {
    deps.setGoogleAuthConnected(false);
    return;
  }
  deps.setGoogleSyncBusy(true);
  try {
    const cals = await listWritableGoogleCalendars(token);
    deps.setGoogleCalendars(cals);
  } catch {
    deps.setGoogleAuthConnected(false);
  } finally {
    deps.setGoogleSyncBusy(false);
  }
}

export async function confirmGoogleCalendarSyncAction(
  deps: TaskCalendarActionsDeps
): Promise<void> {
  const { snapshot, pendingCalendarSync, setPendingCalendarSync, notify } = deps;
  if (!snapshot || !pendingCalendarSync) return;
  const { tasks: queuedTasks, filenameHint } = pendingCalendarSync;
  const calConfig = normalizeCalendarSyncSettings(snapshot.settings.calendarSync);
  const { getGoogleCalendarAccessToken, pushTasksToGoogleCalendar } = await import(
    '../../app/pedigreeCalendarClient'
  );
  const token = getGoogleCalendarAccessToken();
  const isOnline = getEffectiveOnlineStatus();

  if (!isOnline || !token) {
    setPendingCalendarSync(null);
    downloadOfflineIcsForTasksAction(deps, queuedTasks, filenameHint, {
      fallbackPrefix: !isOnline ? 'Device is offline —' : 'Google session unavailable —',
    });
    return;
  }

  deps.setGoogleSyncBusy(true);
  try {
    const result = await pushTasksToGoogleCalendar({
      accessToken: token,
      calendarId: calConfig.googleCalendarId || 'primary',
      tasks: queuedTasks,
      config: calConfig,
      workspaceName: snapshot.settings.workspaceName,
      context: {
        animals: snapshot.animals,
        breedings: snapshot.breedings,
        speciesProfiles: snapshot.speciesProfiles,
        appBaseUrl: appBaseUrl(),
      },
    });

    if (result.authExpired) {
      deps.setGoogleAuthConnected(false);
    }

    if (result.createdCount > 0 && result.failedCount === 0) {
      setPendingCalendarSync(null);
      notify(
        `Added ${result.createdCount} event${
          result.createdCount === 1 ? '' : 's'
        } to ${calConfig.googleCalendarName || 'Google Calendar'}.`
      );
      return;
    }

    // Automatic fallback to offline .ICS if Google Calendar couldn't save all events
    setPendingCalendarSync(null);
    downloadOfflineIcsForTasksAction(deps, queuedTasks, filenameHint, {
      fallbackPrefix:
        result.createdCount > 0
          ? `Added ${result.createdCount} to Google Calendar; saved offline .ICS fallback for remaining`
          : 'Could not reach Google Calendar —',
    });
  } catch {
    setPendingCalendarSync(null);
    downloadOfflineIcsForTasksAction(deps, queuedTasks, filenameHint, {
      fallbackPrefix: 'Could not reach Google Calendar —',
    });
  } finally {
    deps.setGoogleSyncBusy(false);
  }
}

export function fallbackPendingCalendarSyncToIcsAction(deps: TaskCalendarActionsDeps): void {
  if (!deps.pendingCalendarSync) return;
  const { tasks: queuedTasks, filenameHint } = deps.pendingCalendarSync;
  deps.setPendingCalendarSync(null);
  downloadOfflineIcsForTasksAction(deps, queuedTasks, filenameHint, {
    useExternalShare: true,
  });
}

export function cancelPendingCalendarSyncAction(deps: TaskCalendarActionsDeps): void {
  deps.setPendingCalendarSync(null);
}

export async function copyTaskAppLinkAction(
  deps: TaskCalendarActionsDeps,
  task: WorkspaceTask
): Promise<void> {
  const link = buildTaskAppDeepLink(appBaseUrl(), task);
  if (!link) return;
  const mode = await copyTextWithFallback(link);
  if (mode !== 'unsupported') {
    deps.notify('Copied direct app task link to clipboard.');
    return;
  }
  deps.notify(`App task link: ${link}`);
}

export async function toggleTaskCompletedAction(
  deps: TaskCalendarActionsDeps,
  task: WorkspaceTask
): Promise<boolean> {
  return deps.enqueueStoreMutation(async () => {
    const ts = deps.nowIsoUtc();
    const rev = deps.nextEntityRev(task.id, task._rev);
    const updated: WorkspaceTask = {
      ...task,
      completed: !task.completed,
      _rev: rev,
      updatedAt: ts,
    };
    try {
      await deps.adapterRef.current!.saveTask(updated);
      await deps.recordOutboxOps(
        diffEntityFieldsToOperations({
          entityType: 'task',
          previous: task,
          next: updated,
          deviceId: deps.deviceId,
          nextCounter: deps.allocateNextLogicalCounter,
          timestamp: ts,
          recordRev: rev,
        })
      );
      await deps.reloadFromAdapter();
      return true;
    } catch (err) {
      deps.reportPersistenceFailure('update task completion', err);
      return false;
    }
  });
}

export async function rescheduleTaskAction(
  deps: TaskCalendarActionsDeps,
  task: WorkspaceTask,
  nextDates: { startDateIso?: string; dueDateIso: string }
): Promise<boolean> {
  return deps.enqueueStoreMutation(async () => {
    const ts = deps.nowIsoUtc();
    const rev = deps.nextEntityRev(task.id, task._rev);
    const cleanStart = nextDates.startDateIso?.trim() || '';
    const updated: WorkspaceTask = {
      ...task,
      ...(cleanStart ? { startDateIso: cleanStart } : { startDateIso: '' }),
      dueDateIso: nextDates.dueDateIso.trim() || task.dueDateIso,
      _rev: rev,
      updatedAt: ts,
    };
    try {
      await deps.adapterRef.current!.saveTask(updated);
      await deps.recordOutboxOps(
        diffEntityFieldsToOperations({
          entityType: 'task',
          previous: task,
          next: updated,
          deviceId: deps.deviceId,
          nextCounter: deps.allocateNextLogicalCounter,
          timestamp: ts,
          recordRev: rev,
        })
      );
      await deps.reloadFromAdapter();
      return true;
    } catch (err) {
      deps.reportPersistenceFailure('reschedule chore', err);
      return false;
    }
  });
}

export async function applySmartTaskEscalationsAction(
  deps: TaskCalendarActionsDeps,
  tasksToEscalate?: WorkspaceTask[]
): Promise<number> {
  return deps.enqueueStoreMutation(async () => {
    const currentSnapshot = deps.snapshotRef.current ?? deps.snapshot;
    if (!currentSnapshot) return 0;
    const sourceTasks = tasksToEscalate ?? currentSnapshot.tasks;
    const ts = deps.nowIsoUtc();
    const { buildPriorityEscalationUpdates } = await import('../../domain/scheduler');
    const rawUpdates = buildPriorityEscalationUpdates(sourceTasks, todayDateIso(), ts);
    if (rawUpdates.length === 0) return 0;

    const prevById = new Map(currentSnapshot.tasks.map((t) => [t.id, t]));
    const revAligned: WorkspaceTask[] = [];
    const ops: SyncOperation[] = [];
    for (const u of rawUpdates) {
      const prev = prevById.get(u.id);
      const rev = deps.nextEntityRev(u.id, prev?._rev ?? u._rev);
      const nextTask: WorkspaceTask = { ...u, _rev: rev, updatedAt: ts };
      revAligned.push(nextTask);
      ops.push(
        ...diffEntityFieldsToOperations({
          entityType: 'task',
          previous: prev,
          next: nextTask,
          deviceId: deps.deviceId,
          nextCounter: deps.allocateNextLogicalCounter,
          timestamp: ts,
          recordRev: rev,
        })
      );
    }

    try {
      await deps.adapterRef.current!.saveTasksBatch(revAligned);
      await deps.recordOutboxOps(ops);
      await deps.reloadFromAdapter();
      deps.notify(
        `Escalated ${revAligned.length} time-critical chore${revAligned.length === 1 ? '' : 's'}.`
      );
      return revAligned.length;
    } catch (err) {
      deps.reportPersistenceFailure('escalate chores', err);
      return 0;
    }
  });
}

export async function deleteTaskAction(
  deps: TaskCalendarActionsDeps,
  id: string
): Promise<void> {
  return deleteEntityRecord(
    deps.entityCrudPorts,
    {
      entityType: 'task',
      readRows: (snap) => snap?.tasks,
      remove: (taskId) => deps.adapterRef.current!.deleteTask(taskId),
      failureLabel: 'delete task',
    },
    id
  );
}

export interface TaskCalendarActions {
  saveTask: (
    draft: Omit<WorkspaceTask, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<boolean>;
  downloadOfflineIcsForTasks: (
    tasks: WorkspaceTask[],
    filenameHint?: string,
    options?: { useExternalShare?: boolean; fallbackPrefix?: string }
  ) => number;
  exportTasksToCalendar: (tasks: WorkspaceTask[], filenameHint?: string) => number;
  connectGoogleCalendar: () => Promise<boolean>;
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
}

export function useTaskCalendarActions(deps: TaskCalendarActionsDeps): TaskCalendarActions {
  // One dependency per capability: the store builds this object from stable identities, so the
  // memo only recomputes when a capability (or the snapshot it reads) changes.
  const ports = useMemo<typeof deps>(() => deps, Object.values(deps));

  const saveTask = useCallback(
    (draft: Omit<WorkspaceTask, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) =>
      saveTaskAction(ports, draft),
    [ports]
  );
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
  const connectGoogleCalendar = useCallback(() => connectGoogleCalendarAction(ports), [ports]);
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

  return {
    saveTask,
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
  };
}
