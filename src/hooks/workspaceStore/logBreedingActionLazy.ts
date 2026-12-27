/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Saves a rabbit pairing and its quick parents and chores. This code loads only when a pairing is saved, so it stays out of the boot closure.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazy implementation of `logBreedingAction`. `useBreeding.ts` keeps a thin async wrapper that
 * imports this module on the first pairing save; the pairing body, quick-parent cascade and
 * calendar hand-off are unchanged.
 */
import type {
  Animal,
  BreedingRecord,
  WorkspaceTask,
} from '../../domain/models';
import { buildQuickParentAnimal, YMD_DATE } from '../../domain/models';
import type { SnapshotWritePatch } from './snapshotWritePatch';
import { applySnapshotWritePatch } from './snapshotWritePatch';
import type { SyncOperation } from '../../domain/syncOutbox';
import { diffEntityFieldsToOperations } from '../../domain/syncOutbox';
import { localSaveNotice } from '../../app/localSaveNotice';
import { shareTextFileOrDownload } from '@utils/webFileActions';
import {
  loadCalendarExport,
  loadSyncAndExports,
  logBreedingExternalRuntime,
  runMutation,
} from './slicePorts';
import type { BreedingDeps, LogBreedingParams } from './breedingTypes';
import type { BreedingAndTasksDeps } from './useBreedingAndTasks';
import { loadPendingKeeperAction } from './pendingKeeperActionLazy';

