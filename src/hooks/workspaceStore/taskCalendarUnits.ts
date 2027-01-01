/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Ticking off, rescheduling, escalating and deleting chores — each a single task write with its outbox diff.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The task write actions, split out of `useTaskCalendarActions.ts`. Every write bumps the revision,
 * writes the adapter, records the field diff and reloads; the batch delete uses one adapter batch,
 * one outbox batch and one reload.
 */
import { requireAdapter } from '../../domain/models/helpers';
import { todayDateIso, type WorkspaceTask, normalizeCalendarSyncSettings, YMD_DATE } from '../../domain/models';
import { buildDiffEnvelope, createOutboxOperation, diffEntityFieldsToOperations, isStaleRecord, STALE_RECORD_SAVE_NOTICE, type SyncOperation } from '../../domain/syncOutbox';
import { runMutation, loadCalendarExport, loadPedigreeCalendarClient } from './slicePorts';
import { deleteEntityRecord } from './entityCrudController';
import type { TaskCalendarActionsDeps } from './taskCalendarActionDeps';
import {
  getBrowserOnlineStatus,
  getEffectiveOnlineStatus,
  GOOGLE_CALENDAR_OFFLINE_MESSAGE,
} from '../../storage/storageProtection';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { downloadOfflineIcsForTasksAction } from './useBreedingAndTasks';

