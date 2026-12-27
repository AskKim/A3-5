/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { PendingGoogleCalendarSync } from '../../domain/calendarExport';
import type { GoogleCalendarOption } from '../../app/pedigreeCalendarClient';
import type { EntityCrudPorts } from './entityCrudController';
import type { SliceCorePorts } from './slicePorts';
import type { TaskCalendarAdapterPort } from './taskCalendarActionDeps';
import type { WorkspaceRoute } from './workspaceRoutes';
import { useTaskCalendarActions } from './useTaskCalendarActions';

export function useMemoAndTaskActions(
  sliceCorePorts: SliceCorePorts,
  entityCrudPorts: EntityCrudPorts,
  adapterRef: MutableRefObject<TaskCalendarAdapterPort | null>,
  snapshot: WorkspaceSnapshot | null,
  pendingCalendarSync: PendingGoogleCalendarSync | null,
  setPendingCalendarSync: (pending: PendingGoogleCalendarSync | null) => void,
  setGoogleSyncBusy: (busy: boolean) => void,
  setGoogleAuthConnected: (connected: boolean) => void,
  setGoogleUserEmail: (email: string | null) => void,
  setGoogleCalendars: (calendars: GoogleCalendarOption[]) => void,
  setErrorMessage: (message: string | null) => void,
  setMemoScope: Dispatch<SetStateAction<'species' | 'all'>>,
  setRoute: Dispatch<SetStateAction<WorkspaceRoute>>
) {
  const openAllSpeciesMemo = useCallback(() => {
    setMemoScope('all');
    setRoute('memo');
  }, []);
  const setRouteWithMemoReset = useCallback((next: WorkspaceRoute) => {
    setMemoScope('species');
    setRoute(next);
  }, []);
  const task = useTaskCalendarActions({
    ...sliceCorePorts,
    entityCrudPorts,
    adapterRef,
    snapshot,
    pendingCalendarSync,
    setPendingCalendarSync,
    setGoogleSyncBusy,
    setGoogleAuthConnected,
    setGoogleUserEmail,
    setGoogleCalendars,
    setErrorMessage,
  });
  return [openAllSpeciesMemo, setRouteWithMemoReset, task] as const;
}
