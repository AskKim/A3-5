/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Logging breedings and saving chores, including the calendar hand-off a new chore triggers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Breeding writes and the task save path, extracted from `useWorkspaceStore` as a sub-hook.
 *
 * `useBreeding` already owns the cascade (a new litter schedules species-appropriate chores), so this
 * slice supplies only what that hook needs: the six-method adapter facade, the active species and the
 * pending-calendar hand-off. `saveTask` goes through `entityCrudController`, and its `afterSave` hook
 * is where a *new* chore with a due date is offered to Google Calendar or downloaded as `.ICS` — the
 * one place the task write and the calendar hand-off must stay together.
 *
 * `downloadOfflineIcsForTasks` is the same export path without a write, shared by the calendar screen
 * and the task lists; it reads the render snapshot, so a test can pass one in.
 *
 * Ownership split: the store keeps the adapter instance, the render snapshot and the write queue;
 * this slice receives them as ports. The two functions with logic of their own are plain functions,
 * so they run without a React renderer.
 */

import { ADAPTER_NOT_READY_MESSAGE } from '../../domain/models/helpers';
import { useCallback, useMemo, type MutableRefObject } from 'react';
import {
  type WorkspaceSnapshot,
  type WorkspaceTask,
  normalizeCalendarSyncSettings,
  YMD_DATE,
} from '../../domain/models';
import { downloadTextFile, shareTextFileOrDownload } from '@utils/webFileActions';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import { saveEntityRecord, type EntityCrudPorts } from './entityCrudController';
import { loadCalendarExport, type SliceCorePorts } from './slicePorts';
import {
  useBreeding,
  type Breeding,
  type BreedingAdapter,
} from './useBreeding';

/** The adapter methods the breeding cascade and the task save call. */
export interface BreedingStoragePort {
  saveAnimalsBatch(animals: BreedingAnimalsBatch): Promise<void>;
  saveBreeding(breeding: BreedingRecordRow): Promise<void>;
  saveBreedingWithTasks?(
    breeding: BreedingRecordRow,
    animals: BreedingAnimalsBatch,
    tasks: WorkspaceTask[],
    mirrorSnapshot?: WorkspaceSnapshot
  ): Promise<void>;
  saveTasksBatch(tasks: WorkspaceTask[]): Promise<void>;
  saveTask(task: WorkspaceTask): Promise<void>;
  deleteTasksBatch(taskIds: string[]): Promise<void>;
  deleteBreeding(breedingId: string): Promise<void>;
}

/**
 * The two row types the port hands back are the store's own domain rows; they are re-declared
 * structurally here so this file needs no adapter import it does not use.
 */
type BreedingAnimalsBatch = Parameters<BreedingAdapter['saveAnimalsBatch']>[0];
type BreedingRecordRow = Parameters<BreedingAdapter['saveBreeding']>[0];

export interface BreedingAndTasksDeps extends SliceCorePorts {
  snapshot: WorkspaceSnapshot | null;
  activeSpeciesName: string;
  adapterRef: MutableRefObject<BreedingStoragePort | null>;
  entityCrudPorts: EntityCrudPorts;
  isOnline: () => boolean;
  setPendingCalendarSync: (payload: { tasks: WorkspaceTask[]; filenameHint: string }) => void;
}

interface TaskCalendarExportOptions {
  useExternalShare?: boolean;
  fallbackPrefix?: string;
}

const ALARM_RINGS_NOTE =
  'The alarm rings only once you import the file or connect Google Calendar.';

/**
 * Save one chore. A brand-new chore with a due date also triggers the calendar hand-off configured
 * in settings: Google Calendar when the workspace is online, otherwise an `.ICS` download.
 */