export async function lazyBreeding(
  deps: BreedingDeps,
  params: LogBreedingParams
): Promise<boolean> {
  const {
    addDaysIso,
    buildSpeciesHerdMap,
    calculatePairingCoi,
    downloadTextFile,
    findCoveringTask,
    generateCascadedTasksForBreeding,
    generateUuid,
    isAppRouteEnabled,
    normalizeCalendarSyncSettings,
    normalizeServiceFeeDirection,
    resolveEffectiveSpeciesProfileForBreeding,
    resolveSpeciesProfile,
  } = logBreedingExternalRuntime;
  if (params.editBreeding) {
    const { default: editPairing } = await loadSyncAndExports();
    const editSnapshot = deps.snapshotRef.current ?? deps.snapshot;
    const pending = await loadPendingKeeperAction();
    try {
      await pending.b('save', editSnapshot);
      return await editPairing(
        { ...deps, notify: (message: string) => deps.notify(localSaveNotice(message)) },
        params.editBreeding,
        params
      );
    } finally {
      await pending.c();
    }
  }
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current ?? deps.snapshot;
    if (!currentSnapshot) return false;
    const freshSire = params.sire
      ? currentSnapshot.animals.find((a) => a.id === params.sire?.id)
      : undefined;
    const freshDam = params.dam
      ? currentSnapshot.animals.find((a) => a.id === params.dam?.id)
      : undefined;
    if ((params.sire && !freshSire) || (params.dam && !freshDam)) return false;
    const targetSpeciesName = freshDam?.species || freshSire?.species || deps.activeSpeciesName;
    const sp = resolveSpeciesProfile(targetSpeciesName, currentSnapshot.speciesProfiles);
    const ts = deps.nowIsoUtc();

    const newlyCreatedParents: Animal[] = [];
    let resolvedSire = freshSire;
    if (!resolvedSire && params.quickSireName?.trim()) {
      resolvedSire = buildQuickParentAnimal(params.quickSireName, 'Male', sp.name, ts);
      newlyCreatedParents.push(resolvedSire);
    }
    let resolvedDam = freshDam;
    if (!resolvedDam && params.quickDamName?.trim()) {
      resolvedDam = buildQuickParentAnimal(params.quickDamName, 'Female', sp.name, ts);
      newlyCreatedParents.push(resolvedDam);
    }

    if (!resolvedSire || !resolvedDam) return false;

    const herdMap = buildSpeciesHerdMap(
      [...currentSnapshot.animals, ...newlyCreatedParents],
      sp.name
    );
    const coi = calculatePairingCoi(resolvedSire.id, resolvedDam.id, herdMap).coiPercent;
    const { profile: effectiveSp } = resolveEffectiveSpeciesProfileForBreeding(
      sp,
      resolvedDam,
      resolvedSire
    );

    const breeding: BreedingRecord = {
      id: generateUuid(),
      species: sp.name,
      sireId: resolvedSire.id,
      damId: resolvedDam.id,
      sireName: resolvedSire.name,
      damName: resolvedDam.name,
      bredDateIso: params.bredDateIso,
      expectedDueDateIso: addDaysIso(params.bredDateIso, effectiveSp.gestationDays),
      actualBirthDateIso: '',
      projectedCoiPercent: Math.round(coi * 100) / 100,
      liveCount: 0,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      offspringCreated: false,
      status: params.status,
      serviceFeeCents: Math.max(0, Math.round(Number(params.serviceFeeCents) || 0)),
      serviceFeeDirection: normalizeServiceFeeDirection(params.serviceFeeDirection),
      notes: params.notes.trim(),
      _rev: 1,
      createdAt: ts,
      updatedAt: ts,
    };

    const pending = await loadPendingKeeperAction();
    try {
      await pending.b('save', currentSnapshot);
      let cascaded: WorkspaceTask[] = [];
      let taskCount = 0;
      if (params.autoScheduleChores) {
        cascaded = generateCascadedTasksForBreeding(breeding, effectiveSp).map((t) => ({
          ...t,
          _rev: 1,
        }));
        if (params.dedupeCascadedTasks) {
          const existingTasks = currentSnapshot.tasks ?? [];
          cascaded = cascaded.filter((task) => !findCoveringTask(task, existingTasks));
        }
        taskCount = cascaded.length;
      }

      const patch: SnapshotWritePatch = {
        animals: newlyCreatedParents,
        breedings: [breeding],
        tasks: cascaded,
      };
      if (deps.adapter.saveBreedingWithTasks) {
        await deps.adapter.saveBreedingWithTasks(
          breeding,
          newlyCreatedParents,
          cascaded,
          applySnapshotWritePatch(currentSnapshot, patch)
        );
      } else {
        if (newlyCreatedParents.length > 0) {
          await deps.adapter.saveAnimalsBatch(newlyCreatedParents);
        }
        await deps.adapter.saveBreeding(breeding);
        if (cascaded.length > 0) await deps.adapter.saveTasksBatch(cascaded);
      }

      const ops: SyncOperation[] = [];
      for (const created of newlyCreatedParents) {
        ops.push(
          ...diffEntityFieldsToOperations({
            entityType: 'animal',
            previous: undefined,
            next: created,
            deviceId: deps.deviceId,
            nextCounter: deps.allocateNextLogicalCounter,
            timestamp: ts,
            recordRev: 1,
          })
        );
      }
      ops.push(
        ...diffEntityFieldsToOperations({
          entityType: 'breeding',
          previous: undefined,
          next: breeding,
          deviceId: deps.deviceId,
          nextCounter: deps.allocateNextLogicalCounter,
          timestamp: ts,
          recordRev: 1,
        })
      );
      for (const t of cascaded) {
        ops.push(
          ...diffEntityFieldsToOperations({
            entityType: 'task',
            previous: undefined,
            next: t,
            deviceId: deps.deviceId,
            nextCounter: deps.allocateNextLogicalCounter,
            timestamp: ts,
            recordRev: 1,
          })
        );
      }

      await deps.recordOutboxOps(ops);
      await deps.reloadFromAdapter(patch);

      let calendarResultMsg = '';
      const calConfig = normalizeCalendarSyncSettings(currentSnapshot.settings.calendarSync);
      if (calConfig.autoAddNewTasks && calConfig.includeBreedingTasks && cascaded.length > 0) {
        const dated = cascaded.filter((t) => YMD_DATE.test(t.dueDateIso || ''));
        if (dated.length > 0) {
          const isOnline = deps.isOnline();
          // The queue opens a calendar modal that does not exist when the module is hidden, so the
          // chores fall to the `.ICS` branch below rather than waiting behind an invisible prompt.
          if (
            calConfig.deliveryMode === 'google_calendar' &&
            isOnline &&
            isAppRouteEnabled('ics-calendar')
          ) {
            deps.setPendingCalendarSync({
              tasks: dated,
              filenameHint: `${resolvedDam.name}-breeding-tasks`,
            });
            calendarResultMsg = ` & queued ${dated.length} event(s) for Google Calendar.`;
          } else {
            const appBaseUrl =
              typeof window !== 'undefined'
                ? `${window.location.origin}${window.location.pathname}`
                : '';
            const { buildIcsCalendarForTasks } = await loadCalendarExport();
            const ics = buildIcsCalendarForTasks(
              dated,
              calConfig,
              currentSnapshot.settings.workspaceName,
              `${resolvedDam.name}-breeding-tasks`,
              {
                animals: [...currentSnapshot.animals, ...newlyCreatedParents],
                breedings: [...currentSnapshot.breedings, breeding],
                speciesProfiles: currentSnapshot.speciesProfiles,
                appBaseUrl,
              }
            );
            if (ics) {
              const warningText = ics.warnings.join(' ');
              if (ics.eventCount === 0) {
                calendarResultMsg = warningText ? ` ${warningText}` : '';
              } else {
                await downloadTextFile(ics.filename, ics.icsContent, 'text/calendar');
                calendarResultMsg =
                  (calConfig.deliveryMode === 'google_calendar' && !isOnline
                    ? ` & downloaded offline .ICS fallback (${ics.eventCount} event(s)).`
                    : ` & exported ${ics.eventCount} calendar event(s) (.ICS).`) +
                  (warningText ? ` ${warningText}` : '');
              }
            }
          }
        }
      }

      const quickAddNote =
        newlyCreatedParents.length > 0
          ? ` Added ${newlyCreatedParents.map((p) => p.name).join(' & ')} (Needs Attention).`
          : '';

      if (!params.suppressStatusMessage) {
        deps.notify(
          localSaveNotice(
            (taskCount > 0
              ? calendarResultMsg
                ? `Logged ${resolvedSire.name} × ${resolvedDam.name}, cascaded ${taskCount} tasks${calendarResultMsg}`
                : `Logged ${resolvedSire.name} × ${resolvedDam.name} and cascaded ${taskCount} tasks.`
              : `Logged pairing ${resolvedSire.name} × ${resolvedDam.name}.`) + quickAddNote
          )
        );
      }
      return true;
    } catch (err) {
      deps.reportPersistenceFailure('save breeding record', err);
      return false;
    } finally {
      await pending.c();
    }
  });
}

