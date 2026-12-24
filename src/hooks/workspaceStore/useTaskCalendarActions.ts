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
 */

import { ADAPTER_NOT_READY_MESSAGE } from '../../domain/models/helpers';
import { useCallback, useMemo, type MutableRefObject } from 'react';
import {
  normalizeCalendarSyncSettings,
  todayDateIso,
  YMD_DATE,
  type WorkspaceSnapshot,
  type WorkspaceTask,
} from '../../domain/models';
import type { PendingGoogleCalendarSync } from '../../domain/calendarExport';
import {
  buildDiffEnvelope,
  createOutboxOperation,
  diffEntityFieldsToOperations,
  type SyncOperation,
} from '../../domain/syncOutbox';
import {
  getBrowserOnlineStatus,
  GOOGLE_CALENDAR_OFFLINE_MESSAGE,
} from '../../storage/storageProtection';
import { copyTextWithFallback } from '@utils/webFileActions';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import type { GoogleCalendarOption } from '../../app/pedigreeCalendarClient';
import { deleteEntityRecord, type EntityCrudPorts } from './entityCrudController';
import { downloadOfflineIcsForTasksAction } from './useBreedingAndTasks';
import { loadCalendarExport, loadPedigreeCalendarClient, runMutation, type SliceCorePorts } from './slicePorts';

