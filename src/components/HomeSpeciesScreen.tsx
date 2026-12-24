/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The landing screen: name your workspace on first use, then choose which species you are working in.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Multi-Species Workspace Home Landing Screen (`Home`).
 *
 * Displays first-time Farm/Workspace Name onboarding, optional condensed summary strip,
 * reorderable per-species workspace cards with targeted Due/Overdue Task alerts and
 * Upcoming Birth alerts, and a bottom "Add Species" link into Settings.
 */

import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  ArrowUpToLine,
  Baby,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  GripVertical,
  Plus,
  ShieldAlert,
  StickyNote,
  X,
} from 'lucide-react';
import React, { useId, useMemo, useRef, useState } from 'react';
import {
  buildWithdrawalByAnimalMap,
  evaluateSpeciesActiveWithdrawalsAlert,
  evaluateSpeciesArrivingBabiesAlert,
  evaluateSpeciesCagesOccupancy,
  evaluateSpeciesDueTasksAlert,
  evaluateSpeciesMemoReminderAlert,
  evaluateSpeciesNeedsAttentionAlert,
} from '../domain/alerts';
import { buildMultiSpeciesAgenda, formatSystemTaskTitle } from '../domain/calendarExport';
import { isAppRouteEnabled } from '../app/ModuleHider';
import { FIRST_ANIMAL_DOOR_KEY } from '../domain/models';
import { getSafeSessionStorage } from '../app/ports/storageProbes';
import {
  WorkspaceSnapshot,
  WorkspaceSettings,
  WorkspaceTask,
  countSpeciesTestingRecords,
  formatReadableDate,
  linkedAnimalStatusLabel,
  pluralizeSpeciesLabel,
  todayDateIso,
  countOpenTasks,
} from '../domain/models';
import { SampleDataNotice } from './SampleDataNotice';
import { SampleDataNudges } from './SampleDataNudges';
import type { WorkspaceRoute, WorkspaceStore } from '../hooks/workspaceStore/storeFacades';
import type { DeviceCapabilityController } from '../app/ports/deviceCapabilityDetector';
import type { BackupStatusEvaluation } from '../domain/backupStatus';
import { DeviceCapabilityCard } from './DeviceCapabilityCard';
import type { ImportExportHubSection } from './ImportExportHubScreen';

interface HomeSpeciesScreenProps {
  snapshot?: WorkspaceSnapshot;
  onOpenSpecies: (speciesName: string, route?: WorkspaceRoute) => void;
  onMoveSpeciesCard: (speciesId: string, direction: 'up' | 'down' | 'top') => void;
  onReorderSpeciesCards: (orderedIds: string[]) => void;
  onSaveWorkspaceName: (name: string) => void | Promise<unknown>;
  onHideSummaryGrid: () => void;
  onIgnoreTaskAlerts: (taskIds: string[]) => void;
  onClearTaskAlertGroup: (speciesName: string, groupSignature: string | string[]) => void;
  onDismissMemoAlert?: (speciesName: string, signature: string) => void;
  dismissedWithdrawalSpecies?: readonly string[];
  onDismissWithdrawalAlert?: (speciesName: string) => void;
  onOpenWithdrawalHerd?: (speciesName: string) => void;
  onToggleTaskCompleted?: (task: WorkspaceTask) => void;
  onExportTasksToCalendar?: (tasks: WorkspaceTask[], filenameHint?: string) => void;
  onNavigateToAddSpecies: () => void;
  deviceCapability?: DeviceCapabilityController;
  onApplyLowMemorySettings?: (patch: Partial<WorkspaceSettings>) => void;
  onOpenSettings?: () => void;
  onOpenImportExportHub?: (section?: ImportExportHubSection) => void;
  /** Opens the shared All species memo pad directly from Home. */
  onOpenAllSpeciesMemo?: () => void;
  /** Returned so the sample-data strip can hold its busy state for the whole write. */
  onRemoveAllSampleData?: () => void | Promise<void>;
  onRemoveSpeciesSampleData?: (speciesName: string) => void | Promise<void>;
  /** Returned so the sample-data strip can hold its busy state for the whole write. */
  onLoadSampleData?: (speciesNames: string[]) => void | Promise<void>;
  /** The backup reminder shown as one compact Home row while the shell banner is off Home. */
  backupStatus?: BackupStatusEvaluation | null;
  opfsSupported?: boolean;
  onSaveVaultBackup?: () => void | Promise<unknown>;
  onSnoozeBackupReminder?: (hours?: number) => void | Promise<unknown>;
  store?: WorkspaceStore;
}

