/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Opens the all-species memo page and routes between screens, clearing the memo
 * scope on a normal route change, and hands back the store's task and calendar actions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Composes memo navigation helpers with `useTaskCalendarActions` for `useWorkspaceStore`, returning
 * `[openAllSpeciesMemo, setRouteWithMemoReset, task]` as a tuple.
 */
import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { PendingGoogleCalendarSync } from '@askkim/pedigree-calendar/calendarExport';
import type { GoogleCalendarOption } from '../../app/pedigreeCalendarClient';
import type { EntityCrudPorts } from './entityCrudController';
import type { SliceCorePorts } from './slicePorts';
import type { TaskCalendarAdapterPort } from './taskCalendarActionDeps';
import type { WorkspaceRoute } from './workspaceRoutes';
import { explainUnavailableRouteHint } from './deepLinkRouteNotice';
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
  setStatusMessage: Dispatch<SetStateAction<string | null>>,
  setMemoScope: Dispatch<SetStateAction<'species' | 'all'>>,
  setRoute: Dispatch<SetStateAction<WorkspaceRoute>>
) {
  const openAllSpeciesMemo = useCallback(() => {
    setMemoScope('all');
    setRoute('memo');
  }, []);
  const setRouteWithMemoReset = useCallback(
    (next: WorkspaceRoute) => {
      setMemoScope('species');
      if (next !== 'admin' && !isAppRouteEnabled(next)) {
        setStatusMessage(explainUnavailableRouteHint(next));
        setRoute('home');
        return;
      }
      setRoute(next);
    },
    [setMemoScope, setRoute, setStatusMessage]
  );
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
