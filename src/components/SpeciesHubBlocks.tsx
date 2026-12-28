/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The species hub's block map, moved out of `SpeciesDashboardScreen` unchanged: one section per block id, in the order the screen hands over.
 * PART 2 — FOR AI / DEVELOPERS: The screen keeps the ordering and the handlers; this unit only renders. Every value the moved JSX reads arrives through `SpeciesHubBlockDeps`, destructured at the top of the callback, so the body below is the inline map verbatim. Changing order, keys or a prop here changes the dashboard.
 */
import { evaluateSpeciesCagesOccupancy as evaluateSpeciesCagesOccupancy, CageAssignmentCapacityWarning as CageAssignmentCapacityWarning } from '../domain/alerts';
import { formatSystemTaskTitle as formatSystemTaskTitle } from '../domain/calendarExport';
import { buildFacilityBoardModel as buildFacilityBoardModel } from '../domain/facilityBoard';
import { evaluateFeedInventorySummary as evaluateFeedInventorySummary } from '../domain/feedInventory';
import { SpeciesHubBlockId as SpeciesHubBlockId, BreedingRecord as BreedingRecord, HousingUnitType as HousingUnitType, Animal as Animal, CageLocation as CageLocation, TaskCategory as TaskCategory, TaskPriority as TaskPriority, formatReadableDate as formatReadableDate, todayDateIso as todayDateIso, linkedAnimalStatusLabel as linkedAnimalStatusLabel } from '../domain/models';
import { isBirthCheckTask as isBirthCheckTask, isPalpationTask as isPalpationTask, isWeaningTask as isWeaningTask, selectOutdatedTasks as selectOutdatedTasks } from '../domain/taskMaster';
import { RouteErrorBoundary as RouteErrorBoundary, RouteLoadingFallback as RouteLoadingFallback } from '@utils/lazyRoute';
import { useAsyncKeyedLock as useAsyncKeyedLock, useAsyncSubmitLock as useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { FacilityPenBoard as FacilityPenBoard } from './FacilityPenBoard';
import { CagesNewCageForm as CagesNewCageForm } from './speciesDashboard/CagesNewCageForm';
import { NewTaskForm as NewTaskForm } from './speciesDashboard/NewTaskForm';
import { SpeciesBreedingsBlock as SpeciesBreedingsBlock } from './speciesDashboard/SpeciesBreedingsBlock';
import { SpeciesCagesHeader as SpeciesCagesHeader } from './speciesDashboard/SpeciesCagesHeader';
import { SpeciesCagesList as SpeciesCagesList } from './speciesDashboard/SpeciesCagesList';
import { SaveFailureNotice as SaveFailureNotice } from './SaveFailureNotice';
import { ActionNotice as ActionNotice } from './ActionNotice';
import { useActionNotice as useActionNotice } from '@utils/useActionNotice';
import { localSaveNotice } from '../app/localSaveNotice';
import { SpeciesTaskListPrintButton as SpeciesTaskListPrintButton } from './speciesDashboard/SpeciesTaskListPrintButton';
import { SpeciesFeedBlock as SpeciesFeedBlock } from './speciesDashboard/SpeciesFeedBlock';
import { BirthCheckoffTray as BirthCheckoffTray, TaskQuickCheckoff as TaskQuickCheckoff, WeaningTray as WeaningTray } from './speciesDashboard/TaskCheckoffTray';
import { TaskRowActions as TaskRowActions, TaskRowHeader as TaskRowHeader } from './speciesDashboard/TaskRowChrome';
import { bindSpeciesDashboardActions as bindSpeciesDashboardActions, type SpeciesDashboardStoreProps as SpeciesDashboardStoreProps } from './speciesDashboardStoreProps';
import { isAppRouteEnabled as isAppRouteEnabled } from '@app/ModuleHider';
import { ArrowDown as ArrowDown, ArrowUp as ArrowUp, ArrowUpToLine as ArrowUpToLine, GanttChart as GanttChart, List as List, Plus as Plus } from 'lucide-react';
import { HubCardHeader as HubCardHeader } from './HubCardHeader';
import React, { Suspense as Suspense, useEffect as useEffect, useMemo as useMemo, useRef as useRef, useState as useState } from 'react';
import type { SyncConflictEntry } from '../domain/syncOutbox';
import type { BreedingTaskOutcomeUndo } from '../domain/models/breedingOutcomePatch';

const SHARED_CLASS_1 = 'min-h-[44px] min-w-[44px] rounded-md text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center transition-colors';
const SHARED_CLASS_2 = 'text-[11px] font-mono text-[var(--workspace-muted)] tabular-nums shrink-0';
const SHARED_CLASS_3 = 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold';
const SHARED_CLASS_4 = 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]';
const SHARED_CLASS_5 = 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]';
const SHARED_CLASS_6 = 'font-display text-lg font-semibold truncate';
const SHARED_CLASS_7 = 'text-xs text-[var(--workspace-muted)]';

