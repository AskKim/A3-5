/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared species-hub block code used by more than one block: the screen bindings type, shared classes and the block parameter types.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/SpeciesHubBlocks.tsx` (SWEEP-2026-12-27 R10(a)); SpeciesHubBlocks re-exports `SpeciesHubBlockDeps`, and each block renderer imports the shared types and classes from here.
 */

import React from 'react';
import type { evaluateSpeciesCagesOccupancy, CageAssignmentCapacityWarning } from '../../domain/alerts';
import type { buildFacilityBoardModel } from '@askkim/cages/facilityBoard';
import type { evaluateFeedInventorySummary } from '@askkim/pedigree-feed/feedInventory';
import type {
  SpeciesHubBlockId,
  todayDateIso,
  BreedingRecord,
  HousingUnitType,
  Animal,
  CageLocation,
  TaskCategory,
  TaskPriority,
} from '../../domain/models';
import type { BreedingTaskOutcomeUndo } from '../../domain/models/breedingOutcomePatch';
import type { selectOutdatedTasks } from '../../domain/taskMaster';
import type { SyncConflictEntry } from '../../domain/syncOutbox';
import type { useActionNotice } from '@utils/useActionNotice';
import type { useAsyncKeyedLock, useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type { bindSpeciesDashboardActions, SpeciesDashboardStoreProps } from '../speciesDashboardStoreProps';

export const SHARED_CLASS_2 = 'text-[11px] font-mono text-[var(--workspace-muted)] tabular-nums shrink-0';
export const SHARED_CLASS_3 = 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold';
export const SHARED_CLASS_4 = 'bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)]';
export const SHARED_CLASS_5 = 'text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)]';
export const SHARED_CLASS_6 = 'font-display text-lg font-semibold truncate';
export const SHARED_CLASS_7 = 'text-xs text-[var(--workspace-muted)]';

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
  onOpenImportExportHub?: SpeciesDashboardStoreProps['onOpenImportExportHub'];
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
  SchedulerGantt: React.LazyExoticComponent<React.ComponentType<React.ComponentProps<(typeof import('../SchedulerGantt'))['SchedulerGantt']>>>;
  settings: SpeciesDashboardStoreProps['snapshot']['settings'];
  showCageAdvancedFields: boolean;
  setShowCageAdvancedFields: React.Dispatch<React.SetStateAction<boolean>>;
  showNewCageForm: boolean;
  setShowNewCageForm: React.Dispatch<React.SetStateAction<boolean>>;
  showNewTaskForm: boolean;
  setShowNewTaskForm: React.Dispatch<React.SetStateAction<boolean>>;
  shows: SpeciesDashboardStoreProps['activeData']['shows'];
  snapshot?: SpeciesDashboardStoreProps['snapshot'];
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

export interface SpeciesHubTaskState {
  heldDoneTasks: Record<string, SpeciesHubBlockDeps['visibleTasks'][number]>;
  heldUndoOutcomesRef: { current: Record<string, BreedingTaskOutcomeUndo> };
  setReleasedDoneTaskIds: React.Dispatch<React.SetStateAction<Set<string>>>;
  displayTasks: SpeciesHubBlockDeps['visibleTasks'];
  taskNotice: ReturnType<typeof useActionNotice>;
  taskNoticeTaskId: string | null;
  setTaskNoticeTaskId: React.Dispatch<React.SetStateAction<string | null>>;
  palpationChoiceTaskId: string | null;
  setPalpationChoiceTaskId: React.Dispatch<React.SetStateAction<string | null>>;
  clearOutdatedConfirmOpen: boolean;
  setClearOutdatedConfirmOpen: React.Dispatch<React.SetStateAction<boolean>>;
  clearOutdatedBusy: boolean;
  clearOutdatedMessage: string;
  clearHubOutdatedTasks: () => Promise<void>;
  dropHeldTask: (taskId: string) => void;
  holdCompletedTask: (
    task: SpeciesHubBlockDeps['visibleTasks'][number],
    previousOutcome?: BreedingTaskOutcomeUndo
  ) => void;
  outdatedTasks: ReturnType<typeof selectOutdatedTasks>;
}

export interface HubDragProps {
  draggable: true;
  onDragStart: (e: React.DragEvent<HTMLElement>) => void;
  onDragOver: (e: React.DragEvent<HTMLElement>) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent<HTMLElement>) => void;
  onDragEnd: () => void;
}
