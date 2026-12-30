/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared types for the task and calendar slice — the deps object the hook and its actions both take.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useTaskCalendarActions.ts` so the task write actions and the Google Calendar
 * actions share one deps type and one adapter port without importing the hook.
 */
import type { MutableRefObject } from 'react';
import type { WorkspaceSnapshot, WorkspaceTask } from '../../domain/models';
import type { PendingGoogleCalendarSync } from '@askkim/pedigree-calendar/calendarExport';
import type { GoogleCalendarOption } from '../../app/pedigreeCalendarClient';
import type { EntityCrudPorts } from './entityCrudController';
import type { SliceCorePorts } from './slicePorts';

/** The task calls these actions need; the store's full `StorageAdapter` satisfies them. */
export interface TaskCalendarAdapterPort {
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