/** The screen bindings the hub block map reads: its state, derived values and handlers. */

export interface SpeciesHubBlockDeps {
  setShowFullFacilityBoard: React.Dispatch<React.SetStateAction<boolean>>;
  activeBirthCheckoffTaskId: string | null;
  setActiveBirthCheckoffTaskId: React.Dispatch<React.SetStateAction<string | null>>;
  activeWeanCheckoffTaskId: string | null;
  setActiveWeanCheckoffTaskId: React.Dispatch<React.SetStateAction<string | null>>;
  activeData: SpeciesDashboardStoreProps['activeData'];
  activeGestations: SpeciesHubBlockDeps['breedings'];
  animals: SpeciesDashboardStoreProps['activeData']['animals'];
  assignableAnimals: SpeciesHubBlockDeps['animals'];
  backupSyncStatus: SpeciesDashboardStoreProps['store']['backupSyncStatus'];
  baseId: string;
  breedingById: Map<string, BreedingRecord>;
  breedingRecalcLock: ReturnType<typeof useAsyncKeyedLock>;
  breedings: SpeciesDashboardStoreProps['activeData']['breedings'];
  cageAssignLock: ReturnType<typeof useAsyncKeyedLock>;
  cageCapacity: string;
  setCageCapacity: React.Dispatch<React.SetStateAction<string>>;
  cageDailyRationNote: string;
  setCageDailyRationNote: React.Dispatch<React.SetStateAction<string>>;
  cageFeedLotName: string;
  setCageFeedLotName: React.Dispatch<React.SetStateAction<string>>;
  cageFeedLowThreshold: string;
  setCageFeedLowThreshold: React.Dispatch<React.SetStateAction<string>>;
  cageFeedStockRemaining: string;
  setCageFeedStockRemaining: React.Dispatch<React.SetStateAction<string>>;
  cageFeedStockUnit: string;
  setCageFeedStockUnit: React.Dispatch<React.SetStateAction<string>>;
  cageLabel: string;
  setCageLabel: React.Dispatch<React.SetStateAction<string>>;
  cageMaintIntervalDays: string;
  setCageMaintIntervalDays: React.Dispatch<React.SetStateAction<string>>;
  cageMaintLabel: string;
  setCageMaintLabel: React.Dispatch<React.SetStateAction<string>>;
  cages: SpeciesDashboardStoreProps['activeData']['cages'];
  cageSection: string;
  setCageSection: React.Dispatch<React.SetStateAction<string>>;
  cagesOccupancySummary: ReturnType<typeof evaluateSpeciesCagesOccupancy>;
  cageSubmitLock: ReturnType<typeof useAsyncSubmitLock>;
  cageUnitType: HousingUnitType | '';
  setCageUnitType: React.Dispatch<React.SetStateAction<HousingUnitType | ''>>;
  cageViewMode: 'board' | 'list';
  setCageViewMode: React.Dispatch<React.SetStateAction<'board' | 'list'>>;
  deviceId: SpeciesDashboardStoreProps['store']['deviceId'];
  draggedBlockId: SpeciesHubBlockId | null;
  setDraggedBlockId: React.Dispatch<React.SetStateAction<SpeciesHubBlockId | null>>;
  dragOverBlockId: SpeciesHubBlockId | null;
  setDragOverBlockId: React.Dispatch<React.SetStateAction<SpeciesHubBlockId | null>>;
  editingCageCapacity: string;
  setEditingCageCapacity: React.Dispatch<React.SetStateAction<string>>;
  editingCageId: string | null;
  setEditingCageId: React.Dispatch<React.SetStateAction<string | null>>;
  editingCageLabel: string;
  setEditingCageLabel: React.Dispatch<React.SetStateAction<string>>;
  editingCageSection: string;
  setEditingCageSection: React.Dispatch<React.SetStateAction<string>>;
  facilityBoardModel: ReturnType<typeof buildFacilityBoardModel>;
  feedBatches: SpeciesDashboardStoreProps['activeData']['feedBatches'];
  feedSummary: ReturnType<typeof evaluateFeedInventorySummary>;
  confirmDashboardCageAssign: () => Promise<void>;
  handleDropOnBlock: (targetId: SpeciesHubBlockId) => void;
  handlePrintCageCardsForAnimals: (
    targetAnimals: Animal[],
    titleContext: string,
    options?: { qr?: boolean }
  ) => void;
  handleQuickAssignSelect: (cage: CageLocation, animalId: string) => Promise<void>;
  saveDashboardEditedCage: (cage: CageLocation) => Promise<void>;
  handleUnassignFromCage: (cageId: string, animalId: string) => Promise<void>;
  herdById: SpeciesDashboardStoreProps['activeData']['herdById'];
  highlightedCageId: SpeciesDashboardStoreProps['store']['highlightedCageId'];
  highlightedTaskId: SpeciesDashboardStoreProps['store']['highlightedTaskId'];
  onDismissSyncConflict: () => Promise<void>;
  onEditBreeding: (breedingId: string) => void;
  onExportTaskToCalendar: ReturnType<typeof bindSpeciesDashboardActions>['onExportTaskToCalendar'];
  onMoveHubBlock: ReturnType<typeof bindSpeciesDashboardActions>['onMoveHubBlock'];
  onNavigate: SpeciesDashboardStoreProps['onNavigate'];
  onOpenAnimal: SpeciesDashboardStoreProps['onOpenAnimal'];
  /** `undefined` when the `shows` module is hidden: the block then keeps its counts, not its door. */
  onOpenShows?: () => void;
  onResolveSyncConflict: () => Promise<void>;
  openTasksCount: number;
  orderedBlockIds: SpeciesHubBlockId[];
  pendingCageAssignConfirm: {
    cageId: string;
    cageLabel: string;
    animalId: string;
    animalName: string;
    warning: CageAssignmentCapacityWarning;
  } | null;
  setPendingCageAssignConfirm: React.Dispatch<React.SetStateAction<{
    cageId: string;
    cageLabel: string;
    animalId: string;
    animalName: string;
    warning: CageAssignmentCapacityWarning;
  } | null>>;
  quickBirthDateIso: string;
  setQuickBirthDateIso: React.Dispatch<React.SetStateAction<string>>;
  quickLiveCount: string;
  setQuickLiveCount: React.Dispatch<React.SetStateAction<string>>;
  quickShiftPostBirth: boolean;
  setQuickShiftPostBirth: React.Dispatch<React.SetStateAction<boolean>>;
  quickStillbornCount: string;
  setQuickStillbornCount: React.Dispatch<React.SetStateAction<string>>;
  quickWeanDateIso: string;
  setQuickWeanDateIso: React.Dispatch<React.SetStateAction<string>>;
  quickWeanedCount: string;
  setQuickWeanedCount: React.Dispatch<React.SetStateAction<string>>;
  SchedulerGantt: React.LazyExoticComponent<React.ComponentType<React.ComponentProps<(typeof import('./SchedulerGantt'))['SchedulerGantt']>>>;
  settings: SpeciesDashboardStoreProps['snapshot']['settings'];
  showCageAdvancedFields: boolean;
  setShowCageAdvancedFields: React.Dispatch<React.SetStateAction<boolean>>;
  showNewCageForm: boolean;
  setShowNewCageForm: React.Dispatch<React.SetStateAction<boolean>>;
  showNewTaskForm: boolean;
  setShowNewTaskForm: React.Dispatch<React.SetStateAction<boolean>>;
  shows: SpeciesDashboardStoreProps['activeData']['shows'];
  speciesProfile: SpeciesDashboardStoreProps['activeData']['speciesProfile'];
  stalePostBirthByBreedingId: Map<string, number>;
  store: SpeciesDashboardStoreProps['store'];
  submitCage: (e: React.FormEvent) => Promise<void>;
  submitTask: (e: React.FormEvent) => Promise<void>;
  syncConflicts: SyncConflictEntry[];
  syncOperations: SpeciesDashboardStoreProps['store']['syncOperations'];
  taskAnimalId: string;
  setTaskAnimalId: React.Dispatch<React.SetStateAction<string>>;
  taskCategory: TaskCategory;
  setTaskCategory: React.Dispatch<React.SetStateAction<TaskCategory>>;
  taskDueIso: string;
  setTaskDueIso: React.Dispatch<React.SetStateAction<string>>;
  taskFilter: 'open' | 'completed';
  setTaskFilter: React.Dispatch<React.SetStateAction<'open' | 'completed'>>;
  taskPriority: TaskPriority;
  setTaskPriority: React.Dispatch<React.SetStateAction<TaskPriority>>;
  tasks: SpeciesDashboardStoreProps['activeData']['tasks'];
  taskSubmitLock: ReturnType<typeof useAsyncSubmitLock>;
  taskTitle: string;
  setTaskTitle: React.Dispatch<React.SetStateAction<string>>;
  taskToggleLock: ReturnType<typeof useAsyncKeyedLock>;
  taskViewMode: 'list' | 'gantt';
  setTaskViewMode: React.Dispatch<React.SetStateAction<'list' | 'gantt'>>;
  today: ReturnType<typeof todayDateIso>;
  visibleTasks: SpeciesDashboardStoreProps['activeData']['tasks'];
}