/** The task calls these actions need; the store's full `StorageAdapter` satisfies them. */
interface TaskCalendarAdapterPort {
  saveTask(task: WorkspaceTask): Promise<void>;
  saveTasksBatch(tasks: WorkspaceTask[]): Promise<void>;
  deleteTask(taskId: string): Promise<void>;
  deleteTasksBatch(taskIds: string[]): Promise<void>;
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

async function exportTasksToCalendarAction(
  deps: TaskCalendarActionsDeps,
  tasksToExport: WorkspaceTask[],
  filenameHint?: string
): Promise<number> {
  const { snapshot, notify, setPendingCalendarSync } = deps;
  if (!snapshot) return 0;
  const dated = tasksToExport.filter((t) => YMD_DATE.test(t.dueDateIso || ''));
  if (dated.length === 0) {
    notify('Selected task(s) have no due date. Add a due date first.');
    return 0;
  }

  const calConfig = normalizeCalendarSyncSettings(snapshot.settings.calendarSync);
  const isOnline = getBrowserOnlineStatus();

  // A hidden calendar module has no modal to open, so a Google-mode export falls through to the
  // `.ICS` download instead of leaving a queued prompt nothing can show.
  if (calConfig.deliveryMode === 'google_calendar' && isAppRouteEnabled('ics-calendar')) {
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

/**
 * Connects Google Calendar without Firebase: either finishes an already-obtained token (a pasted
 * one, or one the redirect callback put in memory), or starts the PKCE redirect for the client this
 * build ships (or the one in settings, for a self-hosted build).
 *
 * A silent retry only happens on this click, and only when the tab already consented: asking Google
 * for a token with no UI means one press after an expired session instead of a second consent
 * screen. Nothing here runs on launch or on a reload, so the app stays offline-first — a device with
 * no connection never leaves the page.
 *
 * Returns `false` while the browser is leaving for Google's consent screen.
 */
const GOOGLE_OFFLINE_MESSAGE = 'No connection. Reconnect, then press Connect to try again.';
const GOOGLE_CALENDAR_UNREACHABLE_PREFIX = 'Could not reach Google Calendar —';

async function connectGoogleCalendarAction(
  deps: TaskCalendarActionsDeps,
  clientId?: string
): Promise<boolean> {
  deps.setGoogleSyncBusy(true);
  try {
    const {
      getCurrentGoogleCalendarUser,
      getGoogleCalendarAccessToken,
      listWritableGoogleCalendars,
      resolveGoogleCalendarClientId,
      shouldTrySilentGoogleCalendarAuth,
      startGoogleCalendarOAuthRedirect,
    } = await loadPedigreeCalendarClient();

    const accessToken = getGoogleCalendarAccessToken();
    if (!getBrowserOnlineStatus()) {
      deps.setErrorMessage(GOOGLE_OFFLINE_MESSAGE);
      return false;
    }
    if (!accessToken) {
      const cleanClientId = resolveGoogleCalendarClientId(clientId);
      if (!cleanClientId) {
        deps.setErrorMessage(
          'This build ships no Google OAuth Client ID. Enter one below (self-hosted builds), or paste an access token.'
        );
        return false;
      }
      await startGoogleCalendarOAuthRedirect(
        cleanClientId,
        shouldTrySilentGoogleCalendarAuth() ? { prompt: 'none' } : {}
      );
      return false;
    }

    const user = getCurrentGoogleCalendarUser();
    const cals = await listWritableGoogleCalendars(accessToken);
    deps.setGoogleAuthConnected(true);
    deps.setGoogleUserEmail(user?.email || user?.displayName || 'Google Account');
    deps.setGoogleCalendars(cals);
    deps.notify(`Connected Google Calendar${user?.email ? ` (${user.email})` : ''}.`);
    return true;
  } catch (err) {
    deps.setErrorMessage(
      err instanceof TypeError
        ? GOOGLE_OFFLINE_MESSAGE
        : String(err).includes('GOOGLE_AUTH_EXPIRED')
          ? 'The Google session expired; reconnect or paste a fresh access token.'
          : 'Could not connect to Google Calendar. Allow pop-ups for this app and check your connection, then try again.'
    );
    return false;
  } finally {
    deps.setGoogleSyncBusy(false);
  }
}

async function disconnectGoogleCalendarAction(
  deps: TaskCalendarActionsDeps
): Promise<void> {
  const { signOutGoogleCalendar } = await loadPedigreeCalendarClient();
  await signOutGoogleCalendar();
  deps.setGoogleAuthConnected(false);
  deps.setGoogleUserEmail(null);
  deps.setGoogleCalendars([]);
  deps.notify('Signed out of Google Calendar.');
}

async function refreshGoogleCalendarsAction(
  deps: TaskCalendarActionsDeps
): Promise<void> {
  const { getGoogleCalendarAccessToken, listWritableGoogleCalendars } = await loadPedigreeCalendarClient();
  if (!getBrowserOnlineStatus()) {
    deps.setErrorMessage(GOOGLE_CALENDAR_OFFLINE_MESSAGE);
    return;
  }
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
    // Absence is the answer: failed calendar list resets auth state to disconnected.
    deps.setGoogleAuthConnected(false);
  } finally {
    deps.setGoogleSyncBusy(false);
  }
}

async function confirmGoogleCalendarSyncAction(
  deps: TaskCalendarActionsDeps
): Promise<void> {
  const { snapshot, pendingCalendarSync, setPendingCalendarSync, notify } = deps;
  if (!snapshot || !pendingCalendarSync) return;
  const { tasks: queuedTasks, filenameHint } = pendingCalendarSync;
  const calConfig = normalizeCalendarSyncSettings(snapshot.settings.calendarSync);
  const { getGoogleCalendarAccessToken, pushTasksToGoogleCalendar } = await loadPedigreeCalendarClient();
  const token = getGoogleCalendarAccessToken();
  const isOnline = getBrowserOnlineStatus();

  if (!isOnline || !token) {
    setPendingCalendarSync(null);
    await downloadOfflineIcsForTasksAction(deps, queuedTasks, filenameHint, {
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
    await downloadOfflineIcsForTasksAction(deps, queuedTasks, filenameHint, {
      fallbackPrefix:
        result.createdCount > 0
          ? `Added ${result.createdCount} to Google Calendar; saved offline .ICS fallback for remaining`
          : GOOGLE_CALENDAR_UNREACHABLE_PREFIX,
    });
  } catch {
    // Fallback: failed Google Calendar sync drops back to offline ICS download.
    setPendingCalendarSync(null);
    await downloadOfflineIcsForTasksAction(deps, queuedTasks, filenameHint, {
      fallbackPrefix: GOOGLE_CALENDAR_UNREACHABLE_PREFIX,
    });
  } finally {
    deps.setGoogleSyncBusy(false);
  }
}

function fallbackPendingCalendarSyncToIcsAction(
  deps: TaskCalendarActionsDeps
): void | Promise<number> {
  if (!deps.pendingCalendarSync) return;
  const { tasks: queuedTasks, filenameHint } = deps.pendingCalendarSync;
  deps.setPendingCalendarSync(null);
  return downloadOfflineIcsForTasksAction(deps, queuedTasks, filenameHint, {
    useExternalShare: true,
  });
}

function cancelPendingCalendarSyncAction(deps: TaskCalendarActionsDeps): void {
  deps.setPendingCalendarSync(null);
}

async function copyTaskAppLinkAction(
  deps: TaskCalendarActionsDeps,
  task: WorkspaceTask
): Promise<void> {
  const base = appBaseUrl();
  const { buildTaskAppDeepLink } = await loadCalendarExport();
  const link = buildTaskAppDeepLink(base, task);
  if (!link) return;
  const mode = await copyTextWithFallback(link);
  if (mode !== 'unsupported') {
    deps.notify('Copied direct app task link to clipboard.');
    return;
  }
  deps.notify(`App task link: ${link}`);
}

async function toggleTaskCompletedAction(
  deps: TaskCalendarActionsDeps,
  task: WorkspaceTask
): Promise<boolean> {
  return runMutation(deps, async () => {
    const ts = deps.nowIsoUtc();
    const rev = deps.nextEntityRev(task.id, task._rev);
    const updated: WorkspaceTask = {
      ...task,
      completed: !task.completed,
      _rev: rev,
      updatedAt: ts,
    };
    try {
      await requireAdapter(deps.adapterRef).saveTask(updated);
      await deps.recordOutboxOps(
        diffEntityFieldsToOperations(
          buildDiffEnvelope(deps, 'task', task, updated, ts, rev)
        )
      );
      await deps.reloadFromAdapter();
      return true;
    } catch (err) {
      deps.reportPersistenceFailure('update task completion', err);
      return false;
    }
  });
}

async function rescheduleTaskAction(
  deps: TaskCalendarActionsDeps,
  task: WorkspaceTask,
  nextDates: { startDateIso?: string; dueDateIso: string }
): Promise<boolean> {
  return runMutation(deps, async () => {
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
      await requireAdapter(deps.adapterRef).saveTask(updated);
      await deps.recordOutboxOps(
        diffEntityFieldsToOperations(
          buildDiffEnvelope(deps, 'task', task, updated, ts, rev)
        )
      );
      await deps.reloadFromAdapter();
      return true;
    } catch (err) {
      deps.reportPersistenceFailure('reschedule task', err);
      return false;
    }
  });
}

async function applySmartTaskEscalationsAction(
  deps: TaskCalendarActionsDeps,
  tasksToEscalate?: WorkspaceTask[]
): Promise<number> {
  return runMutation(deps, async () => {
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
        ...diffEntityFieldsToOperations(
          buildDiffEnvelope(deps, 'task', prev, nextTask, ts, rev)
        )
      );
    }

    try {
      await requireAdapter(deps.adapterRef).saveTasksBatch(revAligned);
      await deps.recordOutboxOps(ops);
      await deps.reloadFromAdapter();
      deps.notify(
        `Escalated ${revAligned.length} time-critical task${revAligned.length === 1 ? '' : 's'}.`
      );
      return revAligned.length;
    } catch (err) {
      deps.reportPersistenceFailure('escalate tasks', err);
      return 0;
    }
  });
}

async function deleteTaskAction(
  deps: TaskCalendarActionsDeps,
  id: string
): Promise<void> {
  return deleteEntityRecord(
    deps.entityCrudPorts,
    {
      entityType: 'task',
      readRows: (snap) => snap?.tasks,
      remove: (taskId) => requireAdapter(deps.adapterRef).deleteTask(taskId),
      failureLabel: 'delete task',
    },
    id
  );
}

/**
 * Deletes many chores in one store write: one adapter batch, one outbox batch (one `__delete__`
 * op per chore) and one reload, so a long clear cannot race its own reloads or stop half-way.
 */
async function deleteTasksAction(
  deps: TaskCalendarActionsDeps,
  ids: string[]
): Promise<boolean> {
  const uniqueIds = [...new Set(ids)];
  if (uniqueIds.length === 0) return true;
  const ports = deps.entityCrudPorts;
  return ports.enqueueStoreMutation(async () => {
    const ts = ports.nowIsoUtc();
    const rows = ports.snapshotRef.current?.tasks ?? [];
    try {
      await requireAdapter(deps.adapterRef).deleteTasksBatch(uniqueIds);
      const ops = uniqueIds.map((id) => {
        const target = rows.find((row) => row.id === id);
        return createOutboxOperation({
          entityType: 'task',
          entityUuid: id,
          deviceId: ports.deviceId,
          logicalCounter: ports.allocateNextLogicalCounter(),
          fieldName: '__delete__',
          newValue: true,
          timestamp: ts,
          recordRev: ports.nextEntityRev(id, target?._rev),
        });
      });
      await ports.recordOutboxOps(ops);
      await ports.reloadFromAdapter();
      return true;
    } catch (err) {
      // The banner names the failed delete; the false result lets the caller avoid a success line.
      ports.reportPersistenceFailure('delete tasks', err);
      return false;
    }
  });
}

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

function requireAdapter<T>(ref: { current: T | null }): T {
  const adapter = ref.current;
  if (!adapter) throw new Error(ADAPTER_NOT_READY_MESSAGE);
  return adapter;
}