export async function saveTaskAction(
  deps: BreedingAndTasksDeps,
  taskDraft: Omit<WorkspaceTask, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<boolean> {
  const saved = await saveEntityRecord(
    deps.entityCrudPorts,
    {
      entityType: 'task',
      readRows: (snap) => snap?.tasks,
      build: (task, base) => ({ ...task, ...base, title: task.title.trim() }),
      persist: (task) => requireAdapter(deps.adapterRef).saveTask(task),
      describe: (task) =>
        `Task ${task.title} saved.${
          task.dueDateIso && YMD_DATE.test(task.dueDateIso)
            ? ` Next due ${task.dueDateIso}.`
            : ''
        }`,
      failureLabel: () => 'save task',
      afterSave: async ({ row: task, prev, snapshot: currentSnapshot }) => {
        if (prev || !task.dueDateIso) return undefined;
        const calConfig = normalizeCalendarSyncSettings(currentSnapshot?.settings.calendarSync);
        if (!calConfig.autoAddNewTasks || !calConfig.includeManualTasks) return undefined;
        const isOnline = deps.isOnline();
        // The Google hand-off queue belongs to the calendar module: with it hidden there is no modal
        // to open, so the chore takes the `.ICS` path below instead of queuing an invisible prompt.
        if (
          calConfig.deliveryMode === 'google_calendar' &&
          isOnline &&
          isAppRouteEnabled('ics-calendar')
        ) {
          const { formatSystemTaskTitle } = await loadCalendarExport();
          deps.setPendingCalendarSync({
            tasks: [task],
            filenameHint: formatSystemTaskTitle(task, calConfig, currentSnapshot ?? undefined),
          });
          return 'Ready to add to Google Calendar.';
        }
        const appBaseUrl =
          typeof window !== 'undefined'
            ? `${window.location.origin}${window.location.pathname}`
            : '';
        const { buildIcsCalendarForTasks } = await loadCalendarExport();
        const ics = buildIcsCalendarForTasks(
          [task],
          calConfig,
          currentSnapshot?.settings.workspaceName,
          undefined,
          {
            animals: currentSnapshot?.animals,
            breedings: currentSnapshot?.breedings,
            speciesProfiles: currentSnapshot?.speciesProfiles,
            appBaseUrl,
          }
        );
        if (!ics) return undefined;
        await downloadTextFile(ics.filename, ics.icsContent, 'text/calendar');
        const offlineGoogle = calConfig.deliveryMode === 'google_calendar' && !isOnline;
        if (calConfig.alarmEnabled) {
          return `${
            offlineGoogle ? 'Offline — downloaded .ICS' : 'Exported to calendar (.ICS)'
          } with an alarm. ${ALARM_RINGS_NOTE}`;
        }
        return offlineGoogle ? 'Offline — downloaded .ICS fallback.' : 'Exported to calendar (.ICS).';
      },
    },
    taskDraft
  );
  return saved !== null;
}

/** Export chores to `.ICS` (download, or the external share sheet), returning the event count. */
export async function downloadOfflineIcsForTasksAction(
  deps: Pick<BreedingAndTasksDeps, 'snapshot' | 'notify' | 'reportPersistenceFailure'>,
  tasksToExport: WorkspaceTask[],
  filenameHint?: string,
  options?: TaskCalendarExportOptions
): Promise<number> {
  const { snapshot, notify, reportPersistenceFailure } = deps;
  if (!snapshot) return 0;
  const calConfig = normalizeCalendarSyncSettings(snapshot.settings.calendarSync);
  const appBaseUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';
  const { buildIcsCalendarForTasks } = await loadCalendarExport();
  const ics = buildIcsCalendarForTasks(
    tasksToExport,
    calConfig,
    snapshot.settings.workspaceName,
    filenameHint,
    {
      animals: snapshot.animals,
      breedings: snapshot.breedings,
      speciesProfiles: snapshot.speciesProfiles,
      appBaseUrl,
    }
  );
  if (!ics) {
    notify('Selected task(s) have no due date. Add a due date first.');
    return 0;
  }

  if (options?.useExternalShare) {
    void shareTextFileOrDownload({
      filename: ics.filename,
      content: ics.icsContent,
      mimeType: 'text/calendar',
      title: filenameHint || `${snapshot.settings.workspaceName} Tasks`,
      text: 'Import task into your calendar app',
    })
      .then((outcome) => {
        if (outcome === 'cancelled') {
          notify('Calendar share canceled.');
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
    } (.ICS)${
      calConfig.alarmEnabled
        ? ` with an alarm. ${ALARM_RINGS_NOTE}`
        : '.'
    }`
  );
  return ics.eventCount;
}

interface BreedingAndTasks extends Breeding {
  saveTask: (
    taskDraft: Omit<WorkspaceTask, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<boolean>;
  downloadOfflineIcsForTasks: (
    tasksToExport: WorkspaceTask[],
    filenameHint?: string,
    options?: TaskCalendarExportOptions
  ) => Promise<number>;
}

export function useBreedingAndTasks(deps: BreedingAndTasksDeps): BreedingAndTasks {
  const { adapterRef, snapshot, activeSpeciesName, entityCrudPorts } = deps;
  const { isOnline, setPendingCalendarSync } = deps;

  const ports = useMemo<BreedingAndTasksDeps>(
    () => ({
      enqueueStoreMutation: deps.enqueueStoreMutation,
      snapshotRef: deps.snapshotRef,
      deviceId: deps.deviceId,
      nextEntityRev: deps.nextEntityRev,
      allocateNextLogicalCounter: deps.allocateNextLogicalCounter,
      nowIsoUtc: deps.nowIsoUtc,
      recordOutboxOps: deps.recordOutboxOps,
      reloadFromAdapter: deps.reloadFromAdapter,
      notify: deps.notify,
      reportPersistenceFailure: deps.reportPersistenceFailure,
      snapshot,
      activeSpeciesName,
      adapterRef,
      entityCrudPorts,
      isOnline,
      setPendingCalendarSync,
    }),
    [
      deps.enqueueStoreMutation,
      deps.snapshotRef,
      deps.deviceId,
      deps.nextEntityRev,
      deps.allocateNextLogicalCounter,
      deps.nowIsoUtc,
      deps.recordOutboxOps,
      deps.reloadFromAdapter,
      deps.notify,
      deps.reportPersistenceFailure,
      snapshot,
      activeSpeciesName,
      adapterRef,
      entityCrudPorts,
      isOnline,
      setPendingCalendarSync,
    ]
  );

  // Stable adapter facade so the breeding callbacks keep their identity across renders.
  const breedingAdapter = useMemo<BreedingAdapter>(() => {
    const current = adapterRef.current;
    return {
      saveAnimalsBatch: (animals) => requireAdapter(adapterRef).saveAnimalsBatch(animals),
      saveBreeding: (breeding) => requireAdapter(adapterRef).saveBreeding(breeding),
      saveBreedingWithTasks: current?.saveBreedingWithTasks
        ? (breeding, animals, tasks, mirrorSnapshot) => {
            const adapter = requireAdapter(adapterRef);
            const saveWithTasks = adapter.saveBreedingWithTasks;
            if (!saveWithTasks) {
              return Promise.reject(
                new Error('Workspace storage adapter cannot save a breeding with tasks.')
              );
            }
            return saveWithTasks.call(adapter, breeding, animals, tasks, mirrorSnapshot);
          }
        : undefined,
      saveTasksBatch: (tasks) => requireAdapter(adapterRef).saveTasksBatch(tasks),
      saveTask: (task) => requireAdapter(adapterRef).saveTask(task),
      deleteTasksBatch: (taskIds) => requireAdapter(adapterRef).deleteTasksBatch(taskIds),
      deleteBreeding: (breedingId) => requireAdapter(adapterRef).deleteBreeding(breedingId),
    };
  }, [adapterRef]);

  const {
    logBreedingWithCascade,
    updateBreedingOutcome,
    saveImportedBreedings,
    recalculateBreedingPostBirthTasks,
    completeBreedingTaskWithOutcome,
    deleteBreeding,
  } = useBreeding({ ...ports, adapter: breedingAdapter });

  const saveTask = useCallback(
    (taskDraft: Omit<WorkspaceTask, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) =>
      saveTaskAction(ports, taskDraft),
    [ports]
  );

  const downloadOfflineIcsForTasks = useCallback(
    (
      tasksToExport: WorkspaceTask[],
      filenameHint?: string,
      options?: TaskCalendarExportOptions
    ) => downloadOfflineIcsForTasksAction(ports, tasksToExport, filenameHint, options),
    [ports]
  );

  return {
    logBreedingWithCascade,
    updateBreedingOutcome,
    saveImportedBreedings,
    recalculateBreedingPostBirthTasks,
    completeBreedingTaskWithOutcome,
    deleteBreeding,
    saveTask,
    downloadOfflineIcsForTasks,
  };
}

function requireAdapter<T>(ref: { current: T | null }): T {
  const adapter = ref.current;
  if (!adapter) throw new Error(ADAPTER_NOT_READY_MESSAGE);
  return adapter;
}
