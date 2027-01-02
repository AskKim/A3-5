/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The species hub tasks block, moved out of `SpeciesHubBlocks` unchanged.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/SpeciesHubBlocks.tsx` (SWEEP-2026-12-27 R10(a)); SpeciesHubBlocks calls this renderer with the same values the inline map read. No hooks here.
 */

import { Suspense } from 'react';
import { formatSystemTaskTitle } from '@askkim/pedigree-calendar/calendarExport';
import {
  formatReadableDate,
  todayDateIso,
  linkedAnimalStatusLabel,
  type BreedingRecord,
} from '../../domain/models';
import type { BreedingTaskOutcomeUndo } from '../../domain/models/breedingOutcomePatch';
import { isBirthCheckTask, isPalpationTask, isWeaningTask } from '../../domain/taskMaster';
import { RouteErrorBoundary, RouteLoadingFallback } from '@utils/lazyRoute';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { HubCardHeader } from '../HubCardHeader';
import { SpeciesTaskListPrintButton } from '../speciesDashboard/SpeciesTaskListPrintButton';
import { NewTaskForm } from '../speciesDashboard/NewTaskForm';
import { BirthCheckoffTray, TaskQuickCheckoff, WeaningTray } from '../speciesDashboard/TaskCheckoffTray';
import { TaskRowActions, TaskRowHeader } from '../speciesDashboard/TaskRowChrome';
import { BackupReminderTaskRow } from '../tasks/BackupReminderTaskRow';
import { SaveFailureNotice } from '../SaveFailureNotice';
import { ActionNotice } from '../ActionNotice';
import { localSaveNotice } from '../../app/localSaveNotice';
import { GanttChart, List, Plus } from 'lucide-react';
import type { SpeciesHubBlockId } from '../../domain/models';
import type { SpeciesHubBlockDeps, HubDragProps, SpeciesHubTaskState } from './shared';
import { SHARED_CLASS_2, SHARED_CLASS_3, SHARED_CLASS_4, SHARED_CLASS_5, SHARED_CLASS_7 } from './shared';

function outcomeBeforeCheckoff(breeding: BreedingRecord): BreedingTaskOutcomeUndo {
  return {
    status: breeding.status,
    palpationResult: breeding.palpationResult,
    palpationDateIso: breeding.palpationDateIso,
    actualBirthDateIso: breeding.actualBirthDateIso,
    liveCount: breeding.liveCount,
    stillbornCount: breeding.stillbornCount,
    weanedCount: breeding.weanedCount,
    weanedDateIso: breeding.weanedDateIso,
  };
}

export function renderTasksBlock(
  deps: SpeciesHubBlockDeps,
  speciesProfile: SpeciesHubBlockDeps['speciesProfile'],
  onNavigate: SpeciesHubBlockDeps['onNavigate'],
  animals: SpeciesHubBlockDeps['animals'],
  breedings: SpeciesHubBlockDeps['breedings'],
  onOpenAnimal: SpeciesHubBlockDeps['onOpenAnimal'],
  tasks: SpeciesHubBlockDeps['tasks'],
  today: SpeciesHubBlockDeps['today'],
  store: SpeciesHubBlockDeps['store'],
  blockId: SpeciesHubBlockId,
  index: number,
  dragProps: HubDragProps,
  cardClass: string,
  renderReorderControls: () => React.ReactNode,
  heldDoneTasks: SpeciesHubTaskState['heldDoneTasks'],
  heldUndoOutcomesRef: SpeciesHubTaskState['heldUndoOutcomesRef'],
  setReleasedDoneTaskIds: SpeciesHubTaskState['setReleasedDoneTaskIds'],
  displayTasks: SpeciesHubTaskState['displayTasks'],
  taskNotice: SpeciesHubTaskState['taskNotice'],
  taskNoticeTaskId: SpeciesHubTaskState['taskNoticeTaskId'],
  setTaskNoticeTaskId: SpeciesHubTaskState['setTaskNoticeTaskId'],
  palpationChoiceTaskId: SpeciesHubTaskState['palpationChoiceTaskId'],
  setPalpationChoiceTaskId: SpeciesHubTaskState['setPalpationChoiceTaskId'],
  outdatedTasks: SpeciesHubTaskState['outdatedTasks'],
  clearOutdatedConfirmOpen: SpeciesHubTaskState['clearOutdatedConfirmOpen'],
  setClearOutdatedConfirmOpen: SpeciesHubTaskState['setClearOutdatedConfirmOpen'],
  clearOutdatedBusy: SpeciesHubTaskState['clearOutdatedBusy'],
  clearOutdatedMessage: SpeciesHubTaskState['clearOutdatedMessage'],
  clearHubOutdatedTasks: SpeciesHubTaskState['clearHubOutdatedTasks'],
  dropHeldTask: SpeciesHubTaskState['dropHeldTask'],
  holdCompletedTask: SpeciesHubTaskState['holdCompletedTask'],
): React.ReactNode {
  const {
    activeBirthCheckoffTaskId,
    setActiveBirthCheckoffTaskId,
    activeWeanCheckoffTaskId,
    setActiveWeanCheckoffTaskId,
    activeData,
    backupSyncStatus,
    baseId,
    breedingById,
    deviceId,
    herdById,
    highlightedTaskId,
    onDismissSyncConflict,
    onExportTaskToCalendar,
    onResolveSyncConflict,
    onOpenImportExportHub,
    openTasksCount,
    quickBirthDateIso,
    setQuickBirthDateIso,
    quickLiveCount,
    setQuickLiveCount,
    quickShiftPostBirth,
    setQuickShiftPostBirth,
    quickStillbornCount,
    setQuickStillbornCount,
    quickWeanDateIso,
    setQuickWeanDateIso,
    quickWeanedCount,
    setQuickWeanedCount,
    SchedulerGantt,
    settings,
    showNewTaskForm,
    setShowNewTaskForm,
    snapshot,
    submitTask,
    syncConflicts,
    syncOperations,
    taskAnimalId,
    setTaskAnimalId,
    taskCategory,
    setTaskCategory,
    taskDueIso,
    setTaskDueIso,
    taskFilter,
    setTaskFilter,
    taskPriority,
    setTaskPriority,
    taskSubmitLock,
    taskTitle,
    setTaskTitle,
    taskToggleLock,
    taskViewMode,
    setTaskViewMode,
  } = deps;

              return (
                <section key={blockId} {...dragProps} className={`${cardClass} hub-tasks-card`}>
                  <HubCardHeader
                    reorderControls={renderReorderControls()}
                    actions={
                      <div className="w-full flex flex-col gap-1.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {taskViewMode === 'list' && (
                            <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                              <button
                                type="button"
                                aria-pressed={taskFilter === 'open'}
                                onClick={() => setTaskFilter('open')}
                                className={`min-h-8 px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                                  taskFilter === 'open'
                                    ? SHARED_CLASS_4
                                    : 'text-[var(--workspace-muted)]'
                                }`}
                              >
                                Open ({openTasksCount})
                              </button>
                              <button
                                type="button"
                                aria-pressed={taskFilter === 'completed'}
                                onClick={() => setTaskFilter('completed')}
                                className={`min-h-8 px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                                  taskFilter === 'completed'
                                    ? SHARED_CLASS_4
                                    : 'text-[var(--workspace-muted)]'
                                }`}
                              >
                                Done ({tasks.length - openTasksCount})
                              </button>
                            </div>
                          )}
                          <button
                            type="button"
                            aria-expanded={showNewTaskForm}
                            onClick={() => setShowNewTaskForm((v) => !v)}
                            className="min-h-8 px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            Add Task
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <div
                            role="group"
                            aria-label="Task view mode"
                            className="inline-flex gap-0.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-0.5"
                          >
                            <button
                              type="button"
                              onClick={() => setTaskViewMode('list')}
                              aria-pressed={taskViewMode === 'list'}
                              title="Compact Task Checklist"
                              className={`min-h-8 px-2 py-0.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap ${
                                taskViewMode === 'list'
                                  ? SHARED_CLASS_3
                                  : SHARED_CLASS_5
                              }`}
                            >
                              <List className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>List</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setTaskViewMode('gantt')}
                              aria-pressed={taskViewMode === 'gantt'}
                              title={
                                isAppRouteEnabled('p2p-sync')
                                  ? 'Interactive Scheduler Gantt & LAN P2P Sync'
                                  : 'Interactive Scheduler Gantt'
                              }
                              className={`min-h-8 px-2 py-0.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap ${
                                taskViewMode === 'gantt'
                                  ? SHARED_CLASS_3
                                  : SHARED_CLASS_5
                              }`}
                            >
                              <GanttChart className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Gantt</span>
                            </button>
                          </div>
                          <SpeciesTaskListPrintButton
                            tasks={tasks}
                            speciesProfile={speciesProfile}
                            settings={settings}
                          />
                          <button
                            type="button"
                            onClick={() => setClearOutdatedConfirmOpen(true)}
                            disabled={outdatedTasks.length === 0 || clearOutdatedBusy}
                            aria-label="Clear outdated and overdue tasks"
                            title="Clear outdated and overdue tasks"
                            className="min-h-8 px-2 py-1 rounded-lg border border-[var(--workspace-border)] text-[11px] font-semibold text-[var(--workspace-ink)] whitespace-nowrap disabled:opacity-50"
                          >
                            {outdatedTasks.length > 0
                              ? `Clear overdue (${outdatedTasks.length})`
                              : 'Clear overdue'}
                          </button>
                        </div>
                      </div>
                    }
                  >
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-display text-lg font-semibold break-words whitespace-normal">
                        Tasks — {speciesProfile.name}
                      </h2>
                      <span className={SHARED_CLASS_2}>
                        #{index + 1}
                      </span>
                    </div>
                    <p className={SHARED_CLASS_7}>
                      {isAppRouteEnabled('cages')
                        ? 'Tap any checkbox cage-side to mark completed'
                        : 'Tap any checkbox to mark completed'}
                    </p>
                  </HubCardHeader>

                  {clearOutdatedConfirmOpen && (
                    <div
                      role="group"
                      aria-label="Confirm clear outdated and overdue tasks"
                      className="rounded-xl border border-[var(--workspace-terracotta)]/40 bg-[var(--workspace-canvas)] p-3 space-y-2"
                    >
                      <p className="text-xs text-[var(--workspace-ink)]">
                        {`Clear ${outdatedTasks.length} outdated (overdue) ${outdatedTasks.length === 1 ? 'task' : 'tasks'}? ${outdatedTasks.length === 1 ? 'It' : 'They'} will be deleted.`}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void clearHubOutdatedTasks()}
                          disabled={clearOutdatedBusy}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--workspace-terracotta-button)] text-white text-xs font-semibold disabled:opacity-60"
                        >
                          {clearOutdatedBusy
                            ? 'Clearing…'
                            : `Clear ${outdatedTasks.length} ${outdatedTasks.length === 1 ? 'task' : 'tasks'}`}
                        </button>
                        <button
                          type="button"
                          onClick={() => setClearOutdatedConfirmOpen(false)}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-semibold"
                        >
                          Keep tasks
                        </button>
                      </div>
                    </div>
                  )}
                  {clearOutdatedMessage && (
                    <p className="text-xs font-semibold text-[var(--workspace-ink)]">
                      {clearOutdatedMessage}
                    </p>
                  )}

                  {showNewTaskForm && (
                    <NewTaskForm
                      speciesProfile={speciesProfile}
                      activeAnimals={activeData.activeAnimals}
                      taskTitle={taskTitle}
                      setTaskTitle={setTaskTitle}
                      taskCategory={taskCategory}
                      setTaskCategory={setTaskCategory}
                      taskPriority={taskPriority}
                      setTaskPriority={setTaskPriority}
                      taskDueIso={taskDueIso}
                      setTaskDueIso={setTaskDueIso}
                      taskAnimalId={taskAnimalId}
                      setTaskAnimalId={setTaskAnimalId}
                      submitTask={submitTask}
                      isSubmitting={taskSubmitLock.isSubmitting}
                      onCancel={() => setShowNewTaskForm(false)}
                    />
                  )}

                  {taskViewMode === 'gantt' ? (
                    <RouteErrorBoundary
                      routeKey={`tasks-gantt:${speciesProfile.name}`}
                      routeLabel="Scheduler Gantt"
                      onNavigateHome={() => onNavigate('home')}
                    >
                      <Suspense fallback={<RouteLoadingFallback label="Scheduler Gantt" />}>
                        <SchedulerGantt
                          speciesProfile={speciesProfile}
                          animals={animals}
                          tasks={tasks}
                          p2pSyncEnabled={isAppRouteEnabled('p2p-sync')}
                          breedings={breedings}
                          settings={settings}
                          deviceId={deviceId}
                          syncOperations={syncOperations}
                          syncConflicts={syncConflicts}
                          backupSyncStatus={backupSyncStatus}
                          onToggleTask={store.toggleTaskCompleted}
                          onRescheduleTask={store.rescheduleTask}
                          onApplySmartEscalations={store.applySmartTaskEscalations}
                          onDeleteTask={store.deleteTask}
                          onOpenAnimal={onOpenAnimal}
                          onReconcileOutboxOps={store.reconcileP2pOutboxOps}
                          onResolveSyncConflict={
                            onResolveSyncConflict ?? (async () => {})
                          }
                          onDismissSyncConflict={
                            onDismissSyncConflict ?? (async () => {})
                          }
                          onBuildLocalDeltaJson={store.buildLocalDeltaJsonPayload}
                        />
                      </Suspense>
                    </RouteErrorBoundary>
                  ) : (
                    <>
                      {taskFilter === 'open' && snapshot && (
                        <BackupReminderTaskRow
                          compact
                          snapshot={snapshot}
                          backupStatus={store.backupStatus}
                          hydrateSnapshotForExport={store.hydrateSnapshotForExport}
                          recordBackupExport={store.recordBackupExport}
                          onSnoozeBackupReminder={store.snoozeBackupReminder}
                          onOpenImportExportHub={onOpenImportExportHub}
                        />
                      )}
                      {displayTasks.length === 0 ? (
                        <p className="text-sm text-[var(--workspace-muted)] py-3">
                          {taskFilter === 'open'
                            ? `All ${speciesProfile.name.toLowerCase()} tasks are caught up. Press Add Task above to add one.`
                            : 'No completed tasks yet. Add a task above and tick it off when it is done, and it will show here.'}
                        </p>
                      ) : (
                        <div className="divide-y divide-[var(--workspace-border)]">
                      {displayTasks.map((baseTask) => {
                        const t = heldDoneTasks[baseTask.id] ?? baseTask;
                        const isOverdue = !t.completed && t.dueDateIso && t.dueDateIso < today;
                        const isHighlighted = highlightedTaskId === t.id;
                        const displayTitle = formatSystemTaskTitle(t, settings.calendarSync, {
                          animals,
                          breedings,
                          speciesProfiles: [speciesProfile],
                        });
                        const linkedBreeding = t.linkedBreedingId
                          ? breedingById.get(t.linkedBreedingId)
                          : undefined;
                        const canQuickCheckoff =
                          !t.completed &&
                          Boolean(linkedBreeding && linkedBreeding.status !== 'Missed') &&
                          (isPalpationTask(t) || isBirthCheckTask(t) || isWeaningTask(t));
                        const isRowBusy = taskToggleLock.isKeyLocked(t.id);
                        const isPalpation = isPalpationTask(t);
                        const isPalpationChoiceOpen =
                          canQuickCheckoff && isPalpation && palpationChoiceTaskId === t.id;
                        const isBirthTrayOpen =
                          canQuickCheckoff &&
                          isBirthCheckTask(t) &&
                          activeBirthCheckoffTaskId === t.id;
                        const isWeanTrayOpen =
                          canQuickCheckoff &&
                          isWeaningTask(t) &&
                          activeWeanCheckoffTaskId === t.id;
                        const openWeanTray = () => {
                          setActiveBirthCheckoffTaskId(null);
                          setActiveWeanCheckoffTaskId(t.id);
                          setQuickWeanDateIso(today);
                          setQuickWeanedCount(String(linkedBreeding?.weanedCount || 0));
                        };

                        return (
                          <div
                            key={t.id}
                            id={`pedigree-task-${t.id}`}
                            className={`py-2.5 first:pt-1 last:pb-1 space-y-1.5 transition-colors ${
                              isHighlighted
                                ? 'rounded-xl px-2.5 -mx-2.5 bg-[var(--workspace-sage)]/10 ring-2 ring-[var(--workspace-sage)]'
                                : ''
                            }`}
                          >
                            <div className="hub-task-row flex flex-row items-center justify-between gap-2 min-w-0">
                              <TaskRowHeader
                                task={t}
                                displayTitle={displayTitle}
                                isOverdue={Boolean(isOverdue)}
                                isHighlighted={isHighlighted}
                                isRowBusy={isRowBusy}
                                linkedAnimalStatus={linkedAnimalStatusLabel(
                                  t.linkedAnimalId ? herdById.get(t.linkedAnimalId) : undefined
                                )}
                                onToggleComplete={() => {
                                  if (isHighlighted) store.setHighlightedTaskId(null);
                                  if (!t.completed && isWeaningTask(t) && linkedBreeding) {
                                    openWeanTray();
                                    return;
                                  }
                                  void taskToggleLock.runKeyLocked(t.id, async () => {
                                    const wasDone = t.completed;
                                    const liveTask = wasDone
                                      ? tasks.find((row) => row.id === t.id)
                                      : t;
                                    if (wasDone && !liveTask) {
                                      dropHeldTask(t.id);
                                      setTaskNoticeTaskId((prev) => (prev === t.id ? null : prev));
                                      taskNotice.dismiss();
                                      return;
                                    }
                                    const targetTask = liveTask ?? t;
                                    const heldOutcome = wasDone ? heldUndoOutcomesRef.current[t.id] : undefined;
                                    const res = heldOutcome
                                      ? await store.completeBreedingTaskWithOutcome(targetTask, {
                                          kind: 'undo_recorded',
                                          previous: heldOutcome,
                                          suppressStatusMessage: true,
                                        })
                                      : await store.toggleTaskCompleted(targetTask);
                                    if (res === false) {
                                      setTaskNoticeTaskId(t.id);
                                      taskNotice.showError(
                                        `Could not ${wasDone ? 'reopen' : 'mark'} "${displayTitle}"${wasDone ? '' : ' done'}; it was not saved, so try again.`
                                      );
                                      return;
                                    }
                                    if (wasDone) {
                                      dropHeldTask(t.id);
                                      setReleasedDoneTaskIds((prev) => {
                                        if (!prev.has(t.id)) return prev;
                                        const next = new Set(prev);
                                        next.delete(t.id);
                                        return next;
                                      });
                                      setTaskNoticeTaskId(null);
                                      taskNotice.dismiss();
                                      return;
                                    }
                                    delete heldUndoOutcomesRef.current[t.id];
                                    holdCompletedTask(t);
                                    setTaskNoticeTaskId(t.id);
                                    taskNotice.showSuccess(
                                      localSaveNotice(`Done: ${displayTitle}.`)
                                    );
                                  });
                                }}
                                onOpenAnimal={onOpenAnimal}
                                onDismissHighlight={() => store.setHighlightedTaskId(null)}
                                checkoff={
                                  canQuickCheckoff && linkedBreeding ? (
                                    <TaskQuickCheckoff
                                      isPalpation={isPalpation}
                                      isPalpationChoiceOpen={isPalpationChoiceOpen}
                                      currentPalpationResult={linkedBreeding.palpationResult}
                                      currentPalpationDateIso={linkedBreeding.palpationDateIso}
                                      isWeaning={isWeaningTask(t)}
                                      isBirthTrayOpen={isBirthTrayOpen}
                                      isWeanTrayOpen={isWeanTrayOpen}
                                      birthEventLabel={speciesProfile.birthEventLabel}
                                      disabled={isRowBusy}
                                      onTogglePalpationChoice={() =>
                                        setPalpationChoiceTaskId((prev) =>
                                          prev === t.id ? null : t.id
                                        )
                                      }
                                      onCancelPalpationChoice={() =>
                                        setPalpationChoiceTaskId(null)
                                      }
                                      onChoosePalpationResult={(result) => {
                                        void taskToggleLock.runKeyLocked(t.id, async () => {
                                          const dateIso = todayDateIso();
                                          const previous = linkedBreeding.palpationResult;
                                          const previousOutcome = outcomeBeforeCheckoff(linkedBreeding);
                                          const res = await store.completeBreedingTaskWithOutcome(t, {
                                            kind: 'palpation_recorded',
                                            result,
                                            dateIso,
                                            suppressStatusMessage: true,
                                          });
                                          if (res !== false) {
                                            setPalpationChoiceTaskId(null);
                                            holdCompletedTask(t, previousOutcome);
                                            setTaskNoticeTaskId(t.id);
                                            const prior =
                                              previous && previous !== result
                                                ? ` (was ${previous})`
                                                : '';
                                            taskNotice.showSuccess(
                                              localSaveNotice(
                                                `Palpation for ${linkedBreeding.damName}: ${result} · ${formatReadableDate(
                                                  dateIso
                                                )}${prior}.`
                                              )
                                            );
                                          } else {
                                            setTaskNoticeTaskId(t.id);
                                            taskNotice.showError(
                                              `Could not save the palpation for ${linkedBreeding.damName}. Try again.`
                                            );
                                          }
                                        });
                                      }}
                                      onMissed={() =>
                                        void taskToggleLock.runKeyLocked(t.id, () =>
                                          store.completeBreedingTaskWithOutcome(t, { kind: 'missed' })
                                        )
                                      }
                                      onToggleTray={() => {
                                        if (isBirthTrayOpen) {
                                          setActiveBirthCheckoffTaskId(null);
                                        } else {
                                          setActiveWeanCheckoffTaskId(null);
                                          setActiveBirthCheckoffTaskId(t.id);
                                          setQuickBirthDateIso(
                                            linkedBreeding.actualBirthDateIso || today
                                          );
                                          setQuickLiveCount(String(linkedBreeding.liveCount || 0));
                                          setQuickStillbornCount(
                                            String(linkedBreeding.stillbornCount || 0)
                                          );
                                          setQuickShiftPostBirth(true);
                                        }
                                      }}
                                      onToggleWeanTray={() => {
                                        if (isWeanTrayOpen) {
                                          setActiveWeanCheckoffTaskId(null);
                                        } else {
                                          openWeanTray();
                                        }
                                      }}
                                    />
                                  ) : null
                                }
                              />
                              <TaskRowActions
                                task={baseTask}
                                displayTitle={displayTitle}
                                deleteDisabled={isRowBusy}
                                onExport={
                                  baseTask.dueDateIso && isAppRouteEnabled('ics-calendar')
                                    ? () => onExportTaskToCalendar(baseTask)
                                    : undefined
                                }
                                onCopyAppLink={() => void store.copyTaskAppLink(baseTask)}
                                onDelete={() => {
                                  if (activeBirthCheckoffTaskId === t.id) {
                                    setActiveBirthCheckoffTaskId(null);
                                  }
                                  if (activeWeanCheckoffTaskId === t.id) {
                                    setActiveWeanCheckoffTaskId(null);
                                  }
                                  if (palpationChoiceTaskId === t.id) {
                                    setPalpationChoiceTaskId(null);
                                  }
                                  void taskToggleLock.runKeyLocked(t.id, () =>
                                    store.deleteTask(t.id)
                                  );
                                }}
                              />
                            </div>

                            <ActionNotice
                              notice={taskNoticeTaskId === t.id ? taskNotice.notice : null}
                              onDismiss={taskNotice.dismiss}
                            />

                            {isBirthTrayOpen && (
                              <BirthCheckoffTray
                                birthEventLabel={speciesProfile.birthEventLabel}
                                idBase={baseId}
                                taskId={t.id}
                                isRowBusy={isRowBusy}
                                quickBirthDateIso={quickBirthDateIso}
                                setQuickBirthDateIso={setQuickBirthDateIso}
                                quickLiveCount={quickLiveCount}
                                setQuickLiveCount={setQuickLiveCount}
                                quickStillbornCount={quickStillbornCount}
                                setQuickStillbornCount={setQuickStillbornCount}
                                quickShiftPostBirth={quickShiftPostBirth}
                                setQuickShiftPostBirth={setQuickShiftPostBirth}
                                onSubmit={(e) => {
                                e.preventDefault();
                                void taskToggleLock.runKeyLocked(t.id, async () => {
                                  const previousOutcome = linkedBreeding
                                    ? outcomeBeforeCheckoff(linkedBreeding)
                                    : undefined;
                                  const res = await store.completeBreedingTaskWithOutcome(t, {
                                    kind: 'birth_recorded',
                                    actualBirthDateIso: quickBirthDateIso || today,
                                    liveCount: Math.max(0, Math.round(Number(quickLiveCount) || 0)),
                                    stillbornCount: Math.max(
                                      0,
                                      Math.round(Number(quickStillbornCount) || 0)
                                    ),
                                    shiftPostBirthTasks: quickShiftPostBirth,
                                    suppressStatusMessage: true,
                                  });
                                  if (res !== false) {
                                    setActiveBirthCheckoffTaskId(null);
                                    const live = Math.max(
                                      0,
                                      Math.round(Number(quickLiveCount) || 0)
                                    );
                                    const stillborn = Math.max(
                                      0,
                                      Math.round(Number(quickStillbornCount) || 0)
                                    );
                                    holdCompletedTask(t, previousOutcome);
                                    setTaskNoticeTaskId(t.id);
                                    taskNotice.showSuccess(
                                      localSaveNotice(
                                        `Saved ${live} live / ${stillborn} stillborn for ${linkedBreeding?.damName ?? 'the dam'}.`
                                      )
                                    );
                                  } else {
                                    setTaskNoticeTaskId(t.id);
                                    taskNotice.showError(
                                      `Could not save the ${speciesProfile.birthEventLabel.toLowerCase()} for ${linkedBreeding?.damName ?? 'the dam'}. Try again in the tray.`
                                    );
                                  }
                                });}}
                                onCancel={() => setActiveBirthCheckoffTaskId(null)}
                              />
                            )}

                            {isWeanTrayOpen && (
                              <WeaningTray
                                idBase={baseId}
                                taskId={t.id}
                                isRowBusy={isRowBusy}
                                quickWeanDateIso={quickWeanDateIso}
                                setQuickWeanDateIso={setQuickWeanDateIso}
                                quickWeanedCount={quickWeanedCount}
                                setQuickWeanedCount={setQuickWeanedCount}
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  void taskToggleLock.runKeyLocked(t.id, async () => {
                                    const weaned = Math.max(
                                      0,
                                      Math.round(Number(quickWeanedCount) || 0)
                                    );
                                    const weaningDateIso = quickWeanDateIso || today;
                                    const previousOutcome = linkedBreeding
                                      ? outcomeBeforeCheckoff(linkedBreeding)
                                      : undefined;
                                    const res = await store.completeBreedingTaskWithOutcome(t, {
                                      kind: 'weaned',
                                      weaningDateIso,
                                      weanedCount: weaned,
                                      suppressStatusMessage: true,
                                    });
                                    if (res !== false) {
                                      setActiveWeanCheckoffTaskId(null);
                                      holdCompletedTask(t, previousOutcome);
                                      setTaskNoticeTaskId(t.id);
                                      taskNotice.showSuccess(
                                        localSaveNotice(
                                          `Saved ${weaned} weaned for ${linkedBreeding?.damName ?? 'the dam'}.`
                                        )
                                      );
                                    } else {
                                      setTaskNoticeTaskId(t.id);
                                      taskNotice.showError(
                                        `Could not save the weaning for ${linkedBreeding?.damName ?? 'the dam'}. Try again in the tray.`
                                      );
                                    }
                                  });
                                }}
                                onCancel={() => setActiveWeanCheckoffTaskId(null)}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                      )}
                    </>
                  )}
                  <SaveFailureNotice scope="tasks" />
                </section>
              );
}