/** Export chores to `.ICS` from the task screens, loaded only when a calendar export runs. */
export async function lazyDownloadOfflineIcsForTasks(
  deps: Pick<BreedingAndTasksDeps, 'snapshot' | 'notify' | 'reportPersistenceFailure'>,
  tasksToExport: WorkspaceTask[],
  filenameHint?: string,
  options?: { useExternalShare?: boolean; fallbackPrefix?: string }
): Promise<number> {
  const { downloadTextFile, normalizeCalendarSyncSettings } = logBreedingExternalRuntime;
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
  const warningText = ics.warnings.join(' ');
  if (ics.eventCount === 0) {
    notify(warningText || 'Selected task(s) have no due date. Add a due date first.');
    return 0;
  }
  const warningSuffix = warningText ? ` ${warningText}` : '';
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
          (outcome === 'shared'
            ? `Opened external calendar handoff for ${ics.eventCount} event${
                ics.eventCount === 1 ? '' : 's'
              }.`
            : `Saved ${ics.eventCount} event${
                ics.eventCount === 1 ? '' : 's'
              } (.ICS) — open file to add to Outlook, Apple, or system calendar.`) + warningSuffix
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
      calConfig.alarmEnabled ? ` with an alarm. ${'The alarm rings only once you import the file or connect Google Calendar.'}` : '.'
    }${warningSuffix}`
  );
  return ics.eventCount;
}

/** Save imported tasks in one batch so a failed import leaves no partial rows. */
export async function lazySaveImportedTasks(
  deps: BreedingAndTasksDeps,
  tasks: WorkspaceTask[]
): Promise<boolean> {
  if (!tasks.length) return true;
  try {
    await deps.entityCrudPorts.enqueueStoreMutation(async () => {
      const adapter = deps.adapterRef.current;
      if (!adapter) throw new Error('Storage adapter is not ready');
      await adapter.saveTasksBatch(tasks);
      await deps.reloadFromAdapter();
    });
    return true;
  } catch (err) {
    deps.reportPersistenceFailure('import tasks', err);
    return false;
  }
}