function outcomeBeforeCheckoff(breeding: BreedingRecord): BreedingTaskOutcomeUndo {
  return {
    status: breeding.status,
    palpationResult: breeding.palpationResult,
    palpationDateIso: breeding.palpationDateIso,
    actualBirthDateIso: breeding.actualBirthDateIso,
    liveCount: breeding.liveCount,
    stillbornCount: breeding.stillbornCount,
    fosteredCount: breeding.fosteredCount,
    weanedCount: breeding.weanedCount,
    weanedDateIso: breeding.weanedDateIso,
  };
}

/** Renders one `<section>` per hub block id, in the given order. */
export function SpeciesHubBlockMap({ deps, blockIds }: { deps: SpeciesHubBlockDeps; blockIds: readonly SpeciesHubBlockId[] }) {
  // The task block is the `tasks` module's hub surface: hiding that module drops it here, while the
  // task records stay for breeding check-offs and the calendar export.
  const visibleBlockIds = blockIds.filter(
    (blockId) => blockId !== 'tasks' || isAppRouteEnabled('tasks')
  );
  const { taskFilter, taskViewMode, taskToggleLock, visibleTasks, tasks, today, store } = deps;
  const [heldDoneTasks, setHeldDoneTasks] = useState<Record<string, SpeciesHubBlockDeps['visibleTasks'][number]>>({});
  const [heldUndoOutcomes, setHeldUndoOutcomes] = useState<Record<string, BreedingTaskOutcomeUndo>>({});
  const [releasedDoneTaskIds, setReleasedDoneTaskIds] = useState<Set<string>>(new Set());
  const [taskNoticeTaskId, setTaskNoticeTaskId] = useState<string | null>(null);
  const [palpationChoiceTaskId, setPalpationChoiceTaskId] = useState<string | null>(null);
  const heldDoneTasksRef = useRef(heldDoneTasks);
  heldDoneTasksRef.current = heldDoneTasks;
  const taskNotice = useActionNotice({
    paused: taskNoticeTaskId ? taskToggleLock.isKeyLocked(taskNoticeTaskId) : false,
  });
  const [clearOutdatedConfirmOpen, setClearOutdatedConfirmOpen] = useState(false);
  const [clearOutdatedBusy, setClearOutdatedBusy] = useState(false);
  const [clearOutdatedMessage, setClearOutdatedMessage] = useState('');
  const outdatedTasks = useMemo(() => selectOutdatedTasks(tasks, today), [tasks, today]);
  const outdatedLabel = `${outdatedTasks.length} outdated ${outdatedTasks.length === 1 ? 'task' : 'tasks'}`;
  const clearHubOutdatedTasks = async () => {
    if (outdatedTasks.length === 0 || clearOutdatedBusy) return;
    setClearOutdatedBusy(true);
    setClearOutdatedMessage('');
    try {
      for (const task of outdatedTasks) {
        await store.deleteTask(task.id);
      }
      setClearOutdatedMessage(`Cleared ${outdatedLabel}.`);
    } catch {
      // The clear button reports the failure in its own line; no store notice is duplicated here.
      setClearOutdatedMessage('Could not clear all outdated tasks. Try again.');
    } finally {
      setClearOutdatedBusy(false);
      setClearOutdatedConfirmOpen(false);
    }
  };
  const displayTasks = useMemo(() => {
    const held = Object.values(heldDoneTasks);
    if (taskFilter !== 'open') return visibleTasks;
    const openVisible = visibleTasks.filter((task) => !releasedDoneTaskIds.has(task.id));
    if (held.length === 0) return openVisible;
    const visibleIds = new Set(openVisible.map((task) => task.id));
    return [...openVisible, ...held.filter((task) => !visibleIds.has(task.id))];
  }, [visibleTasks, heldDoneTasks, releasedDoneTaskIds, taskFilter]);
  // A filter or view change re-sorts the list: the held row may leave now.
  useEffect(() => {
    const heldIds = Object.keys(heldDoneTasksRef.current);
    if (heldIds.length > 0) {
      setReleasedDoneTaskIds((prev) => {
        const next = new Set(prev);
        heldIds.forEach((id) => next.add(id));
        return next;
      });
    }
    setHeldDoneTasks({});
    setHeldUndoOutcomes({});
    setTaskNoticeTaskId(null);
    setPalpationChoiceTaskId(null);
    taskNotice.dismiss();
  }, [taskFilter, taskViewMode, taskNotice.dismiss]);
  // The row stays until its confirmation has been seen (or dismissed).
  useEffect(() => {
    if (taskNotice.notice || !taskNoticeTaskId) return;
    setHeldDoneTasks((prev) => {
      if (!(taskNoticeTaskId in prev)) return prev;
      const next = { ...prev };
      delete next[taskNoticeTaskId];
      return next;
    });
    setHeldUndoOutcomes((prev) => {
      if (!(taskNoticeTaskId in prev)) return prev;
      const next = { ...prev };
      delete next[taskNoticeTaskId];
      return next;
    });
    setReleasedDoneTaskIds((prev) => {
      if (prev.has(taskNoticeTaskId)) return prev;
      const next = new Set(prev);
      next.add(taskNoticeTaskId);
      return next;
    });
    setTaskNoticeTaskId(null);
  }, [taskNotice.notice, taskNoticeTaskId]);
  return visibleBlockIds.map((blockId, index) => {
    const {
      activeBirthCheckoffTaskId,
      activeWeanCheckoffTaskId,
      activeData,
      activeGestations,
      animals,
      assignableAnimals,
      backupSyncStatus,
      baseId,
      breedingById,
      breedingRecalcLock,
      breedings,
      cageAssignLock,
      cageCapacity,
      cageDailyRationNote,
      cageFeedLotName,
      cageFeedLowThreshold,
      cageFeedStockRemaining,
      cageFeedStockUnit,
      cageLabel,
      cageMaintIntervalDays,
      cageMaintLabel,
      cages,
      cageSection,
      cagesOccupancySummary,
      cageSubmitLock,
      cageUnitType,
      cageViewMode,
      deviceId,
      draggedBlockId,
      dragOverBlockId,
      editingCageCapacity,
      editingCageId,
      editingCageLabel,
      editingCageSection,
      facilityBoardModel,
      feedBatches,
      feedSummary,
      confirmDashboardCageAssign,
      handleDropOnBlock,
      handlePrintCageCardsForAnimals,
      handleQuickAssignSelect,
      saveDashboardEditedCage,
      handleUnassignFromCage,
      herdById,
      highlightedCageId,
      highlightedTaskId,
      onDismissSyncConflict,
      onEditBreeding,
      onExportTaskToCalendar,
      onMoveHubBlock,
      onNavigate,
      onOpenAnimal,
      onOpenShows,
      onResolveSyncConflict,
      openTasksCount,
      orderedBlockIds,
      pendingCageAssignConfirm,
      quickBirthDateIso,
      quickLiveCount,
      quickShiftPostBirth,
      quickStillbornCount,
      quickWeanDateIso,
      quickWeanedCount,
      SchedulerGantt,
      setActiveBirthCheckoffTaskId,
      setActiveWeanCheckoffTaskId,
      setCageCapacity,
      setCageDailyRationNote,
      setCageFeedLotName,
      setCageFeedLowThreshold,
      setCageFeedStockRemaining,
      setCageFeedStockUnit,
      setCageLabel,
      setCageMaintIntervalDays,
      setCageMaintLabel,
      setCageSection,
      setCageUnitType,
      setCageViewMode,
      setDraggedBlockId,
      setDragOverBlockId,
      setEditingCageCapacity,
      setEditingCageId,
      setEditingCageLabel,
      setEditingCageSection,
      setPendingCageAssignConfirm,
      setQuickBirthDateIso,
      setQuickLiveCount,
      setQuickShiftPostBirth,
      setQuickStillbornCount,
      setQuickWeanDateIso,
      setQuickWeanedCount,
      setShowCageAdvancedFields,
      setShowFullFacilityBoard,
      setShowNewCageForm,
      setShowNewTaskForm,
      setTaskAnimalId,
      setTaskCategory,
      setTaskDueIso,
      setTaskFilter,
      setTaskPriority,
      setTaskTitle,
      setTaskViewMode,
      settings,
      showCageAdvancedFields,
      showNewCageForm,
      showNewTaskForm,
      shows,
      speciesProfile,
      stalePostBirthByBreedingId,
      submitCage,
      submitTask,
      syncConflicts,
      syncOperations,
      taskAnimalId,
      taskCategory,
      taskDueIso,
      taskFilter,
      taskPriority,
      taskSubmitLock,
      taskTitle,
      taskToggleLock,
      taskViewMode,
      visibleTasks,
    } = deps;
            const isFirst = index === 0;
            const isLast = index === orderedBlockIds.length - 1;
            const isDragTarget =
              dragOverBlockId === blockId &&
              draggedBlockId !== null &&
              draggedBlockId !== blockId;

            const blockLabelMap: Record<SpeciesHubBlockId, string> = {
              tasks: `Tasks — ${speciesProfile.name}`,
              breedings: `Upcoming ${speciesProfile.birthEventLabel}s & Breeding Record`,
              cages: `${speciesProfile.name} Cages & Pens`,
              feed: `${speciesProfile.name} Feed & Lot Ledger`,
              shows: 'Shows & Events',
            };

            const renderReorderControls = () => (
              <div
                role="group"
                aria-label={`Reorder ${blockLabelMap[blockId]} block`}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-0.5 shrink-0"
              >
                {index > 1 && (
                  <button
                    type="button"
                    onClick={() => onMoveHubBlock(blockId, 'top')}
                    title={`Move ${blockLabelMap[blockId]} to top (#1)`}
                    aria-label={`Move ${blockLabelMap[blockId]} to top`}
                    className="min-h-[44px] min-w-[44px] rounded-md text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center transition-colors"
                  >
                    <ArrowUpToLine className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  disabled={isFirst}
                  onClick={() => onMoveHubBlock(blockId, 'up')}
                  title={`Move ${blockLabelMap[blockId]} up`}
                  aria-label={`Move ${blockLabelMap[blockId]} up`}
                  className={SHARED_CLASS_1}
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={isLast}
                  onClick={() => onMoveHubBlock(blockId, 'down')}
                  title={`Move ${blockLabelMap[blockId]} down`}
                  aria-label={`Move ${blockLabelMap[blockId]} down`}
                  className={SHARED_CLASS_1}
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            );

            const dragProps = {
              draggable: true,
              onDragStart: (e: React.DragEvent<HTMLElement>) => {
                setDraggedBlockId(blockId);
                e.dataTransfer.effectAllowed = 'move';
              },
              onDragOver: (e: React.DragEvent<HTMLElement>) => {
                e.preventDefault();
                if (dragOverBlockId !== blockId) {
                  setDragOverBlockId(blockId);
                }
              },
              onDragLeave: () => {
                if (dragOverBlockId === blockId) {
                  setDragOverBlockId(null);
                }
              },
              onDrop: (e: React.DragEvent<HTMLElement>) => {
                e.preventDefault();
                handleDropOnBlock(blockId);
              },
              onDragEnd: () => {
                setDraggedBlockId(null);
                setDragOverBlockId(null);
              },
            };

            const cardClass = `bg-[var(--workspace-surface)] border rounded-2xl p-5 space-y-4 transition-colors ${
              isDragTarget
                ? 'border-[var(--workspace-sage)] ring-2 ring-[var(--workspace-sage)]/40'
                : 'border-[var(--workspace-border)]'
            }`;

            if (blockId === 'tasks') {
              return (
                <section key={blockId} {...dragProps} className={`${cardClass} hub-tasks-card`}>
                  <HubCardHeader
                    actions={
                      <>
                        {renderReorderControls()}
                        <div
                          role="group"
                          aria-label="Task view mode"
                          className="inline-flex gap-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-0.5"
                        >
                          <button
                            type="button"
                            onClick={() => setTaskViewMode('list')}
                            aria-pressed={taskViewMode === 'list'}
                            title="Compact Task Checklist"
                            className={`min-h-[44px] px-2 py-0.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap ${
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
                            className={`min-h-[44px] px-2 py-0.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap ${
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
                          className="min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-semibold text-[var(--workspace-ink)] whitespace-nowrap disabled:opacity-50"
                        >
                          Clear outdated and overdue tasks
                        </button>
                        {taskViewMode === 'list' && (
                          <div className="flex items-center gap-2 p-0.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
                            <button
                              type="button"
                              aria-pressed={taskFilter === 'open'}
                              onClick={() => setTaskFilter('open')}
                              className={`min-h-[44px] px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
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
                              className={`min-h-[44px] px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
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
                          className="min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          Add Task
                        </button>
                      </>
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
                  ) : displayTasks.length === 0 ? (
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
                                      setHeldDoneTasks((prev) => {
                                        if (!(t.id in prev)) return prev;
                                        const next = { ...prev };
                                        delete next[t.id];
                                        return next;
                                      });
                                      setHeldUndoOutcomes((prev) => {
                                        if (!(t.id in prev)) return prev;
                                        const next = { ...prev };
                                        delete next[t.id];
                                        return next;
                                      });
                                      setTaskNoticeTaskId((prev) => (prev === t.id ? null : prev));
                                      taskNotice.dismiss();
                                      return;
                                    }
                                    const targetTask = liveTask ?? t;
                                    const heldOutcome = wasDone ? heldUndoOutcomes[t.id] : undefined;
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
                                      setHeldDoneTasks((prev) => {
                                        const next = { ...prev };
                                        delete next[t.id];
                                        return next;
                                      });
                                      setHeldUndoOutcomes((prev) => {
                                        if (!(t.id in prev)) return prev;
                                        const next = { ...prev };
                                        delete next[t.id];
                                        return next;
                                      });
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
                                    setHeldUndoOutcomes((prev) => {
                                      if (!(t.id in prev)) return prev;
                                      const next = { ...prev };
                                      delete next[t.id];
                                      return next;
                                    });
                                    setReleasedDoneTaskIds((prev) => {
                                      if (!prev.has(t.id)) return prev;
                                      const next = new Set(prev);
                                      next.delete(t.id);
                                      return next;
                                    });
                                    setHeldDoneTasks((prev) => ({
                                      ...prev,
                                      [t.id]: { ...t, completed: true },
                                    }));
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
                                            setReleasedDoneTaskIds((prev) => {
                                              if (!prev.has(t.id)) return prev;
                                              const next = new Set(prev);
                                              next.delete(t.id);
                                              return next;
                                            });
                                            setHeldDoneTasks((prev) => ({
                                              ...prev,
                                              [t.id]: { ...t, completed: true },
                                            }));
                                            setHeldUndoOutcomes((prev) => ({
                                              ...prev,
                                              [t.id]: previousOutcome,
                                            }));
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
                                    setReleasedDoneTaskIds((prev) => {
                                      if (!prev.has(t.id)) return prev;
                                      const next = new Set(prev);
                                      next.delete(t.id);
                                      return next;
                                    });
                                    setHeldDoneTasks((prev) => ({
                                      ...prev,
                                      [t.id]: { ...t, completed: true },
                                    }));
                                    if (previousOutcome) {
                                      setHeldUndoOutcomes((prev) => ({
                                        ...prev,
                                        [t.id]: previousOutcome,
                                      }));
                                    }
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
                                      setReleasedDoneTaskIds((prev) => {
                                        if (!prev.has(t.id)) return prev;
                                        const next = new Set(prev);
                                        next.delete(t.id);
                                        return next;
                                      });
                                      setHeldDoneTasks((prev) => ({
                                        ...prev,
                                        [t.id]: { ...t, completed: true },
                                      }));
                                      if (previousOutcome) {
                                        setHeldUndoOutcomes((prev) => ({
                                          ...prev,
                                          [t.id]: previousOutcome,
                                        }));
                                      }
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
                  <SaveFailureNotice scope="tasks" />
                </section>
              );
            }

            if (blockId === 'breedings') {
              return (
                <SpeciesBreedingsBlock
                  key={blockId}
                  blockKey={blockId}
                  dragProps={dragProps}
                  cardClass={cardClass}
                  index={index}
                  speciesProfile={speciesProfile}
                  animals={animals}
                  activeGestations={activeGestations}
                  hasAnyBreedings={breedings.length > 0}
                  stalePostBirthByBreedingId={stalePostBirthByBreedingId}
                  isRecalculating={(breedingId) => breedingRecalcLock.isKeyLocked(breedingId)}
                  onEditBreeding={onEditBreeding}
                  onRecalculatePostBirth={(breedingId) =>
                    void breedingRecalcLock.runKeyLocked(breedingId, () =>
                      store.recalculateBreedingPostBirthTasks(breedingId)
                    )
                  }
                  onOpenBreedingLab={() => onNavigate('breeding')}
                  reorderControls={renderReorderControls()}
                />
              );
            }

            if (blockId === 'cages') {
              if (!isAppRouteEnabled('cages')) return null;
              return (
                <section
                  id="species-cages-block"
                  key={blockId}
                  {...dragProps}
                  className={cardClass}
                >
                  <SpeciesCagesHeader
                    speciesProfile={speciesProfile}
                    cageCount={cages.length}
                    index={index}
                    overCapacityCount={cagesOccupancySummary.totalOverCapacityCount}
                    shouldShowOverCapacityAlert={cagesOccupancySummary.shouldShowOverCapacityAlert}
                    maintenanceDueOrOverdue={facilityBoardModel.totals.maintenanceDueOrOverdue}
                    lowFeedPens={facilityBoardModel.totals.lowFeedPens}
                    totalOccupants={facilityBoardModel.totals.totalOccupants}
                    viewMode={cageViewMode}
                    onChangeViewMode={setCageViewMode}
                    onExpandBoard={() => setShowFullFacilityBoard(true)}
                    onPrintQrCards={() => {
                      const allHoused = facilityBoardModel.sections.flatMap((s) =>
                        s.pens.flatMap((p) => p.occupancy.occupants)
                      );
                      handlePrintCageCardsForAnimals(allHoused, `${speciesProfile.name} Facility`);
                    }}
                    showNewCageForm={showNewCageForm}
                    onToggleNewCageForm={() => setShowNewCageForm((v) => !v)}
                    reorderControls={renderReorderControls()}
                    feedEnabled={isAppRouteEnabled('feed')}
                    qrCodesEnabled={isAppRouteEnabled('qr-codes')}
                  />

                  {showNewCageForm && (
                    <CagesNewCageForm
                      cageLabel={cageLabel}
                      cageCapacity={cageCapacity}
                      cageSection={cageSection}
                      cageUnitType={cageUnitType}
                      showCageAdvancedFields={showCageAdvancedFields}
                      cageFeedLotName={cageFeedLotName}
                      cageDailyRationNote={cageDailyRationNote}
                      cageFeedStockRemaining={cageFeedStockRemaining}
                      cageFeedStockUnit={cageFeedStockUnit}
                      cageFeedLowThreshold={cageFeedLowThreshold}
                      cageMaintLabel={cageMaintLabel}
                      cageMaintIntervalDays={cageMaintIntervalDays}
                      setCageLabel={setCageLabel}
                      setCageCapacity={setCageCapacity}
                      setCageSection={setCageSection}
                      setCageUnitType={setCageUnitType}
                      setCageFeedLotName={setCageFeedLotName}
                      setCageDailyRationNote={setCageDailyRationNote}
                      setCageFeedStockRemaining={setCageFeedStockRemaining}
                      setCageFeedStockUnit={setCageFeedStockUnit}
                      setCageFeedLowThreshold={setCageFeedLowThreshold}
                      setCageMaintLabel={setCageMaintLabel}
                      setCageMaintIntervalDays={setCageMaintIntervalDays}
                      onToggleAdvanced={() => setShowCageAdvancedFields((v) => !v)}
                      cageSubmitLock={cageSubmitLock}
                      onSubmit={submitCage}
                      onCancel={() => setShowNewCageForm(false)}
                      feedEnabled={isAppRouteEnabled('feed')}
                    />
                  )}

                  {cageViewMode === 'board' ? (
                    <FacilityPenBoard
                      speciesProfile={speciesProfile}
                      cages={cages}
                      animals={animals}
                      assignableAnimals={assignableAnimals}
                      boardModel={facilityBoardModel}
                      highlightedCageId={highlightedCageId}
                      onClearHighlightedCage={() => store.setHighlightedCageId(null)}
                      onOpenAnimal={onOpenAnimal}
                      onSaveCage={store.saveCage}
                      onDeleteCage={store.deleteCage}
                      onAssignAnimalToCage={store.assignAnimalToCage}
                      onSaveTask={store.saveTask}
                      onPrintCageCardsForAnimals={handlePrintCageCardsForAnimals}
                      feedBatches={feedBatches}
                      onOpenFeedLedger={() => onNavigate('feed')}
                      feedEnabled={isAppRouteEnabled('feed')}
                      cageCardsEnabled={isAppRouteEnabled('cage-cards')}
                      qrCodesEnabled={isAppRouteEnabled('qr-codes')}
                      tasksEnabled={isAppRouteEnabled('tasks')}
                    />
                  ) : (
                    <SpeciesCagesList
                      cages={cages}
                      cagesOccupancySummary={cagesOccupancySummary}
                      assignableAnimals={assignableAnimals}
                      editingCageId={editingCageId}
                      editingCageLabel={editingCageLabel}
                      editingCageSection={editingCageSection}
                      editingCageCapacity={editingCageCapacity}
                      setEditingCageId={setEditingCageId}
                      setEditingCageLabel={setEditingCageLabel}
                      setEditingCageSection={setEditingCageSection}
                      setEditingCageCapacity={setEditingCageCapacity}
                      pendingCageAssignConfirm={pendingCageAssignConfirm}
                      setPendingCageAssignConfirm={setPendingCageAssignConfirm}
                      cageAssignLock={cageAssignLock}
                      saveDashboardEditedCage={saveDashboardEditedCage}
                      handleQuickAssignSelect={handleQuickAssignSelect}
                      confirmDashboardCageAssign={confirmDashboardCageAssign}
                      handleUnassignFromCage={handleUnassignFromCage}
                      onOpenAnimal={onOpenAnimal}
                      store={store}
                    />
                  )}
                  <SaveFailureNotice scope="cages" />
                </section>
              );
            }

            if (blockId === 'shows') {
              // The hub card is show content: its counts, its heading and its door all belong to the
              // `shows` module. The module is hidden today (Kim, 2026-12-13), so the card leaves with
              // it rather than leaving a count of shows on an active screen with no home.
              if (!isAppRouteEnabled('shows')) return null;
              // The list, editor and document previews live on the Shows & Events screen so the block
              // stays light and the module can be switched off on its own.
              const upcomingShows = shows.filter(
                (s) => !s.eventDateIso || s.eventDateIso >= todayDateIso()
              ).length;
              return (
                <section key={blockId} {...dragProps} className={cardClass}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h2 className={SHARED_CLASS_6}>
                          Shows &amp; Events
                        </h2>
                        <span className={SHARED_CLASS_2}>
                          #{index + 1}
                        </span>
                      </div>
                      <p className={SHARED_CLASS_7}>
                        {upcomingShows} upcoming · {shows.length} recorded for{' '}
                        {speciesProfile.name}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 max-w-full">
                      {renderReorderControls()}
                    </div>
                  </div>
                  {onOpenShows && (
                    <button
                      type="button"
                      onClick={onOpenShows}
                      className="min-h-[38px] self-start px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 inline-flex items-center gap-1.5"
                    >
                      Open Shows &amp; Events
                    </button>
                  )}
                </section>
              );
            }

          if (blockId === 'feed') {
            return (
              <section key={blockId} {...dragProps} className={cardClass}>
                <SpeciesFeedBlock
                  feedBatches={feedBatches}
                  feedSummary={feedSummary}
                  speciesName={speciesProfile.name}
                  index={index}
                  reorderControls={renderReorderControls()}
                  onNavigate={onNavigate}
                />
              </section>
            );
          }

          return null;
  });
}