export function HomeSpeciesScreen({
  snapshot: snapshotProp,
  onOpenSpecies,
  onMoveSpeciesCard,
  onReorderSpeciesCards,
  onSaveWorkspaceName,
  onHideSummaryGrid,
  onIgnoreTaskAlerts,
  onClearTaskAlertGroup,
  onDismissMemoAlert,
  dismissedWithdrawalSpecies,
  onDismissWithdrawalAlert,
  onOpenWithdrawalHerd,
  onToggleTaskCompleted,
  onExportTasksToCalendar,
  onNavigateToAddSpecies,
  deviceCapability,
  onApplyLowMemorySettings,
  onOpenSettings,
  onOpenImportExportHub,
  onOpenAllSpeciesMemo,
  onRemoveAllSampleData,
  onRemoveSpeciesSampleData,
  onLoadSampleData,
  backupStatus: backupStatusProp,
  opfsSupported: opfsSupportedProp,
  onSaveVaultBackup: onSaveVaultBackupProp,
  onSnoozeBackupReminder: onSnoozeBackupReminderProp,
  store,
}: HomeSpeciesScreenProps) {
  const snapshot = snapshotProp ?? store?.snapshot;
  if (!snapshot) {
    throw new Error('HomeSpeciesScreen requires a snapshot or a store with a snapshot.');
  }
  const [draggedSpeciesId, setDraggedSpeciesId] = useState<string | null>(null);
  const [dragOverSpeciesId, setDragOverSpeciesId] = useState<string | null>(null);
  const [agendaOpen, setAgendaOpen] = useState(false);
  const [agendaHorizonDays, setAgendaHorizonDays] = useState<7 | 14>(7);
  const [agendaSpeciesFilter, setAgendaSpeciesFilter] = useState<string>('');
  // The first-run prompt starts empty: a pre-filled "Copper Creek" read like the app had already
  // named the workspace for the keeper.
  const [onboardingWorkspaceName, setOnboardingWorkspaceName] = useState<string>('');
  const [backupSaving, setBackupSaving] = useState(false);
  const [savingFarmName, setSavingFarmName] = useState(false);
  const [summaryPicker, setSummaryPicker] = useState<'gestations' | 'tasks' | null>(null);
  const speciesHeadingRef = useRef<HTMLHeadingElement>(null);
  const summaryPickerId = useId();
  const [blockedFarmNameKey, setBlockedFarmNameKey] = useState<string | null>(null);
  const lastFarmNameSaveRef = useRef<{ key: string; at: number } | null>(null);
  const farmNameKey = onboardingWorkspaceName.trim() || 'My Workspace';
  const submitFarmName = (name: string) => {
    const now = Date.now();
    const last = lastFarmNameSaveRef.current;
    if (savingFarmName || (last && last.key === name && now - last.at < 400)) return;
    lastFarmNameSaveRef.current = { key: name, at: now };
    setBlockedFarmNameKey(name);
    window.setTimeout(() => setBlockedFarmNameKey((cur) => (cur === name ? null : cur)), 400);
    const result = onSaveWorkspaceName(name);
    if (result && typeof (result as Promise<unknown>).then === 'function') {
      setSavingFarmName(true);
      void Promise.resolve(result).finally(() => setSavingFarmName(false));
    }
  };
  const backupStatus = backupStatusProp ?? store?.backupStatus ?? null;
  const opfsSupported = opfsSupportedProp ?? store?.opfsSupported ?? false;
  const onSaveVaultBackup =
    onSaveVaultBackupProp ??
    (store ? () => store.saveManualOpfsVaultBackup('Home banner 1-click save') : undefined);
  const onSnoozeBackupReminder =
    onSnoozeBackupReminderProp ??
    (store ? (hours?: number) => store.snoozeBackupReminder(hours) : undefined);
  const backupSnoozed =
    (snapshot.settings.backupReminderSnoozedUntilMs ?? 0) > Date.now();
  const showHomeBackupNotice = Boolean(
    backupStatus &&
      (backupStatusProp
        ? backupStatus.showDismissibleBanner
        : backupStatus.hasRealData && backupStatus.needsReminder && !backupSnoozed)
  );
  const handleSaveVaultBackup = () => {
    if (backupSaving || !onSaveVaultBackup) return;
    setBackupSaving(true);
    void Promise.resolve(onSaveVaultBackup())
      .catch(() => undefined)
      .finally(() => setBackupSaving(false));
  };

  const onboardingInputId = useId();
  const today = todayDateIso();
  const pinnedName = snapshot.settings.pinnedLandingSpecies;
  const showOnboarding = !snapshot.settings.workspaceNameOnboarded;
  const sampleCountBySpecies = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const sp of snapshot.speciesProfiles) {
      const count = countSpeciesTestingRecords(snapshot, sp.name);
      if (count > 0) counts[sp.name.trim().toLowerCase()] = count;
    }
    return counts;
  }, [snapshot]);
  const showSummaryGrid = snapshot.settings.showHomeSummaryGrid !== false;

  const ignoredTaskIdSet = useMemo(
    () => new Set(snapshot.settings.ignoredTaskIds || []),
    [snapshot.settings.ignoredTaskIds]
  );

  // A chore stays on Home after its animal is sold, archived or deleted; the row marks the animal.
  const activeTasks = snapshot.tasks;

  const activeGestationRecords = useMemo(
    () =>
      snapshot.breedings.filter((b) =>
        ['Planned', 'Bred', 'Palpated Positive'].includes(b.status)
      ),
    [snapshot.breedings]
  );
  const activeGestations = activeGestationRecords.length;
  const openTasks = useMemo(
    () => countOpenTasks(activeTasks),
    [activeTasks]
  );
  // The summary strip counts the whole workspace, so each metric also records which species hold
  // the records it counts. One species opens its screen directly; several offer a species choice.
  const gestationSpeciesRows = useMemo(
    () =>
      snapshot.speciesProfiles
        .map((sp) => ({
          name: sp.name,
          count: activeGestationRecords.filter((b) => b.species === sp.name).length,
        }))
        .filter((row) => row.count > 0),
    [snapshot.speciesProfiles, activeGestationRecords]
  );
  const taskSpeciesRows = useMemo(
    () =>
      snapshot.speciesProfiles
        .map((sp) => ({
          name: sp.name,
          count: countOpenTasks(activeTasks.filter((t) => t.species === sp.name)),
        }))
        .filter((row) => row.count > 0),
    [snapshot.speciesProfiles, activeTasks]
  );
  const fallbackSpeciesName = snapshot.speciesProfiles[0]?.name;
  const gestationTargetName = gestationSpeciesRows[0]?.name ?? fallbackSpeciesName;
  const taskTargetName = taskSpeciesRows[0]?.name ?? fallbackSpeciesName;
  const focusSpeciesSection = () => {
    speciesHeadingRef.current?.focus();
  };
  const openGestations = () => {
    if (gestationSpeciesRows.length > 1) {
      setSummaryPicker((cur) => (cur === 'gestations' ? null : 'gestations'));
      return;
    }
    setSummaryPicker(null);
    if (gestationTargetName) onOpenSpecies(gestationTargetName, 'breeding');
    else focusSpeciesSection();
  };
  const openTasksMetric = () => {
    if (taskSpeciesRows.length > 1) {
      setSummaryPicker((cur) => (cur === 'tasks' ? null : 'tasks'));
      return;
    }
    setSummaryPicker(null);
    if (taskTargetName) onOpenSpecies(taskTargetName, 'tasks');
    else focusSpeciesSection();
  };
  // Chores are the `tasks` module's records, and every home control below opens that screen. With
  // the module hidden the list cannot be reached, so its count and its due/overdue alert leave the
  // home screen too instead of advertising a screen that is switched off.
  const tasksEnabled = isAppRouteEnabled('tasks');
  const breedingEnabled = isAppRouteEnabled('breeding');
  const dashboardEnabled = isAppRouteEnabled('dashboard');
  const herdEnabled = isAppRouteEnabled('herd');

  const totalWorkspaceRecords =
    snapshot.animals.length +
    (snapshot.animalPhotos?.length ?? 0) +
    snapshot.breedings.length +
    snapshot.cages.length +
    snapshot.tasks.length +
    snapshot.careLogs.length +
    snapshot.shows.length;

  const withdrawalByAnimalId = useMemo(
    () => buildWithdrawalByAnimalMap(snapshot.careLogs, { todayIso: today }),
    [snapshot.careLogs, today]
  );

  const dismissedWithdrawalKeySet = useMemo(
    () =>
      new Set(
        (dismissedWithdrawalSpecies || [])
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      ),
    [dismissedWithdrawalSpecies]
  );

  const speciesAlertRows = useMemo(
    () =>
      snapshot.speciesProfiles.map((sp) => {
        const spKey = sp.name.trim().toLowerCase();
        const rawCleared = snapshot.settings.dismissedTaskGroupKeys?.[spKey];
        const dueAlert = evaluateSpeciesDueTasksAlert(activeTasks, sp.name, {
          todayIso: today,
          ignoredTaskIds: ignoredTaskIdSet,
          clearedGroupSignature: typeof rawCleared === 'string' ? rawCleared : undefined,
        });
        const dueTasks = dueAlert.tasks;
        const dueTaskIds = dueTasks.map((t) => t.id);
        const legacyDismissed = Array.isArray(rawCleared) ? new Set(rawCleared) : null;
        const showDueTaskAlert =
          tasksEnabled &&
          dueAlert.shouldShow &&
          (!legacyDismissed || dueTaskIds.some((id) => !legacyDismissed.has(id)));

        const arrivingAlert = evaluateSpeciesArrivingBabiesAlert(snapshot.breedings, sp, {
          todayIso: today,
        });
        const attentionAlert = evaluateSpeciesNeedsAttentionAlert(snapshot.animals, sp.name);
        const withdrawalAlert = evaluateSpeciesActiveWithdrawalsAlert(
          snapshot.animals,
          snapshot.careLogs,
          sp.name,
          {
            todayIso: today,
            withdrawalByAnimalId,
            dismissedSpeciesKeys: dismissedWithdrawalKeySet,
          }
        );
        // The reminder opens the memo screen, so it is part of that module's surface: with `memo`
        // hidden the pad cannot be reached, and a reminder whose "Open Pad" lands on All Species is
        // worse than no reminder. Suppressed here rather than at the button, so the row carries the
        // same answer everywhere it is read.
        const memoAlertRaw = evaluateSpeciesMemoReminderAlert(sp, {
          dismissedSignature: snapshot.settings.dismissedMemoAlertSignatures?.[spKey],
        });
        const memoAlert = isAppRouteEnabled('memo')
          ? memoAlertRaw
          : { ...memoAlertRaw, shouldShow: false };
        const cagesOccupancy = evaluateSpeciesCagesOccupancy(
          snapshot.cages,
          snapshot.animals,
          sp.name
        );

        return {
          sp,
          dueAlert,
          dueTasks,
          dueTaskIds,
          showDueTaskAlert,
          arrivingAlert,
          attentionAlert,
          withdrawalAlert,
          memoAlert,
          cagesOccupancy,
        };
      }),
    [
      snapshot.speciesProfiles,
      snapshot.settings.dismissedTaskGroupKeys,
      snapshot.settings.dismissedMemoAlertSignatures,
      snapshot.breedings,
      snapshot.animals,
      snapshot.cages,
      snapshot.careLogs,
      activeTasks,
      today,
      ignoredTaskIdSet,
      withdrawalByAnimalId,
      dismissedWithdrawalKeySet,
      tasksEnabled,
    ]
  );

  const agendaTasks = useMemo(
    () =>
      breedingEnabled
        ? snapshot.tasks
        : snapshot.tasks.filter((task) => !task.linkedBreedingId),
    [snapshot.tasks, breedingEnabled]
  );

  const agenda = useMemo(
    () =>
      buildMultiSpeciesAgenda({
        tasks: agendaTasks,
        animals: snapshot.animals,
        // Breeding items, breeding-linked tasks and their counts belong to the breeding module;
        // with it hidden the agenda must not advertise a due date or a door into the hidden screen.
        breedings: breedingEnabled ? snapshot.breedings : [],
        speciesProfiles: snapshot.speciesProfiles,
        calendarSync: snapshot.settings.calendarSync,
        todayIso: today,
        horizonDays: agendaHorizonDays,
        speciesFilter: agendaSpeciesFilter || undefined,
      }),
    [
      agendaTasks,
      snapshot.animals,
      snapshot.breedings,
      snapshot.speciesProfiles,
      snapshot.settings.calendarSync,
      today,
      agendaHorizonDays,
      agendaSpeciesFilter,
      breedingEnabled,
    ]
  );

  const handleDropOnCard = (targetId: string) => {
    if (!draggedSpeciesId || draggedSpeciesId === targetId) {
      setDraggedSpeciesId(null);
      setDragOverSpeciesId(null);
      return;
    }
    const ids = snapshot.speciesProfiles.map((sp) => sp.id);
    const fromIdx = ids.indexOf(draggedSpeciesId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx !== -1 && toIdx !== -1) {
      const nextIds = [...ids];
      const [moved] = nextIds.splice(fromIdx, 1);
      nextIds.splice(toIdx, 0, moved);
      onReorderSpeciesCards(nextIds);
    }
    setDraggedSpeciesId(null);
    setDragOverSpeciesId(null);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Workspace title header. The page title comes first, then the pre-alpha notice. (ALLSPECIES-HEADER-ORDER-1) */}
      <section className="space-y-3.5">
        <div className="space-y-1.5 max-w-2xl">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-balance pt-1">
            {snapshot.settings.workspaceName || 'My Workspace'}
          </h2>
          <div
            role="note"
            className="flex items-start gap-2 px-3 py-2 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)]/70 text-xs text-[var(--workspace-ink)]"
          >
            <AlertTriangle
              className="w-3.5 h-3.5 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <span>
              <strong>Pre-alpha:</strong> Use at your own risk — always back up your data before
              upgrading or deleting records.
            </span>
          </div>
        </div>
      </section>

      {/* Secondary workspace intro and summary. It sits directly after the title header and
          pre-alpha notice, above the start-herd card, notices and species cards, so
          "Choose a livestock species below..." reads true and Tab moves down the page in order. */}
      <section className="space-y-3.5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="space-y-0.5">
            <p className="text-xs text-[var(--workspace-muted)]">
              The Free Pedigree Project &mdash; Multi-Species Management System
            </p>
            <p className="text-xs text-[var(--workspace-muted)]">
              100% local app ownership — offline-first with zero cloud lock-in.
            </p>
          </div>
          <p className="text-sm text-[var(--workspace-muted)]">
            Choose a livestock species below to open its isolated workspace hub, manage records, or
            reorder cards to match your daily task route.
          </p>
          {isAppRouteEnabled('memo') && onOpenAllSpeciesMemo && (
            <button
              type="button"
              onClick={onOpenAllSpeciesMemo}
              className="hs-allmemo min-h-[44px] px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-2"
            >
              <StickyNote className="w-4 h-4" aria-hidden="true" />
              Open All Species Memo Pad
            </button>
          )}
        </div>

        {/* Ultra-Compact Optional 4-Metric Summary Bar. Each item is a control that opens the
            screen or section where those records are seen. Flex-wrap, not a grid: the narrow-screen
            reflow rule turns every grid-cols track into one column, which stacked the four items as
            four rows on a 360 px phone. */}
        {showSummaryGrid && (
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-xl px-0.5 py-1 flex flex-wrap items-stretch gap-0.5 sm:gap-1">
                <button
                  type="button"
                  onClick={focusSpeciesSection}
                  aria-label={`Species: ${snapshot.speciesProfiles.length}, open species list`}
                  className="grow shrink-0 min-h-[28px] px-1 sm:px-2.5 py-1 rounded-lg flex items-center justify-between gap-0.5 sm:gap-1.5 text-left hover:bg-[var(--workspace-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] transition-colors"
                >
                  <span className="text-[11px] text-[var(--workspace-muted)] whitespace-nowrap">Species</span>
                  <span className="font-mono text-xs font-semibold tabular-nums">
                    {snapshot.speciesProfiles.length}
                  </span>
                </button>
                {breedingEnabled && (
                  <button
                    type="button"
                    onClick={openGestations}
                    aria-expanded={gestationSpeciesRows.length > 1 ? summaryPicker === 'gestations' : undefined}
                    aria-controls={gestationSpeciesRows.length > 1 && summaryPicker === 'gestations' ? `${summaryPickerId}-gestations` : undefined}
                    aria-label={
                      gestationSpeciesRows.length > 1
                        ? `Gestations: ${activeGestations}, choose species to open Breeding Record`
                        : gestationTargetName
                          ? `Gestations: ${activeGestations}, open ${gestationTargetName} Breeding Record`
                          : `Gestations: ${activeGestations}, open species list`
                    }
                    className="grow shrink-0 min-h-[28px] px-1 sm:px-2.5 py-1 rounded-lg flex items-center justify-between gap-0.5 sm:gap-1.5 text-left hover:bg-[var(--workspace-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] transition-colors"
                  >
                    <span className="text-[11px] text-[var(--workspace-muted)] whitespace-nowrap">Gestations</span>
                    <span className="font-mono text-xs font-semibold tabular-nums">
                      {activeGestations}
                    </span>
                  </button>
                )}
                {tasksEnabled && (
                  <button
                    type="button"
                    onClick={openTasksMetric}
                    aria-expanded={taskSpeciesRows.length > 1 ? summaryPicker === 'tasks' : undefined}
                    aria-controls={taskSpeciesRows.length > 1 && summaryPicker === 'tasks' ? `${summaryPickerId}-tasks` : undefined}
                    aria-label={
                      taskSpeciesRows.length > 1
                        ? `Open Tasks: ${openTasks}, choose species to open Tasks`
                        : taskTargetName
                          ? `Open Tasks: ${openTasks}, open ${taskTargetName} Tasks`
                          : `Open Tasks: ${openTasks}, open species list`
                    }
                    className="grow shrink-0 min-h-[28px] px-1 sm:px-2.5 py-1 rounded-lg flex items-center justify-between gap-0.5 sm:gap-1.5 text-left hover:bg-[var(--workspace-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] transition-colors"
                  >
                    <span className="text-[11px] text-[var(--workspace-muted)] whitespace-nowrap">
                      Open Tasks
                    </span>
                    <span className="font-mono text-xs font-semibold tabular-nums">
                      {openTasks}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenSettings?.()}
                  aria-label={`Startup: ${pinnedName ? pinnedName : 'Home'}, open startup setting in Settings`}
                  className="grow shrink min-w-0 min-h-[28px] px-1 sm:px-2.5 py-1 rounded-lg flex items-center justify-between gap-0.5 sm:gap-1.5 text-left hover:bg-[var(--workspace-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] transition-colors"
                >
                  <span className="text-[11px] text-[var(--workspace-muted)] whitespace-nowrap">Startup</span>
                  <span className="text-[11px] font-semibold truncate">
                    {pinnedName ? `${pinnedName}` : 'Home'}
                  </span>
                </button>
              </div>
              {breedingEnabled && summaryPicker === 'gestations' && gestationSpeciesRows.length > 1 && (
                <div
                  id={`${summaryPickerId}-gestations`}
                  role="group"
                  aria-label="Open Breeding Record by species"
                  className="flex flex-wrap items-center gap-1.5 px-0.5 text-[11px]"
                >
                  <span className="text-[var(--workspace-muted)]">Breeding Record for:</span>
                  {gestationSpeciesRows.map((row) => (
                    <button
                      key={row.name}
                      type="button"
                      onClick={() => {
                        setSummaryPicker(null);
                        onOpenSpecies(row.name, 'breeding');
                      }}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] font-medium"
                    >
                      {row.name} ({row.count})
                    </button>
                  ))}
                </div>
              )}
              {tasksEnabled && summaryPicker === 'tasks' && taskSpeciesRows.length > 1 && (
                <div
                  id={`${summaryPickerId}-tasks`}
                  role="group"
                  aria-label="Open Tasks by species"
                  className="flex flex-wrap items-center gap-1.5 px-0.5 text-[11px]"
                >
                  <span className="text-[var(--workspace-muted)]">Tasks for:</span>
                  {taskSpeciesRows.map((row) => (
                    <button
                      key={row.name}
                      type="button"
                      onClick={() => {
                        setSummaryPicker(null);
                        onOpenSpecies(row.name, 'tasks');
                      }}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] font-medium"
                    >
                      {row.name} ({row.count})
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onHideSummaryGrid}
              className="self-end sm:self-center inline-flex items-center justify-center min-h-[32px] min-w-fit px-2.5 py-1 rounded-lg text-[11px] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] underline whitespace-nowrap shrink-0"
            >
              Hide strip
            </button>
          </div>
        )}
      </section>

      {/*
        EMPTY-HOME-CTA-1: on an empty herd, raise the one action above the notices so the
        "Register your first animal" button is visible without scrolling at 390 x 844. The intro
        and summary stay above it and still leave the button on the first screen.
      */}
      {snapshot.animals.length === 0 &&
        snapshot.speciesProfiles.length > 0 &&
        isAppRouteEnabled('herd') && (
        <section
          className="bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] rounded-2xl p-3 sm:p-4 space-y-2"
        >
          <h2 className="font-display text-lg font-semibold">Start your herd</h2>
          <button
            type="button"
            onClick={() => {
              const speciesName = snapshot.speciesProfiles[0].name;
              try {
                getSafeSessionStorage()?.setItem(FIRST_ANIMAL_DOOR_KEY, speciesName);
              } catch {
                // Blocked storage: the herd keeps its own Register button, so nothing is lost.
              }
              onOpenSpecies(speciesName, 'herd');
            }}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold"
          >
            Register your first animal
          </button>
        </section>
      )}

      <section aria-label="Home notices" className="flex flex-col gap-2">
        {showHomeBackupNotice && backupStatus && (
          <div
            role="status"
            aria-label="Backup reminder"
            className="rounded-xl border border-[var(--workspace-terracotta)] bg-[var(--workspace-terracotta-tint)] px-3 py-2 text-xs flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2 min-w-0">
              <ShieldAlert
                className="w-4 h-4 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <p
                className="font-semibold leading-snug text-[var(--workspace-ink)]"
                title={backupStatus.detail}
              >
                {backupStatus.headline}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
              {opfsSupported && onSaveVaultBackup && (
                <button
                  type="button"
                  disabled={backupSaving}
                  aria-busy={backupSaving}
                  onClick={handleSaveVaultBackup}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold whitespace-nowrap disabled:opacity-60"
                >
                  {backupSaving ? 'Saving...' : 'Save a backup'}
                </button>
              )}
              {onOpenImportExportHub && (
                <button
                  type="button"
                  onClick={() => onOpenImportExportHub('backup')}
                  className="min-h-[36px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold whitespace-nowrap"
                >
                  Open Backups
                </button>
              )}
              {onSnoozeBackupReminder && (
                <button
                  type="button"
                  onClick={() => void onSnoozeBackupReminder(24)}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-[11px] font-medium whitespace-nowrap"
                >
                  Remind me in 24 hours
                </button>
              )}
            </div>
          </div>
        )}

        <SampleDataNotice
          snapshot={snapshot}
          compact
          onRemoveAllSampleData={onRemoveAllSampleData}
          onRemoveSpeciesSampleData={onRemoveSpeciesSampleData}
          onLoadSampleData={onLoadSampleData}
          // The sample herd's own door, on the first screen: the species card's Open Hub is below it.
          onOpenSpecies={
            herdEnabled ? (speciesName) => onOpenSpecies(speciesName, 'herd') : undefined
          }
        />

        <SampleDataNudges
          snapshot={snapshot}
          variant="home"
          compact
          onRemoveSampleAnimals={onRemoveAllSampleData}
        />

        {/* Device Capability Onboarding & Low-Memory Protection Box */}
        {deviceCapability && (
          <DeviceCapabilityCard
            location="home"
            controller={deviceCapability}
            settings={snapshot.settings}
            totalWorkspaceRecords={totalWorkspaceRecords}
            isOnboardingActive={showOnboarding}
            onApplyLowMemorySettings={onApplyLowMemorySettings}
            onOpenSettings={onOpenSettings}
          />
        )}
      </section>

      {/* First-Time Workspace / Farm Name Onboarding Prompt */}
      {showOnboarding && (
        <section
          aria-label="Set Your Farm Name"
          className="bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] rounded-2xl p-4 sm:p-5 space-y-3"
        >
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold">
              Welcome — Name Your Farm
            </h2>
            <p className="text-xs text-[var(--workspace-muted)]">
              This name appears on your dashboard and printed pedigrees. You can change it
              anytime in Settings.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitFarmName(farmNameKey);
            }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <label htmlFor={onboardingInputId} className="sr-only">
              Farm / Rabbitry Name
            </label>
            <input
              id={onboardingInputId}
              type="text"
              placeholder="e.g. Willow Creek Rabbitry"
              value={onboardingWorkspaceName}
              onChange={(e) => setOnboardingWorkspaceName(e.target.value)}
              className="flex-1 min-w-0 min-h-[42px] px-3.5 py-2 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-sm"
            />
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <button
                type="submit"
                disabled={savingFarmName || blockedFarmNameKey === farmNameKey}
                aria-busy={savingFarmName || blockedFarmNameKey === farmNameKey}
                className="min-h-[42px] max-w-full px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Save Farm Name</span>
              </button>
            </div>
          </form>
        </section>
      )}


      {/* Reorderable Species Hub Cards Grid. It sits below the title, intro and summary, start-herd
          card, notices and first-run doors, with Add Species and Import/Export below the cards at
          every width (ALLSPECIES-HEADER-ORDER-1). DOM order matches the visual order so keyboard
          focus does not jump around the page. */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            ref={speciesHeadingRef}
            tabIndex={-1}
            className="font-display text-xl font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] rounded"
          >
            Species ({snapshot.speciesProfiles.length})
          </h2>
          <span className="text-xs text-[var(--workspace-muted)]">
            Use ↑ ↓ arrows (or drag a card) to sort
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {speciesAlertRows.map(
            (
              {
                sp,
                dueAlert,
                dueTasks,
                dueTaskIds,
                showDueTaskAlert,
                arrivingAlert,
                attentionAlert,
                withdrawalAlert,
                memoAlert,
                cagesOccupancy,
              },
              index
            ) => {
            const isFirst = index === 0;
            const isLast = index === snapshot.speciesProfiles.length - 1;
            // The arriving-babies alert holds one row per breeding, so the count is dams due, not
            // offspring: name the dam with her own species word, singular or plural.
            const damWord = sp.femaleLabel?.trim() || 'Dam';
            const isDragTarget =
              dragOverSpeciesId === sp.id && draggedSpeciesId !== null && draggedSpeciesId !== sp.id;

            return (
              <article
                key={sp.id}
                draggable
                onDragStart={(e: React.DragEvent<HTMLElement>) => {
                  setDraggedSpeciesId(sp.id);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e: React.DragEvent<HTMLElement>) => {
                  e.preventDefault();
                  if (dragOverSpeciesId !== sp.id) {
                    setDragOverSpeciesId(sp.id);
                  }
                }}
                onDragLeave={() => {
                  if (dragOverSpeciesId === sp.id) {
                    setDragOverSpeciesId(null);
                  }
                }}
                onDrop={(e: React.DragEvent<HTMLElement>) => {
                  e.preventDefault();
                  handleDropOnCard(sp.id);
                }}
                onDragEnd={() => {
                  setDraggedSpeciesId(null);
                  setDragOverSpeciesId(null);
                }}
                className={`hs-card bg-[var(--workspace-surface)] border rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isDragTarget
                    ? 'border-[var(--workspace-sage)] ring-2 ring-[var(--workspace-sage)]/40'
                    : 'border-[var(--workspace-border)]'
                }`}
              >
                <div className="space-y-3">
                  {/* Card Header: Drag Grip + Invisibly Linked Name + Open Hub + Reorder Arrows */}
                  <div className="hs-head flex items-center justify-between gap-2">
                    <div className="flex items-start gap-1.5 min-w-0 flex-1">
                      <span
                        title="Drag card to reorder"
                        className="text-[var(--workspace-muted)] cursor-grab active:cursor-grabbing hidden sm:inline-flex shrink-0 mt-1"
                        aria-hidden="true"
                      >
                        <GripVertical className="w-4 h-4" />
                      </span>
                      {/* Two rows: the name button, then the sample badge beside the card index. */}
                      <div className="min-w-0 flex-1 space-y-1">
                        <h3 className="font-display text-lg font-semibold leading-snug min-w-0">
                          {dashboardEnabled ? (
                            <button
                              type="button"
                              onClick={() => onOpenSpecies(sp.name, 'dashboard')}
                              aria-label={`Open ${sp.name} hub`}
                              className="rounded text-left text-inherit font-inherit max-w-full min-w-[24px] min-h-[24px] px-1 -mx-1 inline-flex items-center hover:opacity-80 focus-visible:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)] cursor-pointer break-words"
                            >
                              {sp.name}
                            </button>
                          ) : (
                            <span className="px-1 -mx-1 inline-block break-words">{sp.name}</span>
                          )}
                        </h3>
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          {sampleCountBySpecies[sp.name.trim().toLowerCase()] > 0 && (
                            <span
                              title="This species still holds sample records — remove them from the sample-data strip"
                              className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-md bg-[var(--workspace-sage-tint)] text-[var(--workspace-sage)] border border-[var(--workspace-sage)]/40 shrink-0 whitespace-nowrap"
                            >
                              Sample · {sampleCountBySpecies[sp.name.trim().toLowerCase()].toLocaleString()}
                            </span>
                          )}
                          <span className="text-[11px] font-mono text-[var(--workspace-muted)] tabular-nums shrink-0">
                            #{index + 1}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="hs-actions flex items-center gap-1.5 shrink-0">
                      {dashboardEnabled && (
                        <button
                          type="button"
                          onClick={() => onOpenSpecies(sp.name, 'dashboard')}
                          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold hover:opacity-95 transition-opacity inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          Open Hub
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                      )}

                      <div
                        role="group"
                        aria-label={`Reorder ${sp.name} card`}
                        className="hs-reorder inline-flex items-center rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-0.5 shrink-0"
                      >
                        {index > 1 && (
                          <button
                            type="button"
                            onClick={() => onMoveSpeciesCard(sp.id, 'top')}
                            aria-label={`Move ${sp.name} to top`}
                            className="min-h-[32px] min-w-[28px] rounded-md text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center transition-colors"
                          >
                            <ArrowUpToLine className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isFirst}
                          onClick={() => onMoveSpeciesCard(sp.id, 'up')}
                          aria-label={`Move ${sp.name} up`}
                          className="min-h-[32px] min-w-[28px] rounded-md text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center transition-colors"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isLast}
                          onClick={() => onMoveSpeciesCard(sp.id, 'down')}
                          aria-label={`Move ${sp.name} down`}
                          className="min-h-[32px] min-w-[28px] rounded-md text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center transition-colors"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Active Medication Withdrawal Safety Alert (closable until app reload) */}
                  {withdrawalAlert.shouldShow && (
                    <div
                      role="status"
                      className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <ShieldAlert
                            className="w-4 h-4 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--workspace-ink)] font-mono tabular-nums">
                              {withdrawalAlert.items.length} Medication Withdrawal Hold
                              {withdrawalAlert.items.length === 1 ? '' : 's'}
                            </div>
                            <div className="text-[11px] text-[var(--workspace-muted)] break-words whitespace-normal">
                              {withdrawalAlert.items
                                .slice(0, 2)
                                .map(
                                  (item) =>
                                    `${item.animal.name} (${item.evaluation.shortCountdownLabel} · clears ${formatReadableDate(item.evaluation.clearDateIso)})`
                                )
                                .join(' · ')}
                              {withdrawalAlert.items.length > 2
                                ? ` +${withdrawalAlert.items.length - 2} more`
                                : ''}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {herdEnabled && (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenWithdrawalHerd
                                  ? onOpenWithdrawalHerd(sp.name)
                                  : onOpenSpecies(sp.name, 'herd')
                              }
                              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-terracotta)]/50 text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold whitespace-nowrap"
                            >
                              View Herd
                            </button>
                          )}
                          {onDismissWithdrawalAlert && (
                            <button
                              type="button"
                              onClick={() => onDismissWithdrawalAlert(sp.name)}
                              title="Close withdrawal alert until reload"
                              aria-label={`Close ${sp.name} withdrawal alert`}
                              className="min-h-[32px] min-w-[32px] rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Babies About to Arrive Alert (gestation nearly complete) */}
                  {breedingEnabled && arrivingAlert.shouldShow && (
                    <div className="hs-box p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] space-y-2 text-xs">
                      <div className="hs-alert flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <Baby
                            className="w-4 h-4 text-[var(--workspace-sage)] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--workspace-ink)]">
                              {arrivingAlert.items.length}{' '}
                              {arrivingAlert.items.length === 1
                                ? damWord
                                : pluralizeSpeciesLabel(damWord)}{' '}
                              Due Soon
                            </div>
                            <div className="text-[11px] text-[var(--workspace-muted)] break-words whitespace-normal">
                              {arrivingAlert.items
                                .slice(0, 2)
                                .map((item) => `${item.breeding.damName} (${item.timingLabel})`)
                                .join(' · ')}
                              {arrivingAlert.items.length > 2
                                ? ` +${arrivingAlert.items.length - 2} more`
                                : ''}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenSpecies(sp.name, 'breeding')}
                          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold whitespace-nowrap shrink-0"
                        >
                          View Breeding Record
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Needs Attention Animals Notice (e.g., quick-added unlisted parents) */}
                  {attentionAlert.shouldShow && (
                    <div className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)]/80 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <AlertCircle
                            className="w-4 h-4 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--workspace-ink)]">
                              {attentionAlert.animals.length}{' '}
                              {attentionAlert.animals.length === 1 ? 'Record' : 'Records'} Need
                              Attention
                            </div>
                            <div className="text-[11px] text-[var(--workspace-muted)] break-words whitespace-normal">
                              {attentionAlert.animals
                                .slice(0, 2)
                                .map((a) => a.name)
                                .join(' · ')}
                              {attentionAlert.animals.length > 2
                                ? ` +${attentionAlert.animals.length - 2} more`
                                : ''}
                            </div>
                          </div>
                        </div>
                        {herdEnabled && (
                          <button
                            type="button"
                            onClick={() => onOpenSpecies(sp.name, 'herd')}
                            className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-terracotta)]/50 text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold whitespace-nowrap shrink-0"
                          >
                            Review
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Over-Capacity Housing Welfare Alert (owned by the Cages module) */}
                  {isAppRouteEnabled('cages') && cagesOccupancy.shouldShowOverCapacityAlert &&
                    (dashboardEnabled || herdEnabled) && (
                    <div
                      role="status"
                      className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-danger)] space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <AlertTriangle
                            className="w-4 h-4 text-[var(--workspace-danger)] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--workspace-ink)] font-mono tabular-nums">
                              {cagesOccupancy.totalOverCapacityCount}{' '}
                              {cagesOccupancy.totalOverCapacityCount === 1
                                ? 'Cage Over Capacity'
                                : 'Cages Over Capacity'}
                            </div>
                            <div className="text-[11px] text-[var(--workspace-muted)] break-words whitespace-normal font-mono tabular-nums">
                              {cagesOccupancy.overCapacityCages
                                .slice(0, 2)
                                .map((ev) => `${ev.cage.label} (${ev.ratioLabel})`)
                                .join(' · ')}
                              {cagesOccupancy.overCapacityCages.length > 2
                                ? ` +${cagesOccupancy.overCapacityCages.length - 2} more`
                                : ''}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenSpecies(sp.name, dashboardEnabled ? 'dashboard' : 'herd')
                          }
                          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-danger)]/50 text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold whitespace-nowrap shrink-0"
                        >
                          Inspect Cages
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Due / Overdue Tasks Alert (only shown when non-ignored tasks are due/overdue) */}
                  {showDueTaskAlert && (
                    <div className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] space-y-2 text-xs">
                      <div className="flex items-start gap-2">
                        <AlertTriangle
                          className="w-4 h-4 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--workspace-ink)] font-mono tabular-nums">
                            {dueTasks.length} Due / Overdue Task
                            {dueTasks.length === 1 ? '' : 's'}
                          </div>
                          <div className="text-[11px] text-[var(--workspace-muted)] break-words whitespace-normal">
                            {dueTasks
                              .slice(0, 2)
                              .map((t) => {
                                const linkedAnimal = t.linkedAnimalId
                                  ? snapshot.animals.find((a) => a.id === t.linkedAnimalId)
                                  : undefined;
                                const status = linkedAnimalStatusLabel(linkedAnimal);
                                const label = formatSystemTaskTitle(
                                  t,
                                  snapshot.settings.calendarSync,
                                  {
                                    animals: snapshot.animals,
                                    breedings: snapshot.breedings,
                                    speciesProfiles: snapshot.speciesProfiles,
                                  }
                                );
                                return status ? `${label} (${status})` : label;
                              })
                              .join(' · ')}
                            {dueTasks.length > 2 ? ` +${dueTasks.length - 2} more` : ''}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenSpecies(sp.name, 'tasks')}
                          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold whitespace-nowrap"
                        >
                          Do Tasks
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onClearTaskAlertGroup(sp.name, dueAlert.groupSignature)
                          }
                          className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
                        >
                          Clear Alert
                        </button>
                        <button
                          type="button"
                          onClick={() => onIgnoreTaskAlerts(dueTaskIds)}
                          className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] whitespace-nowrap"
                        >
                          Ignore Permanently
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Subtle Memo Pad Notes Reminder (closable; returns automatically when memo text is edited) */}
                  {memoAlert.shouldShow && (
                    <div className="hs-box p-2.5 rounded-xl bg-[var(--workspace-canvas)]/70 border border-[var(--workspace-border)] text-xs">
                      <div className="hs-memo flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <StickyNote
                            className="w-3.5 h-3.5 text-[var(--workspace-muted)] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="font-medium text-[var(--workspace-ink)]">
                              Memo Pad
                            </div>
                            <div className="text-[11px] text-[var(--workspace-muted)] break-words whitespace-normal">
                              {memoAlert.previewText}
                            </div>
                          </div>
                        </div>
                        <div className="hs-memo-actions flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onOpenSpecies(sp.name, 'memo')}
                            className="min-h-[28px] px-2 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] whitespace-nowrap"
                          >
                            Open Memo Pad
                          </button>
                          <button
                            type="button"
                            onClick={() => onDismissMemoAlert?.(sp.name, memoAlert.signature)}
                            title="Close memo reminder (reappears if memo pad is edited)"
                            aria-label={`Close ${sp.name} memo reminder`}
                            className="min-h-[28px] min-w-[28px] rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Add Species & Import/Export Hub CTAs below all species cards */}
        <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onNavigateToAddSpecies}
            className="w-full min-h-[48px] px-5 py-3 rounded-2xl border border-dashed border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)]/50 text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
            Add Species (Configure Livestock &amp; Prefix in Settings)
          </button>

          {onOpenImportExportHub && (
            <button
              type="button"
              onClick={() => onOpenImportExportHub('all')}
              className="w-full min-h-[48px] px-5 py-3 rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)]/50 text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ArrowLeftRight className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden="true" />
              Open Import / Export
            </button>
          )}
        </div>
      </section>

      {/* Multi-Species Week-Ahead Workspace Agenda (All Added Species) */}
      {tasksEnabled && snapshot.speciesProfiles.length > 0 && (
        <section
          aria-label="Week Ahead — Next 7 Days"
          className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl overflow-hidden"
        >
          <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setAgendaOpen((prev) => !prev)}
              aria-expanded={agendaOpen}
              aria-label={`Week Ahead — Next ${agendaHorizonDays} Days`}
              className="flex items-center gap-2 text-left min-w-0 min-h-6"
            >
              <CalendarDays className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
              <span className="text-xs sm:text-sm font-semibold text-[var(--workspace-ink)]">
                Week Ahead &mdash; Next {agendaHorizonDays} Days
              </span>
              <span className="text-[11px] font-mono tabular-nums text-[var(--workspace-muted)]">
                {agenda.items.length === 0
                  ? 'Clear'
                  : `${agenda.overdueCount > 0 ? `${agenda.overdueCount} overdue · ` : ''}${agenda.todayCount} today · ${agenda.upcomingCount} upcoming`}
              </span>
              {agendaOpen ? (
                <ChevronUp className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[var(--workspace-muted)] shrink-0" aria-hidden="true" />
              )}
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {onExportTasksToCalendar && isAppRouteEnabled('ics-calendar') && (
                <button
                  type="button"
                  disabled={agenda.exportableTasks.length === 0}
                  onClick={() =>
                    onExportTasksToCalendar(
                      agenda.exportableTasks,
                      agendaSpeciesFilter
                        ? `${agendaSpeciesFilter}-next-${agendaHorizonDays}d-agenda`
                        : `workspace-all-species-next-${agendaHorizonDays}d-agenda`
                    )
                  }
                  className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-[11px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Export calendar (.ICS) ({agenda.exportableTasks.length})
                </button>
              )}
            </div>
          </div>

          {agendaOpen && (
            <div className="px-4 pb-4 pt-2 border-t border-[var(--workspace-border)] space-y-3 bg-[var(--workspace-canvas)]/45">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAgendaHorizonDays(7)}
                    aria-pressed={agendaHorizonDays === 7}
                    className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                      agendaHorizonDays === 7
                        ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-[var(--workspace-sage)]'
                        : 'bg-[var(--workspace-surface)] text-[var(--workspace-ink)] border-[var(--workspace-border)]'
                    }`}
                  >
                    Next 7 Days
                  </button>
                  <button
                    type="button"
                    onClick={() => setAgendaHorizonDays(14)}
                    aria-pressed={agendaHorizonDays === 14}
                    className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                      agendaHorizonDays === 14
                        ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] border-[var(--workspace-sage)]'
                        : 'bg-[var(--workspace-surface)] text-[var(--workspace-ink)] border-[var(--workspace-border)]'
                    }`}
                  >
                    Next 14 Days
                  </button>
                </div>

                {snapshot.speciesProfiles.length > 1 && (
                  <select
                    aria-label="Filter agenda by added species"
                    value={agendaSpeciesFilter}
                    onChange={(e) => setAgendaSpeciesFilter(e.target.value)}
                    className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                  >
                    <option value="">All Added Species ({snapshot.speciesProfiles.length})</option>
                    {snapshot.speciesProfiles.map((sp) => (
                      <option key={sp.id} value={sp.name}>
                        {sp.name} Only
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {agenda.items.length === 0 ? (
                <div className="py-4 text-center text-xs text-[var(--workspace-muted)]">
                  {agendaHorizonDays === 7
                    ? 'No tasks or expected births scheduled within the next 7 days. Switch to Next 14 Days above, or add a task in Tasks.'
                    : 'No tasks or expected births scheduled within the next 14 days. Add a task in Tasks to see it here.'}
                </div>
              ) : (
                <ul className="divide-y divide-[var(--workspace-border)]/70 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] overflow-hidden">
                  {agenda.items.map((item) => (
                    <li
                      key={item.id}
                      className="px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        {item.kind === 'task' && item.task && onToggleTaskCompleted ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (item.task) onToggleTaskCompleted(item.task);
                            }}
                            aria-label={`Complete task ${item.title}`}
                            title="Mark task completed"
                            className="w-6 h-6 mt-0.5 rounded border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] flex items-center justify-center shrink-0"
                          />
                        ) : (
                          <Baby
                            className="w-4 h-4 mt-0.5 text-[var(--workspace-sage)] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--workspace-ink)] break-words whitespace-normal">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-[var(--workspace-muted)]">
                            <span
                              className={`font-mono font-medium mr-1.5 ${
                                item.isOverdue
                                  ? 'text-[var(--workspace-danger)]'
                                  : item.isDueToday
                                    ? 'text-[var(--workspace-terracotta)]'
                                    : 'text-[var(--workspace-ink)]'
                              }`}
                            >
                              {item.dueDateIso}
                              {item.isOverdue
                                ? ' (Overdue)'
                                : item.isDueToday
                                  ? ' (Today)'
                                  : ''}
                            </span>
                            &middot; {item.subtitle}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onOpenSpecies(
                            item.species,
                            item.kind === 'birth'
                              ? 'breeding'
                              : dashboardEnabled
                                ? 'dashboard'
                                : 'tasks'
                          )
                        }
                        className="self-start sm:self-center min-h-[28px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-[11px] font-medium whitespace-nowrap shrink-0"
                      >
                        Open {item.species}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
