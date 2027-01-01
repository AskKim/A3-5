/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The species hub tasks block task rows, checkoff trays and undo helper, split out of `tasksBlock.tsx`.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `tasksBlock.tsx` keeps the header, forms, Gantt branch and empty notices; this sibling renders the row list with the same values the inline map read. No hooks here.
 */

import { formatSystemTaskTitle } from '@askkim/pedigree-calendar/calendarExport';
import {
  formatReadableDate,
  todayDateIso,
  linkedAnimalStatusLabel,
  type BreedingRecord,
} from '../../domain/models';
import type { BreedingTaskOutcomeUndo } from '../../domain/models/breedingOutcomePatch';
import { isBirthCheckTask, isPalpationTask, isWeaningTask } from '../../domain/taskMaster';
import { isAppRouteEnabled } from '@app/ModuleHider';
import { BirthCheckoffTray, TaskQuickCheckoff, WeaningTray } from '../speciesDashboard/TaskCheckoffTray';
import { TaskRowActions, TaskRowHeader } from '../speciesDashboard/TaskRowChrome';
import { ActionNotice } from '../ActionNotice';
import { localSaveNotice } from '../../app/localSaveNotice';
import type { SpeciesHubBlockDeps, SpeciesHubTaskState } from './shared';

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

export function renderTaskRows(
  deps: SpeciesHubBlockDeps,
  speciesProfile: SpeciesHubBlockDeps['speciesProfile'],
  animals: SpeciesHubBlockDeps['animals'],
  breedings: SpeciesHubBlockDeps['breedings'],
  onOpenAnimal: SpeciesHubBlockDeps['onOpenAnimal'],
  tasks: SpeciesHubBlockDeps['tasks'],
  today: SpeciesHubBlockDeps['today'],
  store: SpeciesHubBlockDeps['store'],
  heldDoneTasks: SpeciesHubTaskState['heldDoneTasks'],
  heldUndoOutcomesRef: SpeciesHubTaskState['heldUndoOutcomesRef'],
  setReleasedDoneTaskIds: SpeciesHubTaskState['setReleasedDoneTaskIds'],
  displayTasks: SpeciesHubTaskState['displayTasks'],
  taskNotice: SpeciesHubTaskState['taskNotice'],
  taskNoticeTaskId: SpeciesHubTaskState['taskNoticeTaskId'],
  setTaskNoticeTaskId: SpeciesHubTaskState['setTaskNoticeTaskId'],
  palpationChoiceTaskId: SpeciesHubTaskState['palpationChoiceTaskId'],
  setPalpationChoiceTaskId: SpeciesHubTaskState['setPalpationChoiceTaskId'],
  dropHeldTask: SpeciesHubTaskState['dropHeldTask'],
  holdCompletedTask: SpeciesHubTaskState['holdCompletedTask'],
): React.ReactNode {
  const {
    activeBirthCheckoffTaskId,
    setActiveBirthCheckoffTaskId,
    activeWeanCheckoffTaskId,
    setActiveWeanCheckoffTaskId,
    baseId,
    breedingById,
    herdById,
    highlightedTaskId,
    onExportTaskToCalendar,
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
    settings,
    taskToggleLock,
  } = deps;

  return (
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
                            className={`py-3 first:pt-1 last:pb-1 space-y-2 transition-colors ${
                              isHighlighted
                                ? 'rounded-xl px-2.5 -mx-2.5 bg-[var(--workspace-sage)]/10 ring-2 ring-[var(--workspace-sage)]'
                                : ''
                            }`}
                          >
                            <div className="hub-task-row flex flex-col sm:flex-row items-stretch sm:items-start justify-between gap-2 sm:gap-3">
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
  );
}
