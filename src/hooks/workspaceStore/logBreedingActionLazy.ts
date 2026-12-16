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
  ServiceFeeDirection,
  WorkspaceTask,
} from '../../domain/models';
import type { SnapshotWritePatch } from './snapshotWritePatch';
import { applySnapshotWritePatch } from './snapshotWritePatch';
import type { SyncOperation } from '../../domain/syncOutbox';
import { diffEntityFieldsToOperations } from '../../domain/syncOutbox';
import {
  loadSyncAndExports,
  logBreedingExternalRuntime,
  runMutation,
} from './slicePorts';
import type { BreedingDeps } from './useBreeding';

export interface LogBreedingParams {
  sire?: Animal;
  quickSireName?: string;
  dam?: Animal;
  quickDamName?: string;
  bredDateIso: string;
  status: BreedingRecord['status'];
  serviceFeeCents?: number;
  serviceFeeDirection?: ServiceFeeDirection;
  notes: string;
  autoScheduleChores: boolean;
  editBreeding?: BreedingRecord;
  /**
   * Skip a cascaded chore an existing task already covers (same animal, same day). The calendar
   * import turns this on, so a chore the keeper already has is linked, never doubled.
   */
  dedupeCascadedTasks?: boolean;
  /** The screen shows its own placed notice, so the page-wide banner stays quiet. */
  suppressStatusMessage?: boolean;
}

export async function logBreedingAction(
  deps: BreedingDeps,
  params: LogBreedingParams
): Promise<boolean> {
  const {
    addDaysIso,
    buildIcsCalendarForTasks,
    buildSpeciesHerdMap,
    calculatePairingCoi,
    createEmptyAnimal,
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
    return editPairing(deps, params.editBreeding, params);
  }
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current ?? deps.snapshot;
    if (!currentSnapshot) return false;
    const targetSpeciesName = params.dam?.species || params.sire?.species || deps.activeSpeciesName;
    const sp = resolveSpeciesProfile(targetSpeciesName, currentSnapshot.speciesProfiles);
    const ts = deps.nowIsoUtc();

    const buildQuickParent = (rawName: string, sex: 'Male' | 'Female'): Animal => ({
      ...createEmptyAnimal({
        id: generateUuid(),
        name: rawName.trim(),
        species: sp.name,
        sex,
        needsAttention: true,
        notes: 'Quick-added during breeding entry — review and complete record details.',
        _rev: 1,
        createdAt: ts,
        updatedAt: ts,
      }),
    });

    const newlyCreatedParents: Animal[] = [];
    let resolvedSire = params.sire;
    if (!resolvedSire && params.quickSireName?.trim()) {
      resolvedSire = buildQuickParent(params.quickSireName, 'Male');
      newlyCreatedParents.push(resolvedSire);
    }
    let resolvedDam = params.dam;
    if (!resolvedDam && params.quickDamName?.trim()) {
      resolvedDam = buildQuickParent(params.quickDamName, 'Female');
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

    try {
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
        const dated = cascaded.filter((t) => /^\d{4}-\d{2}-\d{2}$/.test(t.dueDateIso || ''));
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
              filenameHint: `${resolvedDam.name}-breeding-chores`,
            });
            calendarResultMsg = ` & queued ${dated.length} event(s) for Google Calendar.`;
          } else {
            const appBaseUrl =
              typeof window !== 'undefined'
                ? `${window.location.origin}${window.location.pathname}`
                : '';
            const ics = buildIcsCalendarForTasks(
              dated,
              calConfig,
              currentSnapshot.settings.workspaceName,
              `${resolvedDam.name}-breeding-chores`,
              {
                animals: [...currentSnapshot.animals, ...newlyCreatedParents],
                breedings: [...currentSnapshot.breedings, breeding],
                speciesProfiles: currentSnapshot.speciesProfiles,
                appBaseUrl,
              }
            );
            if (ics) {
              await downloadTextFile(ics.filename, ics.icsContent, 'text/calendar');
              calendarResultMsg =
                calConfig.deliveryMode === 'google_calendar' && !isOnline
                  ? ` & downloaded offline .ICS fallback (${ics.eventCount} event(s)).`
                  : ` & exported ${ics.eventCount} calendar event(s) (.ICS).`;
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
          (taskCount > 0
            ? calendarResultMsg
              ? `Logged ${resolvedSire.name} × ${resolvedDam.name}, cascaded ${taskCount} chores${calendarResultMsg}`
              : `Logged ${resolvedSire.name} × ${resolvedDam.name} and cascaded ${taskCount} chores.`
            : `Logged pairing ${resolvedSire.name} × ${resolvedDam.name}.`) + quickAddNote
        );
      }
      return true;
    } catch (err) {
      deps.reportPersistenceFailure('save breeding record', err);
      return false;
    }
  });
}