export async function toggleTaskCompletedAction(
  deps: TaskCalendarActionsDeps,
  task: WorkspaceTask
): Promise<boolean> {
  return runMutation(deps, async () => {
    const current = (deps.snapshotRef.current ?? deps.snapshot)?.tasks.find(
      (row) => row.id === task.id
    );
    if (!current || isStaleRecord(current, task._rev)) {
      deps.notify(STALE_RECORD_SAVE_NOTICE);
      return false;
    }
    const ts = deps.nowIsoUtc();
    const rev = deps.nextEntityRev(current.id, current._rev);
    const updated: WorkspaceTask = {
      ...current,
      completed: !current.completed,
      _rev: rev,
      updatedAt: ts,
    };
    try {
      await requireAdapter(deps.adapterRef).saveTask(updated);
      await deps.recordOutboxOps(
        diffEntityFieldsToOperations(
          buildDiffEnvelope(deps, 'task', current, updated, ts, rev)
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

export async function rescheduleTaskAction(
  deps: TaskCalendarActionsDeps,
  task: WorkspaceTask,
  nextDates: { startDateIso?: string; dueDateIso: string }
): Promise<boolean> {
  return runMutation(deps, async () => {
    const current = (deps.snapshotRef.current ?? deps.snapshot)?.tasks.find(
      (row) => row.id === task.id
    );
    if (!current || isStaleRecord(current, task._rev)) {
      deps.notify(STALE_RECORD_SAVE_NOTICE);
      return false;
    }
    const ts = deps.nowIsoUtc();
    const rev = deps.nextEntityRev(current.id, current._rev);
    const cleanStart = nextDates.startDateIso?.trim() || '';
    const updated: WorkspaceTask = {
      ...current,
      ...(cleanStart ? { startDateIso: cleanStart } : { startDateIso: '' }),
      dueDateIso: nextDates.dueDateIso.trim() || current.dueDateIso,
      _rev: rev,
      updatedAt: ts,
    };
    try {
      await requireAdapter(deps.adapterRef).saveTask(updated);
      await deps.recordOutboxOps(
        diffEntityFieldsToOperations(
          buildDiffEnvelope(deps, 'task', current, updated, ts, rev)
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

export async function applySmartTaskEscalationsAction(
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

export async function deleteTaskAction(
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
export async function deleteTasksAction(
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

/** The app's own origin, embedded in .ICS events and copied task links. */
function appBaseUrl(): string {
  return typeof window !== 'undefined'
    ? `${window.location.origin}${window.location.pathname}`
    : '';
}

export async function exportTasksToCalendarAction(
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
  const browserOnline = getBrowserOnlineStatus();
  const isOnline = getEffectiveOnlineStatus();

  // A hidden calendar module has no modal to open, so a Google-mode export falls through to the
  // `.ICS` download instead of leaving a queued prompt nothing can show.
  if (calConfig.deliveryMode === 'google_calendar' && isAppRouteEnabled('ics-calendar')) {
    if (!isOnline) {
      const blockedBySwitch = browserOnline;
      if (blockedBySwitch) {
        deps.setErrorMessage(GOOGLE_CALENDAR_OFFLINE_MESSAGE);
      }
      return downloadOfflineIcsForTasksAction(deps, dated, filenameHint, {
        fallbackPrefix: blockedBySwitch ? GOOGLE_CALENDAR_OFFLINE_MESSAGE : 'Device is offline —',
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

export async function connectGoogleCalendarAction(
  deps: TaskCalendarActionsDeps,
  clientId?: string
): Promise<boolean> {
  const { setErrorMessage, setGoogleSyncBusy } = deps;
  setGoogleSyncBusy(true);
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
    const browserOnline = getBrowserOnlineStatus();
    if (!getEffectiveOnlineStatus()) {
      setErrorMessage(browserOnline ? GOOGLE_CALENDAR_OFFLINE_MESSAGE : GOOGLE_OFFLINE_MESSAGE);
      return false;
    }
    if (!accessToken) {
      const cleanClientId = resolveGoogleCalendarClientId(clientId);
      if (!cleanClientId) {
        setErrorMessage(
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
    setErrorMessage(
      err instanceof TypeError
        ? GOOGLE_OFFLINE_MESSAGE
        : String(err).includes('GOOGLE_AUTH_EXPIRED')
          ? 'The Google session expired; reconnect or paste a fresh access token.'
          : /blocks sign-in memory/.test(String(err))
            ? String(err)
            : 'Could not connect to Google Calendar. Allow pop-ups for this app and check your connection, then try again.'
    );
    return false;
  } finally {
    setGoogleSyncBusy(false);
  }
}

export async function disconnectGoogleCalendarAction(
  deps: TaskCalendarActionsDeps
): Promise<void> {
  const { signOutGoogleCalendar } = await loadPedigreeCalendarClient();
  await signOutGoogleCalendar();
  deps.setGoogleAuthConnected(false);
  deps.setGoogleUserEmail(null);
  deps.setGoogleCalendars([]);
  deps.notify('Signed out of Google Calendar.');
}

export async function refreshGoogleCalendarsAction(
  deps: TaskCalendarActionsDeps
): Promise<void> {
  const { setGoogleAuthConnected, setGoogleSyncBusy } = deps;
  const { getGoogleCalendarAccessToken, listWritableGoogleCalendars } = await loadPedigreeCalendarClient();
  if (!getEffectiveOnlineStatus()) {
    deps.setErrorMessage(GOOGLE_CALENDAR_OFFLINE_MESSAGE);
    return;
  }
  const token = getGoogleCalendarAccessToken();
  if (!token) {
    setGoogleAuthConnected(false);
    return;
  }
  setGoogleSyncBusy(true);
  try {
    const cals = await listWritableGoogleCalendars(token);
    deps.setGoogleCalendars(cals);
  } catch {
    // Absence is the answer: failed calendar list resets auth state to disconnected.
    setGoogleAuthConnected(false);
  } finally {
    setGoogleSyncBusy(false);
  }
}

export async function confirmGoogleCalendarSyncAction(
  deps: TaskCalendarActionsDeps
): Promise<void> {
  const { notify, pendingCalendarSync, setGoogleSyncBusy, setPendingCalendarSync, snapshot } = deps;
  if (!snapshot || !pendingCalendarSync) return;
  const { tasks: queuedTasks, filenameHint } = pendingCalendarSync;
  const calConfig = normalizeCalendarSyncSettings(snapshot.settings.calendarSync);
  const { getGoogleCalendarAccessToken, pushTasksToGoogleCalendar } = await loadPedigreeCalendarClient();
  const token = getGoogleCalendarAccessToken();
  const browserOnline = getBrowserOnlineStatus();
  const isOnline = getEffectiveOnlineStatus();

  if (!isOnline || !token) {
    setPendingCalendarSync(null);
    const blockedBySwitch = !isOnline && browserOnline;
    if (blockedBySwitch) {
      deps.setErrorMessage(GOOGLE_CALENDAR_OFFLINE_MESSAGE);
    }
    await downloadOfflineIcsForTasksAction(deps, queuedTasks, filenameHint, {
      fallbackPrefix: !isOnline
        ? blockedBySwitch
          ? GOOGLE_CALENDAR_OFFLINE_MESSAGE
          : 'Device is offline —'
        : 'Google session unavailable —',
    });
    return;
  }

  setGoogleSyncBusy(true);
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
    setGoogleSyncBusy(false);
  }
}

export function fallbackPendingCalendarSyncToIcsAction(
  deps: TaskCalendarActionsDeps
): void | Promise<number> {
  const { pendingCalendarSync, setPendingCalendarSync } = deps;
  if (!pendingCalendarSync) return;
  const { tasks: queuedTasks, filenameHint } = pendingCalendarSync;
  setPendingCalendarSync(null);
  return downloadOfflineIcsForTasksAction(deps, queuedTasks, filenameHint, {
    useExternalShare: true,
  });
}

export function cancelPendingCalendarSyncAction(deps: TaskCalendarActionsDeps): void {
  const { setPendingCalendarSync } = deps;
  setPendingCalendarSync(null);
}

export async function copyTaskAppLinkAction(
  deps: TaskCalendarActionsDeps,
  task: WorkspaceTask
): Promise<void> {
  const { notify } = deps;
  const base = appBaseUrl();
  const { buildTaskAppDeepLink } = await loadCalendarExport();
  const link = buildTaskAppDeepLink(base, task);
  if (!link) return;
  const { copyTextWithFallback } = await import('@utils/webFileActions');
  const mode = await copyTextWithFallback(link);
  if (mode !== 'unsupported') {
    notify('Copied direct app task link to clipboard.');
    return;
  }
  notify(`App task link: ${link}`);
}


